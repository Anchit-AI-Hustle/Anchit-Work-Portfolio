import unitsConfig from './units.json' with { type: 'json' };
import { syncAllBrands } from '../ingestor.mjs';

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

  if (targetWorkflow === 'plan-parity-audit' || targetWorkflow === 'answer-verification' || targetWorkflow === 'shortlist-qa') {
    const status = await getOrchestrationStatus(env);
    return json({
      ok: true,
      runtime: 'autogpt-bounded-executor',
      controlPlane: 'paperclip',
      workflow: targetWorkflow,
      unit: unitId,
      verified: Object.values(status.telemetry).every((t) => t.bound && t.articles > 0),
      telemetry: status.telemetry,
    });
  }

  return json({ ok: false, error: 'Unsupported request' }, 400);
}
