# Chladni Lily

A lily whose spots are sand on a vibrating petal. One HTML file, WebGL2, no assets.

Every grain is simulated. It slides to the nodal lines of the standing wave its petal is ringing in,
`cos(mπx)·cos(nπy) − cos(nπx)·cos(mπy) = 0`, and the petal itself flutters in that mode shape.
Change the pitch and the pattern migrates. Strike it and the sand jumps, then rains off the rim.

![At rest](shots/preview-rest.png)

## Run

Open `index.html` in a browser. No build step, no network.

| Input | Effect |
| --- | --- |
| Move | Tune: the pitch follows the cursor |
| Click / Space | Strike the petals |
| ← → | Step through the modes |
| L | Listen: hum at it and it follows your voice (asks for the microphone) |
| 1–5 | Variety |

URL options: `?hud=1` shows the mode read-out, `?seed=123` fixes the garden, `?v=3` picks the variety, `?k=7` the mode.

## Video

`video/` is a [HyperFrames](https://hyperframes.heygen.com) project that renders the same simulation to MP4,
frame by frame. The film is a pure function of timeline time: a paused GSAP tween drives the simulation
to each frame's time, so any frame can be reproduced from the seed.

```sh
python3 tools/build-video.py                       # regenerate video/index.html and the chime track from index.html
cd video && npx hyperframes render -o chladni-lily.mp4
```

The sound is the chime the piece plays on a strike (a mode rings at `30 Hz × (m² + n²)`), rendered offline.
The committed composition was built with `NOAA=1` (no MSAA) because this render ran on software GL; on a GPU, build without it.

## Layout

- `index.html` — the piece
- `video/` — HyperFrames composition, vendored GSAP, chime track, rendered film
- `tools/` — headless capture and checks (Playwright), and the video build
- `shots/` — stills

## License

MIT, see `LICENSE`. GSAP (vendored in `video/vendor/`) is under its own license.
