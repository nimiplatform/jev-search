> **Independent Nimi adaptation** of [superagents-lab/jev-search](https://github.com/superagents-lab/jev-search)
>
> Nimi maintains this unofficial fork. No upstream endorsement is implied. [Report issues with this version to Nimi](https://github.com/nimiplatform/jev-search/issues).
>
> Upstream maintainers are welcome to take over the integration. We honor requests to remove it even when the license allows continued use. [Adaptation policy](https://github.com/nimiplatform/nimi/blob/main/OPEN_SOURCE_ADAPTATIONS.md) · [ecosystem@nimi.ai](mailto:ecosystem@nimi.ai)

# Jev Search

[![Jev Search homepage](public/og-home.png)](https://jev.s1.dev)

Search the web in plain language. Jev Search chooses sources, time ranges and search terms, then ranks the results returned through [Search1API](https://s1.dev). Compare links and snippets, inspect relevance scores and refine the filters.

This edition of [Jev Search](https://github.com/superagents-lab/jev-search) runs the search on your PC. To start, see [First search](NIMI_APP.md).

## How it works

1. **Understand.** One typed decision reads your request: how recent the results should be, whether it wants each source, and fallback search terms. A second span-selection decision picks a literal substring of your words per engine group (filtering out engine scope names like "on GitHub"). You can override the source and time chips.
2. **Search.** Google, DuckDuckGo and Yandex search the open web. Hacker News (via the news endpoint), Reddit, GitHub, X, arXiv, YouTube, Wikipedia, IMDb and WeChat each search their own dedicated engine without Google site-restricted lanes. Calls run concurrently; one failed engine does not discard another engine's results.
3. **Rank.** Each result is judged for relevance in its own decision, four at a time per engine. Results are merged by URL, ordered by relevance, engine agreement and original rank, and shown as each engine finishes. Lower-scoring results are grouped separately. A failed source shows a warning rather than a zero-result count.

Try “Rust async runtimes on Hacker News this month”, “What do Reddit users think of the Framework laptop?”, or “New papers on speculative decoding”. These are plain-language requests, not hardcoded filters; the last one names no source or time and lets the app choose.

Search normally takes up to 30 seconds. If interpreting the question and choosing search terms takes longer than 15 seconds, retrieval and ranking share another 15 seconds, for a maximum of 45 seconds. Each engine still has a 15-second deadline. Stopping a search cancels outstanding work. Successful, non-empty engine responses are cached in the host's memory for 10 minutes to 6 hours, depending on the time window.

The optional `s` source list is capped at the number of supported sources (currently 12 entries before filtering); longer lists are rejected before any search. Repeated valid sources are merged, preserving their first occurrence, so repeating a source cannot multiply search or ranking calls. Selecting all supported sources remains allowed.

## Run locally

Use Node.js 24.24.0 or later in the 24.x series, pnpm 10.34.9 and a signed-in Nimi Home with Developer Mode enabled.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

In **Search settings**, save a Search1API key. Use the Nimi button at the window edge to choose a decision model. To test a second device, leave the desktop app open, allow access in Home and run `pnpm dev:web` or `pnpm dev:mobile --realm local` from another terminal. Connected clients can check whether a key exists. Only the desktop app can change it.

Run `pnpm test` and `pnpm typecheck` for the pipeline, renderer and host. Use `pnpm build` for the renderer, `pnpm build:electron` for the host and `pnpm build:web:release` for the web bundle. Restart the host after changes to the search pipeline under `host/` or `src/lib/`.

## Search and cancellation

The Electron host runs searches and seals the Search1API key with the operating system's encryption service. If that service is unavailable, the app refuses to save the key. The browser and Android app use the same PC workspace. Reconnecting preserves the current query without submitting it again. Changing accounts discards the previous view.

Relevance comes from the `text.decide` model selected in Nimi. Failed decisions remain visible. Stopping a search leaves already returned results on screen.

### Host contract

`createSearchHost({ decide, keyStore, cache?, now? })` has no Electron or Nimi imports. `decide` calls `services.ai.scenario.execute(spec, options)` and returns its `{ output: { type, answers }, traceId }` flattened to `{ type, answers, traceId }`, passing errors through; `reasonCode`, else `code`, else `name` is shown with each failure, and `OPERATION_ABORTED` and `OPERATION_TIMEOUT` count as cancelled and timed out. `keyStore` is the host's private `{ get(), set(key) }` storage. The shell adapter registers the handlers under the names in `src/lib/search-protocol.ts` and forwards task events to the page:

| Command | Payload | Result |
| --- | --- | --- |
| `ask` | `{ taskId, q, w?, s? }` | Resolves when the task has ended; its events stream on `search-event`. |
| `cancel` | `{ taskId }` | `{ canceled }` ends the task with `stopped`. |
| `searchSettingsStatus` | none | `{ search1apiConfigured }` |
| `setSearch1ApiKey` | `{ apiKey }` | `{ search1apiConfigured }` |

Events carry a `taskId` and include `intent`, `found` and `lane` events, then exactly one of `done`, `error` or `stopped`. The host's `cancelAll()` stops every task when the page's session goes away.

## Project layout

| Path | Responsibility |
| --- | --- |
| `src-electron/main.ts`, `preload.cts` | Electron Host: Nimi Host profile, Kit App bridge, window and link handling |
| `src-electron/search-commands.ts` | The App commands registered with Kit, payload validation, task events to the page |
| `src-electron/nimi-decide.ts`, `search1api-key-store.ts` | `text.decide` through the Host's SDK client; the OS-sealed Search1API key in Nimi storage |
| `host/search-host.ts` | Host command handlers: search tasks, cancellation, budget, Search1API key custody |
| `src/lib/decide.ts` | Typed decisions through the injected `text.decide` function |
| `src/lib/pipeline.ts` | Concurrent search and relevance judgments as an event stream, within the budgets |
| `src/lib/search1api.ts` | Search provider client and engine deadlines |
| `src/lib/cache.ts` | Per-engine response cache |
| `src/lib/sources.ts` | Sources, engine mappings and time windows |
| `src/lib/candidates.ts` | Search-query candidates |
| `src/lib/rank.ts`, `merge.ts` | Ordering, grouping and URL deduplication |
| `src/lib/search-protocol.ts`, `host-transport.ts`, `shell-transport.ts` | Commands, task events and the page's transport to the host over the Kit bridge |
| `src/lib/ask-session.ts`, `use-ask.ts` | One search task at a time on the page, isolated by task id |
| `src/app.tsx`, `src/main.tsx` | Mounting the page with the App Shell transport and workspace-scoped search history |
| `nimi.app.yaml`, `.nimi/config/build-profile.yaml` | Nimi App declaration and the `electron-pnpm` build profile |
| `scripts/` | Host bundling and production packaging |
| `test/` | Provider-independent regression tests |

See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidelines and [SECURITY.md](SECURITY.md) for vulnerability reporting.

## Data and limitations

- Engine searches go from the desktop host to Search1API with the app's key; Search1API queries the selected engines.
- Decisions go to Nimi's `text.decide`: the request, and for relevance each result's source, title and snippet. Whether a local model or a cloud service answers is decided and configured in Nimi. Nimi keeps its own record of each decision, including that input, for a limited time under its job retention rules.
- The host keeps engine responses (query-derived keys and snippets) in memory for their time-to-live, up to 500 entries, until the app exits. The app does not record search text, inferred queries or result clicks.
- The only stored App data is the OS-sealed Search1API key in the App's Nimi storage, plus the colour-scheme choice in the page's local storage. A key sealed on one system or user account cannot be opened on another; enter it again there.
- The page loads a font from Google Fonts. Result links lead to third-party sites.
- Relevance percentages are model judgments, not verified accuracy. Search snippets may be incorrect, incomplete or stale. Date filtering and Newest sorting prefer Search1API's `published_date`, falling back to snippet dates when unavailable. Day-only dates are displayed as calendar dates and filtered with allowance for the unknown time of day; unknown dates can remain. Selecting and ranking existing results does not verify their claims.

## Support

If the App does not start or cannot reach Nimi, restart it from Nimi Home. A failed search or judgment shows its reason and code on the search page, and the search settings say why a key could not be saved. Report problems through [Nimi Issues](https://github.com/nimiplatform/jev-search/issues) with the App version, the Nimi Home version and that code; leave out API keys and any search text you do not want to share. Follow [SECURITY.md](SECURITY.md) for vulnerabilities.

## License and attribution

Application code is [MIT licensed](LICENSE). TypeSafe and Jev names and brand assets belong to their respective owners and are not included in this project's MIT license.

The favicon and Apple Touch Icon come from the icon links on [typesafe.ai](https://typesafe.ai/): [favicon](https://framerusercontent.com/images/aNFzSFxM4fjICmnibw7npfZjcQ.png) and [Apple Touch Icon](https://framerusercontent.com/images/kcuF2BEp5XaVfkmFB634IPRKQH0.png). The larger icons in `public/` are resized from the Apple Touch Icon. Most source icons use [Simple Icons](https://simpleicons.org). Google uses the four-colour G; Yandex uses the official 2021 mark (white Я in a red circle). Interface icons use [Lucide](https://lucide.dev). For your own branding, replace the icons in `public/` and update `src/components/wordmark.tsx` and the page metadata in `index.html`.
