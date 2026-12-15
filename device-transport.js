// One bounded, fail-closed request lane per physical LAN address, shared by all units.
const lanes = new Map();
const journal = require('./device-log');
const {attachment,multipart}=require('./pixel-upload');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
function individualCommands(payload) {
  if (Array.isArray(payload)) return payload.flatMap(individualCommands);
  if (payload?.Command === 'Draw/CommandList') {
    if (!Array.isArray(payload.CommandList)) throw new Error('CommandList must be an array');
    return payload.CommandList.flatMap(individualCommands);
  }
  return [payload];
}
function lane(ip) {
  if (!lanes.has(ip)) lanes.set(ip, { tail: Promise.resolve(), count: 0, ended: 0, paused: false, epoch: 0, pending: new Map() });
  return lanes.get(ip);
}
const disabled = () => process.env.TG_DEVICE_ENABLED === '0';
const probe = Symbol('read-only connection check');
const retrySteps = [1, 2, 4, 6, 12];
function interval(value, fallback, min) {
  const ms = Number(value);
  return Number.isFinite(ms) && ms > 0 ? Math.min(3600000, Math.max(min, ms)) : fallback;
}
function status(ip) {
  const q = lane(ip);
  const state = disabled() ? 'disabled' : q.manual ? 'paused' : q.state || (q.paused ? 'offline' : 'online');
  return { ...q.stats, state, paused: disabled() || q.paused, pending: q.count, nextRetryAt: q.nextRetryAt };
}
function invalidate(q) {
  clearTimeout(q.timer);
  q.nextRetryAt = null;
  q.paused = true;
  q.epoch++;
  q.pending.clear();
}
function pause(ip) {
  const q = lane(ip);
  invalidate(q);
  q.manual = true;
}
function resume(ip) {
  const q = lane(ip);
  if (q.owner && !q.manual && q.state !== 'offline') return;
  q.manual = false;
  if (q.owner) connect(ip);
  else q.paused = false;
}
function watch(ip, owner, startup = false) {
  const q = lane(ip);
  q.owner = owner;
  q.stats ||= { failures: 0, recoveries: 0 };
  if (q.manual || disabled()) return;
  if (startup) {
    invalidate(q);
    q.state = 'connecting';
    q.timer = setTimeout(() => connect(ip), 3000).unref();
  } else idle(ip);
}
function unwatch(ip, owner) {
  const q = lane(ip);
  if (q.owner !== owner) return;
  invalidate(q);
  delete q.owner;
  delete q.stats;
  delete q.state;
  q.manual = q.paused = false;
}
function idle(ip) {
  const q = lane(ip);
  if (!q.owner || q.paused || disabled() || q.state === 'restoring') return;
  clearTimeout(q.timer);
  const ms = interval(process.env.TG_DEVICE_IDLE_MS, 60000, 10000);
  q.timer = setTimeout(() => {
    if (q.count) return idle(ip);
    check(ip).catch(() => {}); // The lane handles failures, including failed probes.
  }, ms).unref();
}
function check(ip) {
  const {hardware, token} = lane(ip).owner;
  return send(ip, hardware, {Command: hardware === 402 ? 'Channel/GetClockInfo' : 'Channel/GetAllConf'}, token, undefined, probe);
}
function offline(ip) {
  const q = lane(ip);
  invalidate(q);
  q.state = 'offline';
  if (!q.owner || disabled()) return;
  q.owner.invalidateOutput();
  q.stats.offlineSince ||= Date.now();
  const scale = interval(process.env.TG_DEVICE_RETRY_MS, 5000, 1000);
  const delay = scale * retrySteps[Math.min(retrySteps.length - 1, q.stats.failures)];
  q.stats.failures++;
  q.nextRetryAt = Date.now() + delay;
  journal.log(ip, q.stats.failures === 1 ? 'offline' : 'retry.failed', {offlineSince:q.stats.offlineSince, nextRetryAt:q.nextRetryAt});
  q.timer = setTimeout(() => connect(ip), delay).unref();
}
async function connect(ip) {
  const q = lane(ip);
  if (!q.owner || q.manual || disabled()) return;
  invalidate(q);
  const epoch = q.epoch;
  q.state = 'connecting';
  try {
    const reply = await check(ip);
    if (epoch !== q.epoch || reply.cancelled) return;
    q.state = 'restoring';
    journal.connected(ip);
    q.paused = false;
    await q.owner.restoreOutput();
    if (epoch !== q.epoch) return;
    if (q.stats.offlineSince) {
      q.stats.recoveries++;
      q.stats.lastOutageMs = Date.now() - q.stats.offlineSince;
      delete q.stats.offlineSince;
    }
    q.stats.failures = 0;
    q.state = 'online';
    journal.log(ip,'online',{outageMs:q.stats.lastOutageMs});
    idle(ip);
  } catch (error) {
    if (epoch === q.epoch) {
      console.error('Restore failed:', error.message);
      offline(ip);
    }
  }
}

