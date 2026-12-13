import { search, type SearchParams } from '@/lib/search1api';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { askStream, runSearch, type AskEvent, type LaneEvent } from '@/lib/pipeline';
import { answerIntent, fakeDecide, stubSearch1Api, untilAborted, type SearchCall } from './support/fakes';

const S1 = (params: SearchParams, signal: AbortSignal) => search({ apiKey: 's1' }, params, signal);

function rows(call: SearchCall) {
  return [
    { title: `${String(call.body.search_service)} one`, link: `https://${String(call.body.search_service)}.example/1`, snippet: 'Bun' },
    { title: `${String(call.body.search_service)} two`, link: `https://${String(call.body.search_service)}.example/2`, snippet: 'Bun' },
  ];
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function consume(stream: AsyncGenerator<AskEvent>) {
  const events: AskEvent[] = [];
  const finished = (async () => {
    for await (const event of stream) events.push(event);
  })();
  return { events, finished };
}

describe('search deadlines', () => {
  it('gives the intent judgment the whole budget as its timeout', async () => {
    stubSearch1Api(rows);
    const judge = fakeDecide();
    await runSearch({ search: S1, decide: judge.decide }, { request: 'Bun', sources: ['google'], window: 'any' });
    expect(judge.intentCalls()[0]!.options.timeoutMs).toBe(30_000);
  });

  it('gives each relevance judgment the time left in the budget', async () => {
    stubSearch1Api(rows);
    const judge = fakeDecide({
      intent: async (spec) => {
        await new Promise((resolve) => setTimeout(resolve, 5_000));
        return answerIntent(spec);
      },
    });
    const run = runSearch({ search: S1, decide: judge.decide }, { request: 'Bun', sources: ['google'], window: 'any' });
    await vi.advanceTimersByTimeAsync(5_000);
    const out = await run;
    expect(judge.relevanceCalls().map((c) => c.options.timeoutMs)).toEqual([25_000, 25_000]);
    expect(out.items.every((i) => i.ranked)).toBe(true);
  });

  it('stops waiting for judgments when the budget runs out and leaves those rows unjudged', async () => {
    stubSearch1Api(rows);
    // Ignores both its signal and its timeout: the pipeline still stops at 30 s.
    const judge = fakeDecide({ relevance: () => new Promise<number>(() => undefined) });
    const { events, finished } = consume(
      askStream({ search: S1, decide: judge.decide }, { request: 'Bun', sources: ['google'], window: 'any' })
    );
    await vi.advanceTimersByTimeAsync(29_999);
    expect(events.map((e) => e.type)).toEqual(['intent', 'found']);

    await vi.advanceTimersByTimeAsync(1);
    await finished;
    const lane = events.find((e): e is LaneEvent => e.type === 'lane')!;
    expect(lane.error).toBeUndefined();
    expect(lane.items).toHaveLength(2);
    for (const item of lane.items) {
      expect(item).toMatchObject({
        ranked: false,
        relevance: null,
        unscoredReason: 'Timed out: the 30 s search budget ran out (BUDGET_EXCEEDED)',
      });
    }
    expect(events.at(-1)).toEqual({ type: 'done', totalMs: 30_000, timedOut: true });
    // Each judgment was given the time left, and is told to stop once the search is over.
    for (const call of judge.relevanceCalls()) {
      expect(call.options.timeoutMs).toBe(30_000);
      expect(call.options.signal?.aborted).toBe(true);
    }
  });

  it('ends with an error when reading the request outlives the budget', async () => {
    const calls = stubSearch1Api(rows);
    const judge = fakeDecide({ intent: () => new Promise(() => undefined) });
    const { events, finished } = consume(askStream({ search: S1, decide: judge.decide }, { request: 'Bun news' }));
    await vi.advanceTimersByTimeAsync(30_000);
    await finished;
    expect(events).toEqual([
      { type: 'error', code: 'BUDGET_EXCEEDED', message: 'Timed out reading the request: the 30 s search budget ran out.' },
    ]);
    expect(judge.relevanceCalls()).toHaveLength(0);
    // No engine call runs before intent succeeds.
    expect(calls).toHaveLength(0);
  });

  it('fails a stalled engine at its 15 s deadline while the other lanes finish', async () => {
    // Node's native AbortSignal timer does not use the fake clock.
    vi.spyOn(AbortSignal, 'timeout').mockImplementation((ms) => {
      const controller = new AbortController();
      setTimeout(() => controller.abort(new DOMException('The operation was aborted due to timeout', 'TimeoutError')), ms);
      return controller.signal;
    });
    stubSearch1Api((call, init) => (call.body.search_service === 'duckduckgo' ? untilAborted<Response>(init?.signal ?? undefined) : rows(call)));
    const { events, finished } = consume(
      askStream({ search: S1, decide: fakeDecide().decide }, { request: 'Bun', sources: ['google', 'duckduckgo'], window: 'any' })
    );
    await vi.advanceTimersByTimeAsync(0);
    expect(events.map((e) => e.type)).toEqual(['intent', 'found', 'lane']);

    await vi.advanceTimersByTimeAsync(15_000);
    await finished;
    const failed = events.find((e): e is LaneEvent => e.type === 'lane' && e.engine === 'duckduckgo')!;
    expect(failed).toMatchObject({
      items: [],
      error: 'The operation was aborted due to timeout',
      errorCode: 'TimeoutError',
      searchMs: 15_000,
    });
    expect(events.at(-1)).toEqual({ type: 'done', totalMs: 15_000, timedOut: false });
  });

  it('keeps one engine window for retrieval and ranking after slow planning', async () => {
    const calls = stubSearch1Api(async call => {
      await new Promise(resolve => setTimeout(resolve, 4_000));
      return Response.json({ results: rows(call) });
    });
    const judge = fakeDecide({
      intent: async spec => {
        await new Promise(resolve => setTimeout(resolve, 29_000));
        return answerIntent(spec);
      },
    });
    const run = runSearch({ search: S1, decide: judge.decide }, { request: 'Bun', sources: ['github'] });
    await vi.advanceTimersByTimeAsync(33_000);
    const result = await run;
    expect(calls).toHaveLength(1);
    expect(result.timedOut).toBe(false);
    expect(result.items.map(item => item.ranked)).toEqual([true, true]);
    expect(judge.relevanceCalls()[0]!.options.timeoutMs).toBe(11_000);
  });

  it('stops a stalled ranking at the end of the reserved window', async () => {
    stubSearch1Api(rows);
    const judge = fakeDecide({
      intent: async spec => {
        await new Promise(resolve => setTimeout(resolve, 29_000));
        return answerIntent(spec);
      },
      relevance: () => new Promise<number>(() => undefined),
    });
    const run = runSearch({ search: S1, decide: judge.decide }, { request: 'Bun', sources: ['github'] });
    await vi.advanceTimersByTimeAsync(44_000);
    const result = await run;
    expect(result).toMatchObject({ timedOut: true, totalMs: 44_000 });
    expect(result.items[0]?.unscoredReason).toContain('44 s');
    expect(judge.relevanceCalls()[0]!.options.signal?.aborted).toBe(true);
  });

  it('releases a stalled optional span decision without reporting a failed search', async () => {
    const calls = stubSearch1Api(rows);
    const judge = fakeDecide({ span: (_state, _instructions, options) => untilAborted<never>(options.signal) });
    const run = runSearch({ search: S1, decide: judge.decide }, { request: 'Bun runtime', sources: ['github'] });
    await vi.advanceTimersByTimeAsync(30_000);
    const result = await run;
    expect(judge.spanCalls()[0]!.options.signal?.aborted).toBe(true);
    expect(calls).toHaveLength(1);
    expect(result.timedOut).toBe(false);
    expect(result.items).toHaveLength(2);
  });

  it('still cancels the engine during the reserved time without replaying it', async () => {
    const controller = new AbortController();
    const judge = fakeDecide({
      intent: async spec => {
        await new Promise(resolve => setTimeout(resolve, 29_000));
        return answerIntent(spec);
      },
    });
    const search = vi.fn((_params: SearchParams, signal: AbortSignal) => untilAborted<never>(signal));
    const run = runSearch({ search, decide: judge.decide }, { request: 'Bun', sources: ['github'] }, { signal: controller.signal });
    const stopped = expect(run).rejects.toMatchObject({ name: 'AbortError' });
    await vi.advanceTimersByTimeAsync(31_000);
    controller.abort();
    await stopped;
    expect(search).toHaveBeenCalledOnce();
    expect(search.mock.calls[0]![1].aborted).toBe(true);
    expect(judge.relevanceCalls()).toHaveLength(0);
  });

  it('honors an explicit overall deadline even after slow planning', async () => {
    stubSearch1Api((call, init) => (call.body.search_service === 'google' ? untilAborted<Response>(init?.signal ?? undefined) : rows(call)));
    const judge = fakeDecide({
      intent: async (spec) => {
        await new Promise((resolve) => setTimeout(resolve, 20_000));
        return answerIntent(spec);
      },
    });
    const { events, finished } = consume(
      askStream({ search: S1, decide: judge.decide }, { request: 'Bun', sources: ['google'], window: '7d' }, { budgetMs: 30_000 })
    );
    // The engine's own 15 s deadline would end at 35 s; the budget ends first.
    await vi.advanceTimersByTimeAsync(30_000);
    await finished;
    expect(events.find((e) => e.type === 'lane')).toMatchObject({
      error: 'Timed out: the 30 s search budget ran out',
      errorCode: 'BUDGET_EXCEEDED',
    });
    expect(events.at(-1)).toMatchObject({ type: 'done', timedOut: true });
  });
});
