#!/usr/bin/env python3
"""JSON subprocess adapter around the unmodified servoom library, not a second service."""
import json
import base64
import logging
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'vendor' / 'servoom'))
from servoom import PixelBeanDecoder, LayerFileDecoder
from servoom.config import Settings
from servoom.http import DivoomSession
from servoom.const import GalleryCategory
from PIL import Image, ImageSequence

# Bound native decoder allocations independently of the Node server.
try:
    import resource
    resource.setrlimit(resource.RLIMIT_AS, (1536 * 1024 * 1024, 1536 * 1024 * 1024))
    resource.setrlimit(resource.RLIMIT_CPU, (60, 60))
except (ImportError, ValueError):
    pass


def decode(request):
    source = Path(request['source'])
    target = Path(request['target'])
    target.mkdir(parents=True, exist_ok=True)
    raw = source.read_bytes()
    if not raw:
        raise ValueError('Empty resource')
    format_id = raw[0]
    layers = None
    timing_known = True
    if raw.startswith((b'GIF8', b'\x89PNG', b'\xff\xd8', b'RIFF')):
        image = Image.open(source)
        frames, delays = [], []
        for frame in ImageSequence.Iterator(image):
            frames.append(frame.convert('RGBA').copy())
            delays.append(int(frame.info.get('duration', image.info.get('duration', 100))))
        format_id = image.format
    elif format_id in (29, 39, 40):
        layers = LayerFileDecoder.decode_file(str(source))
        speed = int(request.get('speed') or 100)
        timing_known = bool(request.get('speed'))
        bean = layers.to_pixel_bean(speed=speed)
        frames = [bean.get_frame_image(i + 1).convert('RGBA') for i in range(bean.total_frames)]
        delays = [bean.speed] * len(frames)
    else:
        # Upstream format 31 tolerates missing JPEGs by manufacturing black frames.
        # An import must instead retain the original and report incomplete decoding.
        warnings = []
        class DecodeWarnings(logging.Handler):
            def emit(self, record):
                if record.levelno >= logging.WARNING:
                    warnings.append(record.getMessage())
        handler = DecodeWarnings()
        logger = logging.getLogger('servoom.pixel_bean_decoder')
        logger.addHandler(handler)
        try:
            bean = PixelBeanDecoder.decode_file(str(source))
        finally:
            logger.removeHandler(handler)
        if format_id == 31 and (warnings or bean is None or bean.total_frames != raw[1]):
            raise ValueError('Incomplete format 31 animation: ' + ('; '.join(warnings) or 'frame count mismatch'))
        frames = [bean.get_frame_image(i + 1).convert('RGBA') for i in range(bean.total_frames)]
        delays = [bean.speed] * len(frames)
    width, height = frames[0].size
    # Official five-screen review images are 1450x266, wider than one screen.
    if not 1 <= len(frames) <= 2000 or width > 2048 or height > 1024 or width * height * len(frames) > 64 * 1024 * 1024:
        raise ValueError('Resource exceeds supported decode size')
    if any(frame.size != (width, height) for frame in frames):
        raise ValueError('Inconsistent frame dimensions')
    frames_dir = target / 'frames'
    frames_dir.mkdir(exist_ok=True)
    for i, frame in enumerate(frames):
        frame.save(frames_dir / f'{i:05d}.png')
    frames[0].save(target / 'preview.png')
    frames[0].save(target / 'image.webp', save_all=True, append_images=frames[1:], duration=delays,
                   loop=0, lossless=True, quality=100)
    # The original GIF is retained exactly; other containers use all decoded frames.
    if raw.startswith(b'GIF8'):
        (target / 'image.gif').write_bytes(raw)
    else:
        palette_frames = [frame.convert('RGB').convert('P', palette=Image.Palette.ADAPTIVE) for frame in frames]
        palette_frames[0].save(target / 'image.gif', save_all=True, append_images=palette_frames[1:],
                               duration=delays, loop=0, disposal=2, optimize=False)
    result = dict(status='decoded', format=format_id, width=width, height=height,
                  frames=len(frames), durations=delays, durationMs=sum(delays), timingKnown=timing_known)
    if layers is not None:
        directory = target / 'layers'
        directory.mkdir(exist_ok=True)
        layer_files = []
        for frame_index in range(layers.num_frames):
            names = []
            for layer_index, pixels in enumerate(layers.frame_layers(frame_index)):
                name = f'{frame_index:05d}-{layer_index:03d}.png'
                Image.fromarray(pixels).save(directory / name)
                names.append(name)
            layer_files.append(names)
        layer_info = dict(format=layers.format, frames=layers.frames_meta, files=layer_files,
                          width=width, height=height, totalLayers=layers.total_layers)
        (target / 'layers.json').write_text(json.dumps(layer_info))
        result['layers'] = layers.total_layers
    (target / 'decoded.json').write_text(json.dumps(result))
    return result


