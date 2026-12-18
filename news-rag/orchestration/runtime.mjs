import unitsConfig from './units.json' with { type: 'json' };
import { syncAllBrands } from '../ingestor.mjs';
import { newsQuery } from '../query.mjs';
import liveRag from '../../api/_live-rag.js';

const { PUBLIC_PAGES, extractHtmlAndLinks } = liveRag;

const GATED_ACTIONS = new Set(unitsConfig.policy.requireHumanApproval || []);
const ALLOWED_WORKFLOWS = new Set(unitsConfig.runtime?.autogpt?.workflows || []);

export async function getOrchestrationStatus(env) {
  const bindings = {
    et: 'ET_NEWS',
    toi: 'TOI_NEWS',
    health: 'HEALTH_NEWS',
    marathon: 'MARATHON_NEWS',
  };

  const telemetry = {};
  for (const [brand, binding] of Object.entries(bindings)) {
    const db = env?.[binding];
    if (!db) {
      telemetry[brand] = { bound: false, articles: 0, chunks: 0, vectors: 0, lastRun: null };
      continue;
    }
    try {
      const counts = await db
        .prepare(
          "SELECT (SELECT count(*) FROM articles WHERE access='public' AND approved_for_answers=1) AS articles, (SELECT count(*) FROM chunks) AS chunks, (SELECT count(*) FROM chunk_vectors) AS vectors"
        )
        .first();
      const lastRun = await db
        .prepare('SELECT id, source, items_processed, status, created_at FROM ingest_runs ORDER BY created_at DESC LIMIT 1')
        .first()
        .catch(() => null);
      telemetry[brand] = {
        bound: true,
        articles: Number(counts?.articles || 0),
        chunks: Number(counts?.chunks || 0),
        vectors: Number(counts?.vectors || 0),
        lastRun: lastRun || null,
      };
    } catch {
      telemetry[brand] = { bound: true, articles: 0, chunks: 0, vectors: 0, lastRun: null };
    }
  }

  return {
    ok: true,
    enabled: Boolean(unitsConfig.enabled),
    version: unitsConfig.version,
    policy: unitsConfig.policy,
    runtime: {
      paperclip: {
        ...unitsConfig.runtime.paperclip,
        controlPlaneEndpoint: '/et-telecalling/api/orchestration',
      },
      autogpt: {
        ...unitsConfig.runtime.autogpt,
        executorEndpoint: '/et-telecalling/api/orchestration',
      },
      edgeCapabilities: {
        workersAi: Boolean(env?.AI),
        vectorize: Boolean(env?.VECTORIZE),
        shortlistsKv: Boolean(env?.SHORTLISTS),
        cronSyncEnabled: true,
      },
    },
    units: unitsConfig.units,
    telemetry,
  };
}

