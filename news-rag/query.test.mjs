import test from 'node:test';
import assert from 'node:assert/strict';
import { citationsAreGrounded, classifyEvidenceFreshness, validateVisualComponents } from './query.mjs';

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

test('keeps only visual components whose factual rows map to retrieved evidence', () => {
  const evidence = [
    { url: 'https://economictimes.indiatimes.com/a', evidence: 'Company A reported revenue growth of 12.5% for FY2026. Its series was 10.1% in FY2024, 11.4% in FY2025 and 12.5% in FY2026.' },
    { url: 'https://economictimes.indiatimes.com/b', evidence: 'Company B reported revenue growth of 8.2% for FY2026.' },
  ];
  const visuals = validateVisualComponents([
    { type: 'comparison_table', title: 'Revenue growth', columns: ['Company', 'Growth'], rows: [['Company A', '12.5% [1]'], ['Company B', '8.2% [2]']] },
    { type: 'bar_chart', title: 'Reported growth', items: [{ label: 'Company A', value: 12.5, unit: '%', source: 1 }, { label: 'Company B', value: 8.2, unit: '%', source: 2 }] },
    { type: 'line_chart', title: 'Company A trend', items: [{ label: 'FY2024', value: 10.1, unit: '%', source: 1 }, { label: 'FY2025', value: 11.4, unit: '%', source: 1 }, { label: 'FY2026', value: 12.5, unit: '%', source: 1 }] },
    { type: 'comparison_table', title: 'Unsupported', columns: ['A', 'B'], rows: [['Made up', 'Not sourced']] },
  ], evidence);
  assert.equal(visuals.length, 3);
  assert.equal(visuals[0].type, 'comparison_table');
  assert.equal(visuals[1].type, 'bar_chart');
  assert.equal(visuals[2].type, 'line_chart');
});

test('rejects a timeline whose event date is not present in its cited evidence', () => {
  const evidence = [{ url: 'https://timesofindia.indiatimes.com/a', evidence: 'The event was announced on 17 December 2026.' }];
  const visuals = validateVisualComponents([{
    type: 'timeline',
    items: [{ date: '18 December 2026', kind: 'event', title: 'Event', summary: 'Event takes place', source: 1 }],
  }], evidence);
  assert.deepEqual(visuals, []);
});
