const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
test('gallery search pages cached records despite empty cloud offset pages; category envelope remains supported', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'timesgate-gallery-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  process.env.TG_MEDIA_DATA_DIR = path.join(dir, 'data');
  process.env.TG_MEDIA_UPLOAD_DIR = path.join(dir, 'uploads');
  const helper = path.join(dir, 'mock-servoom');
  const log = path.join(dir, 'requests.jsonl');
  process.env.TG_SERVOOM_PYTHON = helper;
  fs.writeFileSync(helper, `#!/usr/bin/env node
const fs = require('node:fs'); let input = '';
process.stdin.on('data', chunk => { input += chunk; });
process.stdin.on('end', () => {
  const request = JSON.parse(input);
  fs.appendFileSync(${JSON.stringify(log)}, JSON.stringify(request) + '\\n');
  const body = request.body;
  const items = request.command === 'SearchGalleryV3' && body.StartNum === 1
    ? Array.from({length: Math.min(42, body.EndNum)}, (_, i) => ({GalleryId:i+1, FileName:'space '+(i+1)})) : [];
  const result = request.command === 'SearchGalleryV3' ? {ReturnCode:0,FileList:items} : {ReturnCode:0,CategoryFileList:[{GalleryId:99}]};
  process.stdout.write(JSON.stringify({ok:true,result}));
});
`, { mode: 0o700 });
  const media = require('../media-library');
  const query = { search: 'space', size: 16, type: 5, sort: 1, count: 12 };
  const first = await media.browse({ ...query, start: 1 });
  const second = await media.browse({ ...query, start: first.next });
  const last = await media.browse({ ...query, start: 37 });
  const end = await media.browse({ ...query, start: last.next });
  assert.deepEqual(first.items.map(i => i.GalleryId), Array.from({length:12}, (_, i) => i+1));
  assert.deepEqual(second.items.map(i => i.GalleryId), Array.from({length:12}, (_, i) => i+13));
  assert.equal(last.received, 6); assert.equal(end.next, null);
  let requests = fs.readFileSync(log, 'utf8').trim().split('\n').map(JSON.parse);
  assert.equal(requests.length, 1, 'pages reuse the same cloud response');
  assert.equal(requests[0].body.StartNum, 1); assert.equal(requests[0].body.EndNum, 100);
  assert.equal(requests[0].body.Classify, 0); assert.equal(requests[0].body.FileSize, 16);
  assert.equal(requests[0].body.FileSort, 1); assert.equal(requests[0].body.Keywords, 'space');
  const category = await media.browse({ category: 6, count: 12 });
  assert.equal(category.items[0].GalleryId, 99);
});
