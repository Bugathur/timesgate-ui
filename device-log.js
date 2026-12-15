const fs = require('node:fs/promises');
const path = require('node:path');
const file = path.join(process.env.TG_MEDIA_DATA_DIR || path.join(__dirname,'data'), 'device.jsonl');
let writes = Promise.resolve(), size, pending = 0, sequence = 0;
const devices = new Map();
function state(ip) {
  if (!devices.has(ip)) devices.set(ip, { activeCommands:0, activeDownloads:0, gifBytes:0, gifs:0, since:Date.now() });
  return devices.get(ip);
}
function log(ip, event, fields = {}) {
  const line = JSON.stringify({ at:new Date().toISOString(), device:ip, event, ...state(ip), ...fields });
  console.log(line);
  if (pending >= 512 || process.env.NODE_TEST_CONTEXT && !process.env.TG_MEDIA_DATA_DIR) return;
  pending++;
  writes = writes.then(async () => {
    if (size == null) {
      await fs.mkdir(path.dirname(file), {recursive:true});
      size = (await fs.stat(file).catch(() => null))?.size || 0;
    }
    if (size >= 16*1024*1024) {
      await fs.rename(file, file+'.1');
      size = 0;
    }
    await fs.appendFile(file, line+'\n', {mode:0o600});
    size += Buffer.byteLength(line)+1;
  }).catch(e => { size = undefined; console.error('Device journal:', e.code); }).finally(() => pending--);
}
function begin(ip, kind, fields) {
  const stats = state(ip), key = {command:'activeCommands',download:'activeDownloads'}[kind];
  const started = Date.now(), id = `${started}-${++sequence}`;
  if (key) stats[key]++;
  log(ip, kind+'.start', {id,...fields});
  return result => {
    if (key) stats[key]--;
    log(ip, kind+'.end', {id,...fields,...result,ms:Date.now()-started});
  };
}
function connected(ip) {
  Object.assign(state(ip), {since:Date.now(), gifBytes:0, gifs:0});
  log(ip,'connected');
}
// Skip palettes and compressed sub-blocks without allocating decoded frames.
function gifInfo(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 13 || buf.toString('ascii',0,3) !== 'GIF') return;
  const palette = flags => flags & 128 ? 6 << (flags & 7) : 0;
  let i = 13 + palette(buf[10]), frames = 0, durationMs = 0;
  while (i < buf.length) {
    const tag = buf[i++];
    if (tag === 0x3b && frames) return {frames,durationMs,fps:durationMs ? Math.round(frames*100000/durationMs)/100 : null};
    if (tag === 0x21) {
      if (buf[i++] === 0xf9 && buf[i] === 4) durationMs += 10*(buf[i+2]+256*buf[i+3]);
    } else if (tag === 0x2c) {
      frames++;
      i += 10 + palette(buf[i+8]);
    } else return;
    while (buf[i]) i += 1 + buf[i];
    i++;
  }
}
function trackDownload(device, url, res) {
  const ip = device.ip;
  const finish = begin(ip,'download',{unit:device.id,downloaded:url.pathname.slice(0,200)});
  const end = res.end;
  let info, responseBytes;
  // Both the plugin and library routes send a single Buffer via end().
  res.end = function(data, ...args) {
    if (Buffer.isBuffer(data)) {
      responseBytes = data.length;
      info = gifInfo(data);
    }
    return end.call(this,data,...args);
  };
  res.once('finish', () => {
    if (res.statusCode === 200 && info) {
      const stats = state(ip);
      stats.gifs++;
      stats.gifBytes += responseBytes;
    }
    finish({status:res.statusCode,responseBytes,...info});
  });
  res.once('close', () => { if (!res.writableFinished) finish({aborted:true}); });
}
module.exports = {log, begin, connected, trackDownload, gifInfo};
