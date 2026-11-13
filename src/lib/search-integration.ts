import { SOURCES } from './sources';
import type { SearchParams } from './search1api';

export const SEARCH_INTEGRATION_ID = 'io.github.nimiplatform.jev-search.search';
export const SEARCH_OPERATIONS = { query: 'search.query', status: 'search.status' } as const;
export const SEARCH_OPERATION_NAMES = Object.values(SEARCH_OPERATIONS);
const lanes = SOURCES.flatMap(source => source.lanes);
const object = (properties: Record<string, unknown>, required: string[] = []) => ({ type: 'object', additionalProperties: false, properties, required });
export const SEARCH_PROVIDER_OPERATIONS = [
  {
    name: SEARCH_OPERATIONS.query, displayName: 'Query a search engine',
    description: 'Run one bounded engine query with the PC App’s private Search1API connection. AI judgments use the consumer’s direct Runtime access.',
    inputSchemaJson: JSON.stringify(object({
      query: { type: 'string', minLength: 1, maxLength: 300 },
      service: { type: 'string', enum: [...new Set(lanes.map(lane => lane.service))] },
      timeRange: { type: 'string', enum: ['day', 'week', 'month'] }, maxResults: { type: 'integer', minimum: 1, maximum: 8 },
      includeSites: { type: 'array', maxItems: 1, items: { type: 'string', enum: [...new Set(lanes.flatMap(lane => lane.site ? [lane.site] : []))] } },
      excludeSites: { type: 'array', maxItems: 0, items: { type: 'string' } },
    }, ['query', 'service'])),
    outputSchemaJson: JSON.stringify(object({ results: { type: 'array', maxItems: 128, items: object({
      title: { type: 'string', maxLength: 65536 }, link: { type: 'string', maxLength: 65536 }, snippet: { type: 'string', maxLength: 65536 },
      published_date: { type: ['string', 'null'], maxLength: 256 },
    }, ['title', 'link', 'snippet']) } }, ['results'])),
    effect: 'read', supportsCancel: false, retryPolicy: 'none',
  },
  {
    name: SEARCH_OPERATIONS.status, displayName: 'Check search connection', description: 'Report key presence only. Configure the key in the PC App.',
    inputSchemaJson: JSON.stringify(object({})), outputSchemaJson: JSON.stringify(object({ search1apiConfigured: { type: 'boolean' } }, ['search1apiConfigured'])),
    effect: 'read', supportsCancel: false, retryPolicy: 'none',
  },
];
/** The schema bounds fields; the provider owns valid engine/site combinations. */
export function assertSearchLane(params: SearchParams): void {
  if (!lanes.some(lane => lane.service === params.service && lane.site === params.includeSites?.[0]
    && (lane.timeFilter !== false || params.timeRange === undefined))) {
    throw Object.assign(new Error('The selected search engine and site are not supported.'), { reasonCode: 'SEARCH_LANE_INVALID' });
  }
}
