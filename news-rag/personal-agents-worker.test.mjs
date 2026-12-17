import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEnvelope, makeAgentProposal, buildPreviousBriefingContext } from './response-contract.mjs';

test('assistant envelope exposes citations consumed by the UI', () => {
  const envelope = buildEnvelope('What changed today?', 'toi', {
    answer: 'A verified development occurred [1].',
    spokenAnswer: 'A verified development occurred.',
    status: 'grounded',
    freshnessStatus: 'live_recent',
    responsePreferences: { depth: 'detailed' },
    keyPoints: ['The change is documented [1].'],
    sources: [{
      title: 'Official report',
      url: 'https://timesofindia.indiatimes.com/news/example',
      published_at: '2026-12-18T00:00:00.000Z',
      section: 'live-rss',
      evidence: 'A concise evidence extract.',
    }],
  });
  assert.equal(envelope.answerType, 'latest_developments');
  assert.equal(envelope.directAnswer, 'A verified development occurred [1].');
  assert.equal(envelope.depth, 'detailed');
  assert.equal(envelope.freshnessStatus, 'live_recent');
  assert.equal(envelope.citations.length, 1);
  assert.equal(envelope.citations[0].url, 'https://timesofindia.indiatimes.com/news/example');
});

test('assistant envelope never exposes a non-HTTPS citation', () => {
  const envelope = buildEnvelope('Question', 'et', {
    answer: 'Not enough evidence.',
    sources: [{ title: 'Unsafe', url: 'javascript:alert(1)' }],
  });
  assert.equal(envelope.citations.length, 0);
});

test('natural-language agent requests become clean topics and useful names', () => {
  const proposal = makeAgentProposal('Create a daily AI & markets intelligence agent', 'et');
  assert.deepEqual(proposal.topics, ['AI & markets intelligence']);
  assert.equal(proposal.frequency, 'Daily');
  assert.equal(proposal.brand, 'et');
  assert.equal(proposal.agentName, 'My AI & markets intelligence Agent');
});

test('personal agents receive compact history from prior briefings', () => {
  const context = buildPreviousBriefingContext([
    { generated_at: '2026-12-17T08:00:00Z', content_json: JSON.stringify({ summary: 'The central bank held rates.' }), sources_json: JSON.stringify([{ title: 'Policy statement' }]) },
    { generated_at: '2026-12-16T08:00:00Z', content_json: JSON.stringify({ summary: 'Inflation eased.' }), sources_json: '[]' },
  ]);
  assert.equal(context.length, 2);
  assert.match(context[0].summary, /central bank held rates/);
  assert.deepEqual(context[0].sourceTitles, ['Policy statement']);
});
