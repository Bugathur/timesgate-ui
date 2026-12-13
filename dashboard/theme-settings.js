const { check, number } = require('./common');
const { themes } = require('./renderer');

const widgets = ['uptime','paseo','calendar','host-resources','github-activity'];

const positions = [0,1,2,3,4];

function preferences(state, unit) {
  const p = state.themePreferences || {};
  return {
    favorites:p.favorites || [], excluded:p.excluded || [], byWidget:p.byWidget || {},
    screens:positions.map(i => p.units?.[unit]?.[i] || {}),
    revision:p.revision || 0
  };
}

function allowed(p, widget, screen) {
  const blocked = new Set([...p.excluded, ...(p.byWidget[widget] || []), ...(screen.excluded || [])]);
  return Object.keys(themes).filter(name => !blocked.has(name));
}

function edit(state, units, unit, body) {
  const names = Object.keys(themes);
  const p = preferences(state, unit);
  check(body?.revision === p.revision, 'Настройки уже изменены. Обновите каталог.', 409);
  const target = units.find(u => u.id === unit);
  const { action, theme } = body;
  const valid = name => typeof name === 'string' && Object.hasOwn(themes,name);
  const toggle = (list=[], on) => on ? [...new Set([...list,theme])] : list.filter(n=>n!==theme);
  const next = structuredClone(state);
  const prefs = next.themePreferences = {version:1, ...next.themePreferences, revision:p.revision+1};
  if (action === 'enableAll') prefs.excluded = [];
  else if (action === 'onlyFavorites') {
    check(p.favorites.some(valid),'Сначала добавьте темы в избранное');
    prefs.excluded = names.filter(n=>!p.favorites.includes(n));
  } else if (action === 'disable' || action === 'favoriteMany') {
    check(Array.isArray(body.names) && body.names.length && body.names.every(valid),'Выберите темы');
    const key=action==='disable'?'excluded':'favorites';
    prefs[key]=[...new Set([...p[key],...body.names])];
  } else if (action === 'resetRules') {
    prefs.byWidget = {};
    for (const screen of prefs.units?.[unit] || []) delete screen.excluded;
  } else {
    check(valid(theme),'Неизвестная тема');
    if (action === 'favorite') prefs.favorites = toggle(p.favorites,!p.favorites.includes(theme));
    else if (action === 'exclude') prefs.excluded = toggle(p.excluded,!p.excluded.includes(theme));
    else {
      const screens = structuredClone(p.screens);
      if (action === 'rules') {
        check(Array.isArray(body.widgets) && body.widgets.every(id=>widgets.includes(id)) &&
          Array.isArray(body.screens) && body.screens.every(i=>positions.includes(i)), 'Проверьте исключения');
        prefs.byWidget = Object.fromEntries(widgets.map(id=>[id,toggle(p.byWidget[id],body.widgets.includes(id))]));
        screens.forEach((s,i)=>{ s.excluded=toggle(s.excluded,body.screens.includes(i)); });
      } else {
        check(target && ['apply','pin','clear'].includes(action),'Выберите устройство и действие');
        const affected = body.screen === 'all' ? positions.filter(i=>widgets.includes(target.assignments[i]))
          : [number(body.screen,0,4)];
        check(affected.length && affected.every(i=>widgets.includes(target.assignments[i])), 'Экран не поддерживает темы');
        for (const i of affected) {
          const s=screens[i];
          delete s.pinned;
          delete s.manual;
          if (action === 'pin') s.pinned=theme;
          if (action === 'apply') s.manual=theme;
        }
      }
      if (target) (prefs.units ??= {})[unit]=screens;
    }
  }
  check(names.some(n=>!prefs.excluded?.includes(n)), 'Оставьте хотя бы одну тему');
  for (const u of units) {
    const rules=preferences(next,u.id);
    u.assignments.forEach((id,i)=>{
      const s=rules.screens[i];
      if (widgets.includes(id) && !s.pinned)
        check(allowed(rules,id,s).length, 'Нет доступных тем для экрана '+(i+1)+' · '+u.name);
    });
  }
  return next;
}
module.exports = { widgets, preferences, allowed, edit };
