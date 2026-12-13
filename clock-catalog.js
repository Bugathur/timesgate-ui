// Resolve the full cloud record before looking for clock artwork. No device LAN calls.
const fs = require('node:fs');
const path = require('node:path');
const FIELDS = ['ReviewImageUrl', 'DevicePreviewImageUrl', 'DevPreviewSmallImgUrl', 'PreviewImageUrl', 'PreviewImageId', 'ClockImagePixelId', 'AppImageUrl', 'ImagePixelId', 'DeviceImageUrl'];
function references(document) {
  const seen = new Set(), result = [];
  for (const field of FIELDS) {
    let value = document[field];
    if (typeof value !== 'string' || !value.trim()) continue;
    if (/^https?:\/\//i.test(value)) {
      const url = new URL(value);
      if (url.hostname !== 'f.divoom-gz.com') continue;
      value = url.pathname.replace(/^\//, '');
    }
    if (!/^group\d+\/[A-Za-z0-9_./-]+$/.test(value) || value.includes('..') || seen.has(value)) continue;
    seen.add(value); result.push({ field, fileId: value });
  }
  return result;
}
function createClockCatalog({ cloud, remote, cacheFile = path.join(process.env.TG_MEDIA_DATA_DIR || path.join(__dirname, 'data'), 'clock-catalog.json'), now = Date.now }) {
  let cache = {}; try { cache = JSON.parse(fs.readFileSync(cacheFile, 'utf8')); } catch {}
  const pending = new Map(), failures = new Map();
  const identity = (unit, id) => `${unit.deviceId}:${unit.hardware}:${id}`;
  const clockId = value => { const id = Number(value); if (!Number.isSafeInteger(id) || id < 1) throw Object.assign(new Error('Некорректный ID циферблата.'), { status: 400 }); return id; };
  function persist() { fs.mkdirSync(path.dirname(cacheFile), { recursive: true }); fs.writeFileSync(cacheFile + '.tmp', JSON.stringify(cache), { mode: 0o600 }); fs.renameSync(cacheFile + '.tmp', cacheFile); }
  async function document(unit, value) {
    const id = clockId(value); if (!unit.deviceId) throw Object.assign(new Error('Сначала добавьте устройство: его DeviceId нужен облачному каталогу.'), { status: 400 });
    const key = identity(unit, id), cached = cache[key];
    if (cached && now() - cached.at < 24 * 60 * 60 * 1000) return cached.document;
    if (failures.has(key) && now() - failures.get(key).at < 60000) throw failures.get(key).error;
    if (!pending.has(key)) pending.set(key, (async () => {
      try {
        const result = await cloud('Device/GetClockInfoV3', { DeviceId: unit.deviceId, DeviceType: 'LCD', Hardware: unit.hardware, ClockId: id }, false);
        if (result.ReturnCode !== 0 || Number(result.ClockId) !== id) throw new Error('Divoom не вернул описание выбранного циферблата.');
        cache[key] = { at: now(), document: result }; persist(); failures.delete(key); return result;
      } catch (error) { failures.set(key, { at: now(), error }); throw error; }
    })());
    try { return await pending.get(key); } finally { pending.delete(key); }
  }
  // The unversioned endpoint retains ClockSubList and ReviewImageUrl, which V3
  // omits even for the same DeviceId/ClockId. Keep both records, never overwrite V3.
  async function detail(unit, value, screen) {
    const id = clockId(value);
    if (!unit.deviceId) throw new Error('Сначала подключите устройство.');
    const key = 'detail:' + identity(unit, id) + ':' + (screen ?? 'whole');
    if (cache[key] && now() - cache[key].at < 86400000) return cache[key].document;
    if (failures.has(key) && now() - failures.get(key).at < 60000) throw failures.get(key).error;
    if (!pending.has(key)) pending.set(key, (async () => {
      try {
        const result = await cloud('Device/GetClockInfo', { Command: 'Device/GetClockInfo', DeviceId: unit.deviceId, DeviceType: 'LCD', ClockId: id, LcdIndex: screen ?? 0, LcdIndependence: screen == null ? 0 : 1, IsAppCommand: 0, PacketFlag: 1 }, false);
        if (result.ReturnCode !== 0 || Number(result.ClockId) !== id) throw new Error('Divoom не вернул описание выбранного циферблата.');
        cache[key] = { at: now(), document: result }; persist(); failures.delete(key); return result;
      } catch (error) { failures.set(key, { at: now(), error }); throw error; }
    })());
    try { return await pending.get(key); } finally { pending.delete(key); }
  }
  async function preview(unit, value) {
    const id = clockId(value), errors = [];
    let data, legacy;
    try { data = await detail(unit, id); } catch (error) { errors.push({ source: 'Device/GetClockInfo', error: error.message }); }
    // Older per-screen dials can still have better artwork in V3.
    if (!data || !references(data).some(ref => ref.field === 'ReviewImageUrl')) {
      try { legacy = await document(unit, id); } catch (error) { if (!data) throw error; }
    }
    const source = data ? 'Device/GetClockInfo' : 'Device/GetClockInfoV3';
    const records = [data, legacy].filter(Boolean), refs = [], seen = new Set();
    for (const record of records) for (const ref of references(record)) if (!seen.has(ref.fileId)) { seen.add(ref.fileId); refs.push(ref); }
    data ||= legacy;
    let undecodable = false;
    for (const ref of refs) {
      try {
        const metadata = { FileId: ref.fileId, FileName: data.NameEn || data.NameCn || `Циферблат ${id}`, ClockId: id, source: 'clock-preview', previewField: ref.field, catalogMethod: source };
        const asset = await remote(metadata);
        if (asset.status === 'decoded') return { clockId: id, name: data.NameEn || data.NameCn, childClockIds: data.ClockSubList || [], field: ref.field, fileId: ref.fileId, asset, source, hasDescription: true, isSnapshot: false };
        undecodable = true;
        errors.push({ field: ref.field, error: asset.error || 'Формат не поддерживается.' });
      } catch (error) { errors.push({ field: ref.field, error: error.message }); }
    }
    return { clockId: id, asset: null, hasDescription: true, source: 'Device/GetClockInfoV3', status: !refs.length ? 'missing' : undecodable ? 'unsupported' : 'unavailable', message: !refs.length ? 'В полном описании Divoom нет ссылки на превью.' : undecodable ? 'Графический файл найден, но его формат не удалось прочитать.' : 'Не удалось скачать превью с Divoom. Попробуйте обновить каталог позже.', errors };
  }
  return { document, detail, preview };
}
module.exports = { createClockCatalog, references };
