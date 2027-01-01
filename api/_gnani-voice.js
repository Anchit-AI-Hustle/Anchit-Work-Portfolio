// Native Gnani AI Voice Cloning (Vachana VC v1) client.
//
// Implements Gnani's official 2-step Voice Cloning API:
//   1) POST https://api.vachana.ai/api/v1/tts/voice-clone/embeddings
//      -> extracts { embedding, shape, dtype } from a 5-30s reference clip.
//   2) POST https://api.vachana.ai/api/v1/tts/inference  (REST audio)
//      POST https://api.vachana.ai/api/v1/tts/sse        (SSE base64 chunks)
//      with model: "vachana-vc-v1", audio_config, and speaker_embedding unchanged.
//
// Auth header: X-API-Key-ID: <api_key>
// Secret source: ANCHIT_VOICE_CLONE (GitHub org secret) + optional GNANI_API_KEY
// / GNANI_SPEAKER_EMBEDDING / GNANI_REFERENCE_AUDIO_PATH.
//
// Supports every practical format for ANCHIT_VOICE_CLONE so deployments work
// regardless of whether the secret stores:
//   - A JSON bundle: { api_key, speaker_embedding } (raw or base64-encoded)
//   - A speaker_embedding JSON: { embedding, shape, dtype } (paired with GNANI_API_KEY)
//   - A full embeddings API response: { data: { voice_clone_embedding: {...} } }
//   - A plain Gnani API key string (paired with GNANI_SPEAKER_EMBEDDING or
//     auto-extracted once from audio/anchit-xtts-sample.wav and cached in memory)

const fs = require('fs');
const path = require('path');

const GNANI_BASE_URL = () =>
  (process.env.GNANI_API_BASE_URL || 'https://api.vachana.ai').replace(/\/$/, '');

const MAX_TEXT_CHARS = 2048;
const DEFAULT_SAMPLE_RATE = 44100;
const ALLOWED_SAMPLE_RATES = new Set([8000, 16000, 22050, 24000, 44100]);

const CONTAINER_MIME = {
  wav: 'audio/wav',
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  raw: 'application/octet-stream',
  mulaw: 'audio/basic',
};

let cachedEmbedding = null;
let cachedEmbeddingKey = '';
let inflightEmbedding = null;

function isQuotaStatus(status) {
  return status === 429 || status === 402 || status === 403;
}

function isValidEmbedding(obj) {
  return Boolean(
    obj &&
    typeof obj === 'object' &&
    typeof obj.embedding === 'string' &&
    obj.embedding.length > 0 &&
    Array.isArray(obj.shape) &&
    obj.shape.length > 0 &&
    typeof obj.dtype === 'string' &&
    obj.dtype.length > 0
  );
}

function extractEmbeddingObject(parsed) {
  if (!parsed || typeof parsed !== 'object') return null;
  if (isValidEmbedding(parsed)) {
    return {
      embedding: parsed.embedding,
      shape: parsed.shape,
      dtype: parsed.dtype,
    };
  }
  const nested =
    parsed.speaker_embedding ||
    parsed.speakerEmbedding ||
    parsed.voice_clone_embedding ||
    parsed.voiceCloneEmbedding ||
    (parsed.data && (parsed.data.voice_clone_embedding || parsed.data.speaker_embedding));
  if (isValidEmbedding(nested)) {
    return {
      embedding: nested.embedding,
      shape: nested.shape,
      dtype: nested.dtype,
    };
  }
  return null;
}

function tryParseJsonOrBase64(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('{')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return null;
    }
  }

  // Base64-encoded JSON (common in GitHub Actions / Cloudflare / Vercel secrets)
  if (/^[A-Za-z0-9+/=_-]{16,}$/.test(trimmed)) {
    try {
      const normalized = trimmed.replace(/-/g, '+').replace(/_/g, '/');
      const decoded = Buffer.from(normalized, 'base64').toString('utf8').trim();
      if (decoded.startsWith('{')) {
        return JSON.parse(decoded);
      }
    } catch {
      return null;
    }
  }
  return null;
}

