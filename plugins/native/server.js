// Native Divoom documents stay native; credentials and upstream polling stay on the server.
module.exports = tg => {
  tg.settings.compositions ||= {};
  tg.settings.sources ||= {};
  tg.settings.names ||= {};
  tg.settings.sourceNames ||= {};
  const cache = new Map(), pending = new Map(), applied = new Map();
  const responses = new Map(), requests = new Map(), testing = new Map(), nextPoll = new Map();
  const fs = require('fs'), path = require('path'), crypto = require('crypto');
  const uploads = process.env.TG_MEDIA_UPLOAD_DIR || path.join(__dirname, '../../uploads');
  const fonts = require('../../native-fonts').createFontCatalog();
  const nativeIds = require('../../public/native-ids');
  const admin = ctx => { if (!ctx.local) throw Object.assign(new Error('Trusted computer required'), { status: 403 }); };
  const validId = id => { if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id || '')) throw new Error('Invalid id'); return id; };
  async function sample(id, force = false) {
    const source = testing.get(id) || tg.settings.sources[id];
    if (!source) throw new Error('Unknown source');
    const old = cache.get(id);
    if (!force && old && Date.now() - old.at < Math.max(1000, source.interval || 10000)) return old;
    if (pending.has(id)) return pending.get(id);
    const work = (async () => {
      const url = new URL(source.url);
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error('HTTP URL required');
      for (const [k, v] of Object.entries(source.query || {})) url.searchParams.set(k, v);
      const options = { method: source.method || 'GET', headers: source.headers || {},
        ...(source.body === undefined ? {} : { body: typeof source.body === 'string' ? source.body : JSON.stringify(source.body) }) };
      const requestKey = JSON.stringify([url.toString(), options]);
      const cachedResponse = responses.get(requestKey);
      let raw;
      if (!force && cachedResponse && Date.now() - cachedResponse.at < Math.max(1000, source.interval || 10000)) raw = cachedResponse.value;
      else {
        if (!requests.has(requestKey)) requests.set(requestKey, (async () => {
          const response = await fetch(url, { ...options, signal: AbortSignal.timeout(10000) });
          if (!response.ok) throw new Error(`Source HTTP ${response.status}`);
          const value = await response.json(); responses.set(requestKey, { at: Date.now(), value }); return value;
        })());
        try { raw = await requests.get(requestKey); } finally { requests.delete(requestKey); }
      }
      if (source.inspect) return { raw };
      let value = raw;
      for (const key of (source.path || '').split('.').filter(Boolean)) value = value?.[key];
      if (value === undefined || value === null || typeof value === 'object') throw new Error('Source field must be a scalar');
      const result = { at: Date.now(), DispData: String(source.format || '{value}').replaceAll('{value}', String(value)) };
      cache.set(id, result); return result;
    })();
    pending.set(id, work);
    try { return await work; } finally { pending.delete(id); }
  }
  // Acquisition has its own cadence, independent of browser, native polling and device sends.
  tg.every?.(1000, () => {
    const now = Date.now();
    for (const [id, source] of Object.entries(tg.settings.sources)) {
      if (source.enabled === false || pending.has(id) || now < (nextPoll.get(id) || 0)) continue;
      const interval = Math.max(1000, Number(source.interval) || 10000);
      if (now - (cache.get(id)?.at || 0) < interval) continue;
      nextPoll.set(id, now + interval);
      sample(id).catch(error => { nextPoll.set(id, Date.now() + Math.max(interval, 10000)); tg.log?.('Source', id, error.message); });
    }
  });
  function validate(doc) {
    if (!doc || typeof doc !== 'object') throw new Error('Invalid native command');
    if (doc.Command !== 'Draw/SendHttpItemList' || ![0, 1].includes(doc.NewFlag) || !Number.isInteger(doc.LcdIndex) || doc.LcdIndex < 0 || doc.LcdIndex > 4) throw new Error('Invalid native command');
    if (doc.BackgroudGif) { const url = new URL(doc.BackgroudGif); if (url.protocol !== 'http:' || url.username || url.password) throw new Error('Background requires device-accessible HTTP'); }
    if (!Array.isArray(doc.ItemList) || doc.ItemList.length > 40) throw new Error('Expected 0–40 elements');
    if (!doc.ItemList.length && doc.NewFlag !== 1) throw new Error('Empty partial update');
    const ids = new Set();
    for (const item of doc.ItemList) {
      if (!Number.isInteger(item.TextId) || item.TextId < 0 || item.TextId > 39 || ids.has(item.TextId)) throw new Error('Invalid or duplicate TextId');
      ids.add(item.TextId);
      if (!/^#[0-9a-f]{6}$/i.test(item.color) || !Number.isInteger(item.font) || item.font < 0) throw new Error('Invalid color or font');
      if (item.type === 23) { const url = new URL(item.TextString); if (url.protocol !== 'http:' || url.username || url.password) throw new Error('Device sources require HTTP without credentials'); }
      if (item.TextString && Buffer.byteLength(item.TextString) >= 512) throw new Error('Text exceeds firmware limit');
      for (const field of ['x', 'y', 'TextWidth', 'Textheight', 'dir', 'speed', 'align']) if (!Number.isInteger(item[field])) throw new Error('Integer required: ' + field);
      if (item.speed < 0 || item.speed > 100 || item.align < 0 || item.align > 5 || item.dir < 0 || item.dir > 3) throw new Error('Invalid text motion or alignment');
      if (item.type === 23 && (!Number.isInteger(item.update_time) || item.update_time < 1 || item.update_time > 86400)) throw new Error('Invalid HTTP update interval');
      if (item.type === 22 && typeof item.TextString !== 'string') throw new Error('TextString required');
      if (!Number.isInteger(item.type) || item.type < 1 || item.type > 23) throw new Error('Invalid element type');
      if (!(item.x >= 0 && item.y >= 0 && item.TextWidth > 0 && item.Textheight > 0 && item.x + item.TextWidth <= 128 && item.y + item.Textheight <= 128)) throw new Error('Element outside 128×128');
    }
    return nativeIds.normalize(doc);
  }
  // Persist the compatibility migration without sending anything to a device.
  let migrated = false;
  function migrate(owner, key) {
    try { const normalized=validate(owner[key]); if(JSON.stringify(normalized)!==JSON.stringify(owner[key])){if(key==='document'){const index=owner[key].ItemList.findIndex(item=>item.TextId===owner.sourceTarget);if(index>=0)owner.sourceTarget=normalized.ItemList[index].TextId;}owner[key]=normalized;migrated=true;} }
    catch(error) { tg.log?.('Native ID migration skipped:',key,error.message); }
  }
  for(const key of Object.keys(tg.settings.compositions))migrate(tg.settings.compositions,key);
  for(const draft of Object.values(tg.settings.drafts || {}))if(draft?.document)migrate(draft,'document');
  if(migrated)tg.save();
  return {
    readSource: async id => (await sample(validId(id))).DispData,
    routes: {
      'GET /resources': ctx => {
        admin(ctx); const root = uploads;
        return [...fs.readdirSync(root).filter(name => name.endsWith('.gif')).map(name => ({ name, url: (require('../../resource-settings').get() || '') + '/uploads/' + encodeURIComponent(name) })), ...require('../../media-library').list().filter(asset => asset.status === 'decoded').map(asset => ({ name: asset.name, url: require('../../media-library').deviceUrl(asset.gifUrl), assetId: asset.id }))];
      },
      'GET /fonts': ctx => fonts.catalog(tg.units().find(u => u.id === ctx.unit) || tg.units()[0]),
      'GET /font-glyphs': ctx => { admin(ctx); return fonts.glyphs(tg.units().find(u => u.id === ctx.unit) || tg.units()[0], ctx.query.get('id'), ctx.query.get('text') || 'Аа 0123'); },
      'GET /config': ctx => { admin(ctx); const {drafts,...settings}=tg.settings;return { ...settings, resourceBase: require('../../resource-settings').get() || '' }; },
      'POST /source': ctx => { admin(ctx); const id = validId(ctx.body.id); tg.settings.sources[id] = ctx.body.source; if (typeof ctx.body.name === 'string') tg.settings.sourceNames[id] = ctx.body.name.slice(0, 64); cache.delete(id); nextPoll.delete(id); tg.save(); return { ok: true }; },
      'POST /test': async ctx => {
        admin(ctx); if (!ctx.body.source) return sample(validId(ctx.body.id), true);
        const id = '__test_' + crypto.randomBytes(8).toString('hex'); testing.set(id, ctx.body.source);
        try { return await sample(id, true); } finally { testing.delete(id); cache.delete(id); }
      },
      'POST /inspect-source': async ctx => {
        admin(ctx); const id='__inspect_'+crypto.randomBytes(8).toString('hex');
        testing.set(id,{...ctx.body.source,inspect:true});
        try { const {raw}=await sample(id,true); const fields=[];
          function visit(value,parts,depth){if(fields.length>=200||depth>12)return;if(value!==null&&typeof value==='object'){for(const [key,child]of Object.entries(value))visit(child,[...parts,key],depth+1);}else if(value!==null)fields.push({path:parts.join('.'),value});}
          visit(raw,[],0); return {fields};
        } finally {testing.delete(id);cache.delete(id);}
      },
      'GET /value': async ctx => { console.log(JSON.stringify({ metric: ctx.query.get('id'), client: ctx.req?.socket?.remoteAddress })); const { DispData } = await sample(validId(ctx.query.get('id'))); return { DispData }; },
      'POST /preview-values': async ctx => {
        admin(ctx); const values = {};
        for (const item of (ctx.body.items || []).slice(0, 40).filter(item => item.type === 23)) {
          try {
            const url = new URL(item.TextString);
            if (url.protocol !== 'http:' || url.username || url.password) throw new Error('HTTP URL required');
            const base = require('../../resource-settings').get() && new URL(require('../../resource-settings').get());
            if (base && url.host === base.host && url.pathname === '/api/native/value') values[item.TextId] = (await sample(validId(url.searchParams.get('id')))).DispData;
            else {
              const id = '__preview_' + crypto.createHash('sha256').update(url.toString()).digest('hex').slice(0, 32);
              testing.set(id, { url: url.toString(), path: 'DispData', interval: 1000 });
              try { values[item.TextId] = (await sample(id)).DispData; } finally { testing.delete(id); }
            }
          } catch (error) { values[item.TextId] = '[HTTP error: ' + error.message + ']'; }
        }
        return values;
      },
      'POST /validate': ctx => { admin(ctx); try { return validate(ctx.body); } catch (error) { throw Object.assign(error, { status: 400 }); } },
      'GET /draft': ctx => { admin(ctx); return {draft:tg.settings.drafts?.[validId(ctx.query.get('key'))] || null}; },
      'POST /draft': ctx => { admin(ctx); const key=validId(ctx.body.key);tg.settings.drafts ||= {};if(ctx.body.draft){const draft=structuredClone(ctx.body.draft),index=draft.document.ItemList?.findIndex(item=>item.TextId===draft.sourceTarget);draft.document=validate(draft.document);if(index>=0)draft.sourceTarget=draft.document.ItemList[index].TextId;tg.settings.drafts[key]=draft;}else delete tg.settings.drafts[key];tg.save();return {ok:true}; },
      'POST /save': ctx => { admin(ctx); const id = validId(ctx.body.id); tg.settings.compositions[id] = validate(ctx.body.document); if (typeof ctx.body.name === 'string') tg.settings.names[id] = ctx.body.name.slice(0, 64); tg.save(); return { ok: true }; },
      'POST /delete': ctx => { admin(ctx); delete tg.settings.compositions[validId(ctx.body.id)]; delete tg.settings.names[ctx.body.id]; tg.save(); return { ok: true }; },
      'POST /bundle': ctx => {
        admin(ctx); const doc = structuredClone(validate(ctx.body.document));
        const resources = {};
        if (doc.BackgroudGif) {
          const url = new URL(doc.BackgroudGif);
          if (require('../../resource-settings').get() && url.origin === new URL(require('../../resource-settings').get()).origin && url.pathname.startsWith('/uploads/')) {
            const root = path.resolve(uploads);
            const file = path.resolve(root, '.' + decodeURIComponent(url.pathname.slice('/uploads'.length)));
            if (!file.startsWith(root + path.sep)) throw new Error('Invalid local background path');
            if (fs.existsSync(file)) resources[doc.BackgroudGif] = fs.readFileSync(file).toString('base64');
          }
        }
        return { version: 1, document: doc, resources };
      },
      'POST /import': ctx => {
        admin(ctx); const bundle = ctx.body, doc = structuredClone(validate(bundle.document));
        for (const [url, base64] of Object.entries(bundle.resources || {})) {
          if (url !== doc.BackgroudGif) continue;
          const bytes = Buffer.from(base64, 'base64');
          if (bytes.length > 10 * 1024 * 1024 || bytes.subarray(0, 3).toString() !== 'GIF') throw new Error('Invalid bundled GIF');
          const name = crypto.randomBytes(8).toString('hex') + '.gif';
          fs.writeFileSync(path.join(uploads, name), bytes);
          if (!require('../../resource-settings').get()) throw new Error('Configure TG_RESOURCE_BASE_URL first');
          doc.BackgroudGif = require('../../resource-settings').get() + '/uploads/' + name;
        }
        return doc;
      },
      'POST /apply': async ctx => {
        admin(ctx);
        const doc = structuredClone(validate(ctx.body.document || tg.settings.compositions[ctx.body.id]));
        if (doc.NewFlag === 1 && !doc.BackgroudGif) {
          const base = require('../../resource-settings').get();
          if (!base) throw new Error('Configure TG_RESOURCE_BASE_URL for the native background');
          const file = path.join(uploads, 'native-blank.gif');
          if (!fs.existsSync(file)) {
            const { GIFEncoder } = require('gifenc'); const gif = GIFEncoder();
            gif.writeFrame(new Uint8Array(128 * 128), 128, 128, { palette: [[0,0,0],[255,255,255]] }); gif.finish(); fs.writeFileSync(file, gif.bytes());
          }
          doc.BackgroudGif = base.replace(/\/$/, '') + '/uploads/native-blank.gif';
        }
        // Observe through the same engine path as UI, releasing only the affected screen.
        const engine = require('../../engine');
        const unit = engine.unit(ctx.unit);
        if (unit.hardware !== 402) throw new Error('Native editor currently targets Hardware 402');
        const key = unit.id + ':' + doc.LcdIndex;
        if (!doc.ItemList.length) {
          const result = await unit.send({ Command: 'Device/PlayGif', LcdArray: [0,1,2,3,4].map(screen => screen === doc.LcdIndex ? 1 : 0), FileName: [doc.BackgroudGif] }, true);
          if (!result.cancelled) unit.rememberContent([doc.LcdIndex], { type: 'gif', name: ctx.body.name || ctx.body.id || 'Оформление', compositionId: ctx.body.id, document: doc });
          applied.delete(key); return result;
        }

        const entry = applied.get(key);
        const current = unit.screenContent[doc.LcdIndex];
        const previous = current?.type === 'native' && entry && JSON.stringify(current.document) === JSON.stringify(entry.document) ? entry.document : null;
        let command = doc;
        if (unit.screenContent[doc.LcdIndex]?.type !== 'native') applied.delete(key);
        // Explicit apply always restores the full document. Delta mode is opt-in.
        if (ctx.body.incremental === true && doc.NewFlag === 1 && previous && previous.BackgroudGif === doc.BackgroudGif) {
          const old = new Map(previous.ItemList.map(item => [item.TextId, item]));
          const removed = previous.ItemList.some(item => !doc.ItemList.some(next => next.TextId === item.TextId));
          const changed = doc.ItemList.filter(item => JSON.stringify(old.get(item.TextId)) !== JSON.stringify(item));
          if (!removed && !changed.length) return { unchanged: true };
          if (!removed) command = { Command: doc.Command, LcdIndex: doc.LcdIndex, NewFlag: 0, ItemList: changed };
        }
        const result = await unit.send(command, true);
        if (result.cancelled) { applied.delete(key); return result; }
        let remembered=doc;
        if(doc.NewFlag===0 && current?.document?.NewFlag===1){
          const items=new Map(current.document.ItemList.map(item=>[item.TextId,item]));
          for(const item of doc.ItemList)items.set(item.TextId,item);
          remembered={...current.document,ItemList:[...items.values()]};
        }
        unit.rememberContent([doc.LcdIndex], { type: 'native', name: ctx.body.name || ctx.body.id || 'Native composition', compositionId: ctx.body.id, document: remembered });
        if (remembered.NewFlag === 1) applied.set(key, { document: remembered, generation: unit.rt.generation }); else applied.delete(key);
        return result;
      },
    },
  };
};
