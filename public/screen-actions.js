/* Screen targets belong to the action being performed, never to global navigation. */
(() => {
  let focused = 0, lastUnit;
  const describe = content => content?.name || (content?.type === 'clock' ? 'Циферблат № ' + content.clockId : content?.type === 'plugin' ? document.querySelector('#plugin-' + CSS.escape(content.plugin) + ' h2')?.textContent || content.plugin : ({native:'Оформление',gif:'Анимация',image:'Изображение',unchanged:'Нет назначения'})[content?.type] || 'Нет назначения');
  onEngineState(state => { if (lastUnit && lastUnit !== state.unit) focused = 0; lastUnit = state.unit; });
  let pending = false;
  async function choose({ title = 'Показать на экранах', all = false, screens, image } = {}) {
    if (pending) return null;
    pending = true;
    const opener = document.activeElement, dialog = document.createElement('dialog'); dialog.className = 'screen-action-dialog';
    const heading = document.createElement('h2'); heading.id = 'screen-action-heading'; heading.textContent = title; dialog.setAttribute('aria-labelledby', heading.id);
    const note = document.createElement('p'); note.className = 'hint'; note.textContent = all ? 'Это оформление занимает все пять экранов. Их текущее содержимое будет заменено.' : 'Содержимое изменится только на выбранных экранах.';
    const form = document.createElement('form'); form.method = 'dialog';
    const choices = document.createElement('fieldset'); choices.className = 'action-screen-choices'; const legend = document.createElement('legend'); legend.textContent = 'Где показать'; choices.append(legend);
    const defaults = screens || [focused];
    for (let screen = 0; screen < 5; screen++) {
      const label = document.createElement('label'), input = document.createElement('input'); input.type = 'checkbox'; input.value = screen; input.checked = all || defaults.includes(screen); input.disabled = all;
      const number = document.createElement('strong'); number.textContent = 'Экран ' + (screen + 1);
      const current = document.createElement('small'); current.textContent = describe(TG.state?.screenContent?.[screen]); current.translate = false;
      label.append(input, number, current); choices.append(label);
    }
    const error = document.createElement('p'); error.className = 'action-error'; error.setAttribute('role','alert');
    const buttons = document.createElement('div'); buttons.className = 'row'; const cancel = document.createElement('button'); cancel.type = 'button'; cancel.textContent = 'Отмена'; cancel.onclick = () => dialog.close();
    const apply = document.createElement('button'); apply.type = 'submit'; apply.className = 'primary';
    const selectedScreens = () => [...choices.querySelectorAll('input:checked')].map(input => Number(input.value));
    const update = () => { const selected = selectedScreens(); apply.textContent = selected.length ? 'Показать · ' + selected.map(i => i + 1).join(', ') : 'Выберите экран'; apply.disabled = !selected.length; error.textContent = ''; }; choices.onchange = update; update();
    let result = null;
    form.onsubmit = event => { event.preventDefault(); const selected = selectedScreens(); if (!selected.length) { error.textContent = 'Выберите хотя бы один экран.'; return; } result = selected; dialog.close(); };
    buttons.append(cancel, apply); form.append(choices, error, buttons); dialog.append(heading);
    if (image) { const preview = document.createElement('img'); preview.src = image; preview.alt = ''; preview.className = 'action-preview'; dialog.append(preview); }
    dialog.append(note, form); document.body.append(dialog);
    return new Promise(resolve => { dialog.addEventListener('close', () => { dialog.remove(); pending = false; opener?.focus(); resolve(result); }, {once:true}); dialog.showModal(); });
  }
  window.TGScreenActions = { choose, describe, focus: screen => { if (Number.isInteger(screen) && screen >= 0 && screen < 5) focused = screen; }, get focused() { return focused; } };
})();
