import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSiteServer } from '../server.js';

async function fixture(t, options = {}) {
  const app = createSiteServer({ statsCsvPath: null, ...options });
  t.after(() => app.close());
  app.server.listen(0, '127.0.0.1');
  await once(app.server, 'listening');
  return { ...app, origin: `http://127.0.0.1:${app.server.address().port}` };
}

test('HTML pages show recorded visit totals without presence or shared cursors', async t => {
  const folder = mkdtempSync(join(tmpdir(), 'chicomint-html-stats-'));
  const csv = join(folder, 'stats.csv');
  writeFileSync(csv, 'day,hits,views,bandwidth\n2026-09-19,25713,15218,1000\n');
  let now = Date.UTC(2026, 8, 21, 12);
  const app = await fixture(t, { statsCsvPath: csv, statsTrustedProxies: ['127.0.0.1'],
    statsIpHeader: 'x-real-ip', statsOptions: { now: () => now } });
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const get = async (path, ip = '1.2.3.4', method = 'GET') => {
    const response = await fetch(app.origin + path, { method, headers: { 'X-Real-IP': ip } });
    assert.equal(response.status, 200);
    return response.text();
  };
  await get('/style.css');
  await get('/health');
  await get('/', '1.2.3.4', 'HEAD');
  for (const path of ['/', '/blogs', '/credits', '/drawings', '/project', '/chess', '/cat', '/all_blog']) {
    const html = await get(path);
    assert.match(html, /data-presence-stat="visits"[^>]*>15,219</);
    assert.doesNotMatch(html, /On-site:|data-presence-stat="online"|cursor\/client\.js|cursor\.css/);
  }
  assert.match(await get('/credits', '5.6.7.8'), /data-presence-stat="visits"[^>]*>15,220</);
  now += 3600000;
  assert.match(await get('/blogs'), /data-presence-stat="visits"[^>]*>15,221</);
  await app.close();
  const visits = readFileSync(csv, 'utf8').trim().split('\n').slice(1)
    .reduce((sum, row) => sum + Number(row.split(',')[2]), 0);
  assert.equal(visits, 15221);
});

test('retired presence assets and backend files are not published', async t => {
  const app = await fixture(t);
  for (const path of ['/server.js', '/database.js', '/data/visitors.sqlite', '/package.json', '/.env', '/node_modules/ws/package.json', '/media/../database.js', '/discord-status.js', '/discord-presence.js', '/api/discord/status', '/api/discord/events', '/systems/package.json', '/systems/server.js', '/draw/database.js', '/draw/api.js', '/draw/worker.js', '/visit/stats.csv', '/visit/stats.js', '/cursor/server.js', '/site/http.js']) {
    assert.equal((await fetch(app.origin + path)).status, 404, path);
  }
  for (const path of ['/', '/health', '/math/', '/draw/board.js', '/draw/gallery.js', '/site/style.css', '/style.css', '/robots.txt', '/sitemap.xml', '/media/miku-miku-oo-ee-oo/Normal_96.gif']) {
    const response = await fetch(app.origin + path);
    assert.equal(response.status, 200, path);
    await response.arrayBuffer();
  }
  for (const path of ['/presence', '/realtime.js', '/cursor/client.js', '/cursor/style.css', '/cursor.css', '/sakura.css', '/sakura-dark.css', '/site/sakura.css', '/site/sakura-dark.css', '/visitor-stats.css', '/visit/style.css', '/drawing-fullscreen.css', '/draw/fullscreen.css']) {
    assert.equal((await fetch(app.origin + path)).status, 404, path);
  }
  assert.equal((await fetch(app.origin + '/d/')).status, 404);
});
