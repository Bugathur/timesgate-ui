// Scenes: one-click presets that set brightness, ambient lights and what's on the screens.
// Built-in scenes plus your own ("Save current setup"), stored in this browser.
// Relies on globals from index.html (cmd, light, store, lastContent, lastLights) and the feature modules.

const BUILTIN_SCENES = [
  { name: '🎉 Party', brightness: 100,
    lights: { mode: 'show', bpm: 124, showMode: 'random' },
    content: { type: 'effect', fx: 'disco', px: 4, frames: 24, speed: 80 } },
  { name: '😌 Chill', brightness: 45,
    lights: { mode: 'solid', zone: 2, color: '#7a3cff' },
    content: { type: 'effect', fx: 'lava', px: 2, frames: 32, speed: 140 } },
  { name: '🎮 Gaming', brightness: 85,
    lights: { mode: 'rainbow', zone: 2, color: '#00e5ff' },
    content: { type: 'effect', fx: 'stars', px: 2, frames: 24, speed: 70 } },
  { name: '☀️ Weather', brightness: 70,
    lights: { mode: 'solid', zone: 2, color: '#3a8dde' },
    content: { type: 'plugin', id: 'weather' } },
  { name: '🌙 Night', brightness: 8,
    lights: { mode: 'off' },
    content: { type: 'plugin', id: 'weather' } },
];

const loadScenes = () => { try { return JSON.parse(store.get('scenes') || '[]'); } catch { return []; } };
const saveScenes = list => store.set('scenes', JSON.stringify(list));

async function applyLights(l) {
  if (!l) return;
  if (l.color) $('lightColor').value = l.color;
  if (l.mode === 'show') {
    if (l.bpm) $('bpm').value = l.bpm;
    if (l.showMode) $('showMode').value = l.showMode;
    return startShow();
  }
  await stopShow();
  if (l.zone) $('lightZone').value = l.zone;
  if (l.mode === 'off') return light(0, null, 0);
  return light(1, l.mode, l.mode === 'rainbow' ? 1 : 0);
}

async function applyContent(c) {
  if (!c) return;
  if (c.type === 'effect') { setEffect(c); startPreview(); return sendEffect([0, 1, 2, 3, 4]); }
  // Plugin content (scenes saved before plugins say { type: 'weather' }).
  if (c.type === 'plugin' || c.type === 'weather') return TG.plugin(c.id || c.type).show();
  if (c.type === 'banner') { setBannerOpts(c.opts); previewBanner(); return sendBanner(); }
  if (c.type === 'face') return cmd({ Command: 'Channel/Set5LcdWholeClockId', ClockId: c.id });
}

let sceneBusy = false;
async function applyScene(sc) {
  if (sceneBusy) return;
  sceneBusy = true;
  $('sceneStatus').textContent = 'Применяю сцену «'+sc.name+'»…';
  try {
    if (sc.brightness != null) {
      $('bright').value = sc.brightness; $('brightVal').textContent = sc.brightness;
      await cmd({ Command: 'Channel/OnOffScreen', OnOff: 1 }, true);
      await cmd({ Command: 'Channel/SetBrightness', Brightness: sc.brightness }, true);
    }
    await applyLights(sc.lights);
    if(sc.screens)await applyScreenScene(sc.screens);else await applyContent(sc.content);
    $('sceneStatus').textContent = 'Сцена «'+sc.name+'» применена';
  } catch(error) {
    $('sceneStatus').textContent = 'Не удалось применить сцену: '+(window.TGI18n?.t(error.message)||error.message);
  } finally { sceneBusy = false; }
}

