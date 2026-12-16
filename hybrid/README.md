# Shader Lab

The lab uses widget models from `public/theme-demo.js` independently of the device queue. It sends no data over the network. For installation, see [theme packages](../docs/theme-packages.md) and `themes/fjord`, `themes/pelagia`, `themes/umbra`. The controller does not execute arbitrary package GLSL.

From the repository root, build a standalone HTML file for a WebGL 2 browser:

```sh
node hybrid/preview.cjs /tmp/tg-light --html
```

Open `/tmp/tg-light/lab.html` to compare scenes at the same phase, paused or in motion, with or without data. Playback defaults to the display refresh rate. `hybrid(canvas, sources)` takes trusted sources and returns `draw(name, id, slide, phase, show)` for a single page. Phase is a fraction of a five-second cycle. The shared `common.glsl` fragment shader combines with each theme's `scene` function. WebGL draws the background and Canvas 2D adds labels.

## Export

Install Chrome, then run `npm ci` and `npm install --no-save puppeteer-core@24` from the repository root. Set `CHROME` to override the executable path. Export allows software rendering via SwiftShader. Use trusted local code only.

```sh
node hybrid/preview.cjs /tmp/tg-light --check
node hybrid/preview.cjs /tmp/tg-light
node -p "JSON.stringify(require('./public/theme-demo')('active')['host-resources'])" > /tmp/hosts.json
node hybrid/preview.cjs /tmp/tg-light --render fjord host-resources /tmp/hosts.json
```

`--check` creates three PNG grids of 15 combinations each. The full run also creates first-page GIFs for each scene and two comparison strips. Individual GIFs use `dashboard/motion-gif.js`; preview strips use per-frame palettes. `--render` accepts `fjord`, `pelagia` or `umbra`, a widget ID and model JSON. Supply one page or up to three slides of 15 or 20 seconds each. Rotation keeps 33 FPS throughout.

## Typography

`fonts/` includes Oswald 600 (fjord), Comfortaa 700 (pelagia) and Exo 2 700 (umbra) under SIL OFL 1.1. WOFF2 sources are `@fontsource/oswald`, `@fontsource/comfortaa` and `@fontsource/exo-2`, version 5.3.1. The standalone HTML embeds Latin and Cyrillic subsets and licenses for offline use. Wait for `window.ready` before drawing. See `type.js` for data styling and `zoom.gif` for a 2× preview without smoothing.
