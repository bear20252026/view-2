import { chromium } from '/usr/local/lib/node_modules/playwright/index.mjs';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[console]', m.type(), m.text()); });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(''+new URL('../index.html', import.meta.url).href+'?seed=7&freeze=1');
for (let i = 0; i < 240; i++) { if (await page.evaluate(() => !!window.__pb)) break; await new Promise(r => setTimeout(r, 500)); }
await page.mouse.move(320, 180); await page.mouse.down(); await page.mouse.up();
await page.evaluate(() => { const pb = window.__pb; pb.ptr.has = false; pb.ptr.t = -100; return pb.toggleListen(); });
await new Promise(r => setTimeout(r, 1200));
const log = [];
for (let i = 0; i < 30; i++) {
  const s = await page.evaluate(() => { const pb = window.__pb; for (let i = 0; i < 6; i++) pb.step(1 / 60); return [pb.micLevel().toFixed(3), pb.state.heard, pb.state.mode.join('/')]; });
  log.push(s.join(' ')); await new Promise(r => setTimeout(r, 120));
}
console.log(log.join(' | '));
await browser.close();
