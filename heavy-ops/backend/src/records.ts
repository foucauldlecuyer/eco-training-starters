export type RecordRow = {
  id: string;
  team: string;
  owner: string;
  status: string;
  score: number;
  createdAt: string;
  notes: string;
  history: Array<{ timestamp: string; message: string }>;
};

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 50;

const URGENT_COUNT = 6;
const EXCERPT_LENGTH = 118;

export function countByStatus(records: RecordRow[]) {
  const counts: Record<string, number> = {};
  for (const record of records) {
    counts[record.status] = (counts[record.status] ?? 0) + 1;
  }
  return counts;
}

export function summarizeTeams(records: RecordRow[]) {
  const buckets = new Map<string, { total: number; scoreTotal: number; warningCount: number; reviewCount: number }>();
  for (const record of records) {
    const bucket = buckets.get(record.team) ?? { total: 0, scoreTotal: 0, warningCount: 0, reviewCount: 0 };
    bucket.total += 1;
    bucket.scoreTotal += record.score;
    if (record.status === 'warning') bucket.warningCount += 1;
    if (record.status === 'review') bucket.reviewCount += 1;
    buckets.set(record.team, bucket);
  }

  return [...buckets]
    .map(([key, bucket]) => ({
      key,
      total: bucket.total,
      average: Math.round(bucket.scoreTotal / bucket.total),
      warningCount: bucket.warningCount,
      reviewCount: bucket.reviewCount
    }))
    .sort((left, right) => right.average - left.average);
}

export function selectUrgent(records: RecordRow[]) {
  const urgency = (record: RecordRow) => record.score + record.history.length * 4;
  return records
    .filter((record) => record.status !== 'ok' || record.score >= 70)
    .sort((left, right) => urgency(right) - urgency(left))
    .slice(0, URGENT_COUNT)
    .map((record) => ({
      id: record.id,
      team: record.team,
      owner: record.owner,
      status: record.status,
      score: record.score,
      excerpt: record.notes.slice(0, EXCERPT_LENGTH),
      historyCount: record.history.length
    }));
}

export function pageOfRecords(records: RecordRow[], offset: number, limit: number) {
  const newestFirst = [...records].sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt));
  return { total: records.length, records: newestFirst.slice(offset, offset + limit) };
}