function envAny(...names) {
  for (const name of names) {
    const val = (process.env[name] || '').trim();
    if (val) return val;
  }
  return '';
}

function defaultReferenceAudioPath() {
  const explicit = envAny('GNANI_REFERENCE_AUDIO_PATH', 'ANCHIT_VOICE_SAMPLE_PATH');
  if (explicit && fs.existsSync(explicit)) return explicit;

  const candidates = [
    path.join(__dirname, '..', 'audio', 'anchit-xtts-sample.wav'),
    path.join(process.cwd(), 'audio', 'anchit-xtts-sample.wav'),
  ];
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) return candidate;
    } catch { /* ignore fs restrictions in edge runtimes */ }
  }
  return '';
}

/**
 * Resolves Gnani credentials and speaker embedding from environment variables.
 * Never returns raw secrets in diagnostic objects.
 */
function resolveGnaniConfig() {
  const rawCloneSecret = envAny('ANCHIT_VOICE_CLONE');
  const explicitApiKey = envAny('GNANI_API_KEY', 'GNANI_VACHANA_API_KEY', 'VACHANA_API_KEY');
  const explicitEmbeddingRaw = envAny('GNANI_SPEAKER_EMBEDDING', 'ANCHIT_VOICE_EMBEDDING');

  let apiKey = explicitApiKey;
  let speakerEmbedding = null;
  let referenceAudioUrl = envAny('GNANI_REFERENCE_AUDIO_URL');
  let referenceAudioPath = defaultReferenceAudioPath();
  let secretFormat = 'unset';

  if (rawCloneSecret) {
    const parsed = tryParseJsonOrBase64(rawCloneSecret);
    if (parsed && typeof parsed === 'object') {
      const fromJsonKey = String(
        parsed.api_key ||
        parsed.apiKey ||
        parsed.gnani_api_key ||
        parsed.gnaniApiKey ||
        parsed.x_api_key_id ||
        parsed.key ||
        parsed.token ||
        ''
      ).trim();
      if (fromJsonKey && !apiKey) apiKey = fromJsonKey;
      const emb = extractEmbeddingObject(parsed);
      if (emb) speakerEmbedding = emb;
      if (typeof parsed.reference_audio_url === 'string' && parsed.reference_audio_url.trim()) {
        referenceAudioUrl = parsed.reference_audio_url.trim();
      }
      if (typeof parsed.reference_audio_path === 'string' && parsed.reference_audio_path.trim()) {
        referenceAudioPath = parsed.reference_audio_path.trim();
      }
      secretFormat = fromJsonKey && emb
        ? 'bundle_json'
        : emb
          ? 'embedding_json'
          : fromJsonKey
            ? 'api_key_json'
            : 'json_unknown';
    } else {
      // Plain string: treat as Gnani API key when no separate GNANI_API_KEY is set.
      if (!apiKey) {
        apiKey = rawCloneSecret;
        secretFormat = 'api_key_string';
      } else {
        secretFormat = 'opaque_string';
      }
    }
  }

  if (!speakerEmbedding && explicitEmbeddingRaw) {
    const parsedEmb = tryParseJsonOrBase64(explicitEmbeddingRaw);
    const emb = extractEmbeddingObject(parsedEmb);
    if (emb) speakerEmbedding = emb;
  }

  const container = (envAny('GNANI_AUDIO_CONTAINER') || 'wav').toLowerCase();
  const safeContainer = CONTAINER_MIME[container] ? container : 'wav';
  const requestedRate = Number(envAny('GNANI_SAMPLE_RATE') || DEFAULT_SAMPLE_RATE);
  const sampleRate = ALLOWED_SAMPLE_RATES.has(requestedRate) ? requestedRate : DEFAULT_SAMPLE_RATE;
  const bitrate = envAny('GNANI_MP3_BITRATE') || '128k';

  const hasEmbeddingSource = Boolean(speakerEmbedding || referenceAudioPath || referenceAudioUrl);
  const ready = Boolean(apiKey && hasEmbeddingSource);

  return {
    baseUrl: GNANI_BASE_URL(),
    apiKey,
    speakerEmbedding,
    referenceAudioPath,
    referenceAudioUrl,
    container: safeContainer,
    mime: CONTAINER_MIME[safeContainer],
    sampleRate,
    bitrate,
    secretFormat,
    ready,
  };
}

