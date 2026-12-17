import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeIsoDate } from './ingestor.mjs';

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
