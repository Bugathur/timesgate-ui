const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const transport = require('../device-transport');

test('402 serializes physical address, spaces completions, expands batches and pauses on failure', async t => {
  process.env.TG_DEVICE_GAP_MS = '25';
  let active = 0, peak = 0, fail = false;
  const records = [];
  const server = http.createServer(async (req, res) => {
    peak = Math.max(peak, ++active);
    let body = ''; for await (const chunk of req) body += chunk;
    const record = { payload: JSON.parse(body), start: Date.now() }; records.push(record);
    setTimeout(() => { active--; record.end = Date.now(); res.end(JSON.stringify({ ReturnCode: fail ? 1 : 0 })); }, 15);
  });
  await new Promise(resolve => server.listen(9000, '127.0.0.1', resolve));
  t.after(() => server.close());
  const ip = '127.0.0.1';
  await Promise.all([
    transport.send(ip, 402, { Command: 'Get' }),
    transport.send(ip, 402, { Command: 'Draw/CommandList', CommandList: [{ Command: 'A' }, { Command: 'Draw/CommandList', CommandList: [{ Command: 'B' }] }] }),
    transport.send(ip, 402, { Command: 'C' }),
  ]);
  assert.equal(peak, 1);
  assert.deepEqual(records.map(r => r.payload.Command), ['Get', 'A', 'B', 'C']);
  for (let i = 1; i < records.length; i++) assert.ok(records[i].start - records[i - 1].end >= 24);
  records.length = 0;
  await Promise.all([
    transport.send(ip, 402, [{ Command: 'FrameA' }, { Command: 'FrameB' }]),
    ...Array.from({ length: 40 }, (_, i) => transport.send(ip, 402, { Command: 'Channel/SetBrightness', Brightness: i })),
  ]);
  assert.deepEqual(records.map(r => r.payload.Command), ['FrameA', 'FrameB', 'Channel/SetBrightness']);
  assert.equal(records.at(-1).payload.Brightness, 39);
  fail = true;
  await assert.rejects(transport.send(ip, 402, { Command: 'Fail' }));
  const count = records.length;
  await assert.rejects(transport.send(ip, 402, { Command: 'Blocked' }), /paused/);
  assert.equal(records.length, count);
  fail = false; transport.resume(ip);
  await transport.send(ip, 402, { Command: 'Recovered' });
  records.length = 0;
  const animation = transport.send(ip, 402, [{ Command: 'BeforePause' }, { Command: 'StaleFrame' }]);
  const stale = transport.send(ip, 402, { Command: 'Channel/SetBrightness', Brightness: 12 });
  while (!records.length) await new Promise(resolve => setTimeout(resolve, 2));
  transport.pause(ip); transport.resume(ip);
  const fresh = transport.send(ip, 402, { Command: 'Channel/SetBrightness', Brightness: 80 });
  assert.equal((await animation).cancelled, true);
  assert.equal((await stale).cancelled, true);
  await fresh;
  assert.deepEqual(records.map(r => r.payload.Command), ['BeforePause', 'Channel/SetBrightness']);
  assert.equal(records.at(-1).payload.Brightness, 80);
  assert.equal(transport.status(ip).paused, false);
  assert.equal(transport.status(ip).pending, 0);
  const beforeBound = records.length;
  const bounded = Array.from({ length: 16 }, () => transport.send(ip, 402, { Command: 'Queued' }));
  const overflow = transport.send(ip, 402, { Command: 'Overflow' });
  transport.pause(ip);
  await assert.rejects(overflow, /queue full/);
  assert.ok((await Promise.all(bounded)).every(reply => reply.cancelled));
  assert.equal(records.length, beforeBound);
  transport.resume(ip);
  process.env.TG_DEVICE_TIMEOUT_MS = '5';
  await assert.rejects(transport.send(ip, 402, { Command: 'Timeout' }), /timeout|aborted/i);
  assert.equal(transport.status(ip).paused, true);
  assert.equal(transport.status(ip).pending, 0);
  delete process.env.TG_DEVICE_TIMEOUT_MS;
});
