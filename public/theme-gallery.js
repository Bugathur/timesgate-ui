(() => {
  const root=document.getElementById('themes');
  const get=id=>document.getElementById('th-'+id);
  const catalog=get('catalog'), dialog=get('detail'), selected=new Set();
  const labels={uptime:'Сайты',paseo:'Paseo',calendar:'Часы','host-resources':'Ресурсы','github-activity':'GitHub'};
  const full={...labels,uptime:'Мониторинг сайтов',calendar:'Календарь / часы','host-resources':'Ресурсы серверов'};
  const storage='tg-theme-catalog';
  const view={mode:0,size:0,widget:0,source:1,sort:'default',paused:matchMedia('(prefers-reduced-motion: reduce)').matches};
  try { Object.assign(view,JSON.parse(localStorage.getItem(storage))); } catch {}
  const persist=()=>{ try { localStorage.setItem(storage,JSON.stringify(view)); } catch {} };
  let events, packageRevision, fontLoad;
  async function loadHybrid(packages,signal){
    const hybrids=packages.filter(p=>p.digest);
    fontLoad ||= Promise.all(TGRenderer.fonts.map(async ({family,src,weight,range})=>{
      const face=new FontFace(family,'url(data:font/woff2;base64,'+src+')',{weight,unicodeRange:range});
      document.fonts.add(await face.load());
    })).catch(e=>{fontLoad=null;throw e;});
    await fontLoad;
    if(signal.aborted)return;
    const pending=new Map(hybrids.map(p=>[p.name,p]));
    TGRenderer.ensureAtlas=(name,wake)=>{
      const p=pending.get(name);
      if(!p)return true;
      if(!p.loading)p.loading=fetch('/api/themes/frames/'+p.digest,{signal}).then(async result=>{
        if(!result.ok)throw Error('Ошибка загрузки кадров '+p.name);
        const atlas=new Uint8Array(await result.arrayBuffer());
        if(signal.aborted)return;
        TGRenderer.attachAtlas({...p,atlas});
        pending.delete(name);wake();
      }).catch(e=>{if(!signal.aborted)message(e.message)});
      return false;
    };
  }
  let widgets, colors, prefs, player, visible=false, pending=false, loadId=0;
  let state=TG.state || {}, controller, refresh, renderer, current, focusId, filtered=[], activeKey;
  const widget=()=>widgets[view.widget];
  const mode=()=>!!view.mode;
  const screens=()=>prefs.screens.map((_,i)=>state.assignments?.[i]);
  const used=name=>screens().flatMap((id,i)=>widgets.includes(id) && state.screenThemes?.[i]===name?[i+1]:[]);
  const favorite=name=>prefs.favorites.includes(name);
  const enabled=name=>!prefs.excluded.includes(name);
  const animated=(name,id)=>!!TGRenderer.timing(id,name).period;
  const supported=name=>mode()?widgets.some(id=>animated(name,id)):animated(name,widget());
  let noticeTimer;
  function message(text) {
    clearTimeout(noticeTimer);
    const node=dialog.open?get('notice'):get('status');
    node.textContent=text;
    if (text.startsWith('Настройки сохранены')) noticeTimer=setTimeout(()=>{node.textContent='';},3500);
  }
  function el(tag,cls='',text='') {
    const node=document.createElement(tag);
    node.className=cls;
    node.textContent=text;
    return node;
  }
  function button(text,title,fn,cls='') {
    const b=el('button',cls,text);
    b.title=title;
    b.setAttribute('aria-label',title);
    b.onclick=fn;
    return b;
  }
  function pressed(b,on) { b.setAttribute('aria-pressed',String(!!on)); }
  function group(key,callback) {
    [...get(key).children].forEach((b,i)=>{
      pressed(b,i===view[key]);
      b.onclick=()=>{
        view[key]=i;
        persist();
        group(key,callback);
        callback();
      };
    });
  }
  async function api(path='',body,signal) {
    const headers={'Content-Type':'application/json'};
    if (state.unit) headers['X-TG-Unit']=state.unit;
    const method=body ? path==='/apply'?'POST':'PATCH' : 'GET';
    const response=await fetch('/api/themes'+path,{method,headers,body:JSON.stringify(body),signal});
    const result=await response.json();
    if (!response.ok) throw Object.assign(Error(result.error),{status:response.status});
    return result;
  }
  async function save(action,fields={},notice='Настройки сохранены') {
    if (pending || !prefs) return;
    pending=true;
    const epoch=loadId;
    try {
      const result=await api(['apply','clear','pin'].includes(action)?'/apply':'/settings',
        {action,revision:prefs.revision,...fields});
      if (epoch!==loadId) return;
      prefs=result;
      if (action==='disable' || action==='favoriteMany') selected.clear();
      draw();
      if (dialog.open) detail(current,focusId);
      message(notice);
    } catch (e) {
      if (epoch!==loadId) return;
      if (e.status===409) {
        let latest;
        try { latest=await api('/settings'); }
        catch (error) { message(error.message); return; }
        if (epoch!==loadId) return;
        prefs=latest;
        draw();
        if (dialog.open) detail(current,focusId);
      }
      message(e.message);
    } finally { pending=false; }
  }

  function data() {
    if (!prefs) return;
    controller?.abort();
    clearTimeout(refresh);
    if (!visible || !player || document.hidden) return;
    const {signal}=controller=new AbortController();
    if (view.source) {
      const auto=get('scenario').value==='auto';
      let index=0;
      function demo() {
        const scenario=auto?['active','idle','error'][index++%3]:get('scenario').value;
        player.setData(themeDemo(scenario),scenario);
        if (auto && !view.paused) refresh=setTimeout(demo,8000);
      }
      demo();
    } else {
      player.setData({});
      async function sample() {
        try {
          const value=await api('/data',undefined,signal);
          if (!signal.aborted) player.setData(value);
        } catch(e) { if (!signal.aborted) message(e.message); }
        if (!signal.aborted && !view.paused) refresh=setTimeout(sample,10000);
      }
      sample();
    }
  }
  function preview(name,id,large=false) {
    const b=button('',name+' · '+full[id],()=>detail(name,id),'th-preview');
    const canvas=el('canvas');
    canvas.width=0;
    canvas.height=128;
    Object.assign(canvas.dataset,{theme:name,id});
    b.append(canvas);
    if (large) b.classList.add('th-large');
    if (prefs.byWidget[id]?.includes(name)) b.append(el('small','th-skip','Без ротации'));
    return b;
  }
  function active() {
    const bar=get('active');
    bar.replaceChildren();
    screens().forEach((id,i)=>{
      const name=state.screenThemes?.[i];
      const shown=widgets.includes(id) && Object.hasOwn(colors,name);
      const b=button('', 'Экран '+(i+1)+' · '+(full[id] || 'Другой контент'),
        ()=>detail(name,id),'th-screen');
      b.disabled=!shown;
      b.append(el('small','',(i+1)+' · '+(labels[id] || 'Экран')),el('strong','',shown?name:widgets.includes(id)?'Нет подтверждения':'—'));
      if (shown) b.style.setProperty('--swatch',colors[name]);
      bar.append(b);
    });
  }
  function meta(name) {
    const box=el('div','th-meta');
    const top=el('div','th-line');
    const star=button(favorite(name)?'★':'☆',favorite(name)?'Убрать из избранного':'В избранное',
      ()=>save('favorite',{theme:name}),'th-star');
    pressed(star,favorite(name));
    const swatch=el('span','th-swatch');
    swatch.title='Подсветка '+colors[name];
    swatch.style.backgroundColor=colors[name];
    if (!get('bulk').hidden) {
      const check=el('input');
      check.type='checkbox';
      check.checked=selected.has(name);
      check.setAttribute('aria-label','Выбрать '+name);
      check.onchange=()=>{
        if (check.checked) selected.add(name); else selected.delete(name);
        bulk();
      };
      top.append(check);
    }
    const title=button(name,'Открыть '+name,()=>detail(name,widget()),'th-name');
    top.append(swatch,title);
    const line=el('div','th-line');
    const anim=el('span','th-motion',supported(name)?'▶':'');
    anim.title=supported(name)?'Поддерживает анимацию':'Статичная тема';
    const toggle=button(enabled(name)?'↻':'⊘',enabled(name)?'Исключить из ротации':'Вернуть в ротацию',
      ()=>save('exclude',{theme:name}),'th-rotate');
    pressed(toggle,enabled(name));
    line.append(star,toggle,anim);
    const numbers=used(name);
    if (numbers.length) {
      const badge=el('small','th-used',numbers.join('·'));
      badge.title='Экраны '+numbers.join(', ');
      line.append(badge);
    }
    if (prefs.screens.some(s=>s.pinned===name)) {
      const pin=el('span','th-pin','⚑');
      pin.title='Закреплена';
      line.append(pin);
    }
    line.append(button('⋯','Управление темой '+name,()=>detail(name,widget()),'th-more'));
    box.append(top,line);
    return box;
  }
  function bulk() {
    get('bulk').querySelector('span').textContent='Выбрано '+selected.size;
    for (const key of ['disable','favoriteMany']) get('bulk').querySelector('[data-bulk='+key+']').disabled=!selected.size;
    get('bulk').querySelector('[data-bulk=onlyFavorites]').disabled=!prefs.favorites.length;
  }
  function draw() {
    if (!visible || !prefs || !player) return;
    active();
    bulk();
    const search=get('search').value.trim().toLowerCase();
    const filter=get('filter').value;
    const on=b=>get(b).getAttribute('aria-pressed')==='true';
    filtered=Object.keys(colors).filter(n=>n.toLowerCase().includes(search) &&
      (!on('animated') || supported(n)) && (!on('favorites') || favorite(n)) &&
      (filter==='all' || (filter==='used'?used(n).length:enabled(n)===(filter==='on'))));
    if (view.sort!=='default') filtered.sort((a,b)=>a.localeCompare(b)*(view.sort==='asc'?1:-1));
    get('count').textContent=filtered.length+' из '+Object.keys(colors).length;
    get('widget').hidden=mode();
    get('scenario').hidden=!view.source;
    root.style.setProperty('--tile',[128,160,256][view.size]+'px');
    catalog.className=mode()?'th-table':'th-grid';
    const list=document.createDocumentFragment();
    if (mode()) {
      const head=el('div','th-row th-head');
      for (const text of ['Тема',...widgets.map(id=>labels[id])]) head.append(el('strong','',text));
      list.append(head);
    }
    for (const name of filtered) {
      const card=el('div',mode()?'th-row':'th-card');
      card.style.setProperty('--swatch',colors[name]);
      if (mode()) card.append(meta(name),...widgets.map(id=>preview(name,id)));
      else card.append(preview(name,widget()),meta(name));
      list.append(card);
    }
    if (!filtered.length) list.append(el('p','','Нет подходящих тем'));
    catalog.replaceChildren(list);
    if (!dialog.open) player.observe(catalog);
  }

  function detail(name,id) {
    current=name;
    focusId=id;
    dialog.replaceChildren();
    const top=el('div','th-bar');
    const title=el('strong','',name);
    title.id='th-title';
    const time=TGRenderer.timing(id,name).period;
    const color=el('span','',colors[name]);
    color.style.color=colors[name];
    top.append(title,color,el('small','',time?time/1000+' с':'Статичная'),
      button(view.paused?'▶':'Ⅱ','Пауза или продолжение',()=>{pause();detail(name,id);}),
      button('×','Закрыть',()=>dialog.close()));
    const main=el('div','th-stage');
    const step=dir=>detail(filtered[(filtered.indexOf(name)+dir+filtered.length)%filtered.length]||name,id);
    main.append(button('‹','Предыдущая тема',()=>step(-1)),preview(name,id,true),
      button('›','Следующая тема',()=>step(1)));
    const strip=el('div','th-strip');
    for (const key of widgets) {
      const b=preview(name,key);
      b.append(el('small','',labels[key]));
      pressed(b,key===id);
      strip.append(b);
    }
    const actions=el('div','th-bar');
    const target=el('select');
    target.setAttribute('aria-label','Куда применить');
    screens().forEach((key,i)=>{
      const option=new Option((i+1)+' · '+(labels[key] || 'Без поддержки тем')+(prefs.screens[i].pinned?' ⚑':''),i);
      option.disabled=!widgets.includes(key);
      target.add(option);
    });
    const first=screens().indexOf(id);
    target.selectedIndex=first>=0?first:screens().findIndex(key=>widgets.includes(key));
    target.add(new Option('Все совместимые экраны','all'));
    const possible=screens().some(key=>widgets.includes(key));
    target.disabled=!possible;
    actions.append(target);
    for (const [action,text] of [['apply','Применить'],['pin','Закрепить'],['clear','Вернуть авто']]) {
      const b=button(text,text,()=>{
        const screen=target.value==='all'?'all':Number(target.value);
        save(action,{theme:name,screen},'Настройки сохранены. Обновление по расписанию устройства.');
      });
      b.disabled=!possible;
      actions.append(b);
    }
    const note=el('small','',possible?'«Применить» снимает закрепление и задаёт тему до следующей смены. «Вернуть авто» снимает ручной выбор.':'Сначала назначьте панель мониторинга в разделе «Экраны».');
    const tools=el('div','th-bar');
    tools.append(button(favorite(name)?'★ В избранном':'☆ В избранное','Избранное',()=>save('favorite',{theme:name})),
      button(enabled(name)?'Исключить из ротации':'Вернуть в ротацию','Общая ротация',()=>save('exclude',{theme:name})));
    const rules=el('details');
    rules.append(el('summary','','Настроить исключения для этой темы'));
    const blocked=(items,title)=>{
      const field=el('fieldset');
      field.append(el('legend','',title));
      const inputs=items.map(([label,excluded])=>{
        const row=el('label','',label);
        const box=el('input');
        box.type='checkbox';
        box.checked=excluded;
        row.prepend(box);
        field.append(row);
        return box;
      });
      rules.append(field);
      return inputs;
    };
    const byId=blocked(widgets.map(key=>[labels[key],prefs.byWidget[key]?.includes(name)]),'Исключить для виджетов');
    const byScreen=state.unit && blocked(prefs.screens.map((s,i)=>['Экран '+(i+1),s.excluded?.includes(name)]),'Исключить для экранов');
    rules.append(button('Сохранить исключения','Сохранить исключения',()=>save('rules',{theme:name,
      widgets:widgets.filter((key,i)=>byId[i].checked),screens:prefs.screens.flatMap((s,i)=>byScreen?.[i].checked?[i]:[])})));
    const notice=el('div');
    notice.id='th-notice';
    notice.setAttribute('role','status');
    dialog.append(top,main,strip,actions,note,tools,rules,notice);
    if (!dialog.open) dialog.showModal();
    dialog.onkeydown=e=>{
      if (e.target.matches('select,input')) return;
      if (e.key==='ArrowRight') step(1);
      if (e.key==='ArrowLeft') step(-1);
    };
    player.observe(dialog);
  }
  dialog.onclose=()=>{ if (visible) player.observe(catalog); };
  function pause() {
    view.paused=!view.paused;
    persist();
    updatePause();
    if (view.paused) clearTimeout(refresh); else data();
  }
  function updatePause() {
    player.pause(view.paused);
    get('pause').textContent=view.paused?'▶ Продолжить':'Ⅱ Пауза';
  }
  function init() {
    player=themePreviews(TGRenderer);
    get('widget').replaceChildren(...widgets.map(id=>el('button','',full[id])));
    for (const key of ['mode','widget','size','source']) group(key,()=>{
      draw();
      if (key!=='size') data();
    });
    get('pause').onclick=pause;
    get('scenario').onchange=data;
    get('search').oninput=draw;
    get('filter').onchange=draw;
    get('sort').value=view.sort;
    get('sort').onchange=()=>{view.sort=get('sort').value;persist();draw();};
    for (const key of ['animated','favorites','select']) {
      const b=get(key);
      b.onclick=()=>{
        pressed(b,b.getAttribute('aria-pressed')!=='true');
        if (key==='select') { get('bulk').hidden=!get('bulk').hidden; selected.clear(); }
        draw();
      };
    }
    get('bulk').onclick=e=>{
      const action=e.target.dataset.bulk;
      if (!action || !prefs) return;
      if (action==='all' || action==='clear') {
        if (action==='all') filtered.forEach(n=>selected.add(n)); else selected.clear();
        draw();
      } else {
        const affected=new Set([...Object.values(prefs.byWidget).flat(),...prefs.screens.flatMap(s=>s.excluded || [])]);
        const count=action==='resetRules' ? affected.size :
          action==='onlyFavorites' ? Object.keys(colors).filter(n=>favorite(n)!==enabled(n)).length :
          action==='enableAll' ? prefs.excluded.length : selected.size;
        if (confirm(e.target.textContent+'? Тем в операции — '+count)) save(action,{names:[...selected]});
      }
    };
  }
  async function open() {
    events?.close();
    const epoch=++loadId;
    prefs=null;
    clearTimeout(noticeTimer);
    get('active').replaceChildren();
    if (dialog.open) dialog.close();
    player?.run(false);
    clearTimeout(refresh);
    controller?.abort();
    visible=!root.classList.contains('navigation-hidden');
    catalog.replaceChildren();
    if (!visible) return;
    get('status').textContent='Загрузка…';
    const {signal}=controller=new AbortController();
    try {
      renderer ||= import('/theme-renderer.js');
      const [registry,settings]=await Promise.all([api('',undefined,signal),api('/settings',undefined,signal),renderer]);
      if (epoch!==loadId) return;
      ({widgets,colors}=registry);
      if (registry.packages) {
        await loadHybrid(registry.packages,signal);
        if(epoch!==loadId)return;
        TGRenderer.syncPackages(registry.packages);
        selected.clear();
        packageRevision=registry.revision;
        events=new EventSource('/api/themes/events');
        events.onmessage=event=>{
          if(epoch!==loadId || packageRevision===event.data) return;
          const reopen=dialog.open && current;
          open().then(()=>{ if(reopen && prefs && Object.hasOwn(colors,reopen)) detail(reopen,focusId); });
        };
      }
      prefs=settings;
      if (!player) init();
      get('status').textContent='';
      player.run(true);
      updatePause();
      data();
      draw();
    } catch(e) { if (epoch===loadId) { renderer=null; message(e.message); } }
  }
  onEngineState(next=>{
    const changed=next.unit!==state.unit;
    state=next;
    if (!visible) return;
    if (changed) return open();
    if (!prefs || pending) return;
    const revision=Object.values(state.plugins||{}).find(p=>p.rotation)?.rotation?.revision;
    if (revision>prefs.revision) return open();
    const key=JSON.stringify([state.assignments,state.screenThemes]);
    if (key!==activeKey) { activeKey=key; draw(); }
  });
  document.addEventListener('visibilitychange',()=>{ if (visible && prefs) data(); });
  window.addEventListener('tg-navigation-change',e=>{ if (e.detail.id==='themes' || visible) open(); });
  open();
})();
