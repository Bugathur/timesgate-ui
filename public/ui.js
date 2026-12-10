/* A short path from each screen to its content. No device requests on navigation. */
(() => {
  const heading = document.querySelector('#gate').closest('section');
  const actions = document.createElement('div'); actions.className='screen-actions';
  for(const [label,target]of [['Создать оформление','plugin-native'],['Выбрать графику','plugin-gallery'],['Выбрать циферблат','view-clock-faces-6']]) {
    const button=document.createElement('button');button.textContent=label;
    if(target==='plugin-native')button.className='primary';
    button.onclick=()=>{const id=label==='Выбрать циферблат'?document.querySelector('#faces')?.closest('section').id:target;window.TGNavigation?.open(id);};actions.append(button);
  }
  heading.append(actions);
  // Technical commands remain available in diagnostics, apart from everyday controls.
  const raw=document.querySelector('#raw').closest('section');raw.querySelector('h2').textContent='Диагностика';
  const description=document.createElement('p');description.className='ui-help';description.textContent='Для настройки панелей используйте редактор оформлений и библиотеку. Здесь доступны журнал и прямые команды для диагностики.';raw.querySelector('h2').after(description);
  function associateLabels(root){for(const label of root.querySelectorAll('label:not([for])')){if(label.querySelector('input,select,textarea'))continue;const control=label.nextElementSibling;if(control?.matches('input[id],select[id],textarea[id]'))label.htmlFor=control.id;}}
  associateLabels(document);
  new MutationObserver(records=>{for(const r of records)for(const node of r.addedNodes)if(node.nodeType===1)associateLabels(node);}).observe(document.querySelector('#pluginPanels'),{subtree:true,childList:true});
  // Browse on opening a section or changing category; there is no separate "load" step.
  const faces=document.querySelector('#faces').closest('section');let loaded=false;
  const load=()=>{if(!faces.classList.contains('navigation-hidden')&&!loaded){loaded=true;document.querySelector('#loadFaces').click();}};
  new MutationObserver(load).observe(faces,{attributes:true,attributeFilter:['class']});load();
  const source=document.querySelector('#faceSource'),change=source.onchange;source.onchange=event=>{change?.(event);document.querySelector('#loadFaces').click();};
  document.querySelector('#loadFaces').textContent='Обновить';
  const id=document.querySelector('#clockId');const row=id.closest('.row'),details=document.createElement('details');details.className='ui-details';details.innerHTML='<summary>Установить по известному ID</summary>';row.before(details);details.append(row);
  // Older dedicated panels are kept for panorama and legacy firmware workflows.
  const picture=document.querySelector('#imgFile').closest('section');picture.querySelector('h2').textContent='Панорамное изображение';
  const gif=document.querySelector('#gifFile').closest('section');gif.dataset.navigationGroup='Настройки';gif.querySelector('h2').textContent='GIF по ссылке';
  const legacyText=document.querySelector('#text').closest('section');legacyText.dataset.navigationGroup='Настройки';legacyText.querySelector('h2').textContent='Текст (совместимость)';
  const help=document.createElement('p');help.className='ui-help';help.textContent='Для Times Gate 2 удобнее добавлять текст в редакторе оформлений: с предпросмотром, шрифтами и фоном.';legacyText.querySelector('h2').after(help);
  window.dispatchEvent(new Event('tg-navigation-updated'));
})();
