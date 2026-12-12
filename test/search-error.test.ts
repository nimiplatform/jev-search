import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { NOT_CONFIGURED, SearchErrorNotice } from '@/components/notices';

const notice = (code: string) =>
  renderToStaticMarkup(createElement(SearchErrorNotice, { error: { code, message: '' } }));

it.each(['AI_LOCAL_CONFIGURATION_NOT_CONFIGURED', 'ai-config-not-found', 'ai-model-unavailable'])(
  'offers the live decision model for %s',
  (code) => expect(notice(code)).toContain('<nimi-model-pill slot-id="main">'),
);

it('keeps search service credentials and unrelated failures out of model settings', () => {
  expect(notice(NOT_CONFIGURED)).toContain('Search1API key');
  expect(notice(NOT_CONFIGURED)).not.toContain('nimi-model-pill');
  expect(notice('INVALID_PROXY_CONFIG')).not.toContain('nimi-model-pill');
});
