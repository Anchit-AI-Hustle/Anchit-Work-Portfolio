# Personal news agents and adaptive assistant responses

## Implemented

- Dedicated `times-news-query` Worker now runs the latest ESM hybrid retrieval pipeline (D1 FTS, optional Vectorize, live RSS and approved static references) for the news-query endpoint.
- The query model receives an intent-specific response contract: direct answer, key facts, optional detailed explanation, implications, background, concise spoken answer and follow-up questions. Depth, language and geographic focus are passed separately from the retrieval query.
- The assistant response envelope includes intent, response type, direct answer, spoken summary, freshness label, evidence sections, key facts, follow-up suggestions and uncertainty note.
- ET and TOI assistant views use the answer-first endpoint and show response type, key details, source information and follow-up actions.
- ET and TOI views include a persistent My News Agents dashboard.
- Natural-language agent setup creates an editable proposal; users confirm before saving.
- Personal agents are stored in the ET_NEWS D1 database in `personal_agents` and `agent_briefings`.
- Browser ownership is represented by a random, HttpOnly, Secure, SameSite=Lax cookie; only its SHA-256 digest is stored.
- One active free agent is enforced per browser owner with a partial unique index.
- Users can list, pause, resume, delete and manually run agents.
- The shared assistant widget saves agents through the D1 API instead of localStorage and exposes a saved-agent list.
- The shared widget is served by the `times-personal-assistants` Worker at `/assets/adaptive-assistant.js`.
- Scheduled execution is dispatched hourly by the existing `lifecycle-os-cron` Worker through the `PERSONAL_AGENTS` service binding. The existing Cron slot is reused; no sixth Cron trigger was added.

## Reproducible module build

Before deploying the Workers after changing the canonical CJS RAG engine/live corpus or shared widget, run `node news-rag/build-worker-modules.mjs` from the repository root. It regenerates the ESM Worker modules and the packaged widget source from `api/` and `assets/` files. Keep the generated files committed with the source change.

## Cloudflare wiring

- Workers: `times-news-query`, `times-personal-assistants`
- `times-news-query` bindings: Workers AI, ET_NEWS, TOI_NEWS, HEALTH_NEWS, MARATHON_NEWS, SHORTLISTS KV and VECTORIZE.
- `times-personal-assistants` D1 binding: `ET_NEWS` -> existing ET_NEWS database
- Routes:
  - `anchit-tandon.com/et-telecalling/api/news/query*` and `.../api/news/health*` -> `times-news-query`
  - `anchit-tandon.com/et-telecalling/api/assistant*`
  - `anchit-tandon.com/et-telecalling/api/agents*`
  - `anchit-tandon.com/api/assistant*`
  - `anchit-tandon.com/api/personal-agents*`
  - `anchit-tandon.com/assets/adaptive-assistant.js`
- Internal service path: `/internal/run-due` (called by the Lifecycle OS service binding, not exposed by a public route).
- Existing central Cron schedule: `30 * * * *` (minute 30 of every UTC hour).
- Existing catalogue job remains at 18:30 UTC. The article watcher remains dispatched at 01:30, 03:30, 05:30, 07:30, 09:30, 11:30 and 13:30 UTC.

## Current product limitations — do not represent these as completed

1. Agent identity is browser-scoped, not linked to an authenticated ET/TOI account. Clearing browser cookies or using another device creates a different owner identity.
2. The free limit is enforced. Prime/TOI+ entitlement verification and premium multi-agent allowances are not yet connected to an authenticated subscription service.
3. Briefings are stored in an in-app inbox. Email, WhatsApp, mobile push and cross-device delivery are not implemented.
4. The hourly scheduler can run at the requested local delivery time, but execution is at the next hourly :30 trigger. Delivery can therefore be delayed by up to 59 minutes.
5. Scheduled briefing generation depends on the existing ET/TOI retrieval corpus and live RSS availability. If relevant verified sources are unavailable or no material new information is found, the job is skipped rather than inventing a briefing.
6. Content coverage remains incomplete. At the 18 Dec 2026 deployment check, the approved-public D1 snapshot contained 139 ET, 187 TOI, 7 Health and 7 Marathon articles. The newest indexed published records in all four databases were timestamped 17 Dec 2026. ET/TOI also use live RSS retrieval. These counts are useful coverage evidence, not a claim that the complete publication archives have been ingested.
7. The adaptive response prompt now varies by intent and depth, but a separate multi-stage deep-research workflow, complete cross-publication archive and fully validated structured response for every niche use case are not yet implemented.
8. Voice output uses the existing browser speech capability and a model-generated shortened spoken answer. Full real-time interruption, streaming turn-taking and cross-device voice history are not implemented.
9. Membership Concierge is routed to the existing unified catalogue RAG rather than the news-only D1 query path.
10. Production browser end-to-end testing remains outstanding because the connected development Mac is offline. Source syntax, Cloudflare deployment, route configuration and D1 schema/constraint checks have been performed.

## Acceptance checks performed

- JavaScript syntax checks passed for the assistant page's inline scripts, shared widget, adaptive engine and personal-agent Worker.
- Cloudflare accepted deployments for the assistant page, personal-agent Worker and Lifecycle OS scheduler.
- Cloudflare route configuration and Worker bindings were inspected after deployment.
- D1 table/index creation and a create/briefing/unique-active-constraint/cleanup contract test passed.
- Natural-language topic extraction was tested against agent creation, “keep me updated” and company-tracking examples.

## Required next production test

From a real ET/TOI browser session: create one agent, verify the HttpOnly cookie is set, confirm the agent appears in My News Agents, run a briefing, verify source links, pause/resume it, delete it, and verify that the next scheduled run does not execute a paused or deleted agent. Then repeat on a second browser profile to confirm owner isolation.
