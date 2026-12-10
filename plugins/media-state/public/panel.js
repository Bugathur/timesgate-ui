(() => {
  const p=TG.plugin('media-state'),el=name=>p.el('#media-state-'+name);let resources=[];
  const info=value=>{el('status').textContent=window.TGI18n?.t(value)||value;};
  function resourceOptions(){for(const state of ['idle','active','error']){const selected=el(state).value;el(state).replaceChildren(new Option('Выберите из библиотеки…',''),...resources.map(asset=>new Option(asset.name,asset.id)));el(state).value=selected;preview(state);}}
  function preview(state){const asset=resources.find(asset=>asset.id===el(state).value),image=el(state+'-preview');image.hidden=!asset;if(asset){image.src=asset.previewUrl;image.style.cssText='display:block;margin-top:12px;background:#111;border-radius:8px;image-rendering:pixelated;max-width:100%;object-fit:contain';}else image.removeAttribute('src');}
  async function load(){const [settings,native]=await Promise.all([p.api('/config'),TG.plugin('native').api('/config')]);resources=settings.resources;el('source').replaceChildren(new Option('Выберите источник…',''),...Object.keys(native.sources).map(id=>new Option(native.sourceNames?.[id]||id,id)));resourceOptions();for(const key of ['source','idle','active','error','idleValue','errorValue'])el(key).value=settings[key]??'';el('every').value=(settings.every||10000)/1000;for(const state of ['idle','active','error'])preview(state);}
  for(const state of ['idle','active','error'])el(state).onchange=()=>preview(state);
  el('save').onclick=async()=>{try{if(!el('source').value)throw Error('Выберите источник метрики.');if(['idle','active','error'].some(state=>!el(state).value))throw Error('Выберите графику для всех трёх состояний.');const settings=Object.fromEntries(['source','idle','active','error','idleValue','errorValue'].map(key=>[key,el(key).value]));settings.every=Math.max(1000,Number(el('every').value)*1000);await p.api('/config',settings);info('Настройки сохранены. Выберите экраны и включите автоматическое обновление ниже.');}catch(error){info(error.message);}};
  el('library').onclick=()=>window.TGMediaLibrary?.open();
  el('create-source').onclick=()=>{window.TGNavigation?.open('plugin-native');document.querySelector('#native-data-tab')?.click();};
  p.onState(state=>{if(state.error)info('Не удалось получить метрику: '+state.error);else if(state.value)info('Текущее значение: '+state.value);});
  window.addEventListener('tg-media-changed',()=>p.api('/config').then(settings=>{resources=settings.resources;resourceOptions();}).catch(error=>info(error.message)));
  window.addEventListener('tg-sources-changed',()=>TG.plugin('native').api('/config').then(native=>{const selected=el('source').value;el('source').replaceChildren(new Option('Выберите источник…',''),...Object.keys(native.sources).map(id=>new Option(native.sourceNames?.[id]||id,id)));el('source').value=selected;}).catch(error=>info(error.message)));
  load().catch(error=>info(error.message));
})();
