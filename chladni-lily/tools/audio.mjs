import { chromium } from '/usr/local/lib/node_modules/playwright/index.mjs';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[console]', m.type(), m.text()); });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(''+new URL('../index.html', import.meta.url).href+'?seed=7&freeze=1');
for (let i = 0; i < 240; i++) { if (await page.evaluate(() => !!window.__pb)) break; await new Promise(r => setTimeout(r, 500)); }
console.log('synthetic pitch:', JSON.stringify(await page.evaluate(() => [110, 150, 220, 330, 440, 660, 880, 1200].map(f => [f, Math.round(window.__pb.testPitch(f))]))));
await page.mouse.move(320, 180); await page.mouse.down(); await page.mouse.up();
await page.evaluate(() => window.__pb.toggleListen());
await new Promise(r => setTimeout(r, 1200));
const lv = [];
for (let i = 0; i < 12; i++) { lv.push(+(await page.evaluate(() => window.__pb.micLevel())).toFixed(4)); await new Promise(r => setTimeout(r, 250)); }
console.log('fake mic level over 3 s:', JSON.stringify(lv));
console.log('state', JSON.stringify(await page.evaluate(() => window.__pb.state)));
await browser.close();
