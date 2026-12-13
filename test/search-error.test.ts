import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { NOT_CONFIGURED } from '@/lib/search-protocol';
import { SearchErrorNotice } from '@/components/notices';

const notice = (code: string) =>
  renderToStaticMarkup(createElement(SearchErrorNotice, { error: { code, message: '' } }));

it.each(['AI_LOCAL_CONFIGURATION_NOT_CONFIGURED', 'ai-config-not-found', 'ai-model-unavailable'])(
  'offers the live decision model for %s',
  (code) => expect(notice(code)).toContain('<nimi-model-pill slot-id="main">'),
);

it.each([NOT_CONFIGURED, 'SEARCH1API_HTTP_401', 'SEARCH1API_KEY_UNREADABLE'])(
  'directs %s to desktop search settings, never to the model picker',
  (code) => {
    const error = { code, message: '' };
    const desktop = renderToStaticMarkup(createElement(SearchErrorNotice, { error, onConfigure: () => {} }));
    expect(desktop).toContain('Open search settings');
    expect(desktop).not.toContain('nimi-model-pill');
    expect(notice(code)).toContain('on your PC');
    expect(notice(code)).not.toContain('<button');
    const saved = renderToStaticMarkup(createElement(SearchErrorNotice, { error, keySaved: true }));
    expect(saved).toContain('Search again');
    expect(saved).not.toContain('not configured');
  },
);

it('keeps search service credentials and unrelated failures out of model settings', () => {
  expect(notice(NOT_CONFIGURED)).toContain('Search1API key');
  expect(notice(NOT_CONFIGURED)).not.toContain('nimi-model-pill');
  expect(notice('INVALID_PROXY_CONFIG')).not.toContain('nimi-model-pill');
});
