const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const plugin = require('../plugins/native/server');
test('HTTP sources share polling/cache, extract and format without disclosing secrets', async t => {
  let requests = 0;
  const server = http.createServer((req, res) => {
    requests++; assert.equal(req.headers.authorization, 'Bearer server-secret');
    setTimeout(() => res.end(JSON.stringify({ metrics: { cpu: 64 } })), 30);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const tg = { settings: {}, save() {} }, impl = plugin(tg);
  impl.routes['POST /source']({ local: true, body: { id: 'cpu', source: { url: `http://127.0.0.1:${server.address().port}`, headers: { Authorization: 'Bearer server-secret' }, path: 'metrics.cpu', interval: 10000, format: '{value}%' } } });
  const ctx = { query: new URLSearchParams('id=cpu') };
  const replies = await Promise.all([impl.routes['GET /value'](ctx), impl.routes['GET /value'](ctx)]);
  assert.deepEqual(replies, [{ DispData: '64%' }, { DispData: '64%' }]);
  assert.equal(requests, 1);
  assert.deepEqual(await impl.routes['GET /value'](ctx), { DispData: '64%' });
  assert.equal(requests, 1);
  assert.throws(() => impl.routes['GET /config']({ local: false }), /Trusted/);
});
