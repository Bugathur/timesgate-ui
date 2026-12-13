const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const python = process.env.TG_SERVOOM_PYTHON || '/opt/servoom/bin/python';
test('media adapter preserves animation, duplicates, unknown originals and restart metadata', { skip: !fs.existsSync(python) }, async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'timesgate-media-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  process.env.TG_MEDIA_DATA_DIR = path.join(dir, 'data'); process.env.TG_MEDIA_UPLOAD_DIR = path.join(dir, 'uploads');
  const media = require('../media-library');
  const input = path.join(dir, 'animation.gif');
  execFileSync(python, ['-c', "from PIL import Image; import sys; a=Image.new('RGB',(128,128),'red');b=Image.new('RGB',(128,128),'blue');a.save(sys.argv[1],save_all=True,append_images=[b],duration=[120,340],loop=0)", input]);
  const raw = fs.readFileSync(input);
  const asset = await media.upload(raw, 'Animation');
  assert.equal(asset.frames, 2); assert.deepEqual(asset.durations, [120,340]); assert.equal(asset.durationMs, 460);
  assert.equal(asset.width, 128); assert.equal(asset.height, 128);
  assert.deepEqual(fs.readFileSync(path.join(dir, 'uploads', 'library', asset.id, 'image.gif')), raw);
  const again = await media.upload(raw, 'Duplicate'); assert.equal(again.id, asset.id); assert.equal(media.list().length, 1);
  const rendered = await media.frames(asset.id); assert.equal(rendered.frames.length, 2); assert.equal(rendered.frames[0].width, 128);
  let nativeCommands = [];
  const plugin = require('../plugins/media-state/server')({ id: 'media-state', units: () => [{ id: 'mock', assignments: ['media-state', null, null, null, null] }], device: { send: async payload => { nativeCommands.push(payload); return { ReturnCode: 0 }; } }, settings: {}, save() {}, clear() {}, every() {}, isLive: () => false, sources: { value: async () => '0' }, media: { ...media, url: id => 'http://example.test' + media.get(id).gifUrl }, update() {}, log() {}, makeCanvas: require('@napi-rs/canvas').createCanvas });
  plugin.routes['POST /config']({ local: true, body: { source: 'metric', idle: asset.id, active: asset.id, error: asset.id } });
  await new Promise(resolve => setImmediate(resolve));
  const result = await plugin.render('mock'); assert.deepEqual(result.parts, []); assert.equal(nativeCommands[0].Command, 'Device/PlayGif'); assert.deepEqual(nativeCommands[0].LcdArray, [1,0,0,0,0]); await plugin.render('mock'); assert.equal(nativeCommands.length, 1);
  const unsupported = await media.upload(Buffer.from([255,0,1,2]), 'Unknown'); assert.equal(unsupported.status, 'unsupported'); assert.ok(unsupported.originalUrl); assert.equal(unsupported.gifUrl, undefined);
  media.rename(asset.id, 'Renamed');
  const reloaded = JSON.parse(execFileSync(process.execPath, ['-e', "console.log(JSON.stringify(require('./media-library').list()))"], { cwd: path.join(__dirname, '..'), encoding: 'utf8' }));
  assert.equal(reloaded.find(x => x.id === asset.id).name, 'Renamed');
  media.remove(unsupported.id); assert.equal(media.list().length, 1);
  const panoramaFile = path.join(dir,'review.webp');
  execFileSync(python, ['-c', "from PIL import Image; import sys; Image.new('RGB',(1450,266),'gold').save(sys.argv[1])", panoramaFile]);
  const panorama = await media.upload(fs.readFileSync(panoramaFile), 'Five-screen review');
  assert.equal(panorama.status,'decoded'); assert.equal(panorama.width,1450); assert.equal(panorama.height,266);
  execFileSync(python, [path.join(__dirname, 'make-decoder-fixtures.py'), dir]);
  for (const format of [31, 40]) {
    const decoded = await media.upload(fs.readFileSync(path.join(dir, `format${format}.dat`)), `Synthetic ${format}`);
    assert.equal(decoded.status, 'decoded'); assert.equal(decoded.format, format);
    assert.equal(decoded.width, 128); assert.equal(decoded.height, 128); assert.equal(decoded.frames, 2);
    if (format === 31) assert.deepEqual(decoded.durations, [150, 150]);
    else { assert.equal(decoded.layers, 2); assert.equal(decoded.timingKnown, false); }
  }
  for (const name of ['broken31', 'truncated31']) {
    const broken = await media.upload(fs.readFileSync(path.join(dir, name + '.dat')), name);
    assert.equal(broken.status, 'unsupported'); assert.equal(broken.gifUrl, undefined); assert.ok(broken.originalUrl);
  }
});
