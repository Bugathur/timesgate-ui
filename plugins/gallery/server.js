module.exports = tg => {
  const media = require('../../media-library');
  const engine = require('../../engine');
  const clocks = require('../../clock-catalog').createClockCatalog({ cloud: media.cloud, remote: media.remote });
  const observations = new Map(), observing = new Map();
  async function cloudObservation(unit) {
    if (!unit.deviceId) throw new Error('Сначала подключите устройство.');
    const key = String(unit.deviceId), saved = observations.get(key);
    if (saved && Date.now() - saved.fetchedAt < 60000) return saved;
    if (!observing.has(key)) observing.set(key, (async () => {
      const raw = await media.cloud('Channel/Get5LcdInfoV2', { DeviceId: unit.deviceId, DeviceType: 'LCD' }, false);
      const result = { source: 'Divoom cloud', fetchedAt: Date.now(), verifiedOnDevice: false, channelType: raw.ChannelType, independenceId: raw.LcdIndependence, collectionClockId: raw.ClockId, collection: null };
      if (Number(raw.ClockId) > 0) {
        try { result.collection = await clocks.preview(unit, raw.ClockId); }
        catch (error) { result.previewError = error.message; }
      }
      observations.set(key, result); return result;
    })());
    try { return await observing.get(key); } finally { observing.delete(key); }
  }
  const admin = ctx => { if (!ctx.local) throw Object.assign(new Error('Local network access required'), { status: 403 }); };
  const selections = ctx => {
    const screens = ctx.body.screens;
    if (!Array.isArray(screens) || !screens.length || screens.some(i => !Number.isInteger(i) || i < 0 || i > 4)) throw new Error('Choose screens 1–5');
    return screens;
  };
  function usages(id) {
    media.get(id);
    const fs=require('node:fs');
    const file=require('../../plugin-host').settingsFile('native');
    let settings={};try{settings=JSON.parse(fs.readFileSync(file,'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
    const matches=url=>{try{return new URL(url,'http://local').pathname.startsWith('/uploads/library/'+id+'/');}catch{return false;}};
    const uses=[];
    for(const [key,doc]of Object.entries(settings.compositions||{}))if(matches(doc.BackgroudGif))uses.push('оформление «'+(settings.names?.[key]||key)+'»');
    for(const draft of Object.values(settings.drafts||{}))if(matches(draft.document?.BackgroudGif))uses.push('черновик «'+(draft.name||'Без названия')+'»');
    for(const item of engine.units())engine.unit(item.id).screenContent?.forEach((content,screen)=>{if(content.assetId===id||matches(content.document?.BackgroudGif))uses.push(item.name+', экран '+(screen+1));});
    return uses;
  }
  const sync = require('../../gallery-sync').createSync(tg,media,engine);
  return { stop:sync.stop, routes: {
    'GET /sync': ctx => {admin(ctx);return sync.status();},
    'POST /sync': ctx => {admin(ctx);return sync.configure(ctx.body);},
    'GET /categories': () => media.bridge({ op: 'categories' }),
    'GET /account': () => media.accountState(),
    'POST /login': ctx => { admin(ctx); return media.connect(ctx.body.email, ctx.body.password, ctx.body.md5); },
    'POST /logout': ctx => { admin(ctx); media.disconnect(); return { connected: false }; },
    'GET /browse': ctx => media.browse(Object.fromEntries(ctx.query)),
    'GET /preview': ctx => media.remote({ FileId: ctx.query.get('fileId') }),
    'POST /import': ctx => { admin(ctx); return media.remote(ctx.body.metadata, true); },
    'POST /import-url': async ctx => {
      admin(ctx); const url=new URL(ctx.body.url);if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw Error('Укажите HTTP- или HTTPS-ссылку на изображение.');
      const response=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error('Не удалось загрузить файл: HTTP '+response.status);
      const chunks=[];let size=0;for await(const chunk of response.body){size+=chunk.length;if(size>20*1024*1024)throw Error('Файл больше 20 МБ.');chunks.push(chunk);}
      return media.upload(Buffer.concat(chunks),decodeURIComponent(url.pathname.split('/').pop())||'Изображение по ссылке');
    },
    'POST /upload': ctx => { admin(ctx); return media.upload(ctx.raw, ctx.query.get('name') || 'Uploaded resource'); },
    'GET /library': () => media.list(),
    'POST /rename': ctx => { admin(ctx); return media.rename(ctx.body.id, ctx.body.name); },
    'GET /usage': ctx => {admin(ctx);return {uses:usages(ctx.query.get('id'))};},
    'POST /delete': ctx => { admin(ctx); const uses=usages(ctx.body.id);if(uses.length)throw Object.assign(new Error('Файл используется: '+uses.join(', ')+'. Сначала замените его в оформлении или на экране.'),{status:409});media.remove(ctx.body.id); return { ok: true }; },
    'POST /show': async ctx => {
      admin(ctx); const asset = media.get(ctx.body.id);
      if (asset.status !== 'decoded') throw new Error('Resource was retained but cannot be decoded: ' + asset.error);
      if (asset.width !== asset.height || ![16,32,64,128].includes(asset.width)) throw new Error('Times Gate native GIF playback requires square 16/32/64/128 media; original resolution has been retained');
      const unit = engine.unit(ctx.unit);
      if (unit.hardware !== 402) throw new Error('Native GIF playback currently targets Hardware 402');
      const screens = selections(ctx);
      const result = await unit.send({ Command: 'Device/PlayGif', LcdArray: [0,1,2,3,4].map(i => screens.includes(i) ? 1 : 0), FileName: [media.deviceUrl(asset.gifUrl)] }, true);
      if (result.cancelled) return result;
      unit.rememberContent(screens, { type: asset.frames > 1 ? 'gif' : 'image', assetId: asset.id, name: asset.name });
      return result;
    },
    'GET /clock-preview': ctx => clocks.preview(engine.unit(ctx.unit), ctx.query.get('clockId')),
    'GET /clock-observation': ctx => cloudObservation(engine.unit(ctx.unit)),
    'GET /clock-document': ctx => { admin(ctx); return clocks.detail(engine.unit(ctx.unit), ctx.query.get('clockId')); },
    'GET /clock-resources': async ctx => {
      const unit = engine.unit(ctx.unit);
      if (!unit.deviceId) throw new Error('DeviceId required; discover or connect the Times Gate');
      const response = await media.cloud('Channel/Get5LcdInfoV2', { DeviceId: unit.deviceId, DeviceType: 'LCD' }, false);
      return (response.LcdIndependenceList || []).flatMap(preset => (preset.LcdList || []).map((lcd, screen) => ({
        FileId: lcd.ClockImagePixelId, ClockId: lcd.LcdClockId, screen, preset: preset.IndependenceName,
        FileName: `${preset.IndependenceName}: screen ${screen + 1}, ClockId ${lcd.LcdClockId}`, source: 'clock-face-resource',
        classification: 'Clock resource; contents determined by decoding, not assumed to be a clean background',
      })).filter(item => item.FileId));
    },
    'GET /store-categories': ctx => { const unit = engine.unit(ctx.unit); return media.cloud('Channel/StoreClockGetClassify', { DeviceId: unit.deviceId, Language: 'en', CountryISOCode: 'US' }); },
    'GET /store': ctx => { const unit = engine.unit(ctx.unit), start = Math.max(1, Number(ctx.query.get('start')) || 1); return media.cloud('Channel/StoreClockGetList', { DeviceId: unit.deviceId, ClassifyId: Number(ctx.query.get('category')) || 0, Flag: 0, StartNum: start, EndNum: start + 11, Language: 'en', CountryISOCode: 'US' }); },
    'GET /details': ctx => media.cloud('Cloud/GalleryInfo', { GalleryId: Number(ctx.query.get('id')) }),
  } };
};
