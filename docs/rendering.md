# Rendering animations on CPU and NVIDIA GPUs

The default `cpu` image needs no graphics driver. The `gpu` build requires an NVIDIA host driver, EGL and GLES 3.1. With NVIDIA Container Toolkit configured, use `docker compose -f compose.yaml -f compose.gpu.yaml` in place of `docker compose` for the controller. To benchmark without accessing the running controller, use the isolated lab below.

## Isolated rendering lab

From the repository root:

```bash
docker build --target cpu -t tg-render:cpu .
docker build --target gpu -t tg-render:gpu .
bash scripts/render-lab.sh cpu node scripts/render-bench.cjs 7
bash scripts/render-lab.sh gpu node scripts/render-bench.cjs 7
```

The script runs a disposable container without networking or controller state. GPU tests require Docker with CDI and `nvidia.com/gpu=0` in `nvidia-ctk cdi list`. CDI mounts the libraries, just as in Compose. Fallback is disabled and the benchmark requires an NVIDIA `GL_RENDERER`.

For unit tests with simulated transport, match the local `npm test` environment:

```bash
bash scripts/render-lab.sh cpu env -u TG_DEVICE_ENABLED -u TG_V3_PYTHON npm test
bash scripts/render-lab.sh gpu env -u TG_DEVICE_ENABLED -u TG_V3_PYTHON npm test
```

## Backend selection

If a local `compose.override.yaml` extends `app` from `compose.gpu.yaml`, `docker compose up -d --build` selects the GPU build. Use `docker compose -f compose.yaml up -d --build` to select the base build explicitly.

Configure `TG_RENDER_BACKEND=cpu|gpu|auto`, `TG_RENDER_FALLBACK=cpu|off` and `TG_RENDER_TIMEOUT_MS=60000`. In `gpu` and `auto` modes, the first animation initializes EGL. With fallback enabled, failed jobs retry on CPU and GPU attempts resume after a minute. If the container itself cannot start because the NVIDIA runtime is missing, use the CPU image. `/api/system` and the system panel show the last job's actual result.

## Rendering pipeline

`dashboard/art.js` prepares the first frame on CPU. For long animations, asynchronous `prepare()` sends a data snapshot to a child process. One worker reuses the graphics context and program between jobs. The queue holds up to 32 jobs. The synchronous `.gif` getter remains available for tools and CPU reference output. Static tiles, short phased animations and the separate Python V3 renderer bypass EGL.

`renderer/compute.glsl` draws Outrun, Matrix Rain and Bellows (Host Resources with metrics only). Canvas draws fonts and static layers. Other motion themes use Canvas with GPU palette indexing for GIFs. The controller does not execute arbitrary GLSL from packages. Shared palette selection, delta calculation and GIF LZW compression run on CPU. Switching backends preserves frame rate, protocol and scheduling.

On HW402 with `TG_DASHBOARD_JPEG31=1`, the supported shaders return complete RGBA frames in batches of up to 32 through `renderer/worker.js`. `dashboard/jpeg.js` encodes them on CPU. Other JPEG scenes run on CPU because only GIFs need palette indexing. `renderer.last.format` distinguishes `JPEG31` from `GIF` for the last worker call; it does not describe every active screen.

## Benchmark results, December 14, 2026

Intel i9-10940X and GTX 1060 6 GB. Median of seven runs after warm-up at 128×128 and 33 FPS. Each GIF starts with a fresh cache. Timings include the first frame, IPC, rendering and encoding, excluding network and device time. `rawMs` separately measures one unique cycle of the first page with RGBA readback.

| Widget / theme | GIF (s) | CPU (ms) | GPU build (ms) | Speedup | RGB MAE / 255 |
|---|---:|---:|---:|---:|---:|
| Calendar / Outrun | 12 | 938.65 | 81.58 | 11.51× | 0.0283 |
| Uptime / Matrix Rain | 12 | 1325.87 | 84.72 | 15.65× | 0 |
| Host Resources / Bellows | 45 | 447.53 | 77.17 | 5.80× | 0.0776 |
| Paseo / Bento Shift | 5 | 193.70 | 186.35 | 1.04× | 0 |

Pillow decodes every frame and reconstructs deltas before comparison against the CPU reference. Checks cover dimensions, frame count, individual delays and mean absolute RGB error. These measurements use `active` demo data. Results vary by theme and widget state.
