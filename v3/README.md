# Times Gate V3 lab

Start in the repository root with Node dependencies installed, Chrome for V2 baselines and system DejaVu Sans and Serif fonts, including Condensed variants.

```bash
python3 -m venv /tmp/v3env
source /tmp/v3env/bin/activate
pip install numpy==2.5.5 pillow==13.0.0 opencv-python-headless==5.1.0.95
mkdir -p /tmp/old
for id in cirrus sunbreak xenozoo rainblock saltjet mammoth plasmatic cryodrift gantry discotron lunacircus pneuma; do node v3/baseline.cjs themes/$id active; done
node v3/test_data.cjs
python v3/test_encode.py
bash v3/build.sh
python v3/stats.py
```

`build.sh` starts up to ten processes. On smaller machines reduce `-P` and the `finish` and `gallery` pool sizes. Output goes to `/tmp/tg-v3` and temporary demo data to `/tmp/d`. Open `/tmp/tg-v3/index.html` locally.

For a single world, run these commands from `v3/` using the index in [concepts.md](concepts.md):

```sh
node data.cjs > /tmp/d
python run.py 2 active error art
python check.py 2
```

Time `t` is measured in five-second cycles. To supply local input following `public/theme-demo.js`, use `node data.cjs --stdin 0` and pass the relevant result to `render.frame(i,w,d,t)`. Scenes do not select demo data. Only built-in modules are allowed. Keep them separate from the package loader.

## Rendering passes

Nine independent art functions accept a complete page model and return RGB24. History covers 14 samples, newest on the right with a white marker. The `art` pass retains history objects but omits labels and clocks. `ink` shows history and glyphs on black. `relief` uses distance to the mask boundary, a height gradient and a shadow. The channels in `normal.gif` represent height and two derivatives.

V3 does not use Canvas. The raw PNGs preserve reproducibility: `pilot.png` contains a 4×4 pose sheet and the others contain 2×2 object sheets. The original artwork was generated during development using a nondeterministic image generator.

## Measurements

Archive sizes in `stats.csv` cover one world's source modules and shared files, excluding dependencies and `dashboard/duration`. These archives are not installable packages. In `checkN/report.json`, `importMs` is separate from `cold.totalMs`, which covers rendering one cycle and encoding three repeats. Rotations reuse cached RGB frames. PSNR compares selected frames with decoded output and does not measure timing gaps. Measurements were taken under parallel load.

`checkN/fixtures.png` and `isolation.png` follow the corresponding fixture and isolation lists. Columns show the original, modified image and absolute difference multiplied by three. `passes.png` shows ink, art, full output and three art phases. Grids are requantized for comparison. Inspect individual GIFs to assess palette quality.

## Integrated typography for Uptime and Resources

Before calling the shared label function, `render.frame` routes these widgets to `optics.py` (0, 6), `sculpt.py` (1, 3, 8), `printworld.py` (2, 4, 7) or `ritual.py` (5). These modules define glyph coordinates, history projection, lighting and surfaces carrying numbers. The old `history.py` is no longer involved. `ink` shows glyph masks. `art` retains unlabeled surfaces, so changing a name can yield identical art frames.

To reproduce a before-and-after comparison, save the previous `/tmp/tg-v3/?-active-[03].gif` files in `/tmp/refit` before running the new version. From `v3/` with the virtual environment active, run `python refit.py` and `python references.py`. The latter requires V2 strips in `/tmp/old`. Run `bash refresh.sh` to rebuild measurements and the gallery after replacing just those widgets. Use `build.sh` for a clean full build. Archives made by `audit.py` include dependent modules in the same group and their additional PNGs.
