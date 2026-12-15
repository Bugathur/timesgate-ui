const test = require('node:test');
const assert = require('node:assert/strict');
const {EventEmitter} = require('node:events');
const journal = require('../device-log');

test('parallel GIFs: aborted response releases its slot without adding traffic', t => {
  const rows = [];
  t.mock.method(console,'log', line => rows.push(JSON.parse(line)));
  const response = () => {
    const res = Object.assign(new EventEmitter(), {statusCode:200,end(){this.writableFinished=true;this.emit('finish');this.emit('close');}});
    journal.trackDownload({ip:'test'},new URL('http://local/uploads/a.gif?secret'),res);
    return res;
  };
  const a = response(), b = response();
  a.emit('close');
  const frame = '21f90400030000002c0000000001000100000202440100';
  const gif = Buffer.from('47494638396101000100800000000000ffffff'+frame.repeat(2)+'3b','hex');
  b.end(gif);
  assert.deepEqual(rows.map(r=>r.activeDownloads),[1,2,1,0]);
  assert.equal(rows[2].aborted,true);
  assert.equal(rows[3].gifBytes,gif.length);
  assert.equal(rows[3].fps,33.33);
  assert.equal(rows[3].durationMs,60);
  assert.equal(rows[3].frames,2);
  assert.ok(!JSON.stringify(rows).includes('secret'));
});
