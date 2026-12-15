const { read, write, check, local, number } = require('./common');
const { artwork, themes } = require('./art');
const { dominant } = require('./edge');
const edgeColors = require('./edge').edgeColors(themes);
const { collector, editHosts, hosts, metricNames } = require('./collector');
const resources = require('../resource-settings');
const uptime = require('./uptime');
const calendar = require('./calendar');
const github = require('./github');

const defaults = {
  uptime:{ interval:60, timeout:8, stale:90, slowMs:1500 },
  paseo:{},
  'host-resources':{ rotation:process.env.TG_DASHBOARD_JPEG31==='1'?10:15 },
  calendar:{ zone:'Europe/Moscow', allDay:false, warn:15, critical:5 },
  'github-activity':{ zone:'Europe/Moscow', rotation:process.env.TG_DASHBOARD_JPEG31==='1'?10:20, scope:'all', owners:'', repos:'', by:'me', authors:'', merge:'author', full:false }
};
const rotation = require('./rotation');
const shared = { dailyTheme:false, randomScreens:false, themeMinutes:10, themeEdge:true, theme:'Midnight', ...read('dashboard', {}) };
const collectors = collector(shared);
const active = new Map();
let cancelRotation;
const { preferences } = require('./theme-settings');
function units() { return active.values().next().value?.tg.units?.() || []; }
function rotationInfo(unit) {
  const { randomScreens, themeMinutes, nextThemeAt, themeEdge, theme }=shared;
  unit ||= units()[0]?.id;
  const screens=preferences(shared,unit).screens;
  const screenThemes=shared.unitRounds?.[unit]?.row || shared.screenThemes;
  const overrides=screens.map(s=>s.pinned || s.manual || null);
  const colors=randomScreens ? screenThemes.map(name=>edgeColors[name])
    : overrides.map(name=>edgeColors[name || theme]);
  return { overrides, revision:shared.themePreferences?.revision || 0, randomScreens,themeMinutes,nextThemeAt:randomScreens ? nextThemeAt : null,
    screenThemes:randomScreens ? screenThemes : null,edgeColor:themeEdge ? dominant(colors) : null };
}
function syncRotation(reset=false) {
  if (reset) { cancelRotation?.(); cancelRotation=undefined; }
  if ((shared.randomScreens || shared.dailyTheme) && active.size) {
    cancelRotation ??= rotation.schedule(shared, themes, next=>write('dashboard',next), ()=>{
      for (const {tg,settings} of active.values()) if (shared.randomScreens || !settings.theme || shared.themeEdge) tg.update();
    }, console.error, units);
  } else {
    cancelRotation?.();
    cancelRotation = undefined;
  }
}
function collectorSource(id, settings) {
  function slides(now) {
    const rows = collectors.rows(now);
    const configured = rows.filter(r => r.status !== 'НЕ НАСТРОЕН');
    const list = configured.length ? configured : rows;
    return list.map(({name,metrics,status},index)=>({name,metrics,status,index,length:list.length}));
  }
  if (id === 'paseo') return {
    poll: collectors.poll,
    view(now) {
      const rows = collectors.rows(now).map(({name,agents,status}) => ({ name,agents,status }));
      return { rows, urgent: rows.some(r => r.agents?.[1] || r.agents?.[3]) };
    }
  };
  let last, lastAt;
  return {
    poll: collectors.poll,
    view(now) {
      const list=slides(now);
      return list[Math.floor(now/(settings.rotation*1000)) % list.length];
    },
    preview(now) { return {slides:slides(now),seconds:settings.rotation}; },
    cycle(now) {
      const list=slides(now);
      if (list.length>1) {
        last=null;
        return {slides:list,seconds:settings.rotation};
      }
      const current=list[0];
      // A single host uses JPEG. Keep minor fluctuations from restarting the display.
      if (last?.metrics && current.metrics && current.name===last.name && now-lastAt<60000 &&
          current.metrics.every(([k,v],i)=>{
            const [prevKey,prev]=last.metrics[i];
            if (k!==prevKey || v===null || prev===null) return k===prevKey && v===prev;
            const critical=n=>n>=90;
            return critical(v)===critical(prev) && Math.abs(v-prev)<3;
          })) return last;
      lastAt=now;
      return last=current;
    }
  };
}
module.exports = function dashboard(tg) {
  const id = tg.id, isCollector = ['paseo','host-resources'].includes(id);
  if (!active.size) {
    const restored=rotation.restore(shared,themes,tg.units?.() || []);
    if (restored!==shared) {
      write('dashboard',restored);
      Object.assign(shared,restored);
    }
  }
  const settings = { theme:'', animate:true, ...defaults[id], ...tg.settings };
  if (settings.theme && !Object.hasOwn(themes,settings.theme)) {
    settings.theme='';
    write(id,{...tg.settings,theme:''});
  }
  // Earlier versions wrote animate:false unconditionally for these widgets.
  const legacyForcedOff = ['uptime','host-resources','github-activity'].includes(id);
  if (legacyForcedOff) settings.animate=settings.motionEnabled ?? true;
  const save = () => write(id,settings);
  const source = id === 'uptime' ? uptime.uptime(settings)
    : id === 'calendar' ? calendar.calendar(settings,save,()=>refresh(true))
    : id === 'github-activity' ? github.github(settings) : collectorSource(id,settings);
  const paint = artwork(id);
  let busy, again = false, disposed = false, sampled = false;
  function refresh(force = false) {
    if (busy) { again ||= force; return busy; }
    busy = source.poll(force).catch(e => tg.log('Не удалось получить данные', e.message))
      .finally(() => {
        busy = null;
        sampled = true;
        if (disposed) return;
        tg.update();
        if (again) { again = false; refresh(true); }
      });
    return busy;
  }
  // The host cycle has a stateful debounce. Reading previews must never touch it.
  function sample(now) {
    return source.preview?.(now) || (id==='github-activity' ? source.cycle(now) : source.view(now));
  }
  active.set(id, { tg, refresh, settings, sample });
  syncRotation();
  function info(unit) {
    const { token, clientSecret, refreshToken, ics, motionEnabled, ...fields } = settings;
    const common = { ...rotationInfo(unit), globalTheme:shared.theme, dailyTheme:shared.dailyTheme, themeEdge:shared.themeEdge, edgeColors, rotationZone:rotation.zone, themes:Object.keys(themes) };
    if (isCollector) {
      common.hosts = hosts(shared).map(({ token, ...h }) => ({ ...h, hasToken:!!token }));
      common.metrics = metricNames;
    }
    return { ...fields,...common, hasToken:!!token, hasSecret:!!clientSecret, ...source.info?.() };
  }
  function change({ body, unit }) {
    check(body && typeof body === 'object', 'Ожидается JSON');
    const next = { ...settings };
    if ('theme' in body) {
      check(!body.theme || Object.hasOwn(themes,body.theme), 'Неизвестная тема');
      next.theme = body.theme;
    }
    if ('animate' in body) {
      next.animate = !!body.animate;
      if (legacyForcedOff) next.motionEnabled=next.animate;
    }
    if ('zone' in settings && body.zone) {
      try { new Intl.DateTimeFormat('ru', { timeZone:body.zone }); }
      catch { check(false, 'Неверный часовой пояс'); }
      next.zone = body.zone;
    }
    if (id === 'uptime') uptime.configure(next,body);
    if (id === 'calendar') {
      calendar.configure(next,body);
      check(!settings.refreshToken || (next.clientId === settings.clientId && next.clientSecret === settings.clientSecret),
        'Перед сменой клиента отключите Google');
    }
    if (id === 'github-activity') github.configure(next,body);
    if (id === 'host-resources' && 'rotation' in body) next.rotation = number(body.rotation,5,600);
    const global = { ...shared };
    if ('globalTheme' in body) {
      check(Object.hasOwn(themes,body.globalTheme), 'Неизвестная тема');
      global.theme = body.globalTheme;
    }
    if (isCollector && body.hosts) global.hosts = editHosts(shared,body.hosts);
    const hostChange = JSON.stringify(global.hosts) !== JSON.stringify(shared.hosts);
    const themeChange = global.theme !== shared.theme;
    if ('dailyTheme' in body) {
      check(typeof body.dailyTheme==='boolean', 'Некорректный режим ротации');
      global.dailyTheme = body.dailyTheme;
    }
    if ('themeEdge' in body) {
      check(typeof body.themeEdge==='boolean', 'Некорректный режим подсветки');
      global.themeEdge = body.themeEdge;
    }
    if ('randomScreens' in body) {
      check(typeof body.randomScreens==='boolean','Некорректный режим смены тем');
      global.randomScreens=body.randomScreens;
    }
    if ('themeMinutes' in body) global.themeMinutes=number(body.themeMinutes,1,1440);
    const modeChange=global.randomScreens!==shared.randomScreens;
    const intervalChange=global.themeMinutes!==shared.themeMinutes;
    if (!global.randomScreens && modeChange) global.unitRounds={};
    if (global.randomScreens && modeChange) Object.assign(global,rotation.advance(global,themes,Date.now(),units()));
    else if (global.randomScreens && intervalChange) global.nextThemeAt=Date.now()+global.themeMinutes*60000;
    const edgeChange = global.themeEdge !== shared.themeEdge;
    const rotationChange = global.dailyTheme !== shared.dailyTheme;
    if (global.dailyTheme && (modeChange || rotationChange || themeChange)) global.rotationDate = rotation.today();
    if (hostChange || themeChange || edgeChange || rotationChange || modeChange || intervalChange) {
      write('dashboard',global);
      Object.assign(shared,global);
      syncRotation(modeChange || intervalChange);
    }
    if (hostChange) collectors.reset();
    if (JSON.stringify(next) !== JSON.stringify(settings)) {
      if (id === 'github-activity' && !next.token) delete settings.token;
      Object.assign(settings,next);
      save();
      source.reset?.();
      refresh(true);
    } else tg.update();
    for (const [other, entry] of active) {
      if (hostChange && ['paseo','host-resources'].includes(other)) entry.refresh();
      if (themeChange || edgeChange || modeChange) entry.tg.update();
    }
    if (id==='calendar' && body.ics && busy) return busy.then(()=>busy).then(()=>info(unit));
    return info(unit);
  }
  function snapshot(devicePages=false) {
    const base=resources.get(), now=Date.now();
    const data = source.cycle && (base || devicePages) ? source.cycle(now) : source.view(now);
    return {base,data};
  }
  function picture(theme, {base,data}=snapshot()) {
    return paint(data,theme || settings.theme || shared.theme,settings.animate,base);
  }
  function renderReady(unit,slots) {
    if (shared.randomScreens && shared.themePreferences && units().some(u=>{
      const prior=shared.unitRounds?.[u.id];
      return prior ? u.assignments.some((id,i)=>prior.assignments[i]!==id)
        : u.assignments.some(id=>shared.themePreferences.byWidget?.[id]?.length);
    })) {
      // A widget assignment may have changed between timer ticks.
      const next=rotation.reconcile(shared,units());
      if (JSON.stringify(next.unitRounds)!==JSON.stringify(shared.unitRounds)) {
        write('dashboard',next);
        Object.assign(shared,next);
      }
    }
    const {edgeColor,screenThemes,overrides}=rotationInfo(unit);
    const sample=snapshot(slots?.some(s=>s.jpeg31));
    // Sample once even when the same widget owns several physical screens.
    const parts=[];
    let speed;
    for (const {screen,previous,jpeg31,pageIndex=0} of slots || [{screen:0}]) {
      const theme=(screenThemes || overrides[screen]) && sample.data.urgent && previous && Object.hasOwn(themes,previous)
        ? previous : overrides[screen] || screenThemes?.[screen] || settings.theme || shared.theme;
      if(jpeg31){
        const jpeg=require('./jpeg');
        const slide=jpeg.page(sample.data,pageIndex);
        const part=jpeg.renderJob(id,theme,slide,settings.animate,module.exports.packages.revision);
        Object.assign(part.jobs[0],{screen,pageMs:slide.count>1?settings.rotation*1000:0});
        parts.push(part);
        continue;
      }
      const result=picture(theme,sample).result;
      speed=result.speed;
      for(const part of result.parts) parts.push({...part,jobs:part.jobs.map(job=>({
        ...job,screen,theme,speed:result.speed,
        cycleMs:job.cycleMs || (screenThemes && sample.data.slides?.length>1 ? result.speed*sample.data.slides.length : 0)
      }))});
    }
    return {speed,edgeColor,parts};
  }
  return {
    // Server refreshes continue even without any browser tabs.
    live(on) { if (on) refresh(); },
    poll:{ every:id === 'uptime' ? 1000 : 5000, run: () => refresh() },
    state:unit => ({ rotation:rotationInfo(unit), theme:settings.theme || shared.theme, error:source.info?.().error || '' }),
    // On gallery return use the latest completed samples, even if another poll is in flight.
    render(unit,slots) { return busy && isCollector && !sampled ? busy.then(()=>renderReady(unit,slots)) : renderReady(unit,slots); },
    routes:{
      'GET /config': ctx => { local(ctx); return info(ctx.unit); },
      'POST /config': ctx => { local(ctx); return change(ctx); },
      'POST /refresh': async ctx => { local(ctx); await refresh(true); return info(ctx.unit); },
      'GET /preview-key': async ctx => {
        local(ctx);
        const theme=ctx.query.get('theme');
        if (theme) check(Object.hasOwn(themes,theme), 'Неизвестная тема');
        if (!tg.isLive()) await refresh();
        return {...rotationInfo(ctx.unit),key:picture(theme).key,globalTheme:shared.theme,dailyTheme:shared.dailyTheme,themeEdge:shared.themeEdge};
      },
      'GET /preview.gif': async ctx => {
        const version = ctx.query.get('v');
        const theme = ctx.query.get('theme');
        if (theme) check(Object.hasOwn(themes,theme), 'Неизвестная тема');
        if (!version && !tg.isLive()) refresh();
        const demo=ctx.query.get('v3demo');
        let item;
        if(demo && theme && Object.hasOwn(require('./renderer').v3,theme)){
          local(ctx);
          check(['active','idle','error'].includes(demo),'Unknown preview');
          item=paint(require('../public/theme-demo')(demo)[id],theme,true,'preview');
        }else item=(version && paint.find(version)) || picture(theme);
        const gif=item.prepare ? await item.prepare() : item.gif;
        ctx.res.writeHead(200, { 'Content-Type':'image/gif', 'Content-Length':gif.length, 'Cache-Control':'no-store' });
        ctx.res.end(gif);
      },
      'GET /status': ctx => { local(ctx); return source.view(Date.now()); },
      ...(id === 'uptime' ? { 'GET /history': ctx => { local(ctx); return source.history(); } } : {}),
      ...source.routes
    },
    stop(){ disposed = true; active.delete(id); syncRotation(); source.reset?.(); }
  };
};

