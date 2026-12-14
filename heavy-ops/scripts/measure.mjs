// Measures the production build: one load per screen, then a timed dashboard session.
// Usage: npm run build && npm run measure -- <label> [minutes] [--fast] [--check]
//   --fast   speeds up the page clock instead of waiting for the session to elapse
//   --check  fails when a figure exceeds budget.json (10-minute sessions only)
import { spawn } from 'node:child_process';
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: { fast: { type: 'boolean', default: false }, check: { type: 'boolean', default: false } }
});
const label = positionals[0] ?? 'local';
const minutes = Number(positionals[1] ?? 10);
if (options.check && minutes !== 10) {
  throw new Error('The budget is set for a 10-minute session.');
}
const API_URL = 'http://localhost:4100';
const APP_URL = 'http://localhost:4173';
const SCREENS = { dashboard: '/', table: '/table', analytics: '/analytics', settings: '/settings' };
const SETTLE_MS = 2500;
const HIDDEN_GRACE_MS = 5000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const toKb = (bytes) => Number((bytes / 1000).toFixed(1));

// EcoIndex quantiles, from the formula published by the EcoIndex collective.
const DOM_Q = [0, 47, 75, 159, 233, 298, 358, 417, 476, 537, 603, 674, 753, 843, 949, 1076, 1237, 1459, 1801, 2479, 594601];
const REQ_Q = [0, 2, 15, 25, 34, 42, 49, 56, 63, 70, 78, 86, 95, 105, 117, 130, 147, 170, 205, 281, 3920];
const SIZE_Q = [
  0, 1.37, 144.7, 319.53, 479.46, 631.97, 783.38, 937.91, 1098.62, 1265.47, 1448.32, 1648.27, 1876.08, 2142.06, 2465.37,
  2866.31, 3401.59, 4155.73, 5400.08, 8037.54, 223212.26
];

function quantile(steps, value) {
  const next = steps.findIndex((step) => value < step);
  if (next === -1) return steps.length - 1;
  return next - 1 + (value - steps[next - 1]) / (steps[next] - steps[next - 1]);
}

function ecoIndex({ dom, requests, kb }) {
  const score = 100 - (5 * (3 * quantile(DOM_Q, dom) + 2 * quantile(REQ_Q, requests) + quantile(SIZE_Q, kb))) / 6;
  return Number(score.toFixed(1));
}

async function waitFor(url) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      await fetch(url);
      return;
    } catch {
      await sleep(200);
    }
  }
  throw new Error('No answer from ' + url);
}

async function openPage(browser, path) {
  const context = await browser.newContext({ viewport: { width: 1350, height: 940 } });
  // Without a session, the app shows the login screen instead of the measured one.
  await context.addInitScript(() => localStorage.setItem('ops-session', 'training-session'));
  const page = await context.newPage();
  if (options.fast) await page.clock.install();
  const cdp = await context.newCDPSession(page);
  const total = { requests: 0, bytes: 0, jsonBytes: 0 };
  const apiRequests = new Set();

  await cdp.send('Network.enable');
  cdp.on('Network.requestWillBeSent', (event) => {
    total.requests += 1;
    if (event.request.url.includes('/api/')) apiRequests.add(event.requestId);
  });
  cdp.on('Network.loadingFinished', (event) => {
    total.bytes += event.encodedDataLength;
    if (apiRequests.has(event.requestId)) total.jsonBytes += event.encodedDataLength;
  });

  await page.goto(APP_URL + path);
  await page.waitForSelector('.ops-content h1');
  await sleep(SETTLE_MS);
  return { context, page, total };
}

async function elapse(page, ms) {
  if (options.fast) {
    await page.clock.runFor(ms);
    await page.waitForLoadState('networkidle');
    await sleep(SETTLE_MS);
  } else {
    await sleep(ms);
  }
}

