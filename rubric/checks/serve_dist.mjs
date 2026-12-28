import fs from 'node:fs/promises';
import path from 'node:path';

export const TEST_ORIGIN = 'https://tometally.example';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon'
};

/**
 * Serves a built dist directory to Chromium through request interception.
 * This keeps scoring deterministic and makes every non-test-origin request visible.
 */
export async function mountDist(page, distDir) {
  const root = path.resolve(distDir);
  const external = [];
  const requests = [];
  const failed = [];
  const consoleErrors = [];
  const pageErrors = [];

  page.on('pageerror', (error) => pageErrors.push(String(error && error.message ? error.message : error)));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('requestfailed', (request) => {
    failed.push({ url: request.url(), reason: request.failure()?.errorText || 'unknown' });
  });

  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const isExternal = url.origin !== TEST_ORIGIN;
    requests.push({ path: url.pathname, method: request.method(), resourceType: request.resourceType(), external: isExternal });
    if (isExternal) {
      external.push(request.url());
      await route.abort('blockedbyclient');
      return;
    }
    if (request.method() !== 'GET') {
      await route.fulfill({ status: 405, contentType: 'text/plain', body: 'Method not allowed' });
      return;
    }
    let relative = decodeURIComponent(url.pathname);
    if (relative === '/' || relative === '') relative = '/index.html';
    const filePath = path.resolve(root, '.' + relative);
    if (filePath !== root && !filePath.startsWith(root + path.sep)) {
      await route.fulfill({ status: 403, contentType: 'text/plain', body: 'Forbidden' });
      return;
    }
    try {
      const body = await fs.readFile(filePath);
      const contentType = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
      await route.fulfill({ status: 200, contentType, body });
    } catch {
      await route.fulfill({ status: 404, contentType: 'text/plain', body: 'Not found' });
    }
  });

  return { external, requests, failed, consoleErrors, pageErrors };
}

export async function openFreshPage(context, distDir, viewport = { width: 1440, height: 900 }) {
  const page = await context.newPage();
  await page.setViewportSize(viewport);
  const recorder = await mountDist(page, distDir);
  await page.goto(TEST_ORIGIN + '/', { waitUntil: 'load' });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  return { page, recorder };
}
