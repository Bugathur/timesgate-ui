// One cursor per scan. Checkpoint each download so a restart never loses a page.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const sizes = [16, 4, 2, 1, 32, 127];
const dashboard = new Set(['uptime', 'paseo', 'calendar', 'host-resources', 'github-activity']);
const sample = array => array[Math.floor(Math.random() * array.length)];
const defaults = { rotation: false, screens: [0,1,2,3,4], every: 180, jitter: 180, seconds: 8, avoid: 50,
  maxGiB: 0, maxDuration: 0, favoritesOnly: false, favorites: [], blocked: [], excluded: [], daily: false };
function pick(assets, options, recent) {
  const available = assets.filter(a => a.status === 'decoded' && a.frames > 1 &&
    !options.blocked.includes(a.id) && (!options.favoritesOnly || options.favorites.includes(a.id)) &&
    (!options.maxDuration || a.durationMs <= options.maxDuration * 1000) &&
    !options.excluded.includes(a.metadata?.category));
  // Allow the oldest items back when the pool is smaller than the history.
  const excluded = recent.slice(0, Math.min(options.avoid, Math.max(0, available.length-1)));
  return sample(available.filter(a => !excluded.includes(a.id)));
}
function createSync(tg, media, engine) {
  const dir = process.env.TG_MEDIA_DATA_DIR || path.join(__dirname, 'data');
  const file = path.join(dir,'gallery-sync.json');
  const root = path.join(process.env.TG_MEDIA_UPLOAD_DIR || path.join(__dirname,'uploads'),'library');
  let state = { running:false, options:{}, recent:[], stats:{}, queue:[] };
  if (fs.existsSync(file)) state = JSON.parse(fs.readFileSync(file,'utf8'));
  const opts = state.options = { ...defaults, ...state.options };
  let busy = false, rotating = false, stopped = false, nextShow;
  // Pick from the screens not yet shown this round. Commit only after the
  // device accepts the overlay, so alerts and failed loads don't spend a turn.
  state.rounds ||= {};
  function choose(id,u,ready) {
    const eligible = opts.screens.filter(i => dashboard.has(u.assignments[i]) && u.automatic[i] &&
      !u.rt.urgent[i] && (!ready || i in u.rt.sent));
    if (!eligible.length) return;
    const round = state.rounds[id] || {used:[], last:state.lastShow?.screen};
    const unused = eligible.filter(i => !round.used.includes(i));
    const pool = unused.length ? unused : eligible;
    return sample(pool.length > 1 ? pool.filter(i => i !== round.last) : pool);
  }
  function schedule() {
    nextShow = Date.now() + (opts.every + Math.floor(Math.random()*(opts.jitter+1))) * 1000;
    // Reserve only the chosen panel so the engine can protect its host cycle.
    for (const {id} of engine.units()) {
      const u=engine.unit(id);
      if (!u.rt) continue;
      // A single selected slot is known even before its widget starts.
      const screen = !stopped && opts.rotation
        ? (opts.screens.length === 1 ? opts.screens[0] : choose(id,u,false)) : undefined;
      u.rt.nextOverlay = screen === undefined ? null : {screen,at:nextShow};
    }
  }
  schedule();
  function save() {
    fs.mkdirSync(dir,{recursive:true});
    fs.writeFileSync(file+'.tmp', JSON.stringify(state), {mode:0o600});
    fs.renameSync(file+'.tmp',file);
  }
  function status() {
    const {queue, fingerprints, ...rest} = state;
    const page=queue[0]; return { ...rest, nextShow:opts.rotation ? nextShow : null, remaining:queue.length, current:page && {size:page.size,category:page.category,start:page.start}, pending:queue[0]?.items?.length || 0 };
  }
  function configure(input) {
    for (const [k,min,max] of [['every',15,86400],['jitter',0,86400],['seconds',2,120],['avoid',0,500],['maxGiB',0,100000],['maxDuration',0,3600]]) {
      if (Number.isFinite(input[k])) opts[k] = Math.max(min, Math.min(max, Math.round(input[k])));
    }
    for (const k of ['rotation','daily','favoritesOnly']) if (typeof input[k] === 'boolean') opts[k] = input[k];
    if (Array.isArray(input.screens)) opts.screens = [0,1,2,3,4].filter(i=>input.screens.includes(i));
    if (Array.isArray(input.excluded)) opts.excluded = input.excluded.filter(Number.isInteger);
    if (input.flag) {
      const {id,kind} = input.flag;
      media.get(id);
      if (['favorites','blocked'].includes(kind)) {
        const enable = !opts[kind].includes(id);
        for (const key of ['favorites','blocked']) opts[key] = opts[key].filter(x=>x!==id);
        if (enable) opts[kind].push(id);
      }
    }
    if (input.action === 'pause') state.running = false;
    if (input.action === 'start') {
      state.running = true;
      state.retryAt = 0;
      state.error = null;
    }
    if (['rotation','every','jitter','screens'].some(k=>k in input)) {
      schedule();
      if (!opts.rotation) for (const u of engine.units()) engine.unit(u.id).endOverlay();
    }
    save();
    return status();
  }
  async function begin() {
    const categories = await media.bridge({op:'categories'});
    const ids = categories.map(c=>c.id).filter(i=>i!==19 && (i!==20 || media.accountState().connected));
    const bytes=await media.diskUsage();
    state.queue = sizes.flatMap(size=>[1,0].flatMap(sort=>ids.map(category=>({size,sort,category,start:1}))));
    state.stats = { pages:0, discovered:0, downloaded:0, duplicates:0, errors:0, skipped:0, animations:0 };
    state.startedAt = Date.now();
    state.finishedAt = null;
    state.bytes=bytes;
    state.fingerprints = [];
  }
  function advance() {
    state.queue.shift();
    state.fingerprints = [];
    if (!state.queue.length) {
      state.finishedAt = Date.now();
      state.running = false;
    }
  }
  async function step() {
    if (stopped || busy || Date.now() < state.retryAt) return;
    if (!state.running && opts.daily && state.finishedAt && Date.now()-state.finishedAt >= 86400000) state.running=true;
    if (!state.running) return;
    busy=true;
    try {
      if (!state.queue.length) await begin();
      const page = state.queue[0], stats = state.stats;
      if (!page) return advance();
      if (opts.excluded.includes(page.category)) return advance();
      const disk = fs.statfsSync(root);
      if (disk.bavail*disk.bsize < 2**30 || (opts.maxGiB && state.bytes >= opts.maxGiB*2**30)) {
        state.running=false;
        state.error='Достигнут лимит хранения или осталось меньше 1 ГиБ.';
        return;
      }
      if (!page.items) {
        const {category,size,sort,start}=page;
        const result = await media.browse({category,size,sort,start,type:3,count:30});
        const ids = result.items.filter(x=>x.FileId).map(({FileId, FileName, UserName, NickName, GalleryId}) =>
          ({FileId,FileName,UserName,NickName,GalleryId}));
        const hash = crypto.createHash('sha256').update(JSON.stringify(ids.map(x=>x.FileId).sort())).digest('hex');
        if (!result.next || result.next<=start || (ids.length && state.fingerprints.includes(hash))) return advance();
        state.fingerprints.push(hash);
        page.start=result.next;
        page.items=ids;
        stats.pages++;
        stats.discovered+=ids.length;
      }
      while (page.items.length && media.known(page.items[0].FileId)) { page.items.shift(); stats.duplicates++; }
      if (page.items.length && state.running && !stopped) {
        const item = page.items[0];
        const a = await media.remote({...item,category:page.category,source:'divoom-gallery'},'sync');
        page.items.shift();
        if (a.duplicate) stats.duplicates++;
        else {
          stats.downloaded++;
          if (a.status!=='decoded') stats.errors++;
          else if (a.frames>1) stats.animations++;
          else stats.skipped++;
          state.bytes+=await media.diskUsage(a.id);
        }
      }
      if (!page.items.length) delete page.items;
      state.error=null;
      state.retryAt=0;
      page.failures=0;
    } catch (e) {
      const page=state.queue[0];
      state.error=e.message;
      if (e.status===429 || !page) state.retryAt=Date.now()+65000;
      else if ((page.failures=(page.failures||0)+1)<3) state.retryAt=Date.now()+10000;
      else {
        state.stats.errors++;
        page.failures=0;
        if (page.items?.length) page.items.shift(); else advance();
      }
    } finally { busy=false; save(); }
  }
  async function rotate() {
    if (stopped || !opts.rotation || rotating || Date.now()<nextShow) return;
    rotating=true;
    try {
      for (const {id} of engine.units()) {
        const u=engine.unit(id);
        const planned=u.rt.nextOverlay?.screen;
        const screen=opts.screens.includes(planned) && dashboard.has(u.assignments[planned]) &&
          u.automatic[planned] && !u.rt.urgent[planned] && planned in u.rt.sent
          ? planned : choose(id,u,true);
        if (screen===undefined) continue;
        const a=pick(media.animations(),opts,state.recent);
        if (!a) continue;
        const url=await media.playbackUrl(a.id);
        if (stopped || !opts.rotation || !opts.screens.includes(screen) || !dashboard.has(u.assignments[screen])) continue;
        if (await u.showOverlay(screen,url,opts.seconds*1000)) {
          state.recent=[a.id,...state.recent.filter(x=>x!==a.id)].slice(0,500);
          const used = state.rounds[id]?.used || [];
          state.rounds[id] = {last:screen, used:used.includes(screen) ? [screen] : [...used,screen]};
          state.lastShow={screen,at:Date.now(),name:a.name};
          save();
        }
      }
    } finally { rotating=false; if (!stopped) schedule(); }
  }
  tg.every?.(2200,step);
  tg.every?.(1000,rotate);
  return { status, configure, step, rotate, stop(){stopped=true; schedule();} };
}
module.exports={ createSync, pick, defaults };
