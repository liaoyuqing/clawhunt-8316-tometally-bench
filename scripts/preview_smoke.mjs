import { setTimeout as delay } from 'node:timers/promises';
import path from 'node:path';
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const siteDir = path.join(root, 'reference/tometally-site');
const viteEntry = pathToFileURL(path.join(siteDir, 'node_modules/vite/dist/node/index.js')).href;
const vite = await import(viteEntry);
const port = Number(process.env.PREVIEW_PORT || 4317);
const server = await vite.preview({ root: siteDir, preview: { port, strictPort: true } });
try {
  const localUrls = server.resolvedUrls?.local || [];
  if (!localUrls.length) throw new Error('Vite preview did not publish a local address');
  const url = localUrls[0].replace(/\/$/, '');
  let status = 0;
  let body = '';
  for (let i = 0; i < 30; i += 1) {
    try {
      const response = await fetch(url + '/');
      status = response.status;
      body = await response.text();
      if (status === 200 && body.includes('<div id="root">')) break;
    } catch {
      await delay(200);
    }
  }
  if (status !== 200) throw new Error('preview responded with status ' + status);
  const assetMatch = (await fs.readFile(path.join(siteDir, 'dist/index.html'), 'utf8')).match(/src="(\/assets\/[^"]+\.js)"/);
  let assetStatus = 0;
  if (assetMatch) assetStatus = (await fetch(url + assetMatch[1])).status;
  if (assetMatch && assetStatus !== 200) throw new Error('preview asset responded with status ' + assetStatus);
  const summary = { preview_started: true, index_status: status, built_asset_status: assetStatus || 'not-listed', port };
  console.log(JSON.stringify(summary));
  await fs.mkdir(path.join(root, 'rubric/evidence'), { recursive: true });
  await fs.writeFile(path.join(root, 'rubric/evidence/preview-smoke.json'), JSON.stringify({ ...summary, checked_at: new Date().toISOString() }, null, 2) + '\n');
} finally {
  await new Promise((resolve) => server.httpServer.close(resolve));
}
