const { GIFEncoder, quantize } = require('gifenc');
const { createCanvas } = require('@napi-rs/canvas');
// Reuse a single RGB565 lookup table across frames. The same text pixel
// must map to the same colour even as the scenery moves behind it.
function indexPixels(palette) {
  const lookup = new Int16Array(65536).fill(-1);
  return (pixels) => {
    const indices = new Uint8Array(128 * 128);
    for (let i = 0; i < indices.length; i++) {
      const j = i * 4;
      const key = ((pixels[j] >> 3) << 11) | ((pixels[j + 1] >> 2) << 5) | (pixels[j + 2] >> 3);
      if (lookup[key] < 0) {
        const r = (key >> 11) * 8 + 4,
          g = ((key >> 5) & 63) * 4 + 2,
          b = (key & 31) * 8 + 4;
        let best = Infinity;
        for (let l = 0; l < palette.length; l++) {
          const c = palette[l],
            d = (r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2;
          if (d < best) {
            best = d;
            lookup[key] = l;
          }
        }
      }
      indices[i] = lookup[key];
    }
    return indices;
  };
}

// Local transfer budget, not a firmware frame limit. Long rotations can be
// several minutes per page. Preserve their timing even if motion won't fit.
const budget = 768 * 1024;
function write(enc, frame, prev, palette, delay) {
  let left = 128,
    top = 128,
    right = 0,
    bottom = 0;
  if (prev) {
    for (let i = 0; i < frame.length; i++)
      if (frame[i] !== prev[i]) {
        const x = i & 127,
          y = i >> 7;
        left = Math.min(x, left);
        right = Math.max(x, right);
        top = Math.min(y, top);
        bottom = Math.max(y, bottom);
      }
    if (left === 128) left = top = 0;
  } else {
    left = top = 0;
    right = bottom = 127;
  }
  const w = right - left + 1,
    h = bottom - top + 1,
    part = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = ((top + y) << 7) + left + x;
      part[y * w + x] = prev && frame[i] === prev[i] ? palette.length : frame[i];
    }
  const offset = enc.bytesView().length;
  enc.writeFrame(part, w, h, {
    palette: offset ? undefined : [...palette, [0, 0, 0]],
    delay,
    dispose: 1,
    transparent: !!prev,
    transparentIndex: palette.length,
    repeat: 0,
  });
  // gifenc 1.x hardcodes (0,0). After the 8-byte graphic control extension
  // the image descriptor stores the origin as two little-endian uint16s.
  if (left || top) {
    const b = Buffer.from(enc.buffer);
    if (b[offset + 8] !== 44) throw Error('Unexpected GIF image descriptor');
    b.writeUInt16LE(left, offset + 9);
    b.writeUInt16LE(top, offset + 11);
  }
}
function* encode(slides, paint, milliseconds, period = 12000) {
  const canvas = createCanvas(128, 128),
    ctx = canvas.getContext('2d');
  function pixels(slide, phase) {
    ctx.save();
    paint(canvas, slide, phase);
    ctx.restore();
    return ctx.getImageData(0, 0, 128, 128).data;
  }
  const samples = [];
  for (const slide of slides) {
    for (const phase of [0, 1 / 3, 2 / 3]) samples.push(Buffer.from(pixels(slide, phase).buffer));
    yield;
  }
  const sample = Buffer.concat(samples);
  // Reduce temporal sampling only when the actual output exceeds the budget.
  // Never stretch the artwork to fill a page, including in the low-rate modes.
  const seconds = (slides.length * milliseconds) / 1000;
  const rates = [10, 8, 5, 4, 2, 1, 0].filter((fps) => fps * seconds <= 1800);
  let estimated = Infinity;
  for (const fps of rates) {
    if (fps > estimated && fps !== 8) continue;
    const palette = quantize(sample, fps === 10 ? 127 : 63),
      index = indexPixels(palette),
      enc = GIFEncoder();
    const frames = fps ? (milliseconds * fps) / 1000 : 1,
      loop = fps ? (period * fps) / 1000 : 1;
    let total = 0;
    for (const slide of slides) {
      let last = null;
      // GIF has no nested loops. Cache encoded blocks for subsequent passes
      // through the same page. Its first frame must always be self-contained.
      const blocks = new Map();
      for (let k = 0; k < frames; k++, total++) {
        const step = total % loop;
        if (k && blocks.has(step)) {
          enc.stream.writeBytesView(blocks.get(step));
        } else {
          const current = index(pixels(slide, step / loop));
          const offset = enc.bytesView().length;
          const boundary = (i) => Math.round((milliseconds * i) / frames / 10) * 10;
          write(enc, current, last, palette, boundary(k + 1) - boundary(k));
          if (k && k + loop < frames) blocks.set(step, enc.bytesView().slice(offset));
          last = current;
        }
        if (enc.bytesView().length > budget) break;
        if (k % 6 === 5) yield;
      }
      if (enc.bytesView().length > budget) break;
    }
    if (enc.bytesView().length > budget) {
      estimated = Math.max(1, Math.floor(((fps * (total + 1)) / (frames * slides.length)) * 1.3));
    } else {
      enc.finish();
      return Buffer.from(enc.bytesView());
    }
  }
  throw Error('Cannot encode GIF within transfer budget');
}

// Render only after the send cadence gate, before asking the clock to fetch the URL.
// A concurrent web preview may synchronously finish the same iterator.
function lazyGif(...args) {
  const frames = encode(...args);
  let bytes, pending, failure;
  function step() {
    if (!bytes) {
      if (failure) throw failure;
      let result;
      try {
        result = frames.next();
      } catch (e) {
        failure = e;
        throw e;
      }
      if (result.done) bytes = result.value;
    }
    return bytes;
  }
  async function prepare() {
    while (!step()) await new Promise((resolve) => setImmediate(resolve));
  }
  return {
    prepare: () => (pending ??= prepare()),
    read() {
      while (!step()) {}
      return bytes;
    },
  };
}
module.exports = { lazyGif };
