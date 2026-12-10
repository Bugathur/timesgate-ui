"""Synthetic inputs, not evidence of live cloud availability.

Layer-40 container construction follows servoom's Apache-2.0 test_layer_file.py
at the pinned revision in vendor/servoom/UPSTREAM.md.
"""
import io
import struct
import sys
from pathlib import Path
from PIL import Image
import zstandard
root = Path(sys.argv[1])
images = [Image.new('RGB', (128, 128), color) for color in ('red', 'blue')]
jpegs = []
for image in images:
    buf = io.BytesIO()
    image.save(buf, format='JPEG')
    jpegs.append(buf.getvalue())
header = bytes([31, 2]) + struct.pack('>HBB', 150, 8, 8)
(root / 'format31.dat').write_bytes(header + b''.join(jpegs))
(root / 'broken31.dat').write_bytes(header + b'not JPEG data')
(root / 'truncated31.dat').write_bytes(header + jpegs[0])
# Two frames, one visible fully opaque layer per frame.
table = bytes([1, 0, 0, 255, 0, 180, 100, 100]) * 2
comp = zstandard.ZstdCompressor().compress(table)
raw = bytearray([40]) + struct.pack('>II', len(comp), len(table)) + comp
for image in images:
    buf = io.BytesIO()
    image.save(buf, format='WEBP', lossless=True)
    webp = buf.getvalue()
    raw += bytes([0]) + struct.pack('>I', len(webp)) + webp
(root / 'format40.dat').write_bytes(raw)
