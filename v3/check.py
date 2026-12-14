"""One isolated process per theme: python check.py 0

Recreate /tmp/d with node data.cjs > /tmp/d after editing fixtures.
The report records measurements, not aesthetic acceptance.
"""
from time import perf_counter as now

start = now()
import json
from pathlib import Path
import resource
import sys
import hashlib

import numpy as np
from PIL import Image, ImageSequence

from encode import encode, FPS, CYCLE
from render import frame

import_ms = (now()-start)*1000
OUT = Path('/tmp/tg-v3')
PHASE = .37


def pixels(i, w, d, t, mode='full'):
    a = np.asarray(frame(i, w, d, t, mode=mode))
    assert a.dtype == np.uint8 and a.shape == (128, 128, 3), (a.dtype, a.shape)
    return a.copy()


def diff(a, b):
    delta = np.max(np.abs(a.astype(np.int16)-b), axis=2)
    ys, xs = np.where(delta > 12)
    return dict(pixels=int(len(ys)), peak=int(delta.max()), mean=float(delta.mean()),
                bounds=[int(v) for v in (xs.min(), ys.min(), xs.max(), ys.max())] if len(xs) else None)


def sheet(path, rows):
    Image.fromarray(np.vstack([np.hstack(row) for row in rows])).save(path)


def inspect_data(i, cases, root, report):
    # Reuse an identical widget payload across fixtures. A duplicate case
    # cannot change a renderer whose inputs are only theme, widget, data, time.
    cache = {}
    evidence = []
    strips = []
    comparisons = {}
    active = cases['active']
    samples = []
    for label, inputs in cases.items():
        row = []
        for w, d in enumerate(inputs):
            key = (w, json.dumps(d, sort_keys=True))
            if key not in cache:
                cache[key] = pixels(i, w, d, PHASE)
                if label != 'active':
                    samples.append((label, w, d))
            row.append(cache[key])
        strips.append(row)
    report.update(fixtures=list(cases), uniqueInputs=len(cache), phase=PHASE)
    sheet(root/'fixtures.png', strips)
    base = [pixels(i, w, d, PHASE, 'art') for w, d in enumerate(active)]
    for label, w, d in samples + [('cpu-vs-gpu', 3, cases['gpu'][3])]:
        a = base[w] if label != 'cpu-vs-gpu' else pixels(i, 3, cases['cpu'][3], PHASE, 'art')
        b = pixels(i, w, d, PHASE, 'art')
        mask = np.abs(a.astype(np.int16)-b)
        evidence.append((a, b, np.minimum(255, mask*3).astype(np.uint8)))
        comparisons[f'{label}/{w}'] = diff(a, b)
    report['isolation'] = comparisons
    sheet(root/'isolation.png', evidence)

    passes = []
    motion = []
    for w, d in enumerate(active):
        a, b, c, end = [pixels(i, w, d, t, 'art') for t in (0, .5, .99, 1)]
        ink = pixels(i, w, d, PHASE, 'ink')
        again = pixels(i, w, d, PHASE)
        passes.append((ink, base[w], again, a, b, c))
        motion.append(dict(loop=diff(a, end), seam=diff(a, c), half=diff(a, b),
                           repeat=diff(again, strips[0][w]), renderer=diff(ink, again)))
    sheet(root/'passes.png', passes)
    report['motion'] = motion


def rotations(i, cases, root, report):
    def cycle(w, key='active'):
        return np.stack([pixels(i, w, cases[key][w], k/CYCLE) for k in range(CYCLE)])

    def save(name, clips, repeats):
        path = root/(name+'.gif')
        before = now()
        data = np.concatenate([a for a in clips for _ in range(repeats)])
        duration = len(data)//FPS
        stats = encode(data, path, duration)
        stats['encodeAndVerifyMs'] = round((now()-before)*1000, 2)
        assert stats['fps'] == FPS
        with Image.open(path) as gif:
            stamps = [0]
            boundaries = []
            for part in ImageSequence.Iterator(gif):
                if stamps[-1] % (repeats*5000) == 0:
                    boundaries.append(np.asarray(part.convert('RGB')))
                stamps.append(stamps[-1]+part.info['duration'])
            assert stamps[-1] == duration*1000 and len(boundaries) == len(clips)
            stats['pageErrors'] = [diff(x[0], y) for x, y in zip(clips, boundaries)]
        stats['sha256'] = hashlib.sha256(path.read_bytes()).hexdigest()
        report[name] = stats
        return stats

    for test in ('cold', 'warm'):
        before = now()
        first = pixels(i, 3, cases['active'][3], 0)
        first_ms = (now()-before)*1000
        active = np.stack([first]+[pixels(i, 3, cases['active'][3], k/CYCLE) for k in range(1, CYCLE)])
        render_ms = (now()-before)*1000
        stats = save('resources15', [active], 3)
        report[test] = dict(firstMs=round(first_ms, 2), frameMs=round(render_ms/CYCLE, 3),
                            totalMs=round(render_ms+stats['ms'], 2), **stats)
    report['repeatIdentical'] = report['cold']['sha256'] == report['warm']['sha256']
    save('resources45', [active, cycle(3, 'week'), cycle(3, 'third')], 3)
    save('github40', [cycle(4), cycle(4, 'week')], 4)


def check(i):
    cases = json.loads(Path('/tmp/d').read_text())
    root = OUT/f'check{i}'
    root.mkdir(exist_ok=True, parents=True)
    report = dict(theme=i, importMs=round(import_ms, 2))
    rotations(i, cases, root, report)
    inspect_data(i, cases, root, report)
    report['rssKiB'] = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    report['totalSec'] = round(now()-start, 3)
    (root/'report.json').write_text(json.dumps(report, indent=2, ensure_ascii=False))
    print(i, report['totalSec'], report['uniqueInputs'], 'unchanged',
          [k for k, v in report['isolation'].items() if not v['pixels']])


if __name__ == '__main__':
    check(int(sys.argv[1]))