export async function handleOrchestrationRequest(req, env, json) {
  if (req.method === 'GET') {
    const status = await getOrchestrationStatus(env);
    return json(status);
  }
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }
  if (!unitsConfig.enabled) {
    return json({ ok: false, status: 'runtime_not_connected', message: 'Orchestration is configured but not connected to Paperclip or AutoGPT. No workflow was started.' }, 503);
  }

  let body = {};
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Expected JSON body' }, 400);
  }

  const action = String(body.action || '').trim();
  const workflow = String(body.workflow || '').trim();
  const unitId = String(body.unit || 'all').trim();

  if (GATED_ACTIONS.has(action)) {
    return json(
      {
        ok: false,
        status: 'approval_required',
        action,
        message: `Action "${action}" requires explicit human approval under Paperclip policy.`,
      },
      403
    );
  }

  if (workflow && !ALLOWED_WORKFLOWS.has(workflow)) {
    return json(
      {
        ok: false,
        error: 'Unknown or unapproved workflow',
        allowedWorkflows: [...ALLOWED_WORKFLOWS],
      },
      400
    );
  }

  const targetWorkflow = workflow || 'knowledge-refresh';
  if (targetWorkflow === 'knowledge-refresh') {
    // Only allow authenticated Paperclip/internal dispatch or same-origin dashboard trigger
    const origin = req.headers.get('Origin');
    const urlOrigin = new URL(req.url).origin;
    const authToken = req.headers.get('X-Orchestration-Token') || '';
    const expected = env?.ORCHESTRATION_TOKEN || '';
    const sameOrigin = origin === urlOrigin;
    const tokenOk = expected && authToken === expected;
    if (!sameOrigin && !tokenOk) {
      return json({ ok: false, error: 'Unauthorized workflow dispatch' }, 403);
    }

    const brands = ['et', 'toi', 'health', 'marathon'].includes(unitId) ? [unitId] : ['et', 'toi', 'health', 'marathon'];
    const summary = await syncAllBrands(env, { brands, maxSteps: unitsConfig.policy.maxSteps });
    return json({
      ok: true,
      runtime: 'autogpt-bounded-executor',
      controlPlane: 'paperclip',
      workflow: targetWorkflow,
      brands,
      summary,
    });
  }

  if (targetWorkflow === 'plan-parity-audit') {
    const targetBrands = ['et', 'toi', 'health', 'marathon'].includes(unitId) ? [unitId] : ['et', 'toi', 'health', 'marathon'];
    const checks = {};
    for (const brand of targetBrands) {
      const page = (PUBLIC_PAGES || []).find((p) => p.domain === brand);
      let liveReachable = false;
      let title = '';
      if (page) {
        try {
          const resp = await fetch(page.url, { headers: { 'user-agent': 'TimesRAG-Audit/1.0' }, signal: AbortSignal.timeout(6000) });
          liveReachable = resp.ok;
          if (resp.ok) {
            const html = await resp.text();
            title = extractHtmlAndLinks(html, page.url).title || '';
          }
        } catch {
          liveReachable = false;
        }
      }
      const status = await getOrchestrationStatus(env);
      const t = status.telemetry[brand] || {};
      checks[brand] = {
        bound: Boolean(t.bound),
        articles: t.articles || 0,
        vectors: t.vectors || 0,
        officialUrl: page?.url || null,
        liveReachable,
        officialTitle: title.slice(0, 120),
      };
    }
    return json({
      ok: true,
      runtime: 'autogpt-bounded-executor',
      controlPlane: 'paperclip',
      workflow: targetWorkflow,
      unit: unitId,
      verified: Object.values(checks).every((c) => c.bound && c.articles > 0 && c.liveReachable),
      checks,
    });
  }

  if (targetWorkflow === 'answer-verification') {
    const probes = {
      et: 'ET Prime membership plans and benefits',
      toi: 'TOI+ subscription plan price and ad-free benefits',
      health: 'What Times Health+ programmes are available and how do I verify the current timetable?',
      marathon: 'Which Times Marathon editions are currently open for registration and what event-specific requirements apply?',
    };
    const targetBrands = ['et', 'toi', 'health', 'marathon'].includes(unitId) ? [unitId] : ['et', 'toi', 'health', 'marathon'];
    const reqOrigin = new URL(req.url).origin;
    const results = await Promise.all(
      targetBrands.map(async (brand) => {
        try {
          const probeReq = {
            method: 'POST',
            url: req.url,
            headers: new Headers({ Origin: reqOrigin, 'Content-Type': 'application/json' }),
            text: async () => JSON.stringify({ brand, question: probes[brand] }),
          };
          const res = await newsQuery(probeReq, env, (payload) => payload);
          const ok = Boolean(
            res?.answer &&
              Array.isArray(res.sources) &&
              res.sources.length > 0 &&
              Array.isArray(res.infoTiles) &&
              res.infoTiles.length > 0 &&
              Array.isArray(res.followUps) &&
              res.followUps.length > 0
          );
          return [brand, { verified: ok, engine: res?.engine || 'unknown', sources: res?.sources?.length || 0, followUps: res?.followUps?.length || 0 }];
        } catch (err) {
          return [brand, { verified: false, error: err?.message || 'probe_failed' }];
        }
      })
    );
    const checks = Object.fromEntries(results);
    return json({
      ok: true,
      runtime: 'autogpt-bounded-executor',
      controlPlane: 'paperclip',
      workflow: targetWorkflow,
      unit: unitId,
      verified: Object.values(checks).every((c) => c.verified),
      checks,
    });
  }

  if (targetWorkflow === 'shortlist-qa') {
    let kvOk = false;
    let roundTrip = false;
    if (env?.SHORTLISTS) {
      kvOk = true;
      try {
        const probeKey = 'qa:shortlist-probe';
        const stamp = { checkedAt: new Date().toISOString(), status: 'ok' };
        await env.SHORTLISTS.put(probeKey, JSON.stringify(stamp), { expirationTtl: 120 });
        const got = await env.SHORTLISTS.get(probeKey, 'json');
        roundTrip = got?.status === 'ok';
        await env.SHORTLISTS.delete(probeKey);
      } catch {
        roundTrip = false;
      }
    }
    return json({
      ok: true,
      runtime: 'autogpt-bounded-executor',
      controlPlane: 'paperclip',
      workflow: targetWorkflow,
      unit: unitId,
      verified: kvOk && roundTrip,
      checks: { shortlistsKvBound: kvOk, roundTripOk: roundTrip },
    });
  }

  return json({ ok: false, error: 'Unsupported request' }, 400);
}
