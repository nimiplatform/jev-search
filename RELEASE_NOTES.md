# Release notes

## 0.1.5

- Search terms stay out of browser URLs and page titles. Back and Forward still work while you search. After a reload, sign-out or account switch, they can no longer reopen or rerun earlier searches.

## 0.1.4

- Search checks the current session when you return. An expired session can no longer authorize new searches.

## 0.1.3

- Syncs upstream Jev Search through `fbaf036`: selects per-engine literal query spans through Nimi `text.decide`, queries Hacker News, Reddit and GitHub directly through their dedicated engines without Google site lanes, and updates Search1API links to `s1.dev`.
- Uses Nimi Center to choose the decision model. Search settings keep the Search1API key on your PC and preserve the query when a key needs attention.
- Gives retrieval and ranking time to finish after a slow decision model start, without sending the same query twice.
- Uses the published Nimi SDK, App Shell and Kit 0.26.0, App Tools 0.17.0 and Electron 45.7.0.
- Adds PC Integration provider support (`search.query`, `search.status`) while keeping the encrypted Search1API key on the PC, and prepares the static hosted Web candidate (`public_slug: jev-search`).
- Adds bilingual (`en` / `zh`) storefront metadata, user introductions (`NIMI_APP.md` and `NIMI_APP.zh.md`), highlights, and static UI screenshots for Nimi Home and the App catalog.

## 0.1.2

- Fixes the search-header icon in installed Windows packages by resolving it beside the packaged page instead of at the filesystem root. Search behavior and saved credentials are unchanged.

## 0.1.1

- Uses published Nimi SDK/Kit 0.21.0 and App Tools 0.13.1 with Electron 44 on Windows x86-64.
- New searches and settings operations prepare the protected session; cancellation during preparation does not start a search or replay an earlier operation.
- An explicit time window no longer triggers an extra speculative Google search that could not be reused.
- If the speculative Google search fails, the Google result shows that failure instead of paying for the same
  search again past its 15-second limit.

## 0.1.0

Initial Nimi desktop adaptation of Jev Search, adapted from the upstream web app ([superagents-lab/jev-search](https://github.com/superagents-lab/jev-search), upstream `main` at `67027d0`). This earlier local candidate was not publicly released.

- Runs as a Nimi App on Windows x86-64, in an Electron Host supervised by Nimi Desktop.
- Reading the request and judging each result's relevance use Nimi `text.decide`. Which model answers, and whether it runs locally or in the cloud, is configured in Nimi.
- Web search goes through Search1API with your own key, entered once in the search settings. The key is sealed with the operating system's encryption and kept in the App's Nimi storage; the page only learns whether a key is configured.
- Stop, Search again, per-source failure notices and unjudged results with their reasons stay visible; nothing is filled in by guessing.
- Result and footer links open in your default browser.
