import { describe, expect, it } from 'vitest';
import { createSearchHistory } from '@/lib/search-history';
import { getRouter } from '@/router';

// Drive TanStack's browser history with the URL and state a browser restores on popstate.
function tab() {
  const location = new URL('https://jev-search.nimi.xyz/');
  const write = (state: unknown, _title: string, url?: string) => {
    history.state = structuredClone(state);
    if (url) location.href = new URL(url, location).href;
  };
  const history = { state: null as unknown, pushState: write, replaceState: write };
  const win = Object.assign(new EventTarget(), { location, history }) as unknown as Window;
  const capture = () => ({ url: location.href, state: history.state });
  const restore = (entry: ReturnType<typeof capture>) => {
    write(entry.state, '', entry.url);
    win.dispatchEvent(new Event('popstate'));
  };
  return { win, capture, restore };
}

describe('search history', () => {
  it('keeps Back and Forward private to the current workspace and exposes no terms to the browser', async () => {
    const { win, capture, restore } = tab();
    const { history: search, dispose } = createSearchHistory(win);
    const router = getRouter(search);
    const unsubscribe = search.subscribe(router.load);
    await router.load();
    await router.navigate({ to: '/search', search: { q: 'first-question', w: '30d' } });
    const first = capture();
    await router.navigate({ to: '/search', search: { q: 'second-question', s: 'github' } });
    const second = capture();
    expect(JSON.stringify([first, second])).not.toContain('question');
    restore(first);
    expect(search.location.href).toBe('/search?q=first-question&w=30d');
    restore(second);
    expect(search.location.href).toBe('/search?q=second-question&s=github');
    unsubscribe();
    dispose();

    const fresh = createSearchHistory(win);
    expect(fresh.history.location.href).toBe('/');
    restore(first);
    expect(fresh.history.location.href).toBe('/');
    restore(second);
    expect(fresh.history.location.href).toBe('/');
    fresh.dispose();
  });

  it('never turns a URL supplied by the browser into a search on reload or Back', () => {
    const { win, capture, restore } = tab();
    win.location.hash = '#/search?q=old-question';
    const stale = capture();
    const { history, dispose } = createSearchHistory(win);
    expect(history.location.href).toBe('/');
    expect(win.location.hash).toBe('');
    restore(stale);
    expect(history.location.href).toBe('/');
    expect(win.location.hash).toBe('');
    dispose();
  });
});
