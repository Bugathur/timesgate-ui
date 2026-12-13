const { preferences, allowed } = require('./theme-settings');
const { day } = require('./common');

// One timer per controller, using its local timezone (TZ in Compose).
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
function today() { return day(Date.now(),zone); }

function shuffle(items) {
  for (let i=items.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [items[i],items[j]]=[items[j],items[i]];
  }
  return items;
}

// Pick a distinct representative for as many positions as possible. Each mask
// records which of the five positions have been matched so far (at most 32).
// The remaining slots take their best available repeat.
function choose(pools, previous, queues, fixed) {
  const reserved = new Set(fixed.filter(Boolean));
  const options = pools.map((pool,i) => {
    if (fixed[i]) return [];
    const queue = queues[i];
    return pool.map(name => {
      const rank = queue.indexOf(name);
      return {name, cost: (name === previous[i] ? 10000 : 0) + (rank < 0 ? 1000 : rank)};
    }).sort((a,b)=>a.cost-b.cost);
  });
  const base = options.map((o,i)=>fixed[i] || o[0]?.name || previous[i]);
  const states = new Map([[0,{cost:0,row:base}]]);
  for (const name of new Set(pools.flat())) {
    if (reserved.has(name)) continue;
    const before = [...states];
    options.forEach((list,i)=>{
      const option=list.find(o=>o.name===name);
      if (!option) return;
      for (const [mask,prior] of before) {
        const bit=1<<i;
        if (mask & bit) continue;
        const cost=prior.cost+option.cost-list[0].cost-100000;
        if ((states.get(mask|bit)?.cost ?? Infinity)<=cost) continue;
        const row=prior.row.slice();
        row[i]=name;
        states.set(mask|bit,{cost,row});
      }
    });
  }
  return [...states.values()].sort((a,b)=>a.cost-b.cost)[0].row;
}

function plan(state, unit, tick=false) {
  const p = preferences(state,unit.id);
  const old = state.unitRounds?.[unit.id];
  const previous = old?.row || state.screenThemes || Array(5).fill(state.theme);
  const pools = p.screens.map((s,i)=>allowed(p,unit.assignments[i],s));
  const fixed = p.screens.map(s=>s.pinned || s.manual);
  // During an edit keep unaffected screens in place until the scheduled tick.
  const held = fixed.map((name,i)=>name || (!tick && !old?.fixed[i] && pools[i].includes(previous[i]) ? previous[i] : null));
  // Put used cards at the back, even if an earlier card can never be
  // dealt (e.g. it is reserved by a pin). This keeps the rest circulating.
  const queues = pools.map((pool,i)=>{
    const remaining = old?.queues[i].filter(n=>pool.includes(n)) || [];
    const added = pool.filter(n=>!remaining.includes(n));
    return remaining.concat(shuffle(added));
  });
  const row=choose(pools,previous,queues,held);
  row.forEach((name,i)=>{
    if (!fixed[i] && pools[i].includes(name)) {
      queues[i]=queues[i].filter(n=>n!==name);
      queues[i].push(name);
    }
  });
  return {assignments:unit.assignments.slice(),row,queues,fixed};
}

function reconcile(state, units, tick=false, previous=state) {
  const rounds = {};
  if (state.randomScreens) for (const u of units) {
    const p = preferences(state,u.id);
    if (p.screens.some(s=>s.pinned || s.manual || s.excluded?.length) ||
        u.assignments.some(id=>p.byWidget[id]?.length)) {
      rounds[u.id]=plan({...state,screenThemes:previous.screenThemes},u,tick);
    }
  }
  return {...state,unitRounds:rounds};
}

