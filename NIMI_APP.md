# Jev Search

Search the web in plain language and get ranked links and snippets across 12 engines—without generated answers. Jev Search interprets your request, selects sources, time ranges, and per-engine search terms, deduplicates returned links, and scores each result for relevance using Nimi `text.decide`.

## What you can do

- **Plain-language multi-engine search**: Ask naturally (for example, “Rust async runtimes on Hacker News this month” or “New papers on speculative decoding”). Jev Search searches across Google, DuckDuckGo, Yandex, Hacker News, Reddit, GitHub, X, arXiv, Wikipedia, IMDb, WeChat, and YouTube concurrently.
- **Ranked links, not synthesized answers**: Each result shows its source, publication age, multi-engine agreement, snippet, and judged relevance percentage. Sort by **Best match** or **Newest**, and open original pages in your default browser.
- **Editable filters and transparent trace**: Override chosen sources or time windows at any time, click **let model decide** to return to automatic routing, expand the pipeline trace to inspect per-engine queries and timings, or use **Stop** and **Search again**.

## Start searching

1. Open **Jev Search** from **Nimi Home** on your Windows x64 PC.
2. Click **AI settings** in the top bar (or configure in Nimi Home) to select the Nimi `text.decide` model—local or cloud—used to interpret requests, choose per-engine search terms, and score results.
3. Click the key button (**Search settings**) in the top-right bar and save your own Search1API key from [s1.dev](https://s1.dev).
4. Enter a plain-language request or choose one of the homepage examples, adjust source or time chips as needed, and inspect the ranked links.

## PC host, AI model, and Integration boundary

- **Supported desktop target**: This native package runs on Windows x64 supervised by Nimi Home.
- **AI model choice**: Relevance judgments and query routing run on whichever local or cloud `text.decide` resource you configure in Nimi.
- **PC Integration provider**: Starting in **0.1.3**, PC Jev Search also exposes two read-only Nimi Integration operations (`search.query` and `search.status`) so compatible Nimi companion clients on the same account can search through your running PC App. On first use from a companion client, confirm its exact source in Nimi Home and allow those two operations in **Home → Integrations**. Your Search1API key stays encrypted on the PC and can never be read or edited remotely. Hosted Web and Android clients are not separately published in this native release.

## Data handling and limits

- **External search service**: Web searches go from the PC host to Search1API (`https://s1.dev`) using your own account and key. Network access is required, and Search1API usage charges depend on your Search1API plan.
- **AI judgment data**: Your query and each result's source, title, and snippet are sent to your selected Nimi `text.decide` resource. Choosing a cloud model sends that text to the selected provider under your Nimi configuration; local compute or cloud charges depend on your choice.
- **Local storage and custody**: Your Search1API key is sealed with OS encryption (`safeStorage`) inside Nimi-mediated private storage on your PC and is never returned to the page. Only your light/dark color-scheme choice is stored in page local storage. Engine responses are cached in host memory (up to 500 entries, 10 minutes to 6 hours) until the App exits. Jev Search does not keep durable search history.
- **Budgets and visible errors**: Each search has a 30-second total budget (15 seconds per engine). Cold-starting a local model may hit the budget; click **Search again** once warm. **Stop** keeps results already received. Failed engines are reported separately from sources with no results, and results whose relevance could not be judged stay visible with their reason code instead of being folded away as off-topic.
- **Verify original sources**: Relevance percentages are AI judgments, not verified accuracy. Open original pages before relying on snippets. Reloading the page or switching accounts returns to the search form.

## Help and support

If a search or judgment fails, check the source notices and error code displayed on the page. For issues or feedback, visit [github.com/nimiplatform/jev-search/issues](https://github.com/nimiplatform/jev-search/issues) with your App version, active filters, and error code—never include your Search1API key.
