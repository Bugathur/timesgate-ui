const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createClockCatalog, references } = require('../clock-catalog');
test('whole-clock previews use real five-screen ReviewImageUrl and preserve child links omitted by V3', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'timesgate-whole-clock-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const calls = [];
  const catalog = createClockCatalog({ cacheFile: path.join(dir,'cache.json'), cloud: async (method, body) => {
    calls.push({method, body});
    return { ReturnCode:0, ClockId:703, NameEn:'Brilliant Xamas', ClockSubList:[704,705,809,708,709], ReviewImageUrl:'group1/M00/real-review.webp', AppImageUrl:'group1/M00/single-digit' };
  }, remote: async metadata => ({status:'decoded',width:1450,height:266,previewUrl:'/uploads/review.webp',metadata}) });
  const result = await catalog.preview({deviceId:300465563,hardware:402},703);
  assert.equal(result.field,'ReviewImageUrl'); assert.equal(result.asset.width,1450);
  assert.deepEqual(result.childClockIds,[704,705,809,708,709]); assert.equal(result.isSnapshot,false);
  assert.equal(calls.length,1); assert.equal(calls[0].method,'Device/GetClockInfo');
  await catalog.detail({deviceId:300465563,hardware:402},703,2);
  assert.equal(calls[1].body.LcdIndex,2); assert.equal(calls[1].body.LcdIndependence,1);
});
test('clock previews resolve full cloud records, decode extensionless binaries and persist by device', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'timesgate-clock-catalog-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const cacheFile = path.join(dir, 'cache.json'), requests = [], decodes = [];
  const record = { ReturnCode: 0, ClockId: 7, NameEn: 'Cryptocurrency', AppImageUrl: 'group1/M00/real-binary', ItemList: [], DevicePreviewImageUrl: '' };
  const cloud = async (command, body, authenticated) => { requests.push({ command, body, authenticated }); await new Promise(resolve => setImmediate(resolve)); return structuredClone(record); };
  const remote = async metadata => { decodes.push(metadata); return { status: 'decoded', format: 26, width: 128, height: 128, previewUrl: '/uploads/actual.webp' }; };
  const catalog = createClockCatalog({ cloud, remote, cacheFile }); const unit = { deviceId: 300465563, hardware: 402 };
  const [first, second] = await Promise.all([catalog.preview(unit, 7), catalog.document(unit, 7)]);
  assert.equal(first.asset.previewUrl, '/uploads/actual.webp'); assert.equal(first.field, 'AppImageUrl'); assert.equal(second.ClockId, 7);
  assert.deepEqual(requests.map(r => r.command), ['Device/GetClockInfo', 'Device/GetClockInfoV3']);
  assert.equal(requests[0].body.LcdIndependence, 0); assert.equal(requests[0].authenticated, false);
  assert.equal(decodes[0].FileId, record.AppImageUrl); assert.equal(decodes[0].source, 'clock-preview');
  const restarted = createClockCatalog({ cloud, remote, cacheFile }); await restarted.preview(unit, 7); assert.equal(requests.length, 2, 'cached cloud record survives restart');
  await restarted.document({ ...unit, deviceId: 123 }, 7); assert.equal(requests.length, 3, 'device-dependent records are not shared across devices');
  assert.equal(fs.statSync(cacheFile).mode & 0o777, 0o600);
  assert.deepEqual(references({ AppImageUrl: 'group1/M00/a', DevicePreviewImageUrl: 'https://f.divoom-gz.com/group1/M00/a', DeviceImageUrl: 'https://other.invalid/private', PreviewImageId: 'group1/../secret' }), [{ field: 'DevicePreviewImageUrl', fileId: 'group1/M00/a' }]);
});
test('missing or unsupported artwork is distinguished from request failure and is never fabricated', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'timesgate-clock-errors-')); t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const empty = createClockCatalog({ cacheFile: path.join(dir,'empty.json'), cloud: async () => ({ ReturnCode: 0, ClockId: 7 }), remote: () => { throw Error('Must not invent a URL'); } });
  assert.equal((await empty.preview({deviceId:1,hardware:402},7)).status, 'missing');
  const unsupported = createClockCatalog({ cacheFile: path.join(dir,'unsupported.json'), cloud: async () => ({ ReturnCode: 0, ClockId: 7, AppImageUrl:'group1/real' }), remote: async () => ({status:'unsupported',error:'Unknown format'}) });
  const result = await unsupported.preview({deviceId:1,hardware:402},7); assert.equal(result.status,'unsupported'); assert.equal(result.asset,null); assert.equal(result.errors[0].error,'Unknown format');
  const timedOut = createClockCatalog({ cacheFile: path.join(dir,'timeout.json'), cloud: async () => ({ ReturnCode: 0, ClockId: 7, AppImageUrl:'group1/real' }), remote: async () => { throw Error('timeout'); } });
  assert.equal((await timedOut.preview({deviceId:1,hardware:402},7)).status, 'unavailable', 'a download timeout is not an unsupported binary format');
  let requests=0; const failed=createClockCatalog({cacheFile:path.join(dir,'failed.json'),cloud:async()=>{requests++;throw Error('offline');},remote:async()=>{}});
  await assert.rejects(failed.preview({deviceId:1,hardware:402},7),/offline/); await assert.rejects(failed.preview({deviceId:1,hardware:402},7),/offline/); assert.equal(requests,2,'each endpoint is attempted once; failed requests do not create a retry flood');
});
test('the existing servoom bridge accepts the full clock-record read operation', { skip: !fs.existsSync(process.env.TG_SERVOOM_PYTHON || '/opt/servoom/bin/python') }, () => {
  const { execFileSync } = require('node:child_process');
  const root = path.join(__dirname, '..');
  const script = `import sys,io,json,runpy
sys.path.insert(0, ${JSON.stringify(path.join(root, 'vendor', 'servoom'))})
from servoom.http import DivoomSession
DivoomSession.post_json=lambda self, command, body: {'ReturnCode':0,'ClockId':body['ClockId'],'method':command}
sys.stdin=io.StringIO(json.dumps({'op':'cloud','command':'Device/GetClockInfoV3','body':{'ClockId':7}}))
runpy.run_path(${JSON.stringify(path.join(root, 'scripts', 'servoom-bridge.py'))},run_name='__main__')
`;
  const response = JSON.parse(execFileSync(process.env.TG_SERVOOM_PYTHON || '/opt/servoom/bin/python', ['-c', script], { encoding: 'utf8' }));
  assert.deepEqual(response, { ok: true, result: { ReturnCode: 0, ClockId: 7, method: 'Device/GetClockInfoV3' } });
});
