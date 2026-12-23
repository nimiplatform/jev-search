import { createBrowserHistory, type HistoryLocation } from '@tanstack/react-router';

/** Back and Forward can resolve only entries created by this workspace. */
export function createSearchHistory(win: Window = window) {
  const entries = new Map<string, HistoryLocation>();
  const page = () => win.location.pathname + win.location.search;
  // TanStack intercepts replaceState. Scrubbing an incoming fragment must not
  // itself trigger another navigation.
  const replaceState = win.history.replaceState.bind(win.history);
  const history = createBrowserHistory({
    window: win,
    createHref: page,
    parseLocation: () => {
      if (win.location.hash) replaceState(null, '', page());
      return entries.get(win.history.state?.__TSR_key) ?? {
        href: '/', pathname: '/', search: '', hash: '', state: { __TSR_index: 0 },
      };
    },
  });
  const unsubscribe = history.subscribe(({ action, location }) => {
    const key = location.state.__TSR_key;
    if (key && (action.type === 'PUSH' || action.type === 'REPLACE')) {
      entries.set(key, location);
    }
  });
  return {
    history,
    dispose() {
      unsubscribe();
      entries.clear();
      history.destroy();
    },
  };
}