module.exports.gallery = require('./theme-gallery').gallery(shared,active,edgeColors,(next,redraw)=>{
  write('dashboard',next);
  Object.assign(shared,next);
  if (redraw) for (const {tg} of active.values()) tg.update();
});

// A package update keeps assignments, rotation deadlines and manual slots intact.
module.exports.packages=require('./theme-registry').registry(edgeColors,name=>{
  if(shared.theme===name || shared.screenThemes?.includes(name)) return false;
  if(Object.values(shared.unitRounds || {}).some(r=>r.row.includes(name))) return false;
  if(Object.values(shared.themePreferences?.units || {}).some(row=>row.some(s=>s.pinned===name || s.manual===name))) return false;
  if([...active.values()].some(a=>a.settings.theme===name)) return false;
  return !units().some(u=>Object.values(require("../engine").unit(u.id).rt.screenThemes).includes(name));
},(name,removed)=>{
  require('./art').invalidate(name);
  if(removed) {
    const next=rotation.restore(shared,themes,units());
    if(next!==shared) {
      write('dashboard',next);
      Object.assign(shared,next);
    }
    return;
  }
  for(const {id:unitId} of units()) {
    const unit=require('../engine').unit(unitId);
    if(!unit.screenOn) continue;
    for(const id of active.keys()) {
      const slots=unit.assignments.flatMap((owner,i)=>owner===id && unit.rt?.screenThemes[i]===name?[i]:[]);
      if(slots.length) unit.update(id,true,null,slots);
    }
  }
});
