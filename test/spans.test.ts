import { describe, expect, it, vi } from 'vitest';
import { mentionsScope, selectSpans, wordSpans } from '@/lib/spans';
import { fakeDecide } from './support/fakes';

describe('mentionsScope', () => {
  it('flags an engine named as the place to search', () => {
    for (const text of [
      'projects on GitHub using eBPF',
      'GitHub 上支持 Windows 的 OCR',
      'GitHubでTailscaleの設定例',
      'Reddit에서 Bun',
      'примеры Playwright в GitHub',
      'what HN thinks of Bun',
    ]) {
      expect(mentionsScope(text, ['GitHub', 'Reddit', 'HN'])).toBe(true);
    }
  });

  it('keeps product names and words that merely contain an engine name', () => {
    for (const text of ['GitHub Actions cache', 'Reddit API pricing', 'YouTube Shorts ideas', 'GitHub 2FA recovery', 'JOHN smith']) {
      expect(mentionsScope(text, ['GitHub', 'Reddit', 'YouTube', 'HN'])).toBe(false);
    }
  });
});

describe('wordSpans', () => {
  it('keeps the whole text first and drops excluded spans', () => {
    const spans = wordSpans('Bun on GitHub', (s) => s.includes('GitHub'));
    expect(spans).toEqual(['Bun on GitHub', 'Bun', 'Bun on', 'on']);
  });

  it('segments text without spaces', () => {
    expect(wordSpans('东京天气')).toContain('东京');
  });

  it('caps long requests at 255 candidates', () => {
    const long = Array.from({ length: 40 }, (_, i) => `w${i}`).join(' ');
    const spans = wordSpans(long);
    expect(spans[0]).toBe(long);
    expect(spans.length).toBeLessThanOrEqual(255);
  });
});

describe('selectSpans', () => {
  it('groups web engines into one Nimi text.decide call and skips single-word requests', async () => {
    const judge = fakeDecide({
      span: (_state, instructions) =>
        instructions.includes('general web pages') ? 'Rust async runtimes' : 'async runtimes',
    });
    const out = await selectSpans(judge.decide, {
      request: 'Rust async runtimes on Hacker News',
      sources: ['google', 'duckduckgo', 'hackernews'],
      timeRange: 'month',
    });
    expect(out.queries).toEqual({
      google: 'Rust async runtimes',
      duckduckgo: 'Rust async runtimes',
      hackernews: 'async runtimes',
    });
    expect(judge.spanCalls()).toHaveLength(2);

    const single = fakeDecide();
    expect(await selectSpans(single.decide, { request: 'Bun', sources: ['google'], timeRange: undefined })).toEqual({
      queries: { google: 'Bun' },
    });
    expect(single.spanCalls()).toHaveLength(0);
  });

  it('skips calling decide when remaining budget is exhausted', async () => {
    const judge = fakeDecide({ span: () => 'Bun' });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(
      await selectSpans(
        judge.decide,
        { request: 'Bun runtime comparison', sources: ['google'], timeRange: undefined },
        { remainingMs: () => 0 }
      )
    ).toEqual({ queries: {} });
    expect(judge.spanCalls()).toHaveLength(0);
    warn.mockRestore();
  });
});
