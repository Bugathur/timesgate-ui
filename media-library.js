// Shared media storage and servoom adapter for the existing plugin host and HTTP server.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const ROOT = path.join(process.env.TG_MEDIA_UPLOAD_DIR || path.join(__dirname, 'uploads'), 'library');
const DATA = process.env.TG_MEDIA_DATA_DIR || path.join(__dirname, 'data');
const INDEX = path.join(DATA, 'media-library.json');
const CACHE = path.join(DATA, 'media-cache.json');
const ACCOUNT = path.join(DATA, 'divoom-account.json');
const read = (file, fallback = {}) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; } };
const write = (file, value) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file + '.tmp', JSON.stringify(value, null, 2), { mode: 0o600 }); fs.renameSync(file + '.tmp', file); };
fs.mkdirSync(ROOT, { recursive: true });
let index = read(INDEX), cache = read(CACHE), account = read(ACCOUNT);
// Batch imports use a separate indexed store. Rewriting both legacy JSON
// files for every image would make a full gallery scan quadratic.
const bulkFile = path.join(DATA,'gallery-assets.sqlite');
let bulk;
function storage() {
  if (!bulk) {
    fs.mkdirSync(DATA,{recursive:true});
    bulk = new (require('better-sqlite3'))(bulkFile);
    bulk.exec('CREATE TABLE IF NOT EXISTS assets(id TEXT PRIMARY KEY, entry TEXT NOT NULL)');
  }
  return bulk;
}
const sources = new Map(), bulkIds = new Set();
function saveManual() {
  write(INDEX,Object.fromEntries(Object.entries(index).filter(([id])=>!bulkIds.has(id))));
}
function register(entry) {
  for (const origin of entry.origins || [entry]) if (origin.sourceId) sources.set(origin.sourceId,entry.id);
}
if (fs.existsSync(bulkFile)) for (const row of storage().prepare('SELECT entry FROM assets').iterate()) {
  const entry=JSON.parse(row.entry);
  index[entry.id]=entry; bulkIds.add(entry.id);
}
Object.values(index).forEach(register);
function known(source) { return sources.has(source); }
function persist(entry, batch=false) {
  if (batch || bulkIds.has(entry.id)) {
    storage().prepare('INSERT OR REPLACE INTO assets VALUES(?,?)').run(entry.id,JSON.stringify(entry));
    bulkIds.add(entry.id);
  } else saveManual();
  register(entry);
}
async function diskUsage(id) {
  const walk = async dir => {
    let n=0;
    for (const e of await fs.promises.readdir(dir,{withFileTypes:true})) {
      const file=path.join(dir,e.name);
      if (e.isDirectory()) n+=await walk(file);
      if (e.isFile()) n+=(await fs.promises.stat(file)).blocks*512;
    }
    return n;
  };
  if (id) get(id);
  return walk(id ? path.join(ROOT,id) : ROOT);
}
function animations() { return Object.values(index).filter(a=>a.frames>1 && a.status==='decoded'); }
async function playbackUrl(id) {
  const asset=get(id);
  if (asset.width===128 && asset.height===128) return deviceUrl(asset.gifUrl);
  const target=path.join(ROOT,id);
  if (!fs.existsSync(path.join(target,'square.gif'))) await bridge({op:'square',target});
  return deviceUrl(mediaUrl(id,'square.gif'));
}
const jobs = new Map(), pages = new Map();
let workerTail = Promise.resolve(), cloudTail = Promise.resolve(), cloudEnded = 0, cooldown = 0, workerCount = 0;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
function bridge(request) {
  if (workerCount >= 48) return Promise.reject(new Error('Media processing queue is full; retry after pending previews finish'));
  workerCount++;
  const work = workerTail.then(() => new Promise((resolve, reject) => {
    const child = spawn(process.env.TG_SERVOOM_PYTHON || '/opt/servoom/bin/python', [path.join(__dirname, 'scripts', 'servoom-bridge.py')], {
      env: { ...process.env, OPENBLAS_NUM_THREADS: '1', OMP_NUM_THREADS: '1' }, stdio: ['pipe', 'pipe', 'pipe'],
    });
    let output = '', settled = false;
    const finish = (error, value) => { if (settled) return; settled = true; clearTimeout(timer); error ? reject(error) : resolve(value); };
    const timer = setTimeout(() => { child.kill('SIGKILL'); finish(new Error('Media operation timed out')); }, 90000);
    child.stdout.on('data', chunk => { output += chunk; if (output.length > 10 * 1024 * 1024) { child.kill('SIGKILL'); finish(new Error('Media response too large')); } });
    child.stderr.on('data', () => {}); // Upstream may log account details; never relay them.
    child.on('error', error => finish(error));
    child.stdin.on('error', error => finish(error));
    child.on('close', () => { try { const result = JSON.parse(output); result.ok ? finish(null, result.result) : finish(new Error(result.error)); } catch (error) { finish(new Error('servoom helper failed: ' + error.message)); } });
    child.stdin.end(JSON.stringify(request));
  }));
  workerTail = work.catch(() => {});
  return work.finally(() => { workerCount--; });
}
function cloud(command, body = {}, authenticated = true) {
  const work = cloudTail.then(async () => {
    if (Date.now() < cooldown) throw Object.assign(new Error('Divoom rate limit; retry in one minute'), { status: 429 });
    await wait(Math.max(0, cloudEnded + 2100 - Date.now()));
    const auth = authenticated && account.Token ? { Token: account.Token, UserId: account.UserId } : {};
    try {
      const result = await bridge({ op: 'cloud', command, body: { ...body, ...auth } });
      if (result.ReturnCode === 12) { cooldown = Date.now() + 60000; throw Object.assign(new Error('Divoom rate limit; retry in one minute'), { status: 429 }); }
      if (result.ReturnCode !== 0) throw Object.assign(new Error(`Divoom ${command}: ${result.ReturnMessage || 'error'} (${result.ReturnCode})`), { status: result.ReturnCode === 11 ? 401 : 502, code: result.ReturnCode });
      // Account credentials stay in server storage, never in gallery responses.
      return result;
    } finally { cloudEnded = Date.now(); }
  });
  cloudTail = work.catch(() => {});
  return work;
}
function fileId(value) {
  const id = String(value || '').replace(/^\//, '');
  if (!/^group\d+\/[A-Za-z0-9_./-]+$/.test(id) || id.includes('..')) throw new Error('Expected an original Divoom FileId');
  return id;
}
const mediaUrl = (id, name) => `/uploads/library/${id}/${name}`;
function publicAsset(asset) {
  const result = { ...asset, originalUrl: mediaUrl(asset.id, 'original.dat') };
  if (asset.status === 'decoded') Object.assign(result, { previewUrl: mediaUrl(asset.id, 'image.webp'), pngUrl: mediaUrl(asset.id, 'preview.png'), gifUrl: mediaUrl(asset.id, 'image.gif'), framesUrl: mediaUrl(asset.id, 'frames'), layersUrl: asset.layers ? mediaUrl(asset.id, 'layers.json') : null });
  return result;
}
async function processBytes(bytes, metadata = {}) {
  if (!bytes.length || bytes.length > 20 * 1024 * 1024) throw new Error('Media must be 1 byte to 20 MiB');
  const id = crypto.createHash('sha256').update(bytes).digest('hex'), target = path.join(ROOT, id);
  const decodedFile = path.join(target, 'decoded.json');
  const previous = read(decodedFile);
  if (!fs.existsSync(decodedFile) || (previous?.error === 'Resource exceeds supported decode size' && previous.decoderRevision !== 2)) {
    fs.mkdirSync(target, { recursive: true });
    const source = path.join(target, 'original.dat'); fs.writeFileSync(source, bytes);
    const decoded = await bridge({ op: 'decode', source, target, speed: metadata.speed });
    write(decodedFile, { ...decoded, decoderRevision: 2 }); // Unsupported originals are retained and explicitly marked.
  }
  const decoded = read(decodedFile);
  return { id, ...decoded, name: String(metadata.name || metadata.FileName || 'Imported resource').slice(0, 160), source: metadata.source || 'upload', sourceId: metadata.FileId || null,
    galleryId: metadata.GalleryId || null, author: metadata.UserName || metadata.NickName || null, metadata, importedAt: new Date().toISOString() };
}
function remember(entry, batch=false) {
  const origin = { source: entry.source, sourceId: entry.sourceId, galleryId: entry.galleryId, author: entry.author, metadata: entry.metadata };
  if (!index[entry.id]) index[entry.id] = { ...entry, origins: [origin] };
  else {
    const existing = index[entry.id]; existing.origins ||= [{ source: existing.source, sourceId: existing.sourceId, galleryId: existing.galleryId, author: existing.author, metadata: existing.metadata }];
    if (!existing.origins.some(item => item.sourceId === origin.sourceId && item.galleryId === origin.galleryId && item.source === origin.source)) existing.origins.push(origin);
  }
  persist(index[entry.id],batch);
}
async function remote(metadata, imported = false) {
  const sourceId = fileId(metadata.FileId);
  const cached = cache[sourceId] || index[sources.get(sourceId)];
  if (cached && fs.existsSync(path.join(ROOT, cached.id, 'original.dat'))) {
    if (cached.error === 'Resource exceeds supported decode size' && cached.decoderRevision !== 2) {
      const decoded = await processBytes(fs.readFileSync(path.join(ROOT, cached.id, 'original.dat')), { ...cached.metadata, ...metadata });
      cache[sourceId] = decoded; write(CACHE, cache);
      if (index[decoded.id]) { index[decoded.id] = { ...index[decoded.id], ...decoded, name: index[decoded.id].name, origins: index[decoded.id].origins }; persist(index[decoded.id]); }
      if (imported) remember(decoded);
      return publicAsset(decoded);
    }
    const entry = { ...cached, name: metadata.FileName || metadata.name || cached.name, author: metadata.UserName || metadata.NickName || cached.author, source: metadata.source || cached.source, galleryId: metadata.GalleryId || cached.galleryId, metadata: { ...cached.metadata, ...metadata } };
    if (imported) remember(entry, imported==='sync');
    return publicAsset(entry);
  }
  if (!jobs.has(sourceId)) jobs.set(sourceId, (async () => {
    const response = await fetch('https://f.divoom-gz.com/' + sourceId, { signal: AbortSignal.timeout(25000) });
    if (!response.ok) throw new Error('Divoom resource HTTP ' + response.status);
    const chunks = []; let size = 0;
    for await (const chunk of response.body) { size += chunk.length; if (size > 20 * 1024 * 1024) throw new Error('Resource exceeds 20 MiB'); chunks.push(chunk); }
    const entry = await processBytes(Buffer.concat(chunks), { ...metadata, source: metadata.source || 'divoom-gallery' });
    if (imported!=='sync') { cache[sourceId] = entry; write(CACHE, cache); }
    return entry;
  })());
  let entry;
  try { entry = await jobs.get(sourceId); } finally { jobs.delete(sourceId); }
  const duplicate = !!index[entry.id];
  if (imported) remember(entry, imported==='sync');
  return imported==='sync' ? { ...publicAsset(entry), duplicate } : publicAsset(entry);
}
async function upload(bytes, name) { const asset = await processBytes(bytes, { name, source: 'upload' }); remember(asset); return get(asset.id); }
function get(id) { if (!/^[a-f0-9]{64}$/.test(id || '') || !index[id]) throw new Error('Unknown library resource'); return publicAsset(index[id]); }
function list() { return Object.values(index).map(publicAsset).sort((a, b) => b.importedAt.localeCompare(a.importedAt)); }
function rename(id, name) { get(id); index[id].name = String(name || '').trim().slice(0, 160) || index[id].name; persist(index[id]); return get(id); }
function remove(id) { get(id); delete index[id]; bulkIds.delete(id); bulk?.prepare('DELETE FROM assets WHERE id=?').run(id); for(const [k,v] of sources) if(v===id)sources.delete(k); for (const [source, entry] of Object.entries(cache)) if (entry.id === id) delete cache[source]; saveManual(); write(CACHE, cache); fs.rmSync(path.join(ROOT, id), { recursive: true, force: true }); }
async function frames(id) {
  const asset = get(id); if (asset.status !== 'decoded') throw new Error('Resource cannot be decoded: ' + asset.error);
  const { loadImage } = require('@napi-rs/canvas');
  const images = [];
  for (let i = 0; i < asset.frames; i++) images.push(await loadImage(path.join(ROOT, id, 'frames', `${String(i).padStart(5, '0')}.png`)));
  return { frames: images, durations: asset.durations, width: asset.width, height: asset.height, speed: asset.durations[0] };
}
async function browse(query) {
  const start = Math.max(1, Number(query.start) || 1), count = Math.min(30, Math.max(1, Number(query.count) || 12));
  const body = { StartNum: start, EndNum: start + count - 1, FileSize: Number(query.size) || 16, FileType: Number(query.type ?? 5), FileSort: Number(query.sort) || 0, Version: 19, RefreshIndex: 0, Classify: Number(query.category) || 0 };
  if (query.search) { body.Keywords = String(query.search).slice(0, 200); body.KeywordsEn = body.Keywords; }
  const command = query.search ? 'SearchGalleryV3' : 'GetCategoryFileListV2';
  // Live anonymous search returned empty offset windows despite those records being
  // present in the supported first 100-record block. Page that block locally.
  // Beyond it, retain the cloud's normal offset request rather than invent a total.
  const prefix = !!query.search && start <= 100;
  if (prefix) { body.StartNum = 1; body.EndNum = 100; }
  const key = JSON.stringify([command, body, account.UserId || null]);
  let response = pages.get(key);
  if (!response || Date.now() - response.at >= 60000) {
    response = { at: Date.now(), data: await cloud(command, body) };
    pages.set(key, response);
    if(pages.size>128) pages.delete(pages.keys().next().value);
  }
  const data = response.data;
  const raw = (data.FileList?.length ? data.FileList : data.CategoryFileList) || [];
  const received = prefix ? raw.slice(start - 1, start - 1 + count) : raw;
  return { items: received.filter(item => !item.HideFlag), next: received.length ? start + received.length : null, start, received: received.length, connected: !!account.Token };
}
async function connect(email, password, md5) {
  const digest = md5 || crypto.createHash('md5').update(String(password || '')).digest('hex');
  if (!email || !/^[a-f0-9]{32}$/i.test(digest)) throw new Error('Account and password required');
  const result = await cloud('UserLogin', { Email: email, Password: digest.toLowerCase() }, false);
  account = { UserId: result.UserId, Token: result.Token }; write(ACCOUNT, account); pages.clear(); return { connected: true, userId: result.UserId };
}
function disconnect() { account = {}; write(ACCOUNT, account); pages.clear(); }
function accountState() { return { connected: !!account.Token, userId: account.UserId || null }; }
function deviceUrl(relative) {
  const base = require('./resource-settings').get();
  if (!base) throw new Error('Configure TG_RESOURCE_BASE_URL with the server LAN HTTP address');
  return base.replace(/\/$/, '') + relative;
}
module.exports = { known, animations, playbackUrl, diskUsage, bridge, cloud, remote, upload, get, list, rename, remove, frames, browse, connect, disconnect, accountState, deviceUrl };
