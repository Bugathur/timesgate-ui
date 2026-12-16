---
name: timesgate-theme
description: Design, refine, install and update custom animated Divoom Times Gate 2 themes in timesgate-ui. Use for five 128×128 displays, data-driven scenes, visual concepts and GIF previews. Skip for routine settings, device connections and media management.
---

# Times Gate 2 live themes

Work from the `timesgate-ui` root. Check the current branch and local instructions. Inspect built-in themes with `Object.keys(require('./dashboard/renderer').themes)`, data in `public/theme-demo.js`, documentation and tests.

## Art direction

Start with this question: “What will happen in this world if a specific number changes?” Before coding, sketch a short scene for each of the five widgets: **data field → actor → change in the environment → where to read the exact value**. Sketch two alternatives for the most difficult widget and choose the one that reads better at 128×128. Show the result rather than relying on a description.

Study **Cirrus** and **Sunbreak** in `hybrid/cirrus/field.js`, `hybrid/cirrus-live.js`, `hybrid/sunbreak/cast.js`, `hybrid/sunbreak/scene.js` and the shaders in `themes/`. Borrow principles, not plots:

- **Data as material.** In Cirrus, letters set vapor density. Each cloud's length follows its own metric and the value sits at its edge. Decide what your glyphs are made of and how light, wind, water or mechanical forces affect them. Preserve digit shapes and units in motion.
- **Data as behavior.** In Sunbreak a cat types, asks for attention, sleeps or raises flags. A site outage gives the lifeguard a task. Invent actions and consequences. Characters are optional: wind can fill a sail, pull a boat, cast a shadow and leave a wake.
- **One world, five compositions.** Sunbreak turns history into a chain of buoys, meeting progress into a float's route, and load into kite and tower heights. Invent distinct ways to carry data in each new theme. If any background would work with the same interface, rethink the relationship between objects and information.

Define what viewers must understand in one second, which values they must read and which states they must distinguish. Preserve the information, accuracy and legibility. Themes need not share a motif, grid, angle, palette, font, scale or number placement.

Distinguish a collection of separate themes from the five widgets within one theme. Give each theme its own visual logic and motion. Compare sketches against the catalog and each other on the same widget. Imagine removing color and replacing characters with silhouettes. If the layout and motion still match, change the composition and action. Repeat with the encoded GIFs for all five widgets.

## Events and motion

For each scene, define **data → event → visible consequence**. Show the starting state, action, result and a natural transition back. Viewers should be able to describe what happened and how different inputs would change it. Compare two states at the same phase. Make the difference visible even with the numbers hidden.

Events can affect material, lighting, space, glyphs or abstract geometry. Use overlapping layers and parallax for depth. Pulsing, bobbing and particles alone do not constitute an event. Avoid reviving retired themes under new names.

Check on black at 128×128 from a viewing distance of 1–2 m. Aim for a main shape covering 25–70% of the area and motion of roughly 8–15 pixels or more where appropriate. Smaller movements need clear changes in posture or silhouette. Prioritize large, contrasting digits. Show the first, most expressive and final phases.

Stagger reactions across parts. Consider anticipation, action, inertia, recovery, contact, overlap and shadows. Keep subtle motion even at zero load or when all sites are green. Distinguish waiting, errors and missing data from normal operation. Avoid strobing, loop jumps, text jitter and blinking colons. Check legibility at extreme poses and with animation disabled.

Use a periodic phase, never randomness or system time inside drawing code. Keep animation speed independent of page duration, page count and polling. Kinetic loops last five seconds; the original motion scenes last twelve. A 15-second resource page fits three five-second cycles. Test one and three hosts plus GitHub day and week pages at 20 seconds each in GIF mode.

## Five independent compositions

Keep the input model and meaning intact. Every combination should work on any physical screen.

| Widget | Required information |
| --- | --- |
| `uptime` | Up to five labels, current state and 14 checks per site. Newest on the right or bottom. Green, yellow, red and gray. Test short history, empty lists and all green. |
| `paseo` | Up to three named hosts. Align each name with four counters in one row: working, question, completed, errors (blue, yellow, green, red). Show all values simultaneously, including three-digit counts. Avoid 2×2 layouts and RUN/NEW labels. Tie visual identity to host name, not row index. |
| `calendar` | Stable HH:MM and colon, date and next event. For meetings, show time to start or end, range, title, progress, next event and remaining events today. Distinguish warning, urgent and stale states. Test long titles and Cyrillic. |
| `host-resources` | Host name and five exact readings. Support alternate keys, ° for temperatures and % for fractions. DISK means space used. Highlight critical values at 90 and above. Distinguish zero from missing data. Experiment with geometry. |
| `github-activity` | Day and rolling week, created and merged PRs, comparison of each metric with its previous period, increase/decrease/tie and freshness. Never show an API failure as zero activity. |

## Visual review

