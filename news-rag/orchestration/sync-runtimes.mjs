import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(new URL('../../', import.meta.url).pathname);
const paperclipCfg = JSON.parse(await fs.readFile(path.join(ROOT, '.paperclip/config.json'), 'utf8'));
const unitsCfg = JSON.parse(await fs.readFile(path.join(ROOT, 'news-rag/orchestration/units.json'), 'utf8'));

async function probe(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(1500) });
    return { reachable: true, status: r.status };
  } catch (e) {
    return { reachable: false, error: e.message };
  }
}

const [paperclipHealth, autogptHealth, liveOrch] = await Promise.all([
  probe(`${paperclipCfg.paperclipUrl}/api/health`),
  probe(`${paperclipCfg.autogptApiUrl}/health`),
  probe('https://anchit-tandon.com/et-telecalling/api/orchestration'),
]);

const report = {
  checkedAt: new Date().toISOString(),
  repo: paperclipCfg.repo,
  controlPlane: paperclipCfg.controlPlane,
  unitsEnabled: unitsCfg.enabled,
  unitCount: unitsCfg.units.length,
  approvalGates: [...new Set([...paperclipCfg.requireHumanApprovalFor, ...unitsCfg.policy.requireHumanApproval])],
  localPaperclip: paperclipHealth,
  localAutogpt: autogptHealth,
  productionControlPlane: liveOrch,
};

console.log(JSON.stringify(report, null, 2));