// Reconcile persisted names against the actual catalogue. Preserve the current
// row and timer wherever possible, including on installations with rotations off.
function restore(state, themes, units) {
  const valid=name=>Object.hasOwn(themes,name);
  const next=structuredClone(state);
  if (!valid(next.theme)) next.theme='Midnight';
  const p=next.themePreferences;
  if (p) {
    for (const field of ['favorites','excluded']) if (p[field]) p[field]=p[field].filter(valid);
    for (const id of Object.keys(p.byWidget || {})) p.byWidget[id]=p.byWidget[id].filter(valid);
    for (const screens of Object.values(p.units || {})) for (const screen of screens) {
      if (screen.excluded) screen.excluded=screen.excluded.filter(valid);
      for (const field of ['manual','pinned']) if (!valid(screen[field])) delete screen[field];
    }
    // When the last permitted theme disappears, unlock just one replacement.
    if (Object.keys(themes).every(n=>p.excluded?.includes(n)))
      p.excluded=p.excluded.filter(n=>n!==next.theme);
    for (const unit of units) {
      const rules=preferences(next,unit.id);
      unit.assignments.forEach((id,i)=>{
        const screen=rules.screens[i];
        if (screen.pinned || allowed(rules,id,screen).length) return;
        const fallback=Object.keys(themes).find(n=>!rules.excluded.includes(n) && !rules.byWidget[id]?.includes(n))
          || Object.keys(themes).find(n=>!rules.excluded.includes(n));
        if (screen.excluded) screen.excluded=screen.excluded.filter(n=>n!==fallback);
        if (p.byWidget?.[id]) p.byWidget[id]=p.byWidget[id].filter(n=>n!==fallback);
      });
    }
    if (JSON.stringify(p)!==JSON.stringify(state.themePreferences)) p.revision=(p.revision || 0)+1;
  }
  if (next.round?.deck.some(n=>!valid(n))) next.round=null;
  if (next.screenThemes?.some(n=>!valid(n))) {
    const pool=Object.keys(themes).filter(n=>!p?.excluded?.includes(n));
    const held=next.screenThemes.map(n=>pool.includes(n)?n:null);
    const pools=held.map(()=>pool);
    next.screenThemes=choose(pools,next.screenThemes,pools,held);
  }
  const dirtyRounds=Object.values(next.unitRounds || {}).some(r=>
    r.row.some(n=>!valid(n)) || r.queues.some(q=>q.some(n=>!valid(n))));
  if (dirtyRounds || JSON.stringify(next)!==JSON.stringify(state)) return reconcile(next,units);
  return state;
}

function expireManual(shared) {
  if (Object.values(shared.themePreferences?.units || {}).some(screens=>screens.some(s=>s.manual))) {
    shared=structuredClone(shared);
    shared.themePreferences.revision++;
    for (const screens of Object.values(shared.themePreferences.units))
      for (const screen of screens) delete screen.manual;
  }
  return shared;
}

// Each column walks the entire common deck. With fewer than five names
// offsets may coincide, but distinct positions are still preferred.
function advance(shared, themes, now, units=[]) {
  const names=Object.keys(themes).filter(n=>!shared.themePreferences?.excluded?.includes(n));
  if (!names.length) throw Error('Нет тем для ротации');
  shared=expireManual(shared);
  let {deck, offsets, row = -1}=shared.round || {};
  row++;
  if (!deck || deck.length!==names.length || !deck.every(name=>names.includes(name)) || row>=names.length) {
    const additions=deck && names.filter(name=>!deck.includes(name));
    deck=shuffle(names);
    row=0;
    // When expanding a saved round, show the first five additions once.
    // These are offsets into the shuffled deck, so each column still sees
    // every theme exactly once, including the introductory set.
    const positions=Array.from({length:5},()=>deck);
    const previous=shared.screenThemes || Array(5).fill(shared.theme);
    const first=additions?.length>=5 ? additions.slice(0,5)
      : choose(positions,previous,positions.map(pool=>shuffle(pool.slice())),[]);
    offsets=first.map(name=>deck.indexOf(name));
  }
  const screenThemes=offsets.map(offset=>deck[(row+offset)%deck.length]);
  return reconcile({...shared,round:{deck,offsets,row},screenThemes,nextThemeAt:now+shared.themeMinutes*60000},units,true,shared);
}

function schedule(shared, themes, save, notify, log, units=()=>[]) {
  let timer;
  function tick() {
    const now = new Date(Date.now());
    const date = day(now, zone);
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()+1);
    let delay = midnight - now;
    try {
      const eligible=Object.keys(themes).filter(n=>!shared.themePreferences?.excluded?.includes(n));
      let next;
      if (shared.randomScreens) {
        if (!shared.nextThemeAt || shared.nextThemeAt<=+now ||
            (shared.round?.deck && shared.round.deck.length!==eligible.length) ||
            !shared.screenThemes?.every(name=>eligible.includes(name))) {
          next=advance(shared,themes,+now,units());
        }
        delay=(next || shared).nextThemeAt-now;
      } else if (shared.rotationDate !== date) {
        const choices = eligible.filter(name=>name!==shared.theme);
        const theme = choices[Math.floor(Math.random()*choices.length)] || shared.theme;
        next = {...expireManual(shared), theme, rotationDate:date};
      }
      if (next) {
        save(next);
        Object.assign(shared,next);
        notify();
      }
    } catch (error) {
      log('Не удалось сменить тему', error.message);
      delay = 60000;
    }
    timer = setTimeout(tick,delay);
    timer.unref();
  }
  tick();
  return () => clearTimeout(timer);
}
module.exports = { schedule, today, zone, advance, restore, reconcile, choose };