// Dashboard GIFs are fetched by the clock, sometimes before PlayGif returns.
// Register before sending; only the matching device and version can complete the transfer.
function downloaded(ip, url, ok) {
  const transfer = lanes.get(ip)?.transfer;
  if (transfer && transfer.path === url.pathname + url.search) transfer.finish(ok);
}
function expectDownload(q, body) {
  if (!q.owner || body.Command !== 'Device/PlayGif') return;
  let url;
  try { url = new URL(body.FileName?.[0]); } catch { return; }
  if (!/^\/api\/[a-z-]+\/preview\.gif$/.test(url.pathname) || !url.searchParams.has('v')) return;
  let finish;
  const done = new Promise(resolve => { finish = resolve; });
  q.transfer = { path: url.pathname + url.search, finish, done };
  return q.transfer;
}
async function send(ip, hardware, payload, token, valid = () => true, mode) {
  const q = lane(ip);
  if (process.env.TG_DEVICE_ENABLED === '0') throw new Error('Device transport disabled');
  if (q.paused && mode !== probe) throw new Error('Device transport paused');
  const commandName = payload.Command;
  const key = mode !== probe && /^(Channel\/(SetBrightness|OnOffScreen|GetClockInfo|GetAllConf|SetRGBInfo))$/.test(commandName) ? commandName + ':' + (payload.SelectLightIndex ?? '') : null;
  const waiting = key && q.pending.get(key);
  if (waiting) { waiting.payload = payload; waiting.token = token; waiting.valid = valid; return waiting.promise; }
  if (q.count >= 16) throw new Error('Device queue full');
  q.count++;
  const task = { payload, token, valid, epoch: q.epoch };
  if (key) q.pending.set(key, task);
  const run = q.tail.then(async () => {
    if (key && q.pending.get(key) === task) q.pending.delete(key);
    ({ payload, token, valid } = task);
    if (task.epoch !== q.epoch) return { cancelled: true };
    if (q.paused && mode !== probe) throw new Error('Device transport paused');
    const configuredGap = Number(process.env.TG_DEVICE_GAP_MS ?? 1000);
    const gap = Math.max(q.owner ? 1000 : 0, Number.isFinite(configuredGap) && configuredGap >= 0 ? configuredGap : 1000);
    await sleep(Math.max(0, q.ended + gap - Date.now()));
    if (task.epoch !== q.epoch || !valid()) return { cancelled: true };
    let finish, httpMs, phase;
    const command = Array.isArray(payload) ? 'AnimationUpload' : payload.Command;
    try {
      const commands = hardware === 402 ? individualCommands(payload) : Array.isArray(payload) ? payload : [payload];
      let reply;
      for (let i = 0; i < commands.length; i++) {
        if (i) await sleep(gap);
        if (task.epoch !== q.epoch || !valid()) return { cancelled: true };
        if (q.paused && mode !== probe) throw new Error('Device transport paused');
        const body = commands[i].LocalToken == null && token != null ? { ...commands[i], LocalToken: token } : commands[i];
        const requestStarted = Date.now();
        const transfer = expectDownload(q, body);
        phase = 'http';
        httpMs = undefined;
        const clip=body[attachment];
        finish = journal.begin(ip,'command',{command:body.Command, screens:body.LcdArray ?? body.LcdIndex,
          frame:body.PicOffset, frames:clip?.frames ?? body.PicNum, picId:body.PicID, pending:q.count,
          jpegBytes:clip?.file.length,quality:clip?.quality,delayMs:clip?.delay,
          probe:mode === probe, expectedGif:transfer?.path.split('?')[0]});
        const response = await fetch(hardware === 402 ? `http://${ip}:9000/${clip?'upload':'divoom_api'}` : `http://${ip}:80/post`, {
          method: 'POST', ...(clip?multipart(body):{headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)}),
          signal: AbortSignal.timeout(Number(process.env.TG_DEVICE_TIMEOUT_MS) || 10000),
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        reply = await response.json();
        httpMs = Date.now()-requestStarted;
        phase = 'reply';
        if (hardware === 402 ? reply.ReturnCode !== 0 || (reply.error_code !== undefined && reply.error_code !== 0) : reply.error_code != null && reply.error_code !== 0 && reply.error_code !== 'DeviceToken is err') {
          const code = reply.ReturnCode || reply.error_code;
          throw Object.assign(new Error(`Device rejected command: ${code}`), { rejected: code != null });
        }
        if (mode === probe && q.owner?.deviceId && reply.DeviceId && String(q.owner.deviceId) !== String(reply.DeviceId)) throw Error('Device ID mismatch');
        if (transfer) {
          phase = 'download';
          // A full 45-second 33 FPS rotation can take longer than 15s over Wi-Fi.
          const timeout = setTimeout(() => transfer.finish(false), Number(process.env.TG_GIF_TIMEOUT_MS) || 60000);
          const ok = await transfer.done;
          clearTimeout(timeout);
          delete q.transfer;
          if (!ok) throw Error('GIF download not confirmed');
        }
        if (task.epoch !== q.epoch) return {cancelled:true};
        if (q.stats) q.stats.lastSuccessAt = Date.now();
        finish({accepted:true,httpMs});
        finish = null;
      }
      idle(ip);
      return reply;
    } catch (error) {
      if (task.epoch !== q.epoch) return {cancelled:true};
      if (q.stats) Object.assign(q.stats, { lastErrorAt:Date.now(), lastError:error.message, lastCommand:command });
      if (!error.rejected || mode === probe || !q.owner) offline(ip);
      else idle(ip);
      finish?.({accepted:false,phase,httpMs,error:error.message,code:error.cause?.code || error.code || error.name,
        syscall:error.cause?.syscall, paused:q.paused});
      finish = null;
      throw error;
    } finally { finish?.({cancelled:true,httpMs}); delete q.transfer; q.ended = Date.now(); }
  });
  task.promise = run.finally(() => { q.count--; });
  q.tail = task.promise.catch(() => {});
  return task.promise;
}
module.exports = { send, status, resume, pause, watch, unwatch, downloaded };