function isGnaniConfigured() {
  return resolveGnaniConfig().ready;
}

function gnaniDiagnostics() {
  const cfg = resolveGnaniConfig();
  return {
    configured: cfg.ready,
    hasApiKey: Boolean(cfg.apiKey),
    hasEmbedding: Boolean(cfg.speakerEmbedding || cachedEmbedding),
    hasReferenceAudio: Boolean(cfg.referenceAudioPath || cfg.referenceAudioUrl),
    secretFormat: cfg.secretFormat,
    model: 'vachana-vc-v1',
    container: cfg.container,
    sampleRate: cfg.sampleRate,
    clonedVoice: true,
  };
}

async function fetchWithTimeout(url, opts, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs || 25000);
  try {
    return await fetch(url, Object.assign({}, opts, { signal: controller.signal }));
  } finally {
    clearTimeout(timer);
  }
}

async function loadReferenceAudio(cfg) {
  if (cfg.referenceAudioPath) {
    try {
      const buf = fs.readFileSync(cfg.referenceAudioPath);
      if (buf && buf.length > 0) {
        const isMp3 = /\.mp3$/i.test(cfg.referenceAudioPath);
        return {
          buf,
          filename: path.basename(cfg.referenceAudioPath),
          mime: isMp3 ? 'audio/mpeg' : 'audio/wav',
        };
      }
    } catch { /* fall through to URL */ }
  }

  if (cfg.referenceAudioUrl) {
    const r = await fetchWithTimeout(cfg.referenceAudioUrl, { method: 'GET' }, 15000);
    if (r.ok) {
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > 0) {
        const ct = r.headers.get('content-type') || 'audio/wav';
        const isMp3 = ct.includes('mpeg') || /\.mp3(\?|$)/i.test(cfg.referenceAudioUrl);
        return {
          buf,
          filename: isMp3 ? 'reference.mp3' : 'reference.wav',
          mime: isMp3 ? 'audio/mpeg' : 'audio/wav',
        };
      }
    }
  }
  return null;
}

/**
 * Returns the Gnani speaker_embedding object, extracting and caching it once
 * from reference audio if only the API key + reference clip are configured.
 */
async function getSpeakerEmbedding(cfg) {
  if (cfg.speakerEmbedding) return cfg.speakerEmbedding;
  if (cachedEmbedding && cachedEmbeddingKey === cfg.apiKey) return cachedEmbedding;
  if (inflightEmbedding) return inflightEmbedding;

  inflightEmbedding = (async () => {
    const ref = await loadReferenceAudio(cfg);
    if (!ref) return null;

    const form = new FormData();
    form.append('audio_file', new Blob([ref.buf], { type: ref.mime }), ref.filename);

    const r = await fetchWithTimeout(
      `${cfg.baseUrl}/api/v1/tts/voice-clone/embeddings`,
      {
        method: 'POST',
        headers: { 'X-API-Key-ID': cfg.apiKey },
        body: form,
      },
      30000
    );
    if (!r.ok) return null;
    const json = await r.json().catch(() => null);
    const embedding = extractEmbeddingObject(json);
    if (!embedding) return null;

    cachedEmbedding = embedding;
    cachedEmbeddingKey = cfg.apiKey;
    return embedding;
  })();

  try {
    return await inflightEmbedding;
  } finally {
    inflightEmbedding = null;
  }
}

function buildAudioConfig(cfg, overrides) {
  const container = (overrides && overrides.container && CONTAINER_MIME[overrides.container])
    ? overrides.container
    : cfg.container;
  const sampleRate = (overrides && ALLOWED_SAMPLE_RATES.has(overrides.sampleRate))
    ? overrides.sampleRate
    : cfg.sampleRate;

  const audioConfig = {
    sample_rate: container === 'mulaw' ? 8000 : sampleRate,
    container,
  };
  if (container === 'wav' || container === 'raw') {
    audioConfig.encoding = 'linear_pcm';
  } else if (container === 'mp3') {
    audioConfig.bitrate = (overrides && overrides.bitrate) || cfg.bitrate;
  }
  return { audioConfig, mime: CONTAINER_MIME[container] || 'audio/wav' };
}

