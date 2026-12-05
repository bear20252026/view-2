import { chromium } from '/usr/local/lib/node_modules/playwright/index.mjs';
const out = new URL('../shots/', import.meta.url).pathname;
const VW = Number(process.env.VW || 1280), VH = Number(process.env.VH || 720), TAG = process.env.TAG || '', Q = process.env.Q || '';
// jobs: "t:3.5" advance to a time, "k:4" set the mode index, "strike" hit the plate, "shot:name"
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: VW, height: VH } });
let errs = 0;
page.on('console', m => console.log('[console]', m.type(), m.text()));
page.on('pageerror', e => { errs++; console.log('[pageerror]', e.message); });
await page.goto(''+new URL('../index.html', import.meta.url).href+'?seed=7&freeze=1' + Q);
for (let i = 0; i < 240 && !errs; i++) { if (await page.evaluate(() => !!window.__pb)) break; await new Promise(r => setTimeout(r, 500)); }
if (errs) { console.log('aborting: page errors'); await browser.close(); process.exit(1); }
await page.evaluate(() => { const pb = window.__pb; pb.ptr.has = false; pb.ptr.t = -100; });
for (const job of process.argv.slice(2)) {
  const [cmd, arg] = job.split(':');
  if (cmd === 't' || cmd === 'd' || cmd === 'k' || cmd === 'strike') {
    const st = await page.evaluate(([cmd, arg]) => { const pb = window.__pb; if (cmd === 't' || cmd === 'd') { const n = Math.round(((cmd === 't' ? Number(arg) - pb.state.t : Number(arg))) * 60); for (let i = 0; i < n; i++) pb.step(1 / 60); } else if (cmd === 'k') pb.setMode(Number(arg)); else pb.strike(); return pb.state; }, [cmd, arg]);
    console.log(job, JSON.stringify(st));
  } else if (cmd === 'shot') {
    await page.evaluate(() => window.__pb.render());
    await page.screenshot({ path: out + '/' + arg + '.png', timeout: 180000 });
  }
}
await browser.close();
