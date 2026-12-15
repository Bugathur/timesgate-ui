# TimesGate UI repository map

Start with [README.md](README.md) for the Docker quick start, [INSTALL-AGENT.md](INSTALL-AGENT.md) for an installation task or [GUIDE.md](GUIDE.md) for direct Node.js operation. Use English for primary documentation and keep [Readme.Ru.MD](Readme.Ru.MD) in sync with the main README.

## Follow a screen update

1. `server.js` serves the web UI and API routes. `plugin-host.js` loads plugin code and provides the plugin API.
2. `dashboard/index.js` connects the dashboard widgets to their data sources. For example, `dashboard/github.js` collects PR counts and produces day and week pages. `public/theme-demo.js` supplies synthetic equivalents for previews.
3. `dashboard/renderer.js` draws the selected page. `dashboard/timeline.js` defines animation timing. `dashboard/art.js` and `dashboard/jpeg.js` prepare output for different display modes.
4. `engine.js` manages per-device state and screen assignments. `device-transport.js` queues delivery and handles retries. Use the existing transport for device work.

## Directories

| Path | Contents |
| --- | --- |
| `public/` | Browser UI, localization, dashboard settings and demo data. |
| `dashboard/` | Widget models, data collection, built-in themes, layouts, rendering and package registry. |
| `themes/` | Installable packages, one folder per theme. Start with `manifest.json` and the package’s renderer or shader. |
| `hybrid/` | Shader preparation, preview tools, fonts and live overlays for hybrid themes such as Cirrus and Sunbreak. |
| `renderer/` | Rendering workers, GPU backend, EGL bindings and compute shader. |
| `v3/` | Experimental renderers, input sprite sheets, validation and benchmark tools. PNG files here are source assets. |
| `plugins/` | Bundled plugins and their UI panels. The Compose launcher copies missing plugins into `runtime/plugins/`. |
| `examples/` | Minimal plugin example. See [PLUGINS.md](PLUGINS.md). |
| `scripts/` | Compose launcher, Raspberry Pi setup, theme CLI, collectors and rendering tools. |
| `skills/` | Theme authoring guidance and the local preview script. |
| `test/` | Node.js tests for controller behavior, integrations and rendering. |
| `docs/` | Deployment, dashboard, gallery and protocol guides, plus the shared README animations. |
| `hardware/` | Printable parts and assembly instructions for an optional Now Playing display. |
| `claude-mod/` | Optional Claude Code usage integration. |
| `vendor/` | Third-party code and upstream attribution, including servoom. |

## Local state and checks

- `compose.yaml` uses host networking on Linux, port 47802 and CPU rendering by default. `compose.gpu.yaml` is the optional GPU overlay. Direct `npm start` uses port 8080 by default and has different network and device defaults.
- `.env` and `runtime/` belong to the installation. Keep credentials, event data, installed plugins, themes and uploads out of Git. Direct Node.js installs also use `data/`, `uploads/` and `engine.json`.
- Use `npm ci` in a development checkout. Run `npm test` for the Node suite. To isolate dashboard tests from the installed theme registry on Linux, run `TG_THEME_DIR="$(mktemp -d)" node --test test/dashboard.test.js`.
- For theme previews use `node skills/timesgate-theme/scripts/preview.cjs "Bento Shift" active`. For hybrid dependencies see [theme packages](docs/theme-packages.md). Use demo data for public previews.