/**
 * Synthesizes cloned speech using Gnani Vachana VC v1 REST endpoint.
 * Returns { type, buf, model, provider } or null when unconfigured / quota / error.
 */
async function synthesizeGnaniRest(text, overrides) {
  const cfg = resolveGnaniConfig();
  if (!cfg.ready) return null;

  const cleaned = String(text || '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT_CHARS);
  if (!cleaned) return null;

  const speakerEmbedding = await getSpeakerEmbedding(cfg);
  if (!speakerEmbedding) return null;

  const { audioConfig, mime } = buildAudioConfig(cfg, overrides);
  const r = await fetchWithTimeout(
    `${cfg.baseUrl}/api/v1/tts/inference`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key-ID': cfg.apiKey,
      },
      body: JSON.stringify({
        text: cleaned,
        model: 'vachana-vc-v1',
        audio_config: audioConfig,
        speaker_embedding: speakerEmbedding,
      }),
    },
    (overrides && overrides.timeoutMs) || 25000
  );

  if (isQuotaStatus(r.status) || !r.ok) return null;
  const buf = Buffer.from(await r.arrayBuffer());
  if (!buf.length) return null;
  return {
    type: r.headers.get('content-type') || mime,
    buf,
    model: 'vachana-vc-v1',
    provider: 'gnani',
  };
}

/**
 * Synthesizes cloned speech via Gnani Vachana VC v1 SSE streaming endpoint,
 * calling onChunk(Buffer, chunkIndex) as each audio chunk arrives, and
 * returning the concatenated Buffer for callers that also want the full packet.
 */
async function synthesizeGnaniStream(text, onChunk, overrides) {
  const cfg = resolveGnaniConfig();
  if (!cfg.ready) return null;

  const cleaned = String(text || '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT_CHARS);
  if (!cleaned) return null;

  const speakerEmbedding = await getSpeakerEmbedding(cfg);
  if (!speakerEmbedding) return null;

  const { audioConfig, mime } = buildAudioConfig(cfg, overrides);
  const r = await fetchWithTimeout(
    `${cfg.baseUrl}/api/v1/tts/sse`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key-ID': cfg.apiKey,
      },
      body: JSON.stringify({
        text: cleaned,
        model: 'vachana-vc-v1',
        audio_config: Object.assign({ num_channels: 1, sample_width: 2 }, audioConfig),
        speaker_embedding: speakerEmbedding,
      }),
    },
    (overrides && overrides.timeoutMs) || 30000
  );

  if (isQuotaStatus(r.status) || !r.ok || !r.body) return null;

  const reader = r.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  const chunks = [];

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      let evt = null;
      try { evt = JSON.parse(line.slice(5).trim()); } catch { continue; }
      if (evt && typeof evt.audio === 'string' && evt.audio.length > 0) {
        const chunkBuf = Buffer.from(evt.audio, 'base64');
        chunks.push(chunkBuf);
        if (typeof onChunk === 'function') {
          await onChunk(chunkBuf, evt.chunk_index || chunks.length);
        }
      }
      if (evt && evt.is_final) break;
    }
  }

  if (!chunks.length) return null;
  return {
    type: mime,
    buf: Buffer.concat(chunks),
    model: 'vachana-vc-v1',
    provider: 'gnani',
  };
}

function resetGnaniCache() {
  cachedEmbedding = null;
  cachedEmbeddingKey = '';
  inflightEmbedding = null;
}

module.exports = {
  resolveGnaniConfig,
  isGnaniConfigured,
  gnaniDiagnostics,
  getSpeakerEmbedding,
  synthesizeGnaniRest,
  synthesizeGnaniStream,
  extractEmbeddingObject,
  tryParseJsonOrBase64,
  resetGnaniCache,
  MAX_TEXT_CHARS,
};
