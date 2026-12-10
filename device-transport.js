// One bounded, fail-closed request lane per physical LAN address, shared by all units.
const lanes = new Map();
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
function status(ip) { const q = lane(ip); return { paused: q.paused, pending: q.count }; }
function resume(ip) { lane(ip).paused = false; }
async function send(ip, hardware, payload, token, valid = () => true) {
  const q = lane(ip);
  if (process.env.TG_DEVICE_ENABLED === '0') throw new Error('Device transport disabled');
  if (q.paused) throw new Error('Device transport paused; resume explicitly');
  const commandName = payload.Command;
  const key = /^(Channel\/(SetBrightness|OnOffScreen|GetClockInfo|GetAllConf|SetRGBInfo))$/.test(commandName) ? commandName + ':' + (payload.SelectLightIndex ?? '') : null;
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
    if (q.paused) throw new Error('Device transport paused');
    const configuredGap = Number(process.env.TG_DEVICE_GAP_MS ?? 1000);
    const gap = Number.isFinite(configuredGap) && configuredGap >= 0 ? configuredGap : 1000;
    await sleep(Math.max(0, q.ended + gap - Date.now()));
    if (task.epoch !== q.epoch || !valid()) return { cancelled: true };
    const started = Date.now();
    const command = Array.isArray(payload) ? 'AnimationUpload' : payload.Command;
    try {
      const commands = hardware === 402 ? individualCommands(payload) : Array.isArray(payload) ? payload : [payload];
      let reply;
      for (let i = 0; i < commands.length; i++) {
        if (i) await sleep(gap);
        if (task.epoch !== q.epoch || !valid()) return { cancelled: true };
        if (q.paused) throw new Error('Device transport paused');
        const body = commands[i].LocalToken == null && token != null ? { ...commands[i], LocalToken: token } : commands[i];
        const requestStarted = Date.now();
        const response = await fetch(hardware === 402 ? `http://${ip}:9000/divoom_api` : `http://${ip}:80/post`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
          signal: AbortSignal.timeout(Number(process.env.TG_DEVICE_TIMEOUT_MS) || 10000),
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        reply = await response.json();
        if (hardware === 402 ? reply.ReturnCode !== 0 || (reply.error_code !== undefined && reply.error_code !== 0) : reply.error_code != null && reply.error_code !== 0 && reply.error_code !== 'DeviceToken is err') {
          throw new Error(`Device rejected command: ${reply.ReturnCode ?? reply.error_code}`);
        }
        console.log(JSON.stringify({ device: ip, command: body.Command, screens: body.LcdArray ?? body.LcdIndex, frame: body.PicOffset, frames: body.PicNum, ms: Date.now() - requestStarted, accepted: true }));
      }
      console.log(JSON.stringify({ device: ip, command, screens: payload.LcdArray ?? payload.LcdIndex, ms: Date.now() - started, accepted: true }));
      return reply;
    } catch (error) {
      pause(ip);
      console.error(JSON.stringify({ device: ip, command, ms: Date.now() - started, error: error.message, paused: true }));
      throw error;
    } finally { q.ended = Date.now(); }
  });
  task.promise = run.finally(() => { q.count--; });
  q.tail = task.promise.catch(() => {});
  return task.promise;
}
function pause(ip) { const q = lane(ip); q.paused = true; q.epoch++; q.pending.clear(); }
module.exports = { send, status, resume, pause };
