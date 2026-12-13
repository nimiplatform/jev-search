# Jev Search

Ask a question, then compare links from sources such as Reddit, GitHub, Hacker News and arXiv. Jev Search chooses where to look and ranks matching pages. Open a result to read the original.

## First search

1. On your PC, open **Search settings** (the key icon) and save a Search1API key from [s1.dev](https://s1.dev). Search1API receives your search terms and may charge for requests.
   If you already entered a question, choose **Open search settings** beside it. Saving the key does not send your question. Choose **Search again** to run it.
2. Use the **Nimi** button at the edge of the window to choose a decision model. A cloud model receives your question and the titles, sources and snippets it evaluates.
3. Try “Rust async runtimes on Hacker News this month”. Change the sources or time range, or sort by **Newest**. Expand the search details to see the terms sent to each source.

**Stop** keeps results already received. A source error is shown separately from an empty result. If a local model is still starting, wait for it to finish and choose **Search again**.

Your PC encrypts the key. A connected browser or phone can check whether a key is saved and start searches after you allow access in Home. Keep the desktop app open. Only the PC can change the key. Search history clears when you reload or switch accounts.

For help, share the error code and the filters you used with [Jev Search support](https://github.com/nimiplatform/jev-search/issues). Keep your key private.
