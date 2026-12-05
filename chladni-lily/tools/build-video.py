"""Build the HyperFrames composition (video/index.html) from the piece, plus its chime track.

The piece is a wall-clock WebGL loop; HyperFrames seeks a paused GSAP timeline frame by frame.
So the build keeps the piece's simulation code, replaces its clock with a proxy tween whose
onUpdate fast-forwards the simulation to the timeline time, and scripts the strikes and mode
changes. Same seed, same steps -> same pixels for the same frame.
"""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'video'
FILM = 24                      # seconds
FPS = 30
W, H = 1280, 720
F0 = 30                        # Hz, as in the piece: a mode (m, n) rings at F0 * (m^2 + n^2)
# (time, 'strike' | mode index)  -- mode index into the piece's MODES table
EVENTS = [(4.0, 'strike'), (6.5, 7), (10.0, 'strike'), (12.5, 10), (16.0, 'strike'), (18.0, 5), (20.5, 'strike')]
MODES = [[2, 1], [3, 1], [3, 2], [4, 1], [4, 2], [5, 2], [5, 3], [6, 2], [6, 3], [7, 3], [7, 4], [8, 4], [9, 4], [10, 5]]

src = (ROOT / 'index.html').read_text(encoding='utf-8')
js = src.split('<script>')[1].split('</script>')[0]
def rep(a, b):
    global js
    assert a in js, a
    js = js.replace(a, b)
import re
rep("preserveDrawingBuffer: Q.has('freeze')", "preserveDrawingBuffer: true")
import os
if os.environ.get('NOAA'):                                                    # software GL: 4x MSAA on float targets is the slow part
    rep("Math.min(4, gl.getParameter(gl.MAX_SAMPLES) | 0)", "1")
rep("((Math.random() * 4294967296) >>> 0)", "7")                                   # fixed seed: the same garden every render
js = re.sub(r"\n  testPitch\(f\) \{[^\n]*\},\n", "\n", js)
js = re.sub(r"let last = performance\.now\(\);.*?\}\)\(last\);", "", js, flags=re.S)        # no wall-clock loop: the timeline drives the film
rep("if (!Q.has('hud')) document.querySelectorAll('.t').forEach(e => e.remove());", "")
driver = f"""
// ───── HyperFrames driver: the film is a function of timeline time ─────
const FILM = {FILM}, EVENTS = {EVENTS!r}; let ev = 0;
function renderAt(t) {{
  if (t < time - 1e-4) {{ initSim(); ev = 0; }}                       // a backward seek restarts from the seed
  const n = Math.round((t - time) * 60);
  for (let i = 0; i < n; i++) step(1 / 60);
  while (ev < EVENTS.length && EVENTS[ev][0] <= time + 1e-6) {{ const e = EVENTS[ev++]; if (e[1] === 'strike') strike(); else setMode(e[1]); }}
  render();
}}
autoT = 1e9;
const proxy = {{ t: 0 }}, tl = gsap.timeline({{ paused: true }});
tl.to(proxy, {{ t: FILM, duration: FILM, ease: 'none', onUpdate: () => renderAt(proxy.t) }}, 0);
window.__timelines.main = tl;
tl.seek(0);
"""
i = js.rstrip().rfind('})();')
js = js[:i] + driver + js[i:]
html = f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={W}, height={H}" />
    <title>Chladni Lily</title>
    <script src="vendor/gsap.min.js"></script>
    <style>
      html, body {{ margin: 0; width: {W}px; height: {H}px; overflow: hidden; background: #000; }}
      #root {{ position: relative; width: {W}px; height: {H}px; overflow: hidden; background: #000; }}
      #gl {{ position: absolute; left: 0; top: 0; width: {W}px; height: {H}px; display: block; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{FILM}" data-fps="{FPS}" data-width="{W}" data-height="{H}">
      <canvas id="gl" class="clip" data-start="0" data-duration="{FILM}" data-track-index="0"></canvas>
      <audio id="chime" class="clip" data-start="0" data-duration="{FILM}" data-track-index="1" src="assets/chime.wav"></audio>
    </div>
    <script>{js}</script>
  </body>
</html>
"""
(OUT / 'index.html').write_text(html, encoding='utf-8')
print('wrote', OUT / 'index.html', len(html), 'bytes')

# ───── the sound: the same chime the piece plays on a strike, rendered offline ─────
import math, wave
import numpy as np
SR = 48000
n = FILM * SR
x = np.zeros(n)
k = 4
for t0, what in EVENTS:
    if what != 'strike':
        k = what
        continue
    f = F0 * (MODES[k][0] ** 2 + MODES[k][1] ** 2)
    vol = min(0.26, max(0.05, 0.26 * math.sqrt(300 / f)))
    i0 = int(t0 * SR); t = np.arange(min(int(3.6 * SR), n - i0)) / SR
    g = np.where(t < 0.012, 0.0001 * (vol / 0.0001) ** (np.minimum(t, 0.012) / 0.012), vol * (0.0001 / vol) ** (np.maximum(t - 0.012, 0) / (3.4 - 0.012)))
    y = np.zeros_like(t)
    for m, a, d in [(1, 1, 3.4), (2.0, 0.32, 2.3), (3.01, 0.11, 1.5), (5.43, 0.05, 0.7)]:
        y += a * (0.0001 / a) ** (t / d) * np.sin(2 * np.pi * f * m * t)
    x[i0:i0 + len(t)] += g * y
    rng = np.random.default_rng(int(t0 * 1000))                        # the hiss of the sand falling
    h = rng.standard_normal(len(t)); h = np.convolve(h, np.ones(10) / 10, mode='same')
    env = np.minimum(1, t / 0.03) * np.exp(-t / 0.55)
    x[i0:i0 + len(t)] += h * env * 0.045
x *= 0.5
D = int(0.29 * SR)
wetL = np.zeros(n); wetR = np.zeros(n); tap = x.copy()
for j in range(1, 14):
    tap = np.concatenate([np.zeros(D), tap[:-D]]) * 0.4
    wetL += tap; wetR += np.concatenate([np.zeros(D + 420), tap[:-(D + 420)]])
L = x + 0.32 * wetL; R = x + 0.32 * wetR
peak = max(np.abs(L).max(), np.abs(R).max()); g = 0.8 / peak if peak > 0 else 1
pcm = (np.stack([L, R], axis=1) * g * 32767).astype('<i2')
(OUT / 'assets').mkdir(exist_ok=True)
with wave.open(str(OUT / 'assets' / 'chime.wav'), 'wb') as wf:
    wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(SR); wf.writeframes(pcm.tobytes())
print('wrote chime.wav', len(pcm) / SR, 's, peak', round(float(peak), 3))
