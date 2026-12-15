// These five cards use the same server-rendered pixels as the physical display.
window.setupDashboardPlugin = function setupDashboardPlugin(id) {
  const p = TG.plugin(id), root = p.el('.dashboard-panel');
  let original, ready = false, subscriptions;
  function add(parent,tag,attributes,text) {
    const node = document.createElement(tag);
    if (attributes) Object.assign(node,attributes);
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  }
  const visual = add(root,'div',{className:'dash-visual'});
  const preview = add(visual,'img',{alt:'Предпросмотр экрана',width:128,height:128});
  preview.style.height='auto';
  const subtitle = add(visual,'span',{className:'hint'},'128 × 128');
  const edge = add(visual,'div',{className:'hint dash-edge'});
  const controls = add(root,'div',{className:'dash-controls'});
  const status = add(controls,'div',{role:'status',className:'hint dash-status'});
  const form = add(controls,'div');
  const fields = parent => add(parent,'div',{className:'dash-fields'});
  function details(parent,title,open=false) {
    const section = add(parent,'details',{open});
    add(section,'summary',null,title);
    return section;
  }
  const values = new Map();
  function field(row,key,label,type,value,placeholder) {
    const wrap = add(row,'label',null,label);
    let node;
    if (Array.isArray(type)) {
      node = add(wrap,'select');
      for (const choice of type) {
        const [v,t] = Array.isArray(choice) ? choice : [choice,choice];
        add(node,'option',{value:v},t);
      }
    } else {
      node = add(wrap,'input',{type,autocomplete:type === 'password'?'new-password':'off',placeholder:placeholder || ''});
    }
    if (type === 'checkbox') { wrap.className = 'dash-check'; node.checked = !!value; wrap.prepend(node); }
    else node.value = value ?? '';
    values.set(key,node);
    return node;
  }
  function value(key) {
    const node = values.get(key);
    if (node.type === 'checkbox') return node.checked;
    if (node.type === 'number') return Number(node.value);
    return node.value.trim();
  }
  const hint = (parent,text) => add(parent,'p',{className:'hint'},text);
  function button(parent,title,action,primary=false) {
    const btn = add(parent,'button',{type:'button',className:primary?'primary':''},title);
    btn.onclick = async () => {
      btn.disabled=true;
      try { await action(); } catch(e) { status.textContent=e.message; }
      finally { btn.disabled=false; }
    };
  }
  let previewRequest=0;
  async function picture() {
    if (!ready) return;
    const slot=TG.state?.assignments?.indexOf(id) ?? -1;
    const displayed=TG.state?.screenThemes?.[slot];
    const selection=()=>slot>=0 && (original.randomScreens || TG.state?.plugins?.[id]?.rotation?.overrides?.[slot])
      ? displayed || original.screenThemes?.[slot] : value('theme') || value('globalTheme');
    const theme = selection();
    const seq=++previewRequest;
    try {
      const {key,globalTheme,dailyTheme,themeEdge,randomScreens,screenThemes,edgeColor}=await p.api('preview-key?theme='+encodeURIComponent(theme));
      if (seq!==previewRequest) return;
      for (const [fieldKey,current] of Object.entries({globalTheme,dailyTheme,themeEdge})) {
        if (current===undefined || value(fieldKey)!==original[fieldKey]) continue;
        values.get(fieldKey)[fieldKey==='globalTheme'?'value':'checked']=current;
        original[fieldKey]=current;
      }
      Object.assign(original,{randomScreens,screenThemes});
      for (const k of ['globalTheme','theme','dailyTheme']) values.get(k).disabled=randomScreens;
      if (theme!==selection()) return picture();
      if (preview.dataset.key!==key) {
        preview.dataset.key=key;
        preview.src='/api/'+id+'/preview.gif?v='+key+'&theme='+encodeURIComponent(theme);
      }
      subtitle.textContent=theme;
      const color = value('themeEdge') && (randomScreens ? edgeColor : original.edgeColors[value('globalTheme')]);
      edge.textContent = color ? 'Края · '+color.toUpperCase() : 'Края · вручную';
      edge.style.borderColor = color || 'transparent';
      preview.style.boxShadow = color ? '0 0 14px '+color+'80' : '';
    } catch (e) { status.textContent=e.message; }
  }
  p.preview = async () => { picture(); return null; };
  const hostFields = ['token','url','gpu','metrics'];
  function payload() {
    const body = {};
    for (const key of values.keys()) {
      if (key.includes('.')) continue;
      const v = value(key);
      if (['globalTheme','dailyTheme','themeEdge'].includes(key) && v===original[key]) continue;
      if (key === 'redirectUri' && !v) continue;
      if (v !== '' || !['token','clientSecret'].includes(key)) body[key] = v;
    }
    if (original.hosts) {
      body.hosts = original.hosts.map(h => {
        const item = {id:h.id};
        for (const key of hostFields) {
          const field = h.id+'.'+key;
          if (!values.has(field)) continue;
          let v = value(field);
          if (key === 'metrics') v = v.toUpperCase().split(/[\s,]+/).filter(Boolean);
          if (key === 'token' ? v : JSON.stringify(h[key]) !== JSON.stringify(v)) item[key] = v;
        }
        return item;
      });
    }
    if (subscriptions) {
      const rows = [...subscriptions.children].map(node=>({
        id:node.dataset.id || undefined, name:node.querySelector('[type=text]').value.trim(),
        url:node.querySelector('[type=password]').value.trim(), enabled:node.querySelector('[type=checkbox]').checked
      }));
      if (rows.some(r=>!r.name || (!r.id && !r.url))) throw Error('Заполните название и ссылку ICS или уберите пустую строку');
      if (rows.length!==original.ics.length || rows.some((r,i)=>{
        const old=original.ics[i];
        return r.url || r.id!==old.id || r.name!==old.name || r.enabled!==old.enabled;
      })) body.ics=rows;
    }
    if (original.calendars?.length)
      body.selected = original.calendars.filter((c,i) => value('cal.'+i)).map(c => c.id);
    return body;
  }
  async function save() {
    if (!ready) throw Error('Дождитесь загрузки настроек');
    const config = await p.api('config',payload());
    draw(config);
    if (!config.error) status.textContent='Сохранено';
  }
  p.prepare = save;
  function draw(s) {
    ready=false;
    original = s;
    form.replaceChildren(); values.clear();
    status.textContent=s.error || (s.updatedAt?'Последнее обновление · '+new Date(s.updatedAt).toLocaleString('ru-RU'):'');
    const row = fields(form);
    field(row,'globalTheme','Общая тема',s.themes,s.globalTheme).onchange=picture;
    field(row,'theme','Тема виджета',[['','Наследовать'],...s.themes],s.theme).onchange=picture;
    field(row,'dailyTheme','Случайная общая тема в 00:00 ('+s.rotationZone+')','checkbox',s.dailyTheme);
    field(row,'themeEdge','Подсветка краёв по темам','checkbox',s.themeEdge).onchange=picture;
    field(row,'animate','Анимация','checkbox',s.animate);
    if (id==='uptime') {
      const strip = add(form,'div',{className:'dash-history'});
      const update = async () => {
        const history = await p.api('history');
        strip.replaceChildren();
        for (const [site,items] of Object.entries(history)) {
          const last = items.at(-1);
          add(strip,'span',null,site+' · '+(last?last.code+' / '+last.ms+' мс':'—'));
          const c = add(strip,'canvas',{width:1440,height:14,title:'История за 24 часа'});
          const g = c.getContext('2d');
          g.fillStyle='#8494aa33'; g.fillRect(0,0,1440,14);
          for (const item of items) {
            g.fillStyle=({up:'#25bd89',warn:'#fcbd34',down:'#f35766'})[item.state];
            g.fillRect(1439-Math.floor((Date.now()-item.at)/60000),0,Math.ceil(s.interval/60),14);
          }
        }
      };
      update().catch(e=>{status.textContent=e.message;});
      button(form,'Обновить историю за сутки',update);
      const opts = fields(details(form,'Пороги мониторинга'));
      for (const [k,t] of Object.entries({interval:'Проверка каждые, с',timeout:'Таймаут, с',slowMs:'Медленно от, мс',stale:'Устаревание, с'})) field(opts,k,t,'number',s[k]);
    }
    if (s.hosts) {
      if(id==='paseo') hint(form,'Голубой — работает. Жёлтый — требуется ответ. Зелёный — результат ещё не прочитан. Красный — ошибка.');
      else field(fields(form),'rotation','Смена хоста, с','number',s.rotation);
      for(const h of s.hosts) {
        const box=details(form,h.id.toUpperCase()+' · '+(h.url && h.hasToken?'подключение настроено':'нет настроек'));
        const r=fields(box);
        field(r,h.id+'.url','Адрес collector','url',h.url,'http://host:47810');
        field(r,h.id+'.token','Ключ API','password','',h.hasToken?'Сохранён':'Bearer token');
        if(id==='host-resources') {
          const more=fields(box);
          field(more,h.id+'.gpu','Индекс GPU','number',h.gpu);
          field(more,h.id+'.metrics','Четыре метрики','text',h.metrics.join(', '),'Автоматически');
          hint(box,'Пятая колонка DISK показывает процент занятого места на диске. Первые четыре через запятую · '+s.metrics.join(', '));
        }
      }
      hint(form,'Адреса и ключи общие для ресурсов и Paseo. При смене адреса укажите ключ заново.');
    }
    if(id==='calendar') {
      const feeds=details(form,'Календари ICS',true);
      hint(feeds,'Все включённые календари образуют одно расписание. Обновление каждые 3 минуты.');
      subscriptions=add(feeds,'div',{className:'dash-subscriptions'});
      function subscription(item={enabled:true}) {
        const card=add(subscriptions,'div',{className:'dash-subscription'});
        if(item.id) card.dataset.id=item.id;
        const row=fields(card);
        const toggle=add(row,'label',{className:'dash-check'},'Включён');
        toggle.prepend(Object.assign(document.createElement('input'),{type:'checkbox',checked:item.enabled}));
        const name=add(add(row,'label',null,'Название'),'input',{type:'text',value:item.name||'',maxLength:100,placeholder:'Название календаря'});
        button(row,'Убрать',()=>card.remove());
        const link=add(card,'label',null,item.id?'Заменить закрытую ссылку':'Закрытая ссылка ICS');
        add(link,'input',{type:'password',autocomplete:'new-password',spellcheck:false,
          placeholder:item.id?'Сохранена. Оставьте пустым, чтобы не менять':'https://…/basic.ics'});
        if(item.enabled && item.id) hint(card,item.error || (item.updatedAt?'Обновлено '+new Date(item.updatedAt).toLocaleString('ru-RU'):'Загрузка…'));
        if(!item.id) name.focus();
      }
      s.ics.forEach(subscription);
      button(feeds,'Добавить календарь',()=>subscription());
      hint(feeds,'В Google Календаре откройте настройки календаря → Интеграция календаря → Закрытый адрес в формате iCal. После добавления нажмите «Сохранить».');
      const options=details(form,'Дополнительно · Google OAuth');
      const row=fields(options);
      field(row,'clientId','OAuth Client ID','text',s.clientId);
      field(row,'clientSecret','Client Secret','password','',s.hasSecret?'Сохранён':'');
      const origin=location.protocol==='https:' ? location.origin : 'http://localhost:47802';
      field(fields(options),'redirectUri','Адрес возврата Google','text',s.redirectUri || origin+'/api/calendar/callback');
      hint(options,'Для входа с другого компьютера укажите в Google Cloud и здесь один и тот же адрес localhost. Тип клиента — «Веб-приложение».');
      if (!s.connected) button(options,'Подключить Google',async()=>{
        await save();
        const {url}=await p.api('connect',{});
        const redirect = new URL(original.redirectUri);
        if (!['localhost','127.0.0.1'].includes(redirect.hostname) || redirect.origin===location.origin) {
          location.assign(url);
          return;
        }
        // save() rebuilt the form. Never include a callback URL in settings or preview requests.
        const panel = details(form,'Вход с другого компьютера',true);
        form.querySelector('.dash-subscriptions').closest('details').after(panel);
        add(panel,'a',{href:url,target:'_blank',rel:'noopener noreferrer'},'1. Войти в Google в новой вкладке');
        hint(panel,'2. Разрешите чтение календарей. Если localhost не откроется, это ожидаемо. Скопируйте весь адрес из адресной строки после возврата на localhost и вставьте ниже в течение 10 минут. Никому его не отправляйте.');
        const label=add(panel,'label',null,'3. Адрес после входа');
        const input=add(label,'input',{type:'password',autocomplete:'off',placeholder:redirect.href+'?…',spellcheck:false});
        const message=add(panel,'div',{role:'status',className:'hint'});
        const confirm=add(panel,'button',{type:'button',className:'primary'},'Завершить подключение');
        confirm.onclick=async()=>{
          confirm.disabled=true;
          const callback=input.value.trim();
          input.value='';
          try {
            await p.api('complete',{callback});
            draw(await p.api('config'));
          } catch(e) {message.textContent=e.message;confirm.disabled=false;}
        };
        panel.scrollIntoView({block:'nearest'});
      });
      else {
        button(options,'Отключить аккаунт',async()=>{
          await p.api('disconnect',{}); draw(await p.api('config'));
        });
        const list=fields(details(form,'Календари',true));
        s.calendars.forEach((c,i)=>field(list,'cal.'+i,c.name,'checkbox',s.selected?.includes(c.id)));
        button(form,'Обновить список календарей',async()=>draw(await p.api('refresh',{})));
      }
      const opts=fields(form);
      field(opts,'warn','Предупреждение, мин','number',s.warn);
      field(opts,'critical','Срочно, мин','number',s.critical);
      field(opts,'allDay','На весь день','checkbox',s.allDay);
    }
    if(id==='github-activity') {
      if(s.external) hint(form,'Загружается локальная сводка. Для изменения фильтров подключите GitHub напрямую.');
      const opts=fields(form);
      field(opts,'token','GitHub token','password','',s.hasToken?'Сохранён':'');
      field(opts,'rotation','Смена периода, с','number',s.rotation);
      if (s.hasToken) field(opts,'removeToken','Удалить токен','checkbox',false);
      const section=details(form,'Репозитории и сравнение',!!s.hasToken);
      const groups=fields(section);
      const group=field(groups,'scope','Где считать',[['all','Все доступные'],['owner','Владельцы'],['repo','Репозитории']],s.scope);
      const owners=field(groups,'owners','Пользователи и организации','text',s.owners,'login, org');
      const repos=field(groups,'repos','Репозитории','text',s.repos,'owner/name');
      const by=field(groups,'by','Авторы',[['me','Я'],['all','Все авторы'],['users','По списку']],s.by);
      const authors=field(groups,'authors','Логины','text',s.authors,'user1, user2');
      field(groups,'merge','Кто влил PR',[['author','Любой · PR выбранных авторов'],['merger','Выбранные пользователи'],['all','Все PR']],s.merge);
      field(groups,'full','Сравнивать со всем вчерашним днём','checkbox',s.full);
      group.onchange=by.onchange=()=>{
        owners.parentElement.hidden=group.value!=='owner'; repos.parentElement.hidden=group.value!=='repo'; authors.parentElement.hidden=by.value!=='users';
      };
      group.onchange();
    }
    if(s.zone) field(fields(form),'zone','Часовой пояс','text',s.zone);
    const actions=add(form,'div',{className:'dash-actions'});
    button(actions,'Сохранить',save,true);
    button(actions,'Обновить данные',async()=>{
      await save();
      status.textContent='Обновление…';
      draw(await p.api('refresh',{}));
    });
    ready=true;
    if (root.getClientRects().length && !document.hidden) picture();
  }
  p.api('config').then(draw).catch(e=>{status.textContent=e.message;});
  window.addEventListener('tg-navigation-change',event=>{
    if (event.detail.id==='plugin-'+id && root.isConnected) picture();
  });
  setInterval(()=>{ if(root.isConnected && root.getClientRects().length && !document.hidden) picture(); },10000);
};
