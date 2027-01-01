# The cloned voice

The site speaks in the first person. A stock voice reading those words is not a
lesser version of the feature, it is a stranger claiming to be Anchit. So
`api/tts.js` refuses to answer in one: it skips every non-cloning provider
unless somebody deliberately sets `VOICE_ALLOW_STOCK=true`.

## Native Gnani AI Voice Cloning (Primary)

`api/_gnani-voice.js` implements Gnani AI's native Vachana VC v1 API
(`https://api.vachana.ai`) as the primary voice provider in both `/api/tts` and
`/api/chat-stream`:

1. **Speaker embedding extraction** (cached once per warm instance if only an API key is provided):
   `POST https://api.vachana.ai/api/v1/tts/voice-clone/embeddings` with `X-API-Key-ID` and `audio/anchit-xtts-sample.wav`.
2. **Cloned speech synthesis**:
   `POST https://api.vachana.ai/api/v1/tts/inference` (REST) and `/api/v1/tts/sse` (Streaming) with `model: "vachana-vc-v1"` and `speaker_embedding` passed unchanged (no `voice` or `language` field).

### Supported `ANCHIT_VOICE_CLONE` secret formats

Set the `ANCHIT_VOICE_CLONE` GitHub organization secret (synced to Cloudflare Workers by `.github/workflows/cloudflare-sync.yml` and read from environment variables on Vercel/Node). It accepts any of:

| Format | Example / Pairing |
| --- | --- |
| JSON bundle (raw or base64) | `{"api_key":"...","speaker_embedding":{"embedding":"...","shape":[1,768],"dtype":"torch.bfloat16"}}` |
| Speaker embedding JSON | `{"embedding":"...","shape":[1,768],"dtype":"torch.bfloat16"}` paired with `GNANI_API_KEY` |
| Gnani API key string | Raw key string paired with `GNANI_SPEAKER_EMBEDDING` or auto-extracted from `audio/anchit-xtts-sample.wav` |

Never commit secrets to the repository.

## Provider cascade

```
gnani -> elevenlabs -> cartesia -> fish -> huggingface -> xtts -> sarvam
```

Every clone-capable provider runs before Sarvam. If Gnani hits a quota limit (`429`/`402`/`403`), the cascade falls through automatically.

## Checking it worked

```
GET /api/tts?debug=1     -> "clonedVoiceReady": true, "configured": { "gnani": true, ... }
POST /api/tts            -> responds with audio, and headers report:
                            X-Voice-Provider: gnani
                            X-Voice-Clone: true
```

Run unit verification locally:

```bash
node scripts/gnani-voice-check.js
```
