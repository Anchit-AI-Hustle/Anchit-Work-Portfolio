import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEnvelope, makeAgentProposal, buildPreviousBriefingContext, classifyIntent, responseType } from './response-contract.mjs';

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

test('classifies distinct research, decision and product intents', () => {
  assert.equal(classifyIntent('Build a timeline of the policy changes'), 'timeline');
  assert.equal(classifyIntent('Compare the latest company revenue and margins'), 'comparison');
  assert.equal(classifyIntent('What is the current Health+ yoga timetable?'), 'programme_discovery');
  assert.equal(classifyIntent('Find marathon events open for registration'), 'event_discovery');
  assert.equal(classifyIntent('How much does ET Prime cost and how does renewal work?'), 'membership_guidance');
  assert.equal(classifyIntent('Create a personal agent to monitor AI companies'), 'agent_creation');
  assert.equal(responseType('numerical_analysis'), 'numerical_analysis');
});

test('response envelope keeps event dates separate from publication dates', () => {
  const envelope = buildEnvelope('When is the event?', 'marathon', {
    answer: 'The event is scheduled for 20 Dec 2026 [1].',
    sources: [{ title: 'Official event guide', url: 'https://timeshealthplus.com/times-events/marathon', published_at: '2026-12-17T08:00:00Z', section: 'official' }],
    eventDates: [{ date: '20 Dec 2026', kind: 'event', context: 'Race day for the selected edition', sourceIndex: 1 }],
  });
  assert.equal(envelope.citations[0].publishedAt, '2026-12-17T08:00:00Z');
  assert.equal(envelope.eventDates[0].date, '20 Dec 2026');
  assert.equal(envelope.temporalContext.publicationDates[0].publishedAt, '2026-12-17T08:00:00Z');
});
