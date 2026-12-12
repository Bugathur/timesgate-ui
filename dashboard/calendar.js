const ics = require('./ics');
const crypto = require('node:crypto');
const { local, number, check, request, day, time } = require('./common');
const base = 'https://www.googleapis.com/calendar/v3';
const endpoint = 'https://oauth2.googleapis.com/token';
const scope = ['calendar.calendarlist.readonly','calendar.events.readonly'].map(s => 'https://www.googleapis.com/auth/' + s).join(' ');
function configure(s, body) {
  if ('ics' in body) s.ics=ics.edit(s.ics || [],body.ics);
  if (body.clientSecret?.trim()) s.clientSecret = body.clientSecret.trim();
  if ('clientId' in body) s.clientId = String(body.clientId).trim();
  if (body.redirectUri) {
    let uri;
    try { uri = new URL(body.redirectUri); } catch {}
    check(uri && (uri.protocol === 'https:' || (uri.protocol === 'http:' && ['localhost','127.0.0.1'].includes(uri.hostname))) &&
      uri.pathname === '/api/calendar/callback' && !uri.search && !uri.hash && !uri.username && !uri.password,
      'Для OAuth нужен HTTPS или localhost, путь /api/calendar/callback');
    s.redirectUri = uri.href;
  }
  if ('selected' in body) {
    check(Array.isArray(body.selected) && body.selected.every(id => typeof id === 'string'), 'Проверьте календари');
    s.selected = [...new Set(body.selected)];
  }
  if ('allDay' in body) s.allDay = !!body.allDay;
  if ('warn' in body) s.warn = number(body.warn, 1, 120);
  if ('critical' in body) s.critical = number(body.critical, 1, s.warn);
}
async function pages(url, query, token, get = request) {
  const items = [];
  let pageToken;
  do {
    const params = new URLSearchParams(query);
    if (pageToken) params.set('pageToken',pageToken);
    const data = await get(url + '?' + params, { headers: { Authorization: 'Bearer ' + token } });
    items.push(...(data.items || []));
    pageToken = data.nextPageToken;
  } while (pageToken);
  return items;
}
function mergeEvents(events, zone) {
  const records = new Map();
  for (const e of events) {
    if (e.status === 'cancelled' || e.attendees?.some(a => a.self && a.responseStatus === 'declined')) continue;
    const start = Date.parse(e.start?.dateTime), end = Date.parse(e.end?.dateTime);
    const date = e.start?.date;
    if (!date && !(end > start)) continue;
    const occurrence = e.originalStartTime || e.start;
    const key = (e.iCalUID || e.id) + ':' + (occurrence.date || Date.parse(occurrence.dateTime));
    records.set(key, { name: e.summary || 'Встреча', start, end, date, through: e.end?.date,
      day: date || day(start, zone) });
  }
  return [...records.values()].sort((a,b) => a.day.localeCompare(b.day) || (a.start || 0) - (b.start || 0));
}
function agenda(events, settings, now) {
  const zone = settings.zone, today = day(now, zone);
  const timed = events.filter(e => !e.date && e.end > now);
  const allDay = settings.allDay && events.find(e => e.date <= today && e.through > today);
  const current = timed.filter(e => e.start <= now).at(-1);
  const future = timed.filter(e => e.start > now);
  const imminent = future[0]?.start - now <= settings.critical * 60000;
  const first = imminent ? future[0] : current || future[0];
  const next = first === current ? future[0] : future[1];
  const clock = time(now, zone);
  const date = new Date(now).toLocaleDateString('ru-RU', { timeZone: zone, weekday:'short', day:'numeric', month:'short' });
  const upcoming = first && first.day !== today && !current && !imminent;
  if (!first || upcoming) {
    const later = first && new Date(first.start).toLocaleDateString('ru-RU', { timeZone: zone, day:'numeric', month:'short' });
    return { clock, date, title: allDay ? allDay.name : first?.name || 'Встреч нет',
      subtitle: allDay ? 'ВЕСЬ ДЕНЬ' : later && later + ' · ' + time(first.start, zone) };
  }
  const live = first === current;
  const minutes = Math.ceil(((live ? first.end : first.start) - now) / 60000);
  const range = time(first.start, zone) + ' – ' + time(first.end, zone);
  const remaining = future.filter(e => e !== first && e.day === today);
  return { live, minutes, title: first.name, range,
    progress: live ? Math.round((now - first.start) / (first.end - first.start) * 100) : Math.max(0,100 - Math.round(minutes / 60 * 100)),
    next: next?.day === today ? { time:time(next.start,zone), name:next.name } : null,
    count: remaining.length, warning: !live && minutes <= settings.warn, urgent: !!imminent || live };
}
function calendar(settings, save, update, loadICS=ics.load) {
  const sources = () => settings.ics || [];
  const snapshots = new Map();
  function feeds() {
    return sources().map(({id,name,enabled})=>{
      const saved=snapshots.get(id);
      return {id,name,enabled,updatedAt:saved?.at || 0,error:saved?.error || ''};
    });
  }
  let oauth, access, calendars = [], events = [], attempted = 0, success = 0, error, epoch = 0;
  function reset() {
    epoch++; attempted = success = 0; events = []; error = '';
    for (const [id,snapshot] of snapshots) {
      if (!sources().some(s=>s.enabled && s.id===id && s.url===snapshot.url)) snapshots.delete(id);
    }
  }
  function disconnect() {
    reset(); oauth = access = null; delete settings.refreshToken; delete settings.selected;
    calendars = []; save(); update();
  }
  function token(values) {
    return request(endpoint, { method:'POST', body:new URLSearchParams({
      client_id:settings.clientId,client_secret:settings.clientSecret,...values
    }) });
  }
  function cache(data) {
    check(data.access_token, 'Google не вернул токен');
    access = { value:data.access_token, until:Date.now() + (data.expires_in - 60) * 1000 };
  }
  async function google(run) {
    if (!access || access.until <= attempted) {
      const data = await token({ grant_type:'refresh_token', refresh_token:settings.refreshToken });
      if (run !== epoch) return;
      cache(data);
    }
    const bearer = access.value;
    const list = await pages(base + '/users/me/calendarList', { minAccessRole:'reader', maxResults:250 }, bearer);
    if (run !== epoch) return;
    calendars = list.map(c => ({ id:c.id, name:c.summaryOverride || c.summary || c.id, primary:!!c.primary }));
    if (!settings.selected) { settings.selected = calendars.filter(c => c.primary).map(c => c.id); save(); }
    const selections = calendars.filter(c => settings.selected.includes(c.id));
    const all = await Promise.all(selections.map(c => pages(base + '/calendars/' + encodeURIComponent(c.id) + '/events', {
      timeMin:new Date(attempted).toISOString(), timeMax:new Date(attempted + 8 * 86400000).toISOString(),
      singleEvents:true, orderBy:'startTime', showDeleted:false, timeZone:settings.zone,
      fields:'nextPageToken,items(id,iCalUID,summary,start,end,status,attendees(self,responseStatus),originalStartTime)'
    }, bearer)));
    if (run !== epoch) return;
    return {items:all.flat(),warning:selections.length !== settings.selected.length};
  }
  async function poll(force) {
    const active=sources().filter(s=>s.enabled);
    if ((!active.length && !settings.refreshToken) || (!force && Date.now()-attempted<180000)) return;
    const run=epoch, now=attempted=Date.now();
    const googleResult=settings.refreshToken ? google(run).catch(e=>({error:e})) : null;
    // A slow or broken subscription must not discard the other calendars.
    const queue=active.slice();
    async function readNext() {
      while (queue.length && run===epoch) {
        const {id,url}=queue.shift();
        try {
          const items=await loadICS(url,now);
          if(run===epoch) snapshots.set(id,{url,items,at:Date.now()});
        } catch(e) {
          if(run!==epoch) return;
          const previous=snapshots.get(id);
          const safe=/^HTTP [0-9]{3}$/.test(e.message)?e.message:'Ошибка загрузки ICS';
          snapshots.set(id,{...previous,url,error:safe});
        }
      }
    }
    await Promise.all(Array.from({length:Math.min(3,active.length)},readNext));
    const result=await googleResult;
    if(run!==epoch) return;
    const problems=[];
    if(result?.error) {
      if(result.error.code===401) access=null;
      problems.push('Google Calendar · '+result.error.message);
      if(!active.length) { error=problems[0]; return; }
    }
    if(result?.warning) problems.push('Проверьте доступ к календарям Google');
    const all=[...(result?.items || [])];
    let newest=result?.items ? now : 0;
    for(const feed of active) {
      const snapshot=snapshots.get(feed.id);
      if(snapshot.error) problems.push(feed.name+' · '+snapshot.error);
      if(!snapshot.at || now-snapshot.at>600000) continue;
      newest=Math.max(newest,snapshot.at);
      all.push(...snapshot.items);
    }
    events=mergeEvents(all,settings.zone);
    success=newest;
    error=problems.join(' · ');
  }
  function view(now) {
    const state = agenda(events,settings,now);
    const hasICS=sources().some(s=>s.enabled);
    if (!settings.refreshToken && !sources().length) state.title = 'Google Calendar', state.subtitle = 'ПОДКЛЮЧИТЕ';
    else if (!hasICS && !settings.selected?.length && !error) state.title = 'Нет выбора', state.subtitle = 'КАЛЕНДАРИ';
    else if (!success) state.title = error ? 'Нет данных' : 'Обновление';
    state.stale = !!error || (!!success && now - success > 600000);
    return state;
  }
  async function complete(query) {
    const session = oauth;
    check(session && Date.now() < session.until && session.clientId === settings.clientId &&
      session.redirect === settings.redirectUri && query.get('state') === session.state && query.get('code'), 'Повторите вход в Google');
    oauth = null;
    const run = epoch;
    const data = await token({ grant_type:'authorization_code',code:query.get('code'),
      code_verifier:session.verifier, redirect_uri:settings.redirectUri });
    check(run === epoch && data.refresh_token, 'Повторите вход и подтвердите доступ к календарям');
    reset(); cache(data);
    settings.refreshToken = data.refresh_token;
    delete settings.selected;
    save(); await update();
  }
  const routes = {
    'POST /complete': async ctx => {
      local(ctx);
      const raw = ctx.body?.callback;
      let url;
      if (typeof raw === 'string' && raw.length<=8192) {
        try { url = new URL(raw.trim()); } catch {}
      }
      check(url && !url.username && !url.password && !url.hash &&
        ['localhost','127.0.0.1'].includes(url.hostname) &&
        url.origin + url.pathname === settings.redirectUri,
        'Вставьте полный адрес возврата из вкладки Google, включая параметры после знака вопроса');
      const query=url.searchParams;
      check(!query.has('error'), 'Google не предоставил доступ. Повторите вход.');
      check(query.getAll('state').length===1 && query.getAll('code').length===1,
        'В адресе должны быть одноразовый код и параметр state');
      await complete(query);
      return {ok:true};
    },
    'POST /connect': ctx => {
      local(ctx);
      check(settings.clientId && settings.clientSecret && settings.redirectUri, 'Сохраните OAuth Client ID, секрет и адрес возврата');
      const verifier = crypto.randomBytes(48).toString('base64url');
      const state = crypto.randomBytes(24).toString('base64url');
      oauth = { state, verifier, until:Date.now()+600000, clientId:settings.clientId, redirect:settings.redirectUri };
      return { url:'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
        client_id:settings.clientId,redirect_uri:settings.redirectUri,response_type:'code',scope,
        access_type:'offline',prompt:'consent',state,code_challenge_method:'S256',
        code_challenge:crypto.createHash('sha256').update(verifier).digest('base64url')
      }) };
    },
    'GET /callback': async ctx => {
      await complete(ctx.query);
      ctx.res.writeHead(200, { 'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer' });
      ctx.res.end('Календарь подключён. Вернитесь в Times Gate и обновите список календарей.');
    },
    'POST /disconnect': ctx => { local(ctx); disconnect(); return { ok:true }; }
  };
  return { poll, view, routes, reset, info: () => ({ ics:feeds(), calendars, connected:!!settings.refreshToken, error, updatedAt:success }) };
}
module.exports = { calendar, configure, pages, mergeEvents, agenda };
