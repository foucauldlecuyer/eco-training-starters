type VisiblePage = Pick<Document, 'visibilityState' | 'addEventListener' | 'removeEventListener'>;

/**
 * Calls `refresh` now, then every `intervalMs`, but only while the page is visible.
 * Coming back to the page refreshes at once if the data is older than the interval;
 * otherwise the current cycle goes on. Returns a function that stops everything.
 */
export function startVisibleRefresh(refresh: () => void, intervalMs: number, page: VisiblePage = document) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastRefreshAt = -Infinity;

  function run() {
    lastRefreshAt = Date.now();
    timer = setTimeout(run, intervalMs);
    refresh();
  }

  function followVisibility() {
    clearTimeout(timer);
    if (page.visibilityState === 'hidden') {
      return;
    }
    const age = Date.now() - lastRefreshAt;
    if (age >= intervalMs) {
      run();
    } else {
      timer = setTimeout(run, intervalMs - age);
    }
  }

  page.addEventListener('visibilitychange', followVisibility);
  followVisibility();

  return () => {
    clearTimeout(timer);
    page.removeEventListener('visibilitychange', followVisibility);
  };
}
