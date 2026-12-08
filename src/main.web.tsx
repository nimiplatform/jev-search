import { mountJevSearch } from './app';
import { createRemoteSearchTransport } from './lib/remote-search-transport';

const dispose = mountJevSearch(createRemoteSearchTransport, true);
if (import.meta.hot) import.meta.hot.dispose(dispose);
