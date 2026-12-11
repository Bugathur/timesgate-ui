// A single persisted LAN base address for both native compositions and the media library.
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(process.env.TG_MEDIA_DATA_DIR || path.join(__dirname, 'data'), 'resource-settings.json');
let configured;
try { configured = JSON.parse(fs.readFileSync(file, 'utf8')).base; } catch {}
function get() { return configured || process.env.TG_RESOURCE_BASE_URL || ''; }
function set(value) {
  let url; try { url = new URL(String(value)); } catch { throw new Error('Укажите полный HTTP-адрес сервера, например http://192.168.1.75:47802'); }
  if (!['http:','https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== '/' || /^(localhost|127(?:\.\d+){3}|0\.0\.0\.0|\[::1\])$/i.test(url.hostname)) throw new Error('Укажите доступный часам адрес сервера без пути, логина и параметров. localhost часам недоступен.');
  const base = url.origin;
  fs.mkdirSync(path.dirname(file), {recursive:true}); fs.writeFileSync(file+'.tmp',JSON.stringify({base}),{mode:0o600});fs.renameSync(file+'.tmp',file); configured=base; return get();
}
module.exports={get,set};
