const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const factory = require('../plugins/native/server');
test('native documents diff TextIds independently and portable bundles retain local backgrounds', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'timesgate-native-'));
  process.env.TG_MEDIA_UPLOAD_DIR = dir;
  process.env.TG_STATE_FILE = path.join(dir, 'engine.json');
  process.env.TG_RESOURCE_BASE_URL = 'http://192.168.1.75:47802';
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const commands = [];
  let cancelled = false;
  const unit = { id: 'mock', hardware: 402, rt: { generation: 0 }, screenContent: Array.from({ length: 5 }, () => ({ type: 'unchanged' })),
    async send(command, fromPage) { assert.equal(fromPage, true); commands.push(structuredClone(command)); this.rt.generation++; return cancelled ? { cancelled: true } : { ReturnCode: 0 }; },
    rememberContent(screens, content) { screens.forEach(i => { this.screenContent[i] = structuredClone(content); }); },
  };
  require('../engine').unit = () => unit;
  const settings = {}, impl = factory({ settings, save() {} });
  const item = id => ({ TextId: id, type: 22, x: 0, y: id * 20, font: 4, TextWidth: 128, Textheight: 16, dir: 0, speed: 100, align: 3, color: '#ffffff', TextString: `Text ${id}` });
  const document = { Command: 'Draw/SendHttpItemList', LcdIndex: 2, NewFlag: 1, BackgroudGif: process.env.TG_RESOURCE_BASE_URL + '/uploads/background.gif', ItemList: [item(0), item(1)] };
  const apply = () => impl.routes['POST /apply']({ local: true, unit: 'mock', body: { id: 'example', document } });
  impl.routes['POST /save']({ local: true, body: { id: 'example', name: 'Панель CPU — сервер', document: structuredClone(document) } });
  assert.deepEqual(settings.compositions.example, document);
  assert.deepEqual(impl.routes['POST /validate']({ local: true, body: document }), document);
  assert.throws(() => impl.routes['POST /validate']({ local: true, body: { wrong: 'document' } }), error => error.status === 400);
  assert.deepEqual(settings.compositions.example, document, 'invalid import validation leaves saved data untouched');
  assert.equal(impl.routes['GET /config']({ local: true }).names.example, 'Панель CPU — сервер');
  const restarted = factory({ settings: JSON.parse(JSON.stringify(settings)), save() {} });
  assert.equal(restarted.routes['GET /config']({ local: true }).names.example, 'Панель CPU — сервер');
  await apply(); assert.equal(commands[0].NewFlag, 1);
  assert.deepEqual(await apply(), { unchanged: true }); assert.equal(commands.length, 1);
  unit.rt.generation++; // Another screen's assignment changed; this screen remains native.
  document.ItemList[1].TextString = 'Changed';
  await apply(); assert.equal(commands[1].NewFlag, 0); assert.equal(commands[1].BackgroudGif, undefined);
  assert.deepEqual(commands[1].ItemList.map(i => i.TextId), [1]);
  document.ItemList.pop(); await apply(); assert.equal(commands[2].NewFlag, 1, 'removal replaces the full document');
  cancelled = true; document.ItemList[0].TextString = 'Not sent';
  await apply(); assert.notEqual(unit.screenContent[2].document.ItemList[0].TextString, 'Not sent');
  cancelled = false; await apply(); assert.equal(commands.at(-1).NewFlag, 1, 'cancelled apply is never considered installed');
  const gif = require('gifenc').GIFEncoder(); gif.writeFrame(new Uint8Array(128 * 128), 128, 128, { palette: [[0,0,0],[255,255,255]] }); gif.finish();
  const bytes = Buffer.from(gif.bytes()); fs.writeFileSync(path.join(dir, 'background.gif'), bytes);
  const bundle = impl.routes['POST /bundle']({ local: true, body: { document } });
  assert.deepEqual(Buffer.from(bundle.resources[document.BackgroudGif], 'base64'), bytes);
  process.env.TG_RESOURCE_BASE_URL = 'http://192.168.2.10:47802';
  const restored = impl.routes['POST /import']({ local: true, body: bundle });
  assert.ok(restored.BackgroudGif.startsWith(process.env.TG_RESOURCE_BASE_URL));
  assert.deepEqual(fs.readFileSync(path.join(dir, new URL(restored.BackgroudGif).pathname.split('/').pop())), bytes);
  const backgroundOnly = { ...structuredClone(document), NewFlag: 1, ItemList: [] };
  const backgroundResult = await impl.routes['POST /apply']({ local: true, unit: 'mock', body: { id: 'background', document: backgroundOnly } });
  assert.equal(backgroundResult.ReturnCode, 0);
  assert.deepEqual(commands.at(-1), { Command: 'Device/PlayGif', LcdArray: [0,0,1,0,0], FileName: [backgroundOnly.BackgroudGif] });
  assert.equal(unit.screenContent[2].type, 'gif');
  assert.equal(unit.screenContent[1].type, 'unchanged');
  const external = structuredClone(document); external.BackgroudGif = 'http://other.example/uploads/background.gif';
  assert.deepEqual(impl.routes['POST /bundle']({ local: true, body: { document: external } }).resources, {});
});
