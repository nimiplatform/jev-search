## Upstream security update · 2026-12-03

The Nimi branch incorporates [superagents-lab/jev-search `6873a03623`](https://github.com/superagents-lab/jev-search/commit/6873a03623cfee331ac3dbc7c6535ea94bc8b0d3). The upstream public Cloudflare Worker requires Turnstile verification and enforces per-address request limits. That Worker remains a separate deployment. Jev Search’s desktop and static Web builds expose no public search API. Desktop keeps the Search1API key in protected App storage. The Web client signs in through Nimi and calls the explicitly permitted PC search provider. Both use Nimi for AI judgments.

The Web development entry is `pnpm exec nimi-app dev --platform web`. Keep the desktop Jev Search provider open for its two permitted operations. In the Web app, sign in to Nimi and open AI settings to choose the decision model. A suspended connection keeps the current question editable. The browser returns to a fresh search when a new document or login starts. Search results stay in the current view.

On 2026-12-03, the browser and desktop both selected arXiv and the past 24 hours for “New papers on speculative decoding.” The desktop search service declined the query for insufficient credit. Web received the Runtime's public provider failure. Use the PC app for the account-specific diagnosis. Search1API previously returned HTTP 402 with zero credits available. This batch will make no further credit checks or search retries, so real result links, relevance ranking and storefront acceptance remain unverified.

## Upstream sync, public Nimi pre-release upgrade and hosted Web candidate — 2026-11-20

- **Upstream sync.** Three-way merged `superagents-lab/jev-search` `main` through `fbaf03674a535a7c3eeb4da5552f9564603c4e71` (from previous baseline `67027d0185a9b22eb2a178f0eb15250d12ddabe6`, preserving upstream ancestry). Adopted per-engine literal span selection (`src/lib/spans.ts`, routed through Nimi `text.decide` within the 30 s budget), dropped Google site-restricted lanes and `includeSites`/`excludeSites` across `sources.ts`, `search1api.ts`, `cache.ts` (`v3`) and the PC Integration `search.query` schema, updated website links from `www.search1api.com` to `s1.dev`, updated the filter reset label to `let model decide`, and surfaced per-source queries in `Working`. Retained fork-owned Nimi `text.decide`, OS-sealed Search1API key custody, PC Integration provider, hash-routed Electron/Web/Android carriers, and excluded upstream Cloudflare Worker, Clairic, direct multi-provider selector and SSR changelog/stars routes.
- **Public Nimi packages.** Removed local `.tgz` overrides in `pnpm-workspace.yaml` and locked published npm packages: `@nimiplatform/app-tools` `0.16.0-rc.10`, `@nimiplatform/sdk` `0.24.0-rc.10`, `@nimiplatform/kit` `0.24.0-rc.16` (with `@nimiplatform/kit-protected-local-win32-x64` `0.24.0-rc.16`), `electron` `45.4.1`, and `vite` `8.3.8`. Ran `nimi-app sync`, generating `.github/workflows/nimi-web-release.yml`.
- **Hosted Web & Windows candidates (0.1.3).** Added `public_slug: jev-search`, `build:web:release`, and `release: mode === 'web-release'` in `vite.web.config.ts`. Frozen install, `nimi-app check`, `nimi-app check --production`, `pnpm run typecheck`, `pnpm test` (24 files / 240 tests), `pnpm run build`, `pnpm run build:electron`, `nimi-app build --target windows-x86_64 --production`, `nimi-app pack --target windows-x86_64 --production` (`dist/nimi-app/io.github.nimiplatform.jev-search-0.1.3-windows-x86_64.nimiapp`), and `build:web:release` (`.nimi/local/web-candidates/nimi-web-0.1.3.zip`) all passed. Plain static HTTP readback (no dev proxy) verified HTTP 200 on `/`, `/nimi-web-bundle.json`, `/favicon.png`, and `/_releases/0.1.3/assets/*`, with embedded `https://jev-search.nimi.xyz` and `io.github.nimiplatform.jev-search.web`.
- **PC prerequisite for ordinary users.** Published Windows Catalog `0.1.2` declares only `runtime.consume` (no `integration.provide`). Ordinary users require PC `0.1.3` (declaring `runtime.consume`, `integration.provide`, `integration.consume` with the updated `search.query` contract) to be released and admitted before opening hosted Web `https://jev-search.nimi.xyz`. Note: `app-tools@0.16.0-rc.10` writes the manifest's `app_access` (including `integration.provide`) into `nimi-web-bundle.json`, while Runtime's remote carrier (`remote_transport.go`) admits only remote consumer RPCs.
- **Runtime acceptance and NOT-VERIFIED items.** Against the active source Nimi Desktop (`official` Realm), `Laya typed decisions (English)` (`asset-decision-laya-typed-decisions` F16) was enabled in Nimi Home (`AI 能力 → 决策判断`) and applied in Jev Search (`AI settings → Configured`). Desktop-supervised Electron 45.4.1 (`dev-project-Z_8usdsDqOLtW6Nz3dZusizv`, host generation 1) verified:
  - Cold-start intent call hit the unchanged 30 s budget (`BUDGET_EXCEEDED`), and explicit `Search again` completed in **0.5 s** on warm Laya.
  - Multi-platform explicit-filter search (`w=30d&s=github,reddit` on `"On GitHub find FastAPI JWT authentication examples; on Reddit find FastAPI production performance"`) completed `inferIntent` + per-engine `selectSpans` in **0.7 s**, selecting distinct literal spans (`Looking for “find FastAPI production” · past month` and `Reddit for “production performance”`), running only dedicated `github` and `reddit` lanes (no Google site lanes), and rendering `let model decide` (clicking it re-ran auto-routing to `GitHub` in **0.6 s**).
  - After the user saved a real Search1API key through the supervised PC Search settings (`A key is configured.`, input cleared, never echoed), a real `w=30d&s=hackernews,github` search hit `api.search1api.com` (`/news` for Hacker News and `/search` for GitHub, 1 dedicated lane each, 3.7 s total) and surfaced the exact upstream service error **HTTP 402 `Payment Required`** (`{"error":"Payment Required","message":"Insufficient credits. Required: 1, Available: 0. Top up from $5 at https://s1.dev/pricing..."}`) per source without presenting failed engines as zero results or leaking the key.
  - Nimi Home (`集成 → Jev Search on this PC`) showed the live provider **可用** (`iap_1a10791ea848e290b7626154cc9d74ae`, `io.github.nimiplatform.jev-search.search`) with updated skill description and only the two read-only operations (`Query a search engine` / `search.query` and `Check search connection` / `search.status`), with no remote key-writing operation.
  - Because the Search1API account has `0` available credits (`HTTP 402 Payment Required`, requiring new paid top-up) and hosted `https://jev-search.nimi.xyz` is not yet admitted/deployed in the public Registry (while `https://127.0.0.1:4480` belongs to `--realm local`), live non-empty Search1API result ranking/sorting/link-opening, live empty-result (`0`) response from Search1API, and live browser-to-PC Integration execution on 0.1.3 remain **NOT-VERIFIED**. macOS and Android builds were not rerun in this pass (**NOT-VERIFIED**).

## Android coordination package update — 2026-11-15

Only Kit's explicit override moves from **0.24.0-rc.1** to **0.24.0-rc.4**;
the declaration remains `^0.24.0-rc.1`. The complete frozen
`integration-20261114-android-http-rc.4` cohort is retained in this App's own
`.nimi/local/packages/` directory without replacing the old archives. SDK
**0.24.0-rc.2**, App Tools **0.16.0-rc.2** and Windows native **0.24.0-rc.1**
still resolve to their original RC.2 archive paths and bytes. App code, the
Integration contract, source revision/identity, Search1API credential custody,
model choice and registrations are unchanged. The installed Android plugin now
uses `CoordinationHttpClient`; automatic HTTP retry remains disabled.

Offline installation, frozen-lockfile installation, App Tools check,
renderer/Host types, Web/mobile builds, Capacitor sync and offline Android
assembly passed. The existing 232 tests and earlier real searches are reused;
neither the whole business suite nor AI/search calls were repeated for this
Kit-only Android transport update. The existing Electron **44.7.0** selection
remains unchanged; installation still reports Kit's Electron 45 peer warning.

New candidate:
`.nimi/local/android-candidates/jev-search-0.1.2-integration-kit-rc4-20261115-083310-debug.apk`
(**13,217,465 bytes**, SHA-256
`1e3beafa2c66e0e5fee1ac45a994b2bdd0f504caea650fa957ce4954a6a413eb`).
Its verified signer remains
`756e56a08527a94e830921233bc80f31121fd0fe57dccef1535e27e9eb0a6585`.
All earlier candidates remain intact. The original registration created at
**2026-09-24T15:45:01.042Z** was identified from the prior acceptance/registration
logs, then refreshed from the current list and resumed normally. All three
historical registrations were retained. The supervised Native Host (observed
PID **152640**, renderer **1531**, CDP **60886**) showed **A key is configured.**
through its original Search settings, without exposing or changing the key.

The new APK was installed over the original Android package without clearing
data, opened from the system icon, and completed official Halliday Continue
through the existing admitted source and standing query/status permission.
Opening Search settings made a real `search.status` read: **Checking…** became
**A key is configured.** After at least **69 seconds** of natural foreground
idle, formal Disconnect showed the actual disconnected state. The account
popover was closed before using the visible Connect PC control; the first
actual connection succeeded. Reopening Search settings issued a fresh read,
again moving from Checking to configured. Screenshots:
`.nimi/local/ui-audit/2026-11-15-kit-rc4/01-live-configured-status.png` and
`02-first-idle-connect-fresh-status.png`.

No AI, engine search, credential update, source/permission change or replacement
registration was used. Search results are identity-lived UI state, not durable
history across a new process: the older 16-result evidence was retained, not
recreated or injected as live results. This bounded Native/Android readiness and
idle-connection pass does not retrospectively diagnose the earlier transient
network error or establish another physical device/network or public release.

## Local Web / Android iteration — 2026-11-13

The fixed RC.2 combination is SDK `0.24.0-rc.2`, App Tools `0.16.0-rc.2`, with unchanged Kit/Windows source-native `0.24.0-rc.1` bytes. Complete archives are in `.nimi/local/packages/integration-20261113-rc.2`; older candidates remain untouched. Declarations, overrides and lockfile agree. SDK 730 tests, App 232 tests, typecheck, App Tools check and Web/Android builds pass. The same-package reference was installed/initialized/checked/built earlier; it was not given another source or counted as product acceptance.

The PC App keeps the existing encrypted Search1API key and exposes only bounded `search.query` and key-presence `search.status` operations. Engine/site combinations come from Jev's own source list; no arbitrary HTTP forwarding or remote key setter is exposed. Web and Android reuse the original search/filter/ranking pipeline, with each AI judgment going directly to the same PC Runtime through the standard `text.decide` client. The initial whole-pipeline provider design was removed because the current Integration provider does not admit cancellable nested Nimi execution. Provider lifetime remains the protected PC Host; UI search state remains within its current account context, and technical reconnect does not start another search.

Two actual shared defects were found and fixed: RC.1 SDK rejected protobuf message prototypes in Integration responses; RC.2 now maps those typed values to the existing strict plain DTO boundary. Runtime's consumer/provider completion fence also required native consumer proof, incorrectly canceling remote results; the source Runtime now pins the actual remote peer plus native provider under the same Account and registration fences. Tests cover peer/provider/account/source/declaration invalidation. This Go fix was loaded with a normal source/local restart and is not included in the earlier frozen installed rc.12 snapshot.

Actual Web results: Halliday login, source confirmation and direct My PC connection passed. Before standing permission, the App displayed the Home Integrations prerequisite. Home grants the Web consumer only the query/status operations; the real key-presence result succeeds. The existing Laya English model was already configured. The first intent request hit the unchanged 30-second budget; an explicit same-input/same-model retry returned 16 actual GitHub results with relevance judgments in 6.4 seconds. Disconnect/reconnect preserved the exact rendered results, with no running-search control or automatic resubmission. At 390×844, a long unbroken result title caused horizontal overflow and expanded account controls consumed too much space. Title wrapping and a compact account menu fixed these: final Web measurement was scrollWidth 380 within viewport 390, with a 61px header. That final real query took 5.1 seconds and retained 8 judged results while explicitly reporting failure of the Google/github.com lane; the provider's underlying failure cause was not observed, and the successful partial result is not presented as a complete two-lane result.

Local Registry sources retain their identities and are now revision 2: Web `io.github.nimiplatform.jev-search.web.dev` at `https://127.0.0.1:4480/`; Android `io.github.nimiplatform.jev-search.android.dev`, package `ai.nimi.apps.jevsearch.dev`, callback `ai.nimi.apps.jevsearch.dev:/oauth/callback`. Both declare runtime.consume + integration.consume and text.decide. No public Registry or product Release was changed. Android uses JDK21, min API31, compile API37, target API36 and the existing debug certificate.

Actual Android acceptance on emulator-5554/API36 completed system-browser Halliday login/callback, the exact Home source confirmation, independent query/status permission and real key-presence reading. Before its own grant, Android could not reuse the Web permission. The existing Laya model was already configured; the first Android search returned 16 actual results in 11.2 seconds. Newest/Best match sorting works. The 412px WebView has scrollWidth 412 and an approximately 61px account header; long result titles wrap. Moving to Android Settings and returning automatically reconnected with identical result text and completion time. The first immediate manual reconnect reported “Realm connection failed”; results stayed intact, and an explicit normal retry succeeded without rerunning the search. The lower-level network cause remains unconfirmed. The final screenshot is `.nimi/local/ui-audit/2026-11-13-web-android/android-rc2-search-recovered.png`. Rotation, process-death recovery and another physical device/network are **NOT-VERIFIED**; these local paths are not public Android distribution or App Links acceptance.

Use `pnpm dev:web -- --realm local` and `pnpm dev:mobile -- --realm local`; direct Web/mobile build commands require `NIMI_DEV_REALM=local`. Native `pnpm dev -- --resume <current-selector>` uses the active Home, with no --host option. Keep the same selected native registration; never replace a rejected registration with a new one. Each carrier has a distinct Vite cache, avoiding the observed missing remote module when native and Web dev servers shared a cache. Generated references/build outputs are excluded from renderer watching.

## Earlier dependency baseline

The earlier public-registry baseline was SDK 0.22.2, Kit/native 0.22.1, App Tools 0.14.0 and Nimi Coding 0.7.0. Its results below retain that original scope. Home uses the App-owned root `NIMI_APP.md`; this README remains developer documentation.

Upgrade verification: public-registry installation, frozen-lockfile installation, App Tools checks and the applicable type/Host build checks passed. Desktop-supervised macOS development opened the search workspace. New model-output journeys and packaged installation were not rerun; earlier evidence below retains its stated versions and scope.

[App introduction and usage](NIMI_APP.md)

# Jev Search

[![Jev Search homepage](public/og-home.png)](https://jev.s1.dev)

Search the web in plain language. Jev Search chooses sources, time ranges and search terms, then ranks the results returned through [Search1API](https://s1.dev). You get links and snippets, with visible relevance judgments and editable filters. No generated answers.

This fork adapts the upstream web app ([superagents-lab/jev-search](https://github.com/superagents-lab/jev-search), hosted at [jev.s1.dev](https://jev.s1.dev)) to run as a Nimi desktop and hosted Web App. The adaptation merges upstream `main` through `fbaf036` (per-engine query spans, dedicated platform engines without Google site lanes, and updated `s1.dev` links); Cloudflare Worker, SSR changelog/stars, Clairic and direct multi-provider selector paths remain replaced by Nimi `text.decide` and Nimi AI settings. Jev Search is built by Search1API; it is an independent project, not an official TypeSafe product.

## Nimi desktop adaptation

- **Runtime.** A client-only Vite single-page app with TanStack Router (file routes, the same routes and search parameters, kept in the URL hash) replaces TanStack Start on a Cloudflare Worker. It runs in an Electron Host (`src-electron/`) that Nimi Desktop supervises; the search pipeline runs in that Host (Node) through `host/search-host.ts`. There is no server route, SSR, KV, rate limiter, Wrangler configuration, service worker, web manifest or analytics beacon.
- **AI judgments use Nimi.** Reading the request (time window, sources, search terms) and judging each result's relevance go through one injected function that calls Nimi's `text.decide` capability. Which model answers, and whether it runs locally or in the cloud, is decided and configured in Nimi; the app never knows or branches on backend, provider or model. The TypeSafe, Vercel and Cloudflare provider chain, its environment variables and its fallbacks are gone.
- **Search1API stays app-owned.** Its key is entered once in the app's settings (the key button at the top right) and handed to the host. The host seals it with the operating system's encryption (Electron `safeStorage`) and keeps only that ciphertext, base64 encoded, in the App's Nimi-mediated storage (`settings/search1api.json`); without OS encryption the key is refused rather than stored in the clear. The page only learns whether a key is configured; the key is never sent back, logged or put into results. Without a key every source reports "Search1API key is not configured".
- **Failures stay visible.** Each result is judged in its own decision. A judgment that fails, times out or is cancelled leaves that result unjudged with its reason and code, never 0%; unjudged results follow the judged on-topic ones and are not folded away as off topic. A failed engine shows a per-source notice while the results of the other engines stay. If the request itself cannot be interpreted, the search stops with the reason instead of guessing.
- **Stop and Search again.** Stop cancels a running search, keeps what has arrived and marks the search as stopped. Search again starts a new search with the same filters. Changing the request or a filter cancels the previous search, and its late events are ignored. A search whose page is closed, crashes or reloads is cancelled in the host.
- **Links leave the App.** Result and footer links open in the default browser; the App window never navigates away from its own page.

### Host contract

`createSearchHost({ decide, keyStore, cache?, now? })` has no Electron or Nimi imports. `decide` calls `services.ai.scenario.execute(spec, options)` and returns its `{ output: { type, answers }, traceId }` flattened to `{ type, answers, traceId }`, passing errors through; `reasonCode`, else `code`, else `name` is shown with each failure, and `OPERATION_ABORTED` and `OPERATION_TIMEOUT` count as cancelled and timed out. `keyStore` is the host's private `{ get(), set(key) }` storage. The shell adapter registers the handlers under the names in `src/lib/search-protocol.ts` and forwards task events to the page:

| Command | Payload | Result |
| --- | --- | --- |
| `ask` | `{ taskId, q, w?, s? }` | Resolves when the task has ended; its events stream on `search-event`. |
| `cancel` | `{ taskId }` | `{ canceled }`; the task ends with `stopped` at once. |
| `searchSettingsStatus` | none | `{ search1apiConfigured }` |
| `setSearch1ApiKey` | `{ apiKey }` | `{ search1apiConfigured }` |

Every event carries its `taskId`: `intent`, `found` and `lane` events, then exactly one of `done`, `error` or `stopped`. The host's `cancelAll()` stops every task when the page's session goes away.

The Electron Host (`src-electron/main.ts`) follows the Nimi App Tools reference Host: it binds Electron to the Nimi Host profile first, then loads Kit and registers `registerNimiElectronAppBridge` with these four commands as `appCommandHandlers` (`src-electron/search-commands.ts`, exact payload fields only) and `onSessionInvalidated` calling `cancelAll()`. `decide` is `services.ai.scenario.execute` (`src-electron/nimi-decide.ts`) and `keyStore` is the sealed store in `src-electron/search1api-key-store.ts`. Host refusals reach the page with a reason code: `SEARCH_COMMAND_PAYLOAD_INVALID`, `SEARCH_COMMAND_REJECTED`, `SEARCH1API_KEY_ENCRYPTION_UNAVAILABLE` or `SEARCH1API_KEY_UNREADABLE`.

The page is mounted with `mountJevSearch(session, createTransport)` from `src/app.tsx`. Desktop, Web and Android use their standard Kit session factories and the same identity-scoped search workspace. Desktop commands use Kit `invoke`/`listenShell`; Web and Android consume the three App-owned Integration operations. The hash router and transport survive technical reconnects, while an account change discards the old view. This separation prevents reconnects or a new login from automatically resubmitting a query.

## How it works

1. **Understand.** One typed decision reads your request: how recent the results should be, whether it wants each source, and fallback search terms. A second span-selection decision picks a literal substring of your words per engine group (filtering out engine scope names like "on GitHub"). You can override the source and time chips.
2. **Search.** Google, DuckDuckGo and Yandex search the open web. Hacker News (via the news endpoint), Reddit, GitHub, X, arXiv, YouTube, Wikipedia, IMDb and WeChat each search their own dedicated engine without Google site-restricted lanes. Calls run concurrently; one failed engine does not discard another engine's results.
3. **Rank.** Each result is judged for relevance in its own decision, four at a time per engine. Results are merged by URL, ordered by relevance, engine agreement and original rank, and shown as each engine finishes. Lower-scoring results are grouped separately. A failed source shows a warning rather than a zero-result count.

Try “Rust async runtimes on Hacker News this month”, “What do Reddit users think of the Framework laptop?”, or “New papers on speculative decoding”. These are plain-language requests, not hardcoded filters; the last one names no source or time and lets the app choose.

Each engine has a 15-second deadline, and the whole search, from reading the request to the last judgment, fits in a 30-second budget: every decision gets the time left in that budget as its timeout. Successful, non-empty engine responses are cached in the host's memory for 10 minutes to 6 hours, depending on the time window.

The optional `s` source list is capped at the number of supported sources (currently 12 entries before filtering); longer lists are rejected before any search. Repeated valid sources are merged, preserving their first occurrence, so repeating a source cannot multiply search or ranking calls. Selecting all supported sources remains allowed.

## Development

Requires Node.js 24.22.3+ and pnpm 10.34.7, with Electron 44. The current complete local package combination and its verification limits are recorded at the top of this document. `pnpm-lock.yaml` pins those archives; public-registry release verification is a later step.

```bash
pnpm install --frozen-lockfile   # also installs the Electron binary (install-electron --no)
pnpm dev                         # Nimi Desktop supervises the Electron Host; needs a running Desktop
pnpm test
pnpm typecheck                   # renderer and Host
pnpm build                       # renderer bundle in dist/, then a full type check
pnpm build:electron              # Host bundle: dist-electron/main.js and preload.cjs
pnpm check                       # Nimi App lifecycle checks (nimi-app check)
pnpm app:build -- --target windows-x86_64   # production package in dist-electron-package/
```

`pnpm dev` asks Nimi Desktop to build the Host with `pnpm build:electron`, start the renderer with `pnpm dev:renderer` (Vite on `http://127.0.0.1:1531`, declared in `nimi.app.yaml`) and launch the Host. Desktop rebuilds and restarts the Host when files under `src-electron/` change; the Host also bundles `host/` and the pipeline in `src/lib/`, so restart `pnpm dev` after editing those. Starting Electron or the renderer yourself does not give the page Nimi access. `pnpm build:electron:production` rebuilds everything with the production marker (which rejects development renderer URLs) and packages `jev-search-shell.exe` with `@electron/packager`.

Tests replace Search1API, the decision function, Nimi storage, OS encryption and the Kit bridge with fakes and make no network calls. `src/routeTree.gen.ts` is generated by the router plugin during `pnpm dev:renderer` and `pnpm build`, and by `pnpm generate-routes`; it is not committed.

### Current Windows delivery preparation (2026-10-15)

The previously uncommitted dependency/session work is preserved in `50dcd58`.
The current registry combination is SDK/Kit/native 0.21.0 and App Tools 0.13.1;
219 tests, renderer/Host type checks, frozen installation and production
preflight pass. This is an adopted App, so app-tools preserves its existing
product router and Host rather than treating it as a fresh managed scaffold.

The existing Desktop-supervised development registration retained its saved
Search1API key. A real `Rust async runtimes Tokio async-std` search initially
exceeded the unchanged 30-second budget while reading the request. After the
local Laya resource was ready, one explicit retry completed in 2.2 seconds:
Google, DuckDuckGo and Yandex returned 24 results, of which the model judged 16
relevant. The chosen past-24-hours filter and judgments are actual model output,
not independently validated relevance or intent quality. No model substitution,
budget extension or automatic retry was added. The development App then closed
normally. Current-package installation, publication and Catalog admission are
not established by these development checks.

The Windows production build and pack pass. On the installed Nimi 0.2.5-rc.2
local candidate, Home read the package and displayed its identity, MIT license,
capability and safety declaration. Installation was refused because the data
root already contains a `user_imported` 0.1.1 record, while this Home inventory
does not expose that old installation's update entry. The old package and data
were left untouched. This local-import path is not accepted; the separate
verified Catalog source subsequently passed as recorded below.
The Nimi candidate was needed because updated Realm character fields were
rejected by the older installed 0.2.5-rc.1 Runtime; 0.2.5-rc.2 starts successfully
and shows the existing account with Runtime running. It is not a public Nimi release.

[0.1.1](https://github.com/nimiplatform/jev-search/releases/tag/v0.1.1) was published
by the protected tag workflow. Registry preparation verified the exact source
license, release digest and build provenance; [PR 107](https://github.com/nimiplatform/nimi-app-registry/pull/107)
passed candidate/finalization checks and merged after explicit human approval
for Windows x86_64 / stable with the recorded limits. Home downloaded and
installed the actual Catalog package and launched its managed executable. The
user saved the Search1API key through the installed settings UI. A new search
for the same Rust topic returned 23 results from Google, DuckDuckGo and Yandex;
the model marked 18 relevant and the UI reported 19.5 seconds. The App closed
normally. This is a real installed search, not reuse of the development result.

That installed journey exposed a broken search-header icon: the JSX image used
`/favicon.png`, which resolves outside the packaged page under `file://`.
Patch 0.1.2 changes only that image URL to a page-relative path. The immutable
0.1.1 release remains intact. The protected tag workflow has published 0.1.2;
[Registry PR 108](https://github.com/nimiplatform/nimi-app-registry/pull/108)
passed candidate and finalization checks and merged after explicit human approval
for Windows x86_64 / stable. Home downloaded and updated the verified Catalog
installation from 0.1.1 to 0.1.2 while retaining App data. The installed patch
launched normally and displayed the corrected header Logo. Without re-entering
the saved Search1API key, a real search for the same Rust topic returned 21
results, with 17 marked relevant by the model, in 5.6 seconds. Normal exit
completed. macOS and uninstall are NOT-VERIFIED; the earlier local-import
limitation and model-quality/cold-start limits remain unchanged.

The publisher declaration describes a general-audience search App showing
unmoderated web results. AI decisions are labeled in the footer; no generated
answers, analytics or public-content publishing are added. Search1API requires
the user's own account/key and receives search terms through the App Host.

### Historical dependency verification (2026-10-11)

SDK 0.21.0, Kit/native 0.18.1 and App Tools 0.11.4 are installed from npm. The 219 tests, type checks, renderer/Host builds, App Tools check and frozen-lockfile validation passed. The original development registration starts through Desktop-supervised Electron. A real Runtime restart exposed missing session preparation before search/settings commands; the renderer now checks the public technical session before each new explicit operation, preserving cancellation while preparation is pending. The settings read recovered in the same Host after the fix. After the user saved a Search1API key through settings, a real search for `Rust async runtimes Tokio async-std` selected Google, DuckDuckGo and Yandex, received 24 results, and displayed 21 as relevant with actual Nimi judgments in 7.6 seconds. These relevance scores are model judgments, not an independent quality rating. Installed/public-release paths have not been rerun for this combination.

### Historical verification (2026-09-24)

The local test suite (217 tests), type checks, renderer and Host builds, `nimi-app check`, managed-file sync check, and Windows x86-64 target build and production pack passed. Nimi Desktop supervised the development Electron Host and opened the page. In this environment, the settings status request and a search both returned `runtime-service-untrusted`; Desktop identifies that code as a Runtime service identity rejection. Saving a real Search1API key, receiving a Nimi decision and search results, and installing or launching the packed App remain **NOT-VERIFIED**. The local target build and pack do not establish a public Release or Registry admission.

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
| `src/app.tsx`, `src/main.tsx` | Mounting the page; the entry wires the Kit bridge transport and hash history |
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

If the App does not start or cannot reach Nimi, restart it from Nimi Desktop. A failed search or judgment shows its reason and code on the search page, and the search settings say why a key could not be saved. Report problems through this repository's issue tracker with the App version, the Nimi Desktop version and that code; leave out API keys and any search text you do not want to share. Follow [SECURITY.md](SECURITY.md) for vulnerabilities.

## License and attribution

Application code is [MIT licensed](LICENSE). TypeSafe and Jev names and brand assets belong to their respective owners and are not included in this project's MIT license.

The favicon and Apple Touch Icon come from the icon links on [typesafe.ai](https://typesafe.ai/): [favicon](https://framerusercontent.com/images/aNFzSFxM4fjICmnibw7npfZjcQ.png) and [Apple Touch Icon](https://framerusercontent.com/images/kcuF2BEp5XaVfkmFB634IPRKQH0.png). The larger icons in `public/` are resized from the Apple Touch Icon. Most source icons use [Simple Icons](https://simpleicons.org). Google uses the four-colour G; Yandex uses the official 2021 mark (white Я in a red circle). Interface icons use [Lucide](https://lucide.dev). For your own branding, replace the icons in `public/` and update `src/components/wordmark.tsx` and the page metadata in `index.html`.

**Local chrome teardown patch — 2026-10-26.** The explicit `pnpm-workspace.yaml` override selects the complete Kit 0.21.1 development archive at `.nimi/local/platform-icons/nimiplatform-kit-0.21.1-chrome.tgz`. It backports canonical fix `6b3ef1116` onto published Kit 0.21.0: window/WebContents destruction cleanup is idempotent and never reads a destroyed BrowserWindow getter. SDK 0.21, public chrome declarations and native carrier dependencies retain their existing versions. This archive is unpublished; clean development checkouts need the same complete archive, and production preflight still requires registry resolutions. App-specific business journeys and Windows interaction with this patch remain NOT-VERIFIED.
