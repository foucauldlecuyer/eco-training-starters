import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { after, before, test } from 'node:test';
import { app } from '../src/app.js';
import { countByStatus, selectUrgent, summarizeTeams, type RecordRow } from '../src/records.js';

const BUDGET_BYTES = 31_000;
const allRecords = JSON.parse(readFileSync(new URL('../../data/records.json', import.meta.url), 'utf8'));
let server: Server;
let baseUrl: string;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = 'http://localhost:' + (server.address() as AddressInfo).port;
});

after(() => server.close());

async function get(path: string) {
  const response = await fetch(baseUrl + path);
  const text = await response.text();
  return { status: response.status, bytes: Buffer.byteLength(text), body: JSON.parse(text) };
}

test('returns the 20 newest records by default, with the total', async () => {
  const { body } = await get('/api/records');
  const newestDates = allRecords
    .map((record: { createdAt: string }) => record.createdAt)
    .sort()
    .reverse()
    .slice(0, 20);

  assert.equal(body.total, 180);
  assert.deepEqual(body.records.map((record: { createdAt: string }) => record.createdAt), newestDates);
});

test('pages cover every record once', async () => {
  const ids = new Set<string>();
  for (let offset = 0; offset < 180; offset += 20) {
    const { body } = await get('/api/records?offset=' + offset);
    body.records.forEach((record: { id: string }) => ids.add(record.id));
  }
  assert.equal(ids.size, 180);
});

test('rejects an invalid page', async () => {
  for (const query of ['offset=-1', 'offset=abc', 'limit=0', 'limit=51', 'limit=1&limit=2']) {
    assert.equal((await get('/api/records?' + query)).status, 400, query);
  }
});

// Expected values: output of the former front-end code on the same 180 records.
test('dashboard figures match the ones the browser used to compute', async () => {
  const { body } = await get('/api/dashboard');
  assert.deepEqual(body.statusCounts, { ok: 60, warning: 60, review: 60 });
  assert.deepEqual(
    body.teams,
    ['support', 'ops', 'sales', 'legal'].map((key) => ({
      key,
      total: 45,
      average: 74,
      warningCount: 15,
      reviewCount: 15
    }))
  );
  assert.deepEqual(
    body.urgentRecords.map((record: { id: string }) => record.id),
    ['row-11', 'row-22', 'row-33', 'row-44', 'row-55', 'row-66']
  );
});

// The training data is evenly spread, so uneven records check the calculations themselves.
test('computes counts, averages and urgency from uneven records', () => {
  const record = (id: string, team: string, status: string, score: number, historyLength: number): RecordRow => ({
    id,
    team,
    status,
    score,
    owner: 'Mina',
    createdAt: '2026-03-01T00:00:00Z',
    notes: 'n'.repeat(200),
    history: Array.from({ length: historyLength }, () => ({ timestamp: '2026-03-01T00:00:00Z', message: 'm' }))
  });
  const records = [
    record('calm', 'ops', 'ok', 69, 9),
    record('high-score', 'ops', 'ok', 70, 0),
    record('long-history', 'legal', 'review', 60, 5),
    record('low', 'legal', 'warning', 20, 0)
  ];

  assert.deepEqual(countByStatus(records), { ok: 2, review: 1, warning: 1 });
  assert.deepEqual(summarizeTeams(records), [
    { key: 'ops', total: 2, average: 70, warningCount: 0, reviewCount: 0 },
    { key: 'legal', total: 2, average: 40, warningCount: 1, reviewCount: 1 }
  ]);
  const urgent = selectUrgent(records);
  assert.deepEqual(urgent.map(({ id }) => id), ['long-history', 'high-score', 'low']);
  assert.equal(urgent[0].excerpt.length, 118);
  assert.equal(urgent[0].historyCount, 5);
});

test('each screen stays within the JSON budget on first load', async () => {
  const [dashboard, records, settings] = await Promise.all([
    get('/api/dashboard'),
    get('/api/records'),
    get('/api/settings')
  ]);
  assert.ok(dashboard.bytes + records.bytes <= BUDGET_BYTES, 'table: ' + (dashboard.bytes + records.bytes));
  assert.ok(dashboard.bytes + settings.bytes <= BUDGET_BYTES, 'settings: ' + (dashboard.bytes + settings.bytes));
});
