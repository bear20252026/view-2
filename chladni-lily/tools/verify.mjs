import { chromium } from '/usr/local/lib/node_modules/playwright/index.mjs';
const out = new URL('../shots/', import.meta.url).pathname;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const open = async (w, h, q) => {
  const page = await browser.newPage({ viewport: { width: w, height: h } }); const errs = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') { errs.push(m.text()); console.log('[console]', m.type(), m.text()); } });
  page.on('pageerror', e => { errs.push(e.message); console.log('[pageerror]', e.message); });
  await page.goto(new URL('../index.html', import.meta.url).href + '?seed=7' + q);
  for (let i = 0; i < 240; i++) { if (await page.evaluate(() => !!window.__pb)) break; await new Promise(r => setTimeout(r, 500)); }
  return { page, errs };
};
const shot = async (page, name) => { await page.evaluate(() => window.__pb.render()); await page.screenshot({ path: out + '/' + name + '.png', timeout: 180000 }); };
const st = page => page.evaluate(() => window.__pb.state);
// 1) opening, auto-evolution, varieties
const a = await open(1280, 720, '&freeze=1');
await a.page.evaluate(() => { const pb = window.__pb; pb.ptr.has = false; pb.ptr.t = -100; });
const adv = (t) => a.page.evaluate(t => { const pb = window.__pb; const n = Math.round((t - pb.state.t) * 60); for (let i = 0; i < n; i++) pb.step(1 / 60); return pb.state; }, t);
for (const t of [0.4, 1.3, 3]) { console.log('t=' + t, JSON.stringify(await adv(t))); await shot(a.page, 'open' + t); }
for (const t of [6, 12, 18, 24]) console.log('auto t=' + t, JSON.stringify((await adv(t)).k));
for (const v of [2, 3, 4, 5]) { await a.page.evaluate(v => window.__pb.setVariety(v), v); await adv(28 + v); await shot(a.page, 'var' + v); }
await a.page.evaluate(() => window.__pb.setVariety(0));
// 2) real user gesture: click = strike + audio, then the microphone
await a.page.mouse.move(640, 300); await a.page.mouse.down(); await a.page.mouse.up();
await a.page.evaluate(() => { const pb = window.__pb; for (let i = 0; i < 30; i++) pb.step(1 / 60); });
console.log('after click', JSON.stringify(await st(a.page)));
await a.page.evaluate(() => window.__pb.toggleListen());
await new Promise(r => setTimeout(r, 1500));
for (let i = 0; i < 6; i++) { await a.page.evaluate(() => { const pb = window.__pb; for (let i = 0; i < 20; i++) pb.step(1 / 60); }); await new Promise(r => setTimeout(r, 250)); }
console.log('listening', JSON.stringify(await st(a.page)), await a.page.evaluate(() => (document.getElementById('listen') || {}).textContent || 'no label (text is off by default)'));  // the piece hides its text unless ?hud=1
console.log('errors A:', a.errs.length);
await a.page.close();
// 3) portrait
const b = await open(390, 844, '&freeze=1');
await b.page.evaluate(() => { const pb = window.__pb; pb.ptr.has = false; pb.ptr.t = -100; for (let i = 0; i < 480; i++) pb.step(1 / 60); });
await shot(b.page, 'portrait'); console.log('errors portrait:', b.errs.length);
await b.page.close();
// 4) real-time loop, resize
const c = await open(900, 600, '');
await new Promise(r => setTimeout(r, 20000));
console.log('realtime', JSON.stringify(await st(c.page)));
await c.page.setViewportSize({ width: 700, height: 500 }); await new Promise(r => setTimeout(r, 8000));
console.log('after resize', JSON.stringify(await st(c.page)), 'errors:', c.errs.length);
await browser.close();
