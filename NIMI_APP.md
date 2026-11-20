# Jev Search

Search the web in plain language and get ranked links and snippets. Jev Search selects sources, per-engine search terms and time ranges, and shows relevance judgments instead of generating an answer.

## Start searching

Open Jev Search from Nimi Home on your PC. Use the key button in the App's settings to enter your own Search1API key (from https://s1.dev), and configure the Nimi text-decision capability used to interpret requests and rank results.

The Web and Android clients use the same Nimi account and require PC Jev Search **0.1.3** or later running alongside Nimi Home. On first use, confirm the exact source in Home, then allow its two Jev search operations (`search.query` and `search.status`) in Home → Integrations. Your Search1API key stays encrypted on the PC; Web and mobile clients can only check whether a key is configured. AI settings selects the Runtime resource that reads your question, picks per-engine terms and judges the results.

Enter a request such as “Rust async runtimes on Hacker News this month”. Review and adjust the source and time filters, then inspect the returned links. Hacker News, Reddit and GitHub search their own dedicated engines directly. A failed source is reported separately from a source with no results.

## Data and limits

Web searches use Search1API and require network access and your service account. AI judgments use your selected Nimi resource; Cloud judgments send the relevant query or result text to the chosen service. Search-service charges and AI charges depend on your configuration.

Results can be incomplete or incorrectly ranked. Open the original pages before relying on a snippet. For help, contact the App provider with the search filters and error; never include your API key.

The search pipeline has a 30-second budget. Stop keeps results already received; Search again starts a new search. Results stay in the current account view through a connection interruption and an ordinary mobile background/return. Reconnecting does not rerun the query. Reloading the page or starting a new login returns to the search form; Jev Search does not store durable search history.