def main(request):
    operation = request['op']
    if operation == 'square':
        target = Path(request['target'])
        meta = json.loads((target / 'decoded.json').read_text())
        frames = []
        for i in range(meta['frames']):
            with Image.open(target / 'frames' / f'{i:05d}.png') as image:
                rgb = image.convert('RGBA')
                ratio = 128 / max(rgb.size)
                scaled = rgb.resize(tuple(max(1, round(d * ratio)) for d in rgb.size), Image.Resampling.NEAREST)
                tile = Image.new('RGB', (128, 128))
                tile.paste(scaled, ((128-scaled.width)//2, (128-scaled.height)//2), scaled)
                frames.append(tile.convert('P', palette=Image.Palette.ADAPTIVE))
        frames[0].save(target / 'square.tmp', format='GIF', save_all=True, append_images=frames[1:],
                       duration=meta['durations'], loop=0, disposal=2, optimize=False)
        (target / 'square.tmp').replace(target / 'square.gif')
        return True
    if operation == 'decode':
        try:
            return decode(request)
        except Exception as error:
            return dict(status='unsupported', format=Path(request['source']).read_bytes()[0] if Path(request['source']).stat().st_size else None,
                        error=str(error))
    if operation == 'font':
        font = request['font']
        w, h = int(font['w']), int(font['h'])
        if not (1 <= w <= 128 and 1 <= h <= 128):
            raise ValueError('Unsupported glyph dimensions')
        bean = PixelBeanDecoder.decode_file(request['source'])
        glyphs, missing = {}, []
        table = font['table']
        for char in request['chars']:
            if char not in table or table.index(char) >= bean.total_frames:
                missing.append(char)
                continue
            image = bean.get_frame_image(table.index(char) + 1).convert('RGBA').crop((0, 0, w, h))
            output = bytearray()
            for r, g, b, a in image.getdata():
                if font['type'] == 3:
                    output.extend((r, g, b, a if r or g or b else 0))
                else:
                    output.append(1 if (r,g,b) == (255,255,255) else 2 if (r,g,b) == (255,0,0) else 0)
            glyphs[char] = base64.b64encode(output).decode('ascii')
        return dict(w=w, h=h, type=font['type'], glyphs=glyphs, missing=missing)
    if operation == 'categories':
        return [dict(id=value.value, name=value.name.replace('_', ' ').title()) for value in GalleryCategory]
    if operation == 'cloud':
        allowed = {'UserLogin', 'GetCategoryFileListV2', 'SearchGalleryV3', 'Cloud/GalleryInfo',
                   'Channel/StoreClockGetClassify', 'Channel/StoreClockGetList', 'Channel/Get5LcdInfoV2', 'Device/GetClockInfoV3', 'Device/GetClockInfo'}
        if request['command'] not in allowed:
            raise ValueError('Unsupported read-only cloud operation')
        return DivoomSession(Settings(max_retries=1, request_timeout=20)).post_json(request['command'], request.get('body', {}))
    raise ValueError('Unknown bridge operation')


try:
    request = json.load(sys.stdin)
    result = main(request)
    print(json.dumps({'ok': True, 'result': result}))
except Exception as error:
    print(json.dumps({'ok': False, 'error': str(error)}))
    sys.exit(1)
