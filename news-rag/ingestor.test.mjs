import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeIsoDate, articleContentUnchanged } from './ingestor.mjs';

test('keeps missing publication dates unknown instead of making them look current', () => {
  assert.equal(normalizeIsoDate(null), null);
  assert.equal(normalizeIsoDate('   '), null);
});

test('keeps unparseable publication dates unknown', () => {
  assert.equal(normalizeIsoDate('not a publication date'), null);
});

test('normalizes Indian Standard Time publication dates correctly', () => {
  assert.equal(normalizeIsoDate('17 Feb 2026, 22:05 IST'), '2026-02-17T16:35:00.000Z');
});

test('does not allow future publication dates to appear newer than now', () => {
  const normalized = normalizeIsoDate('1 Jan 2099 12:00 UTC');
  assert.ok(Date.parse(normalized) <= Date.now());
});

test('skips re-embedding when an article and its chunks have not changed', () => {
  const record = { title: 'A current headline', section: 'live-rss' };
  const chunks = ['First paragraph', 'Second paragraph'];
  const existingArticle = { title: 'A current headline', section: 'live-rss' };
  const existingChunks = [{ ordinal: 0, text: chunks[0] }, { ordinal: 1, text: chunks[1] }];
  assert.equal(articleContentUnchanged(existingArticle, existingChunks, record, chunks), true);
  assert.equal(articleContentUnchanged(existingArticle, existingChunks, { ...record, title: 'Changed headline' }, chunks), false);
  assert.equal(articleContentUnchanged(existingArticle, existingChunks, record, ['Changed paragraph']), false);
});
