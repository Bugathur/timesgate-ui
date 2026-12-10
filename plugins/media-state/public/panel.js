(() => {
  const p = TG.plugin('media-state'), el = name => p.el('#media-state-' + name);
  async function load() {
    const settings = await p.api('/config');
    for (const state of ['idle','active','error']) {
      el(state).replaceChildren(new Option('Choose imported resource', ''));
      for (const asset of settings.resources) el(state).append(new Option(`${asset.name} (${asset.frames} frames)`, asset.id));
      el(state).value = settings[state] || '';
    }
    for (const key of ['source','idleValue','errorValue','every']) el(key).value = settings[key] ?? '';
  }
  el('refresh').onclick = () => load().catch(e => { el('status').textContent = e.message; });
  el('save').onclick = async () => { try { const settings = Object.fromEntries(['source','idle','active','error','idleValue','errorValue','every'].map(key => [key, el(key).value])); await p.api('/config', settings); el('status').textContent = 'Saved'; } catch (e) { el('status').textContent = e.message; } };
  p.onState(state => { el('status').textContent = state.error || `Value: ${state.value || 'not fetched'}; resource: ${state.selected || 'not selected'}`; });
  load().catch(e => { el('status').textContent = e.message; });
})();
