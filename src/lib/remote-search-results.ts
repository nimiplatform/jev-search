import type { RawResult } from './search1api';
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
export function searchResultInvalid(): never {
  throw Object.assign(new Error('The PC returned an invalid search result.'), { reasonCode: 'SEARCH_RESULT_INVALID' });
}
export function readRemoteSearchResults(json: string): RawResult[] {
  const value: unknown = JSON.parse(json);
  if (!record(value) || !Array.isArray(value.results) || value.results.length > 128) return searchResultInvalid();
  return value.results.map(row => {
    if (!record(row) || !['title', 'link', 'snippet'].every(key => typeof row[key] === 'string' && row[key].length <= 65536)
      || (row.published_date !== undefined && row.published_date !== null && (typeof row.published_date !== 'string' || row.published_date.length > 256))) return searchResultInvalid();
    let link: URL;
    try { link = new URL(row.link as string); } catch { return searchResultInvalid(); }
    if (!['http:', 'https:'].includes(link.protocol) || link.username || link.password) return searchResultInvalid();
    return { title: row.title as string, link: row.link as string, snippet: row.snippet as string,
      ...(row.published_date === undefined ? {} : { published_date: row.published_date as string | null }) };
  });
}
export function readRemoteSearchStatus(json: string) {
  const value: unknown = JSON.parse(json);
  if (!record(value) || typeof value.search1apiConfigured !== 'boolean') return searchResultInvalid();
  return { search1apiConfigured: value.search1apiConfigured };
}
