const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'timesgate-cadence-'));
process.env.TG_STATE_FILE = path.join(dir, 'engine.json');
process.env.TG_MEDIA_UPLOAD_DIR = path.join(dir, 'uploads');
const transport = require('../device-transport');
const sent = [];
transport.send = async (_, __, payload, ___, valid) => { if ((!valid || valid()) && [payload].flat().some(p => p.Command === 'Draw/SendHttpGif')) sent.push(payload); return { ReturnCode: 0 }; };
const engine = require('../engine');
const canvas = require('@napi-rs/canvas').createCanvas(128, 128);
let metric = 1, renders = 0;
test.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
engine.init({ states: () => ({}), live() {}, pageCommand() {}, hasFeed: () => true,
  render: async id => { if(id==='resources') return {parts:[{key:metric,jobs:[{screen:0,frames:[canvas],cycleMs:45000}]}]};
    renders++; return { speed: 100, parts: [{ key: String(metric), jobs: [{ screen: 0, frames: [canvas] }] }] }; },
});
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
test('render and send cadences coalesce metrics, send latest and cancel removed ownership', async t => {
  const u = engine.addUnit({ ip: '127.0.0.3', hardware: 402 });
  t.after(() => u.shutdown());
  u.timings.metric = { renderEveryMs: 40, sendEveryMs: 180 };
  u.assign('metric', [2]); await u.rt.running;
  assert.equal(sent.length, 1); assert.equal(u.rt.sent[2], '1');
  metric = 2;
  await Promise.all(Array.from({ length: 10 }, () => u.update('metric')));
  assert.equal(renders, 1, 'data events do not bypass render cadence');
  await wait(65);
  assert.ok(renders >= 2); assert.equal(sent.length, 1, 'rendering does not bypass send cadence');
  metric = 3; await u.update('metric');
  await wait(200);
  assert.equal(sent.length, 2); assert.equal(u.rt.sent[2], '3', 'intermediate metric 2 was discarded');
  const before = sent.length;
  await wait(80); assert.equal(sent.length, before, 'unchanged content is not resent');
  metric = 4; await u.update('metric');
  u.assign(null, [2]);
  await wait(220);
  assert.equal(sent.length, before, 'removed screen has no deferred sends');
  assert.equal(u.rt.renderTimers.size, 0);
});

test('resource data cannot restart the host loop before the final slide',async t=>{
  const u = engine.addUnit({ ip: '127.0.0.4', hardware: 402 });
  t.after(() => u.shutdown());
  metric='first';
  u.timings.resources={sendEveryMs:1000};
  u.assign('resources',[3]);await u.rt.running;
  u.rt.lastSent.resources=Date.now()-40000;
  metric='second';await u.update('resources');
  assert.equal(u.rt.sent[3],'first');
  u.rt.lastSent.resources=Date.now()-46000;
  metric='latest';await u.update('resources');
  assert.equal(u.rt.sent[3],'latest');
});
