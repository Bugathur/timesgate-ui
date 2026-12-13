const fs = require('node:fs');
const path = require('node:path');
const dir = process.env.TG_DASHBOARD_DATA_DIR || path.join(__dirname, '..', 'data');

function read(id, fallback) {
  try { return JSON.parse(fs.readFileSync(path.join(dir, id + '.json'), 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return fallback; throw e; }
}
function write(id, data) {
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, id + '.json');
  fs.writeFileSync(file + '.tmp', JSON.stringify(data), { mode: 0o600 });
  fs.renameSync(file + '.tmp', file);
}
function check(condition, message, status = 400) {
  if (!condition) throw Object.assign(new Error(message), { status });
}
function local(ctx) { check(ctx.local, 'Настройки доступны только в локальной сети', 403); }
function number(value, min, max) {
  check(Number.isInteger(value) && value >= min && value <= max, 'Введите целое число от ' + min + ' до ' + max);
  return value;
}
async function request(url, options = {}) {
  const response = await fetch(url, { signal: AbortSignal.timeout(12000), redirect: 'error', ...options });
  if (!response.ok) {
    await response.body?.cancel();
    throw Object.assign(new Error('HTTP ' + response.status), { code: response.status });
  }
  return response.json();
}
function day(ms, zone) { return new Date(ms).toLocaleDateString('sv-SE', { timeZone: zone }); }
function time(ms, zone) {
  return new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: zone });
}
module.exports = { read, write, check, local, number, request, day, time };
