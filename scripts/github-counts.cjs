// Optional host-side job. Only the eight counts are shared with the controller.
const fs = require('node:fs');
const path = require('node:path');
const { counts } = require('../dashboard/github');
const { setTimeout: delay } = require('node:timers/promises');
async function collect() {
  const token = process.env.GH_TOKEN;
  if (!token) throw Error('GH_TOKEN is required');
  const target = path.join(__dirname,'../runtime/data/github-counts.json');
  const data = await counts({ token, scope:'all', by:'me', merge:'author', zone:process.env.TZ || 'Europe/Moscow' },
    undefined, Date.now(), () => delay(2100));
  const tmp = target + '.' + process.pid;
  fs.writeFileSync(tmp, JSON.stringify(data), { mode:0o600, flag:'wx' });
  fs.renameSync(tmp,target);
}
collect().catch(e=>{ console.error('GitHub summary failed:',e.message);process.exitCode=1; });
