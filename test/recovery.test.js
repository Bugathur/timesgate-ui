const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {setImmediate: flush} = require('node:timers/promises');
const transport = require('../device-transport');
const ip = '127.0.0.9';
const probe = 'Channel/GetClockInfo';
const play = 'Device/PlayGif';
let start = 1700000000000;

function setup(t, saved = {}) {
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'tg-recovery-'));
  const file = path.join(dir,'engine.json');
  process.env.TG_STATE_FILE = file;
  process.env.TG_MEDIA_UPLOAD_DIR = dir;
  process.env.TG_DEVICE_ENABLED = '1';
  fs.writeFileSync(file, JSON.stringify({units:[{id:'u1', ip, hardware:402, deviceId:123,
    assignments:['first','second',null,null,'manual'], automatic:[true,true,false,false,false], ...saved}]}));
  start += 86400000;
  t.mock.timers.enable({apis:['Date','setTimeout','setInterval'], now:start});
  const calls = [];
  const sim = {online:true, version:1, download:true};
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.equal(url, `http://${ip}:9000/divoom_api`);
    const body = JSON.parse(opts.body);
    calls.push(body);
    if (!sim.online || body.Command === sim.timeout) throw Error('timeout');
    if (body.Command === play && sim.download) {
      const url = new URL(body.FileName[0]);
      setTimeout(() => transport.downloaded(ip, url, true), 200);
    }
    return Response.json({ReturnCode:body.Command === sim.reject ? 1 : 0,DeviceId:sim.id || 123,
      LightList:[{},{}],Brightness:50});
  });
  function boot() {
    sim.engine?.unit().shutdown();
    delete require.cache[require.resolve('../engine')];
    sim.engine = require('../engine');
    sim.engine.init({live(){},hasFeed:()=>true,states:()=>({}),render(id, unit, slots) {
      return {edgeColor:'#aa88ff',parts:[{key:'unchanged',jobs:slots.map(({screen}) =>
        ({screen,gifUrl:`http://controller/api/${id}/preview.gif?v=${sim.version}`}))}]};
    }}, {monitor:true});
  }
  boot();
  t.after(() => { sim.engine.unit().shutdown(); fs.rmSync(dir,{recursive:true,force:true}); });
  async function advance(ms) {
    await flush();
    for (let i=0; i<ms; i+=100) {
      t.mock.timers.tick(Math.min(100,ms-i));
      await flush();
    }
  }
  return {sim, calls, advance, boot, state:()=>sim.engine.state().transport,
    disk:()=>JSON.parse(fs.readFileSync(file)).units[0]};
}

test('outage, controller restart, fresh frames after reconnect, then idle probe', async t => {
  const {sim,calls,advance,state,disk,boot} = setup(t);
  sim.online = false;
  await advance(3500);
  assert.equal(state().state,'offline');
  assert.equal(state().failures,1);
  assert.ok(!disk().outputPaused && !disk().manualPause);
  await advance(5000);
  assert.equal(state().failures,2);
  assert.deepEqual(calls.map(x=>x.Command),[probe,probe]);
  boot();
  await advance(3500);
  assert.equal(state().state,'offline');
  sim.online = true;
  await advance(11000);
  assert.equal(state().state,'online');
  assert.equal(state().synced,2);
  assert.deepEqual(calls.slice(-5).map(x=>x.Command),[probe,play,play,'Channel/GetRGBInfo','Channel/SetRGBInfo']);
  sim.online = false;
  await advance(60000);
  assert.equal(state().state,'offline');
  sim.version++;
  sim.online = true;
  await advance(12000);
  assert.equal(state().recoveries,2);
  assert.deepEqual(calls.filter(x=>x.Command===play).map(x=>x.FileName[0].split('?')[1]),['v=1','v=1','v=2','v=2']);
});

test('manual stop survives restart; late or missing downloads cannot count as success', async t => {
  const {sim,calls,advance,state,disk,boot} = setup(t, {outputPaused:true});
  await advance(10000);
  assert.equal(calls.length,0);
  sim.download = false;
  sim.engine.setOptions('u1',{resumeTransport:true});
  await advance(3000);
  assert.equal(state().synced,0);
  assert.equal(calls.length,2);
  transport.downloaded(ip,new URL('http://controller/api/first/preview.gif?v=other'),true);
  await advance(15000);
  assert.equal(state().state,'offline');
  assert.match(state().lastError,/download/);
  sim.engine.setOptions('u1',{pauseTransport:true});
  assert.equal(disk().manualPause,true);
  boot();
  await advance(65000);
  assert.equal(calls.length,2);
  sim.download = true;
  sim.engine.setOptions('u1',{resumeTransport:true});
  await advance(7000);
  assert.equal(state().synced,2);
});

test('lighting timeout after both screens, recovery skips lighting; rejection stays local', async t => {
  const {sim,calls,advance,state} = setup(t);
  sim.timeout = 'Channel/GetRGBInfo';
  await advance(8000);
  assert.equal(state().state,'offline');
  await advance(9000);
  assert.equal(state().state,'online');
  assert.equal(state().synced,2);
  assert.equal(calls.filter(x=>x.Command===sim.timeout).length,1);
  sim.reject = 'Channel/SetRGBInfo';
  const rejected = assert.rejects(sim.engine.unit().rawSend({Command:sim.reject}),/rejected/);
  await advance(1500);
  await rejected;
  assert.equal(state().state,'online');
});

test('wrong device and maintenance do not receive screen writes', async t => {
  const {sim,calls,advance,state,boot} = setup(t);
  sim.id = 456;
  await advance(10000);
  assert.equal(state().state,'offline');
  assert.deepEqual(calls.map(x=>x.Command),[probe,probe]);
  process.env.TG_DEVICE_ENABLED = '0';
  boot();
  await advance(70000);
  assert.equal(state().state,'disabled');
  assert.equal(calls.length,2);
});

test('long outage backs off, interruption during restore starts a fresh pass', async t => {
  const {sim,calls,advance,state} = setup(t);
  sim.online = false;
  await advance(3500);
  for (const delay of [5,10,20,30,60,60]) {
    assert.ok(Math.abs((state().nextRetryAt - Date.now())/1000 - delay) < 1);
    await advance(delay * 1000 + 100);
  }
  assert.equal(calls.length,7);
  sim.online = true;
  await advance(61600);
  assert.equal(state().synced,1);
  sim.online = false;
  await advance(1500);
  assert.equal(state().state,'offline');
  assert.equal(state().synced,0);
  sim.version++;
  sim.online = true;
  await advance(67000);
  assert.equal(state().synced,2);
  assert.equal(state().failures,0);
  assert.deepEqual(calls.filter(x=>x.Command===play).slice(-2).map(x=>x.FileName[0]),
    ['http://controller/api/first/preview.gif?v=2','http://controller/api/second/preview.gif?v=2']);
});

test('restore respects switched-off displays even when data changes', async t => {
  const {sim, calls, advance} = setup(t, {screenOn:false});
  await advance(6000);
  sim.engine.feedChanged('first');
  await advance(3000);
  assert.deepEqual(calls.map(x=>x.Command),[probe,'Channel/OnOffScreen']);
  assert.equal(calls[1].OnOff,0);
});
