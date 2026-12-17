import test from 'node:test';
import assert from 'node:assert/strict';
import { citationsAreGrounded, classifyEvidenceFreshness } from './query.mjs';

const sources = [{ url: 'https://economictimes.indiatimes.com/a' }, { url: 'https://timesofindia.indiatimes.com/b' }];

test('accepts citations that map to retrieved evidence', () => {
  assert.equal(citationsAreGrounded('Markets moved today [1]. Context is here [2].', sources), true);
});

test('rejects uncited factual answers', () => {
  assert.equal(citationsAreGrounded('Markets moved today.', sources), false);
});

test('rejects citation indices outside the retrieved evidence set', () => {
  assert.equal(citationsAreGrounded('Markets moved today [3].', sources), false);
});

test('rejects mixed valid and invalid citation indices', () => {
  assert.equal(citationsAreGrounded('Markets moved [1] and [9].', sources), false);
});

test('classifies recent live reporting separately from older reference material', () => {
  const now = Date.parse('2026-12-18T00:00:00.000Z');
  assert.equal(classifyEvidenceFreshness('live-rss', '2026-12-17T12:00:00.000Z', now), 'live_recent');
  assert.equal(classifyEvidenceFreshness('live-rss', '2026-12-10T00:00:00.000Z', now), 'live_older');
  assert.equal(classifyEvidenceFreshness('platform-catalogue', '2026-12-01T00:00:00.000Z', now), 'dated_reference');
  assert.equal(classifyEvidenceFreshness('live-rss', '', now), 'undated_reference');
});
