const { read, write, check, local, number } = require('./common');
const { artwork, themes } = require('./art');
const edgeColors = require('./edge').edgeColors(themes);
const { collector, editHosts, hosts, metricNames } = require('./collector');
const resources = require('../resource-settings');
const uptime = require('./uptime');
const calendar = require('./calendar');
const github = require('./github');

const defaults = {
  uptime:{ interval:60, timeout:8, stale:90, slowMs:1500 },
  paseo:{},
  'host-resources':{ rotation:15 },
  calendar:{ zone:'Europe/Moscow', allDay:false, warn:15, critical:5 },
  'github-activity':{ zone:'Europe/Moscow', rotation:20, scope:'all', owners:'', repos:'', by:'me', authors:'', merge:'author', full:false }
};
const rotation = require('./rotation');
const shared = { dailyTheme:false, themeEdge:true, theme:'Neon Pulse', ...read('dashboard', {}) };
const collectors = collector(shared);
const active = new Map();
let cancelRotation;
function syncRotation() {
  if (shared.dailyTheme && active.size) {
    cancelRotation ??= rotation.schedule(shared, themes, next=>write('dashboard',next), ()=>{
      for (const {tg,settings} of active.values()) if (!settings.theme || shared.themeEdge) tg.update();
    }, console.error);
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
  const settings = { theme:'', animate:true, ...defaults[id], ...tg.settings };
  if (['uptime','host-resources','github-activity'].includes(id)) settings.animate=false;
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
  active.set(id, { tg, refresh, settings });
  syncRotation();
  function info() {
    const { token, clientSecret, refreshToken, ics, ...fields } = settings;
    const common = { globalTheme:shared.theme, dailyTheme:shared.dailyTheme, themeEdge:shared.themeEdge, edgeColors, rotationZone:rotation.zone, themes:Object.keys(themes) };
    if (isCollector) {
      common.hosts = hosts(shared).map(({ token, ...h }) => ({ ...h, hasToken:!!token }));
      common.metrics = metricNames;
    }
    return { ...fields,...common, hasToken:!!token, hasSecret:!!clientSecret, ...source.info?.() };
  }
  function change({ body }) {
    check(body && typeof body === 'object', 'Ожидается JSON');
    const next = { ...settings };
    if ('theme' in body) {
      check(!body.theme || Object.hasOwn(themes,body.theme), 'Неизвестная тема');
      next.theme = body.theme;
    }
    if ('animate' in body && ['paseo','calendar'].includes(id)) next.animate = !!body.animate;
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
    const edgeChange = global.themeEdge !== shared.themeEdge;
    const rotationChange = global.dailyTheme !== shared.dailyTheme;
    if (global.dailyTheme && (rotationChange || themeChange)) global.rotationDate = rotation.today();
    if (hostChange || themeChange || edgeChange || rotationChange) {
      write('dashboard',global);
      Object.assign(shared,global);
      syncRotation();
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
      if (themeChange || edgeChange) entry.tg.update();
    }
    if (id==='calendar' && body.ics && busy) return busy.then(()=>busy).then(info);
    return info();
  }
  function picture(theme) {
    const base=resources.get(), now=Date.now();
    const data = source.cycle && base ? source.cycle(now) : source.view(now);
    return paint(data,theme || settings.theme || shared.theme,settings.animate,base);
  }
  function renderReady() {
    const { speed,parts } = picture().result;
    // The engine remaps tile 0 to a unit's selected screens in place.
    return {speed,edgeColor:shared.themeEdge ? edgeColors[shared.theme] : null,parts:parts.map(p => ({...p,jobs:p.jobs.slice()}))};
  }
  return {
    // Server refreshes continue even without any browser tabs.
    live(on) { if (on) refresh(); },
    poll:{ every:id === 'uptime' ? 1000 : 5000, run: () => refresh() },
    state:() => ({ theme:settings.theme || shared.theme, error:source.info?.().error || '' }),
    // On gallery return use the latest completed samples, even if another poll is in flight.
    render() { return busy && isCollector && !sampled ? busy.then(renderReady) : renderReady(); },
    routes:{
      'GET /config': ctx => { local(ctx); return info(); },
      'POST /config': ctx => { local(ctx); return change(ctx); },
      'POST /refresh': async ctx => { local(ctx); await refresh(true); return info(); },
      'GET /preview-key': async ctx => {
        local(ctx);
        const theme=ctx.query.get('theme');
        if (theme) check(Object.hasOwn(themes,theme), 'Неизвестная тема');
        if (!tg.isLive()) await refresh();
        return {key:picture(theme).key,globalTheme:shared.theme,dailyTheme:shared.dailyTheme,themeEdge:shared.themeEdge};
      },
      'GET /preview.gif': ctx => {
        const version = ctx.query.get('v');
        const theme = ctx.query.get('theme');
        if (theme) check(Object.hasOwn(themes,theme), 'Неизвестная тема');
        if (!version && !tg.isLive()) refresh();
        const { gif } = (version && paint.find(version)) || picture(theme);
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
