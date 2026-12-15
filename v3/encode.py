"""RGB24 frames → GIF89a. Requires Pillow 12.3.0 or 13.0.0 and numpy.
python encode.py input.raw output.gif seconds
"""
import io
import json
import math
import resource
import sys
import time
from pathlib import Path

import numpy as np
from PIL import GifImagePlugin as gif, Image, ImageChops

FPS = 33
CYCLE = FPS * 5
SIZE = 128


def palette_for(rgb, colors=255):
    # Sample the entire rotation for a shared palette.
    sample = rgb[::max(1, math.ceil(len(rgb)/16))]
    pal = Image.fromarray(sample.reshape(-1, rgb.shape[2], 3)).quantize(colors=colors)
    table = pal.getpalette()[:colors*3]
    table += [0] * (768-len(table))
    table[-3:] = table[:3]  # 255 is reserved for transparent delta pixels.
    # Pillow also takes the GIF logical screen dimensions from this palette image.
    pal = Image.new("P", (SIZE, SIZE))
    pal.putpalette(table)
    return pal


def indexed(rgb, pal):
    img = Image.fromarray(rgb).quantize(palette=pal, dither=Image.Dither.NONE)
    return img


def header(stream, pal):
    stream.writelines(gif._get_global_header(pal, {"loop": 0}))


def frame(stream, img, prev, delay):
    opts = {"duration": delay, "disposal": 1}
    origin = (0, 0)
    if prev is not None:
        a = np.asarray(img)
        part = Image.fromarray(np.where(a == np.asarray(prev), 255, a))
        box = ImageChops.invert(part).getbbox() or (0, 0, 1, 1)
        img = part.crop(box)
        img.putpalette(prev.getpalette())
        opts["transparency"] = 255
        origin = box[:2]
    gif._write_frame_data(stream, img, origin, opts)


def compress(rgb, seconds):
    count = len(rgb)
    pal = palette_for(rgb)
    out = io.BytesIO()
    header(out, pal)
    prev = None
    for k, pixels in enumerate(rgb):
        img = indexed(pixels, pal)
        delay = round((k+1)*seconds*100/count)-round(k*seconds*100/count)
        frame(out, img, prev, delay*10)
        prev = img
    return out.getvalue()+b';', range(count), 255


def encode(rgb, output, seconds):
    start = time.perf_counter()
    data, indices, colors = compress(rgb, seconds)
    elapsed = time.perf_counter()-start
    mae = mse = duration = 0
    with Image.open(io.BytesIO(data)) as decoded:
        assert decoded.n_frames == len(indices)
        for k, i in enumerate(indices):
            decoded.seek(k)
            duration += decoded.info["duration"]
            err = np.asarray(decoded.convert("RGB"), dtype=np.float32) - rgb[i]
            mae += np.abs(err).mean().item()
            mse += (err*err).mean().item()
    assert duration == round(seconds*1000)
    Path(output).write_bytes(data)
    n = len(indices)
    return dict(bytes=len(data), frames=n, seconds=duration/1000, fps=round(n/seconds, 3),
                colors=colors, psnr=round(10*math.log10(65025*n/mse), 2) if mse else None,
                mae=round(mae/n, 3), ms=round(elapsed*1000, 2),
                rssKiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss)


if __name__ == "__main__":
    src, dst, length = sys.argv[1:]
    raw = np.memmap(src, mode="r", dtype=np.uint8).reshape(-1, SIZE, SIZE, 3)
    print(json.dumps(encode(raw, dst, float(length))))
