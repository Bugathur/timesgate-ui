// Divoom font previews from original cloud files. Type 0 stores UTF-16 glyphs
// as 16 little-endian COLUMN words, not rows. Image containers use servoom.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(process.env.TG_MEDIA_DATA_DIR || path.join(__dirname, 'data'), 'fonts');
const pending = new Map();
function createFontCatalog({ fetcher = fetch, bridge = request => require('./media-library').bridge(request) } = {}) {
  const catalogs = new Map();
  async function catalog(unit) {
    if (!unit?.deviceId) throw new Error('Сначала подключите устройство, чтобы загрузить шрифты.');
    const key = `${unit.deviceId}-${unit.hardware}`;
    if (catalogs.get(key)?.until > Date.now()) return catalogs.get(key).value;
    const file = path.join(root, key + '.json');
    try { const saved = JSON.parse(fs.readFileSync(file, 'utf8')); if (saved.until > Date.now()) { catalogs.set(key,saved); return saved.value; } } catch {}
    if (!pending.has(key)) pending.set(key, (async () => {
      const response = await fetcher('https://app.divoom-gz.com/Device/GetTimeDialFontList', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({DeviceId:unit.deviceId,DeviceType:'LCD',Hardware:unit.hardware}), signal:AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error('Каталог шрифтов: HTTP ' + response.status);
      const value = await response.json();
      if (value.ReturnCode !== 0 || !Array.isArray(value.FontList)) throw new Error('Divoom не вернул каталог шрифтов.');
      const saved = {until:Date.now()+86400000,value}; catalogs.set(key,saved); fs.mkdirSync(root,{recursive:true});fs.writeFileSync(file,JSON.stringify(saved));return value;
    })());
    try { return await pending.get(key); } finally { pending.delete(key); }
  }
  async function glyphs(unit, id, text) {
    const font = (await catalog(unit)).FontList.find(f => Number(f.id) === Number(id));
    if (!font) throw new Error('Шрифт не найден в каталоге Divoom.');
    const chars = [...new Set([...String(text).slice(0,512)])].slice(0,128);
    if (!/^group\d+\/[\w./-]+$/.test(font.fontUrl || '') || font.fontUrl.includes('..')) throw new Error('Файл шрифта недоступен.');
    const file = path.join(root, require('node:crypto').createHash('sha256').update(font.fontUrl).digest('hex') + '.bin');
    if (!fs.existsSync(file)) {
      const key = 'file:' + font.fontUrl;
      if (!pending.has(key)) pending.set(key,(async()=>{const r=await fetcher('https://f.divoom-gz.com/'+font.fontUrl,{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Файл шрифта: HTTP '+r.status);const chunks=[];let size=0;for await(const chunk of r.body){size+=chunk.length;if(size>10*1024*1024)throw Error('Слишком большой файл шрифта.');chunks.push(chunk);}fs.mkdirSync(root,{recursive:true});fs.writeFileSync(file+'.tmp',Buffer.concat(chunks));fs.renameSync(file+'.tmp',file);})());
      try { await pending.get(key); } finally { pending.delete(key); }
    }
    const w=Number(font.width),h=Number(font.high),result={id:Number(id),w,h,type:Number(font.type),glyphs:{},advances:{},missing:[]};
    if (font.type === 0 && w<=16 && h<=16) {
      const raw=fs.readFileSync(file);
      for (const char of chars) {
        const start = 256 + char.codePointAt(0) * 32, mask = Buffer.alloc(w * h);
        let right = -1;
        if (start + 32 <= raw.length) for (let x = 0; x < w; x++) {
          const column = raw.readUInt16LE(start + x * 2);
          for (let y = 0; y < h; y++) if ((column >> y) & 1) { mask[y * w + x] = 1; right = x; }
        }
        if (char === ' ' || right >= 0) {
          result.glyphs[char] = mask.toString('base64');
          // The matrix dimensions are a maximum cell, not a Latin/Cyrillic glyph width.
          // Keep the left bearing, trim unused trailing columns and leave one pixel gap.
          result.advances[char] = (char === ' ' ? Math.max(1, Math.round(h / 4)) : right + 1) + 1;
        } else result.missing.push(char);
      }
      return result;
    }
    return bridge({op:'font',source:file,font:{w,h,type:font.type,table:font.charset || ''},chars});
  }
  return {catalog,glyphs};
}
module.exports={createFontCatalog};