async function saveCurrentScene() {
  const state=TG.state,contents=state?.screenContent||[],whole=contents.length===5&&contents.every(c=>c.type==='clock'&&c.command==='Channel/Set5LcdWholeClockId'&&c.clockId===contents[0].clockId);
  const screens=Array.from({length:5},(_,screen)=>{const c=structuredClone(contents[screen]||{});if(c.type==='native'&&c.document||c.assetId||c.type==='plugin'&&c.plugin||c.type==='clock'&&c.clockId&&(c.command!=='Channel/Set5LcdWholeClockId'||whole))return {screen,content:c,automatic:!!state.automatic?.[screen]};return {screen,unsupported:true};});
  const dialog=document.createElement('dialog');dialog.className='content-picker';const title=document.createElement('h2');title.textContent='Сохранить сцену';const label=document.createElement('label');label.textContent='Название сцены';const input=document.createElement('input');input.value='Моя сцена';label.append(input);const list=document.createElement('ul');for(const entry of screens){const item=document.createElement('li');item.textContent='Экран '+(entry.screen+1)+': '+(entry.unsupported?'содержимое не войдёт в сцену':TGScreenActions.describe(entry.content));list.append(item);}const scope=document.createElement('p');scope.className='hint';scope.textContent='Сцена сохраняется в этом браузере.';const save=document.createElement('button'),cancel=document.createElement('button');save.textContent=screens.some(s=>s.unsupported)?'Сохранить доступные назначения':'Сохранить сцену';save.className='primary';cancel.textContent='Отмена';cancel.onclick=()=>dialog.close();save.onclick=()=>{if(!input.value.trim()){input.focus();return;}const scene={name:input.value.trim(),brightness:Number($('bright').value),lights:lastLights,screens};saveScenes([...loadScenes(),scene]);drawScenes();$('sceneStatus').textContent='Сцена сохранена';dialog.close();};dialog.append(title,label,list,scope,save,cancel);document.body.append(dialog);dialog.showModal();dialog.onclose=()=>dialog.remove();
}
async function applyScreenScene(screens){
  const whole=screens.length===5&&screens.every(s=>s.content?.type==='clock'&&s.content.command==='Channel/Set5LcdWholeClockId'&&s.content.clockId===screens[0].content.clockId);
  if(whole)return checkFaceReply(await cmd({Command:'Channel/Set5LcdWholeClockId',ClockId:screens[0].content.clockId}));
  const plugins=new Map();for(const entry of screens){if(entry.unsupported)continue;const c=entry.content,i=entry.screen;if(c.type==='plugin'){const key=c.plugin+':'+entry.automatic;if(!plugins.has(key))plugins.set(key,{plugin:c.plugin,automatic:entry.automatic,screens:[]});plugins.get(key).screens.push(i);}else if(c.type==='native'){const r=await TG.plugin('native').api('/apply',{document:{...c.document,LcdIndex:i},id:c.compositionId,name:c.name});if(r.cancelled)throw Error('Отправка отменена');}else if(c.assetId){const r=await TG.plugin('gallery').api('/show',{id:c.assetId,screens:[i]});if(r.cancelled)throw Error('Отправка отменена');}else if(c.type==='clock')await perScreen(screen=>({Command:'Channel/SetClockSelectId',ClockId:c.clockId,LcdIndex:screen}),checkFaceReply,[i]);}
  for(const entry of plugins.values())if(entry.automatic)await engineCall('options',{assignment:{plugin:entry.plugin,screens:entry.screens,replace:true}});else await engineCall('send',{what:entry.plugin,screens:entry.screens});
}

function drawScenes() {
  const box = $('sceneList');
  box.innerHTML = '';
  const add = (sc, custom, idx) => {
    const wrap = document.createElement('span');
    wrap.className = 'scene';
    const b = document.createElement('button');
    b.textContent = sc.name;
    if (custom) b.translate = false;
    b.title = describeScene(sc);
    b.onclick = () => applyScene(sc);
    wrap.append(b);
    if (custom) {
      const x = document.createElement('button');
      x.className = 'x'; x.textContent = '×'; x.title = 'Delete this scene'; x.setAttribute('aria-label', `Delete ${sc.name}`);
      x.onclick = () => { if (confirm(`Delete "${sc.name}"?`)) { const l = loadScenes(); l.splice(idx, 1); saveScenes(l); drawScenes(); } };
      wrap.append(x);
    }
    box.append(wrap);
  };
  BUILTIN_SCENES.forEach(sc => add(sc, false));
  loadScenes().forEach((sc, i) => add(sc, true, i));
}
function describeScene(sc) {
  if(sc.screens)return sc.screens.map(s=>'Экран '+(s.screen+1)+': '+(s.unsupported?'без изменений':TGScreenActions.describe(s.content))).join('\n');
  const c = sc.content;
  const what = !c ? 'screens unchanged' : c.type === 'effect' ? `effect: ${EFFECTS[c.fx]?.name || c.fx}`
    : c.type === 'banner' ? `banner: "${c.opts.text}"` : c.type === 'face' ? `clock face #${c.id}`
    : c.type === 'plugin' ? c.id : c.type;
  const l = sc.lights;
  const lights = !l ? 'lights unchanged' : l.mode === 'show' ? `light show ${l.bpm} BPM` : `lights ${l.mode}`;
  return `Brightness ${sc.brightness}% · ${lights} · ${what}`;
}

$('sceneSave').onclick = saveCurrentScene;
drawScenes();
