// Run from the project root on an EGL host: node scripts/check-gpu-output.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const egl = require(process.cwd() + '/renderer/egl.node');
egl.init(fs.readFileSync('renderer/compute.glsl', 'utf8'));
const pixels = 128 * 128;
const texture = Buffer.alloc(4 * pixels * 4);
const phases = Buffer.from(Float32Array.from([0, .125, .25, .375, .5, .625, .75, .875]).buffer);
// Opaque label layer and zero metrics. Length alone cannot detect partial GPU writes.
for (let i = 0; i < pixels; i++) texture.writeUInt32LE(0xff563412, i * 4);
for (const mode of [2, 4, 6]) {
  const frames = egl.run(mode, 8, texture, phases);
  assert.equal(frames.length, 8 * pixels * 4);
  for (let i = 0; i < frames.length; i += 4) {
    if (frames[i + 3] !== 255) assert.fail(`Mode ${mode}: invalid alpha at pixel ${i / 4}`);
  }
  if (mode === 6) {
    for (let i = 0; i < 8; i++) assert.equal(frames.readUInt32LE(i * pixels * 4), 0xff563412);
  }
  console.log(`Mode ${mode}: 8 complete RGBA frames`);
}
