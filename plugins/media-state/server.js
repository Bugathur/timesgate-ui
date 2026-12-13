module.exports = tg => {
  Object.assign(tg.settings, { every: 10000, idleValue: '0', errorValue: 'error', ...tg.settings });
  const nativeSent = new Map();
  let value = '', error = '', selected = '', loaded = null, fetching = false;
  async function poll() {
    if (!tg.settings.source || fetching) return;
    fetching = true;
    try { value = await tg.sources.value(tg.settings.source); error = ''; }
    catch (e) { error = e.message; }
    selected = error || value === tg.settings.errorValue ? tg.settings.error : value === tg.settings.idleValue ? tg.settings.idle : tg.settings.active;
    fetching = false;
    tg.update();
  }
  let timer;
  function schedule() { tg.clear(timer); if (tg.isLive()) timer = tg.every(Math.max(1000, Number(tg.settings.every) || 10000), poll); }
  return {
    live: on => { if (!on) nativeSent.clear(); if (on) { poll().catch(e => tg.log(e.message)); schedule(); } else tg.clear(timer); },
    render: async unit => {
      if (!selected) throw new Error('Choose a shared source and idle/active/error resources');
      const asset = tg.media.get(selected);
      if (asset.status !== 'decoded') throw new Error('The selected resource could not be decoded');
      if (asset.frames > 40 || new Set(asset.durations).size > 1) {
        const assigned = tg.units().find(item => item.id === unit)?.assignments || [];
        const mask = [0,1,2,3,4].map(screen => assigned[screen] === tg.id ? 1 : 0);
        const key = asset.id + ':' + mask.join('');
        if (mask.some(Boolean) && nativeSent.get(unit) !== key) {
          const reply = await tg.device.send({ Command: 'Device/PlayGif', LcdArray: mask, FileName: [tg.media.url(asset.id)] }, unit);
          if (reply?.error) throw new Error(reply.error);
          nativeSent.set(unit, key);
        }
        return { parts: [] };
      }
      nativeSent.delete(unit);
      if (loaded?.id !== selected) {
        const source = await tg.media.frames(selected);
        const frames = source.frames.map(image => { const canvas = tg.makeCanvas(128, 128); canvas.getContext('2d').drawImage(image, 0, 0, 128, 128); return canvas; });
        loaded = { id: selected, frames, speed: source.speed };
      }
      return { speed: loaded.speed, parts: [{ key: selected, jobs: [{ screen: 0, frames: loaded.frames }] }] };
    },
    state: () => ({ value, error, selected }),
    routes: {
      'GET /config': () => ({ ...tg.settings, resources: tg.media.list().filter(asset => asset.status === 'decoded') }),
      'POST /config': ctx => {
        if (!ctx.local) throw Object.assign(new Error('Local network access required'), { status: 403 });
        for (const key of ['source', 'idle', 'active', 'error', 'idleValue', 'errorValue', 'every']) if (key in ctx.body) tg.settings[key] = ctx.body[key];
        tg.save(); schedule(); poll().catch(e => tg.log(e.message)); return { ok: true };
      },
    },
    stop: () => tg.clear(timer),
  };
};
