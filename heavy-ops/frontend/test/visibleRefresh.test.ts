import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { startVisibleRefresh } from '../src/visibleRefresh.js';

const MINUTE = 60_000;

class FakePage extends EventTarget {
  visibilityState: DocumentVisibilityState = 'visible';

  show(state: DocumentVisibilityState) {
    this.visibilityState = state;
    this.dispatchEvent(new Event('visibilitychange'));
  }
}

function start(page = new FakePage()) {
  const refresh = mock.fn();
  const stop = startVisibleRefresh(refresh, MINUTE, page as unknown as Document);
  return { page, stop, count: () => refresh.mock.callCount() };
}

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'Date'] });
});

test('refreshes once at the start, then once a minute', () => {
  const { count } = start();
  assert.equal(count(), 1);
  mock.timers.tick(MINUTE - 1);
  assert.equal(count(), 1);
  mock.timers.tick(1);
  assert.equal(count(), 2);
  mock.timers.tick(MINUTE);
  assert.equal(count(), 3);
});

test('sends nothing while the page is hidden', () => {
  const { page, count } = start();
  page.show('hidden');
  mock.timers.tick(10 * MINUTE);
  assert.equal(count(), 1);
});

test('refreshes once on return when the data is old, then follows the cycle', () => {
  const { page, count } = start();
  page.show('hidden');
  mock.timers.tick(2 * MINUTE);
  page.show('visible');
  assert.equal(count(), 2);
  mock.timers.tick(MINUTE - 1);
  assert.equal(count(), 2);
  mock.timers.tick(1);
  assert.equal(count(), 3);
});

test('a short absence neither adds nor delays a refresh', () => {
  const { page, count } = start();
  mock.timers.tick(20_000);
  page.show('hidden');
  mock.timers.tick(10_000);
  page.show('visible');
  assert.equal(count(), 1);
  mock.timers.tick(30_000);
  assert.equal(count(), 2);
});

test('a page opened in the background waits until it is shown', () => {
  const page = new FakePage();
  page.visibilityState = 'hidden';
  const { count } = start(page);
  mock.timers.tick(MINUTE);
  assert.equal(count(), 0);
  page.show('visible');
  assert.equal(count(), 1);
});

test('stops for good', () => {
  const { page, stop, count } = start();
  stop();
  mock.timers.tick(MINUTE);
  page.show('visible');
  assert.equal(count(), 1);
});