1. Compare frames at the same phase. Keep peak load constant while swapping high and low resource readings. The corresponding objects should change. Vary created and merged PRs independently. `power` and `alarm` can influence the overall scene but cannot replace individual metrics.
2. Check each Paseo host independently. An error calls for attention first. Active agents work, with an extra yellow signal for simultaneous questions. A question alone or with completed tasks asks for attention. Completed tasks alone or all zeros mean rest. Keep missing connections distinct from rest. Test `[4,1,3,2]`, `[2,1,0,0]`, `[0,1,2,0]`, `[0,0,6,0]`, zeros, `OFFLINE`, `PASEO OFF` and reordered hosts.
3. Hide the digits mentally. Can you tell what happened and to whom? Pause motion and match each object to its number and unit. Inspect actual decoded GIF frames at peak motion and around the loop seam. Successful compilation or repeated identical frames do not establish animation quality.
4. In Paseo, show the animated five-screen strip first using an absolute path, for example `![Theme](/tmp/.../five.gif)`. Include contrasting states and key 128×128 details. Label demo and live data accurately. Approval of one screen does not imply approval of the entire set. Install the exact versions shown.

## From prototype to device

1. For concepts, build a working local prototype with looping GIFs and demo data first. A temporary copy of rendering modules and dependencies is fine. For several themes, show each one's strongest combination and vary the widgets. For one theme, show all five together and separately when needed. Stop for review if requested. For a direct implementation request, proceed within scope.
2. Read [theme packages](../../docs/theme-packages.md). Prefer V2 for lighting, layered artwork, sprites and custom typography. For V1 follow `manifest.json` and `renderer.js` in `themes/`. Start with a blank canvas. Prefer `full` and `sample()` for all five widgets. Use the shared layout only when it supports the concept. Compare against other themes on the same widget. Check `public/theme-demo.js`, choose a unique ID and name and pass the package directory to the preview script.
3. For built-in scenes or projects without packages, use shared Canvas rendering. Add the scene to `scenes` and its function under the same name in `paint` in `dashboard/kinetic.js`. Check the main `widget`, palette, `bounds` excluding labels, font, light backgrounds, cropping, `native`, `artOnly` and `panel()`. Review `motion.js`, `styles.js` and `layouts.js` for custom full-screen layouts. Check the edge accent and dominant-color selection in `edge.js`. The registry should populate the catalog automatically.
4. Preserve shared server/browser rendering, visual-data caching, standalone GIF playback, queuing and recovery. Target at least 33 FPS for GIF animation. Use `dashboard/timeline.js` and render intermediate phases instead of duplicating frames. Do not reduce frame rate or palette because of file size. Measure size, delays and generation time. Offer the largest GIFs for device testing. File timing does not establish physical decoder speed. Do not send per-frame commands or adjust RGB on every frame.
5. Check loop boundaries, state differences, the static first frame, overlaps, exact numbers and complete history. Keep development previews, screenshots, reports, configs and secrets out of Git.
6. Install and assign themes within the user's requested scope.

## V2 hybrid themes

`manifest.json` (`apiVersion: 2`) and `scene.glsl` define a package. The shader's `vec3 scene(vec2 uv)` uses the `hybrid/common.glsl` prelude. PNG `layers` and the shader are baked into an atlas. Its five states do not know exact host readings. For live data:

- Use a package `renderer.js` as in `themes/afterglow`. Draw with the restricted V1 language over the atlas. Select widgets with `full`, read the current page with `sample()` rather than `slides`, and draw before and after text. `fjord`, `pelagia` and `umbra` provide built-in fonts.
- For material masks or complex characters, build a local lab. `node hybrid/cirrus/preview.cjs` demonstrates WebGL and `node hybrid/sunbreak/preview.cjs` shows behavior combinations. The controller uses browserless Canvas. `cirrus` and `sunbreak` are trusted modules, not general-purpose styles. Register new trusted modules in `dashboard/theme-packages.js`, `hybrid/player.js` and the browser bundle in `dashboard/theme-gallery.js`. Check server and gallery and update the controller before installing. Never execute arbitrary package JavaScript.

Check all widgets at bright phases, including cropping and contrast. Test all five `power`/`alarm` combinations from `hybrid/player.js`. Use the V1 preview script for V2 as well. Chrome and `puppeteer-core` are required for shader preparation. Test the regular GIF with all pages on the device. For the original three-scene lab use `node hybrid/preview.cjs /tmp/tg-light --html`.

## Install on the controller

From the project root on the controller host:

```bash
npm run theme -- install themes/my-theme
```

The command sends `{manifest, source}` to `POST /api/themes/install`. The address comes from `TG_BIND_ADDRESS` in the environment or `.env`, default port 47802. The server tests rendering before saving. `ok: true` means the theme is available in **Themes**. Correct errors and retry the same command. Reinstalling updates an existing package without restarting.

## Local preview

From the checkout containing the theme and installed dependencies, pass a theme name or directory and `active`, `idle` or `error`. Use `Bento Shift` for a built-in example.

```bash
node skills/timesgate-theme/scripts/preview.cjs themes/sunbreak active
```

The script writes five individual GIFs containing all pages and a 640×128 strip showing the first pages for one cycle to a new temporary directory. It uses the regular encoder without connecting to a device. Check motion and readability in individual GIFs too. Software measurements do not establish visual quality.
