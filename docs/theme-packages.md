# Install and update theme packages

From the repository root on the controller host, install a directory containing `manifest.json` and `renderer.js`:

```bash
npm run theme -- install themes/my-theme
```

The CLI posts `{manifest, source}` as JSON to `POST /api/themes/install`. It reads `TG_BIND_ADDRESS` from the environment or `.env`. The default port is 47802. The server renders all five widgets before saving the theme, updating the catalog and returning `{ok:true,id,name}`. Reinstall with the same ID and name to update a theme. If rendering fails, the previous version keeps working.

## V1 format

See [Parliament's manifest](../themes/parliament/manifest.json). Keep `id` and `name` stable. `palette` contains five `#rrggbb` colors; the second controls edge lighting. `widget` selects the primary widget. Use `default` for `layout`, or `columns` for Paseo, `scales` for GitHub or `snake` for Uptime. `face` accepts `Sans`, `Sans Mono` or `Serif`. The kinetic cycle lasts five seconds at the rate set in `dashboard/timeline.js` (33 FPS).

`renderer.js` contains a drawing routine in a restricted JavaScript subset. Acorn parses it into a tree. Both renderers use the same interpreter without `eval`. The shared layout normally draws labels, values and statuses. The drawing receives width `w`, half-height `r`, a left-center origin, current `color`, phase `q` in radians, intensity `level` and a `sleep` flag. Some specialized layouts draw the entire widget themselves.

For custom compositions, add a `full` array to `manifest.json` containing the applicable IDs: `uptime`, `paseo`, `calendar`, `host-resources`, `github-activity`. These widgets use a top-left origin, `w=128` and `r=64`. The background is filled with `B`. Draw all data, including errors and missing values. For example:

```js
if (id === 'calendar') {
  const hour = sample('clock');
  if (hour !== null) tx(hour, 64, 56, 32, W, 122);
}
```

### Drawing API

- `id` identifies the widget, `t` goes from 0 to 1 per cycle and `pressure` represents overall activity. Colors include palette entries `B`, `C`, `D`, `E`, `F` and `W`, `K`, `red`, `blue`, `gold`, `mint`, `grey`.
- `sample('rows', i, 'agents', 0)` reads a scalar from the current page. Missing fields return `null`. See [demo data](../public/theme-demo.js) for the model. The controller switches pages.
- Drawing commands include `rect(x,y,w,h,c)`, `oval(x,y,rx,ry,c)`, `dot(x,y,r,c)`, `poly(c,x1,y1,x2,y2,x3,y3)`, `path(c,width,x1,y1,x2,y2)`, `tx(value,x,y,size,c,maxWidth)` and `translate(dx,dy)`. Add coordinate pairs to `poly` and `path` as needed. Use hex colors.
- Supported syntax: `const`, `if/else`, ternaries, numbers, strings up to 32 characters, `true`, `false`, `null`, numeric `+`, `-`, `*`, `/`, `%`, `!`, `<`, `>`, `===`, `!==`, and `sin`, `cos`, `min`, `max`, `abs`, `round`, `floor`. Repeat with `times(5, i => { ... })` using a constant count from 1 to 64. Property access, arbitrary functions, imports and system APIs are unavailable.
- Limits per draw: 256 commands, 12,000 tree operations after loop expansion and depth 48. Source is limited to 16,384 characters.

## V2 hybrid packages

See `themes/fjord`, `themes/pelagia` and `themes/umbra`. Each folder has `scene.glsl` and a `manifest.json` with `apiVersion: 2`, `id`, `name`, `version`, `widget`, `palette` and `style`. Three reusable overlay styles are `fjord` (Oswald), `pelagia` (Comfortaa) and `umbra` (Exo 2). Each uses local fonts with Cyrillic support.

Prepare trusted local shaders on a machine with Chrome. Run the following from the repository root. Set `CHROME` if the executable is not `/usr/bin/google-chrome`. The controller container uses Canvas without a browser.

```sh
npm ci
npm install --no-save puppeteer-core@24
npm run theme -- install themes/fjord
npm run theme -- preview fjord calendar active /tmp/fjord-check.gif
```

The fragment shader defines `vec3 scene(vec2 uv)` after `hybrid/common.glsl`. The origin is at the lower left. `time` runs from zero to 2π in five seconds. Each `(power, alarm)` pair in `hybrid/player.js` gets 165 frames at 33 FPS. `signals` in `hybrid/engine.js` maps activity to calm, medium, peak, warning or alarm. The lab uses continuous parameters. The controller selects the nearest activity level or an alert state and draws current values and statuses on top.

The optional `layers` array adds up to eight transparent layers, ordered back to front. Example: `{"file":"bird.png","frames":10,"x":6,"y":32,"drift":8}`. Place the PNG beside the manifest. Use a horizontal strip of equal frames, each up to 128×128. For example, use 1–50 frames for a short sprite loop. `x` and `y` locate the top-left corner in screen pixels. `drift` sets horizontal parallax amplitude. Data appears above the layers. Without layers the shader alone provides the background.

The CLI sends base64 frames in `source`. Each frame contains a 768-byte RGB palette and 16,384 index bytes, totaling 14,150,400 bytes at 33 FPS across five states before base64 encoding. Older atlases remain readable for migration; rebuild from shaders for smoother motion. The controller does not execute submitted shader or JavaScript code directly. It validates all five widgets and updates the registry atomically. Back up all of `runtime/themes`, including `.frames` files. The gallery fetches visible atlases separately by SHA-256.

For a calendar page without `clock`, display the entire `sample('duration')` string, including its localized units. Use numeric `sample('minutes')` for calculations.

### V2 custom overlays (Afterglow)

Add a restricted V1 `renderer.js` beside `scene.glsl`. The installer includes it in `manifest.ui`. The server validates the program again and sends the parsed tree to the gallery. Older controllers ignore `ui`. Without the file, the regular V2 style applies. `full` selects the widgets drawn by the program (all five by default); others use `style`.

The renderer draws the GLSL atlas with baked PNGs first, then executes commands in order without clearing the background. Draw before or after `tx`; text coordinates specify the center in pixels. `style` selects the built-in font. Optional `face` overrides it with a V1 DejaVu variant. `sample('power')` and `sample('alarm')` expose values before playback quantization. V1 program and GIF limits apply. Preview a package locally with:

```sh
node skills/timesgate-theme/scripts/preview.cjs themes/afterglow active
```