async function measureScreen(browser, path) {
  const { context, page, total } = await openPage(browser, path);
  const load = { requests: total.requests, kb: toKb(total.bytes), jsonKb: toKb(total.jsonBytes) };
  const dom = await page.evaluate(() => document.getElementsByTagName('*').length);
  await context.close();
  return { ...load, dom, ecoIndex: ecoIndex({ dom, ...load }) };
}

async function measureActiveSession(browser) {
  const { context, page, total } = await openPage(browser, SCREENS.dashboard);
  await elapse(page, minutes * 60_000 - SETTLE_MS);
  const result = { requests: total.requests, kb: toKb(total.bytes) };
  await context.close();
  return result;
}

// Visibility is simulated, so Chrome's own throttling of background tabs is not included.
async function measureHiddenSession(browser) {
  const { context, page, total } = await openPage(browser, SCREENS.dashboard);
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await elapse(page, HIDDEN_GRACE_MS);
  const before = { ...total };
  await elapse(page, minutes * 60_000);
  const result = { requests: total.requests - before.requests, kb: toKb(total.bytes - before.bytes) };
  await context.close();
  return result;
}

function checkBudget({ screens, session }) {
  const { screens: perScreen, tenMinuteSession: perSession } = JSON.parse(readFileSync('budget.json', 'utf8'));
  const max = (name, value, limit) => ({ name, value, limit: '≤ ' + limit, ok: value <= limit });
  const min = (name, value, limit) => ({ name, value, limit: '≥ ' + limit, ok: value >= limit });
  return [
    ...Object.entries(screens).flatMap(([name, screen]) => [
      max(`${name}: JSON on first load (kB)`, screen.jsonKb, perScreen.maxJsonKb),
      min(`${name}: EcoIndex`, screen.ecoIndex, perScreen.minEcoIndex)
    ]),
    max('dashboard: DOM elements', screens.dashboard.dom, perScreen.maxDashboardDom),
    max('10 min, visible: data (kB)', session.active.kb, perSession.maxActiveKb),
    max('10 min, visible: requests', session.active.requests, perSession.maxActiveRequests),
    max('10 min, hidden: requests', session.hidden.requests, perSession.maxHiddenRequests)
  ];
}

function toMarkdown(checks) {
  const rows = checks.map(({ name, value, limit, ok }) => `| ${ok ? '✅' : '❌'} | ${name} | ${value} | ${limit} |`);
  return ['## Environmental budget', '', '| | Figure | Measured | Budget |', '| --- | --- | --- | --- |', ...rows, ''].join('\n');
}

const servers = [
  spawn(process.execPath, ['dist/index.js'], { cwd: 'backend', stdio: 'ignore' }),
  spawn(process.execPath, ['../node_modules/vite/bin/vite.js', 'preview', '--port', '4173', '--strictPort'], {
    cwd: 'frontend',
    stdio: 'ignore'
  })
];
let browser;

try {
  await Promise.all([waitFor(API_URL + '/api/settings'), waitFor(APP_URL)]);
  if (servers.some((server) => server.exitCode !== null)) {
    throw new Error('Ports 4100 and 4173 must be free: stop the other servers first.');
  }
  browser = await chromium.launch();

  const screens = {};
  for (const [name, path] of Object.entries(SCREENS)) {
    screens[name] = await measureScreen(browser, path);
  }
  const [active, hidden] = await Promise.all([measureActiveSession(browser), measureHiddenSession(browser)]);

  const report = {
    label,
    date: new Date().toISOString(),
    environment: { chromium: browser.version(), node: process.version, viewport: '1350x940' },
    screens,
    session: { minutes, fast: options.fast, active, hidden }
  };
  mkdirSync('docs/measures', { recursive: true });
  writeFileSync(`docs/measures/${label}.json`, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));

  if (options.check) {
    const checks = checkBudget(report);
    const summary = toMarkdown(checks);
    console.log(summary);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
    if (checks.some(({ ok }) => !ok)) process.exitCode = 1;
  }
} finally {
  await browser?.close();
  servers.forEach((server) => server.kill());
}
