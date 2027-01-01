// Unit tests for native Gnani Vachana VC v1 voice cloning (ANCHIT_VOICE_CLONE).
// Run: node scripts/gnani-voice-check.js

const assert = require('assert');
const gnani = require('../api/_gnani-voice.js');
const tts = require('../api/tts.js');

const FAKE_EMBEDDING = {
  embedding: 'QUJDREVGR0hJSktMTU5PUA==',
  shape: [1, 768],
  dtype: 'torch.bfloat16',
};

function withEnv(vars, fn) {
  const saved = {};
  for (const k of Object.keys(vars)) {
    saved[k] = process.env[k];
    if (vars[k] === undefined) delete process.env[k];
    else process.env[k] = vars[k];
  }
  gnani.resetGnaniCache();
  try {
    return fn();
  } finally {
    for (const k of Object.keys(vars)) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
    gnani.resetGnaniCache();
  }
}

async function run() {
  // 1. Gnani leads the clone cascade in api/tts.js
  assert.strictEqual(tts._test.PROVIDERS[0].name, 'gnani');
  assert.strictEqual(tts._test.PROVIDERS[0].clone, true);

  // 2. JSON bundle in ANCHIT_VOICE_CLONE
  withEnv({
    ANCHIT_VOICE_CLONE: JSON.stringify({ api_key: 'gnani-test-key', speaker_embedding: FAKE_EMBEDDING }),
    GNANI_API_KEY: undefined,
    GNANI_SPEAKER_EMBEDDING: undefined,
  }, () => {
    const cfg = gnani.resolveGnaniConfig();
    assert.strictEqual(cfg.ready, true);
    assert.strictEqual(cfg.apiKey, 'gnani-test-key');
    assert.deepStrictEqual(cfg.speakerEmbedding, FAKE_EMBEDDING);
    assert.strictEqual(cfg.secretFormat, 'bundle_json');
  });

  // 3. Base64-encoded JSON bundle in ANCHIT_VOICE_CLONE
  const b64Bundle = Buffer.from(JSON.stringify({
    apiKey: 'gnani-b64-key',
    voice_clone_embedding: FAKE_EMBEDDING,
  })).toString('base64');
  withEnv({
    ANCHIT_VOICE_CLONE: b64Bundle,
    GNANI_API_KEY: undefined,
    GNANI_SPEAKER_EMBEDDING: undefined,
  }, () => {
    const cfg = gnani.resolveGnaniConfig();
    assert.strictEqual(cfg.ready, true);
    assert.strictEqual(cfg.apiKey, 'gnani-b64-key');
    assert.deepStrictEqual(cfg.speakerEmbedding, FAKE_EMBEDDING);
  });

  // 4. Raw embedding in ANCHIT_VOICE_CLONE paired with GNANI_API_KEY
  withEnv({
    ANCHIT_VOICE_CLONE: JSON.stringify({ data: { voice_clone_embedding: FAKE_EMBEDDING } }),
    GNANI_API_KEY: 'gnani-separate-key',
    GNANI_SPEAKER_EMBEDDING: undefined,
  }, () => {
    const cfg = gnani.resolveGnaniConfig();
    assert.strictEqual(cfg.ready, true);
    assert.strictEqual(cfg.apiKey, 'gnani-separate-key');
    assert.deepStrictEqual(cfg.speakerEmbedding, FAKE_EMBEDDING);
    assert.strictEqual(cfg.secretFormat, 'embedding_json');
  });

  // 5. Plain API key string in ANCHIT_VOICE_CLONE uses local audio/anchit-xtts-sample.wav
  withEnv({
    ANCHIT_VOICE_CLONE: 'gnani-plain-key',
    GNANI_API_KEY: undefined,
    GNANI_SPEAKER_EMBEDDING: undefined,
  }, () => {
    const cfg = gnani.resolveGnaniConfig();
    assert.strictEqual(cfg.apiKey, 'gnani-plain-key');
    assert.strictEqual(cfg.secretFormat, 'api_key_string');
    assert.strictEqual(cfg.ready, true, 'should be ready via bundled audio/anchit-xtts-sample.wav');
  });

  // 6. Native REST synthesis sends exact Gnani vachana-vc-v1 payload and header
  const origFetch = global.fetch;
  try {
    let seenUrl = '';
    let seenHeaders = null;
    let seenBody = null;
    global.fetch = async (url, opts) => {
      seenUrl = url;
      seenHeaders = opts.headers;
      seenBody = JSON.parse(opts.body);
      return new Response(Buffer.from('RIFF....WAVE'), {
        status: 200,
        headers: { 'content-type': 'audio/wav' },
      });
    };

    const out = await withEnv({
      ANCHIT_VOICE_CLONE: JSON.stringify({ api_key: 'gnani-live-key', speaker_embedding: FAKE_EMBEDDING }),
      GNANI_API_KEY: undefined,
    }, () => gnani.synthesizeGnaniRest('Namaste, I am Anchit.'));

    assert.ok(out && out.buf.length > 0);
    assert.strictEqual(out.provider, 'gnani');
    assert.strictEqual(out.model, 'vachana-vc-v1');
    assert.strictEqual(seenUrl, 'https://api.vachana.ai/api/v1/tts/inference');
    assert.strictEqual(seenHeaders['X-API-Key-ID'], 'gnani-live-key');
    assert.strictEqual(seenBody.model, 'vachana-vc-v1');
    assert.deepStrictEqual(seenBody.speaker_embedding, FAKE_EMBEDDING);
    assert.strictEqual(seenBody.audio_config.container, 'wav');
    assert.strictEqual(seenBody.voice, undefined);
    assert.strictEqual(seenBody.language, undefined);
  } finally {
    global.fetch = origFetch;
  }

  console.log('PASS  All 6 Gnani Vachana VC v1 voice clone checks passed');
}

run().catch((err) => {
  console.error('FAIL', err);
  process.exit(1);
});
