import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  countByStatus,
  pageOfRecords,
  selectUrgent,
  summarizeTeams,
  type RecordRow
} from './records.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..', '..');
const DASHBOARD_CHARTS = 6;
const DASHBOARD_LOGS = 20;

function readJson(relativePath: string) {
  return JSON.parse(readFileSync(path.join(projectRoot, relativePath), 'utf8'));
}

function readRecords(): RecordRow[] {
  return readJson('data/records.json');
}

// Returns null when the value is present but is not a whole number within the bounds.
function readInteger(value: unknown, fallback: number, min: number, max: number) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const number = Number(value);
  return number >= min && number <= max ? number : null;
}

export const app = express();
app.use(cors());
app.use(express.json());
app.use((req, _res, next) => {
  console.log('[ops-api] ' + req.method + ' ' + req.url);
  next();
});
app.use('/assets', express.static(path.join(projectRoot, 'assets'), { maxAge: 0 }));
app.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

app.post('/api/session', (_req, res) => {
  res.json({ token: 'training-session', user: 'eco-learner', expiresIn: 3600 });
});

app.get('/api/dashboard', (_req, res) => {
  const analytics = readJson('data/analytics.json');
  const records = readRecords();
  res.json({
    summary: analytics.summary,
    charts: analytics.charts.slice(0, DASHBOARD_CHARTS),
    logs: analytics.logs.slice(0, DASHBOARD_LOGS),
    statusCounts: countByStatus(records),
    teams: summarizeTeams(records),
    urgentRecords: selectUrgent(records),
    generatedAt: new Date().toISOString()
  });
});

app.get('/api/records', (req, res) => {
  const offset = readInteger(req.query.offset, 0, 0, Number.MAX_SAFE_INTEGER);
  const limit = readInteger(req.query.limit, DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE);
  if (offset === null || limit === null) {
    res.status(400).json({ error: `offset must be 0 or more, limit must be between 1 and ${MAX_PAGE_SIZE}` });
    return;
  }
  res.json(pageOfRecords(readRecords(), offset, limit));
});

app.get('/api/settings', (_req, res) => {
  const analytics = readJson('data/analytics.json');
  res.json(analytics.settings);
});
