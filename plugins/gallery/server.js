module.exports = tg => {
  const media = require('../../media-library');
  const engine = require('../../engine');
  const clocks = require('../../clock-catalog').createClockCatalog({ cloud: media.cloud, remote: media.remote });
  const admin = ctx => { if (!ctx.local) throw Object.assign(new Error('Local network access required'), { status: 403 }); };
  const selections = ctx => {
    const screens = ctx.body.screens;
    if (!Array.isArray(screens) || !screens.length || screens.some(i => !Number.isInteger(i) || i < 0 || i > 4)) throw new Error('Choose screens 1–5');
    return screens;
  };
  return { routes: {
    'GET /categories': () => media.bridge({ op: 'categories' }),
    'GET /account': () => media.accountState(),
    'POST /login': ctx => { admin(ctx); return media.connect(ctx.body.email, ctx.body.password, ctx.body.md5); },
    'POST /logout': ctx => { admin(ctx); media.disconnect(); return { connected: false }; },
    'GET /browse': ctx => media.browse(Object.fromEntries(ctx.query)),
    'GET /preview': ctx => media.remote({ FileId: ctx.query.get('fileId') }),
    'POST /import': ctx => { admin(ctx); return media.remote(ctx.body.metadata, true); },
    'POST /upload': ctx => { admin(ctx); return media.upload(ctx.raw, ctx.query.get('name') || 'Uploaded resource'); },
    'GET /library': () => media.list(),
    'POST /rename': ctx => { admin(ctx); return media.rename(ctx.body.id, ctx.body.name); },
    'POST /delete': ctx => { admin(ctx); media.remove(ctx.body.id); return { ok: true }; },
    'POST /show': async ctx => {
      admin(ctx); const asset = media.get(ctx.body.id);
      if (asset.status !== 'decoded') throw new Error('Resource was retained but cannot be decoded: ' + asset.error);
      if (asset.width !== asset.height || ![16,32,64,128].includes(asset.width)) throw new Error('Times Gate native GIF playback requires square 16/32/64/128 media; original resolution has been retained');
      const unit = engine.unit(ctx.unit);
      if (unit.hardware !== 402) throw new Error('Native GIF playback currently targets Hardware 402');
      const screens = selections(ctx);
      const result = await unit.send({ Command: 'Device/PlayGif', LcdArray: [0,1,2,3,4].map(i => screens.includes(i) ? 1 : 0), FileName: [media.deviceUrl(asset.gifUrl)] }, true);
      unit.rememberContent(screens, { type: asset.frames > 1 ? 'gif' : 'image', assetId: asset.id, name: asset.name });
      return result;
    },
    'GET /clock-preview': ctx => clocks.preview(engine.unit(ctx.unit), ctx.query.get('clockId')),
    'GET /clock-document': ctx => { admin(ctx); return clocks.document(engine.unit(ctx.unit), ctx.query.get('clockId')); },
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
