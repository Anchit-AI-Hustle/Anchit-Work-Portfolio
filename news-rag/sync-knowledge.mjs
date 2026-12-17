// Authorized platform-wide knowledge & vector embedding sync CLI.
// Uses only public official RSS feeds, public official plan/event pages, and structured platform corpus.
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  BRAND_DB_CONFIG,
  EMBEDDING_MODEL,
  collectApprovedRecords,
  chunkText,
  sha256Hex,
} from './ingestor.mjs';

function resolveAuth() {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID || 'b480ae61b407c6ba187c20329be391f9';
  let token = process.env.CLOUDFLARE_API_TOKEN || '';
  if (!token) {
    try {
      const tomlPath = path.join(process.env.HOME || '', '.wrangler/config/default.toml');
      const raw = fs.readFileSync ? null : null; // handled async below
      void raw;
    } catch {
      // ignore
    }
  }
  return { account, token };
}

async function getTokenAndAccount() {
  const { account, token: envToken } = resolveAuth();
  if (envToken) return { account, token: envToken };
  const toml = await fs.readFile(path.join(process.env.HOME || '', '.wrangler/config/default.toml'), 'utf8');
  const m = toml.match(/oauth_token\s*=\s*"([^"]+)"/);
  if (!m) throw new Error('Set CLOUDFLARE_API_TOKEN or log in via wrangler');
  return { account, token: m[1] };
}

async function cfD1Batch(account, token, dbId, statements) {
  const payload = statements.length === 1 ? statements[0] : { batch: statements };
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/d1/database/${dbId}/query`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  );
  const data = await res.json();
  if (!res.ok || !data.success || data.result?.some((x) => !x.success)) {
    throw new Error(`D1 batch failed (${res.status}): ${JSON.stringify(data.errors || data.result?.[0]?.error)}`);
  }
  return data.result;
}

async function cfAiEmbed(account, token, texts) {
  const vectors = [];
  for (let i = 0; i < texts.length; i += 20) {
    const batch = texts.slice(i, i + 20);
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/ai/run/${EMBEDDING_MODEL}`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: batch }),
      }
    );
    const data = await res.json();
    if (!res.ok || !data.success || !Array.isArray(data.result?.data)) {
      throw new Error(`Workers AI embed failed (${res.status})`);
    }
    for (const v of data.result.data) {
      vectors.push(v.map((n) => Number(n.toFixed(5))));
    }
  }
  return vectors;
}

async function cfVectorizeUpsert(account, token, indexName, vectors) {
  if (!vectors.length) return;
  for (let i = 0; i < vectors.length; i += 100) {
    const ndjson = vectors.slice(i, i + 100).map((v) => JSON.stringify(v)).join('\n');
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/vectorize/v2/indexes/${indexName}/upsert`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/x-ndjson',
        },
        body: ndjson,
      }
    );
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(`Vectorize upsert failed (${res.status}): ${JSON.stringify(data.errors)}`);
    }
  }
}

async function main() {
  const { account, token } = await getTokenAndAccount();
  const argBrands = process.argv.slice(2).filter((b) => Object.hasOwn(BRAND_DB_CONFIG, b));
  const brands = argBrands.length ? argBrands : Object.keys(BRAND_DB_CONFIG);

  const report = {};
  for (const brand of brands) {
    const cfg = BRAND_DB_CONFIG[brand];
    const records = await collectApprovedRecords(brand, { maxFeeds: 10, itemsPerFeed: 14 });
    let articlesOk = 0;
    let chunksOk = 0;
    let vectorsOk = 0;
    const vectorizePayload = [];

    for (const rec of records) {
      const articleId = await sha256Hex(rec.url);
      const displayUrl = rec.canonicalUrl || rec.url.split('#')[0];
      const chunks = chunkText(rec.text);
      if (!chunks.length) continue;

      const vectors = await cfAiEmbed(account, token, chunks.map((t) => `${rec.title}. ${t}`));
      const stm = [
        { sql: 'DELETE FROM chunk_vectors WHERE chunk_id IN (SELECT id FROM chunks WHERE article_id=?)', params: [articleId] },
        { sql: 'DELETE FROM chunk_search WHERE chunk_id IN (SELECT id FROM chunks WHERE article_id=?)', params: [articleId] },
        { sql: 'DELETE FROM chunks WHERE article_id=?', params: [articleId] },
        {
          sql: "INSERT INTO articles(id,url,title,section,published_at,updated_at,access,approved_for_answers) VALUES(?,?,?,?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET url=excluded.url,title=excluded.title,section=excluded.section,published_at=excluded.published_at,updated_at=excluded.updated_at,access='public',approved_for_answers=1",
          params: [articleId, rec.url, rec.title.slice(0, 300), rec.section, rec.published_at, rec.updated_at, 'public'],
        },
      ];

      for (let i = 0; i < chunks.length; i++) {
        const chunkId = `${articleId}:${i}`;
        const text = chunks[i];
        stm.push(
          { sql: 'INSERT INTO chunks(id,article_id,ordinal,text) VALUES(?,?,?,?)', params: [chunkId, articleId, i, text] },
          { sql: 'INSERT INTO chunk_search(chunk_id,text) VALUES(?,?)', params: [chunkId, `${rec.title}. ${text}`] },
          {
            sql: 'INSERT INTO chunk_vectors(chunk_id,model,dims,vector_json,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(chunk_id) DO UPDATE SET model=excluded.model,dims=excluded.dims,vector_json=excluded.vector_json,updated_at=excluded.updated_at',
            params: [chunkId, EMBEDDING_MODEL, vectors[i].length, JSON.stringify(vectors[i]), rec.updated_at],
          }
        );
        vectorizePayload.push({
          id: `${brand}:${chunkId.slice(0, 48)}`,
          values: vectors[i],
          metadata: {
            brand,
            chunk_id: chunkId,
            url: displayUrl.slice(0, 300),
            title: rec.title.slice(0, 180),
            published_at: rec.published_at,
          },
        });
        chunksOk++;
        vectorsOk++;
      }

      await cfD1Batch(account, token, cfg.dbId, stm);
      articlesOk++;
    }

    await cfVectorizeUpsert(account, token, 'times-rag-vectors', vectorizePayload);

    const runId = (await sha256Hex(`${brand}:${Date.now()}`)).slice(0, 32);
    await cfD1Batch(account, token, cfg.dbId, [
      {
        sql: 'INSERT INTO ingest_runs(id,brand,source,items_processed,status,details,created_at) VALUES(?,?,?,?,?,?,?)',
        params: [runId, brand, 'cli-platform-sync', articlesOk, 'ok', JSON.stringify({ chunksOk, vectorsOk }), new Date().toISOString()],
      },
    ]);

    report[brand] = { articlesOk, chunksOk, vectorsOk };
    console.log(`[sync-knowledge] ${brand}: ${articlesOk} articles, ${chunksOk} chunks, ${vectorsOk} vectors`);
  }

  console.log(JSON.stringify({ ok: true, report }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
