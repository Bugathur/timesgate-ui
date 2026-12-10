(() => {
  const p = TG.plugin('gallery'), el = name => p.el('#gallery-' + name);
  let starts = [1], cursor = 0, next = null, serial = 0, browseSerial = 0;
  const info = text => { el('status').textContent = text; };
  const action = fn => async () => { try { await fn(); } catch (error) { info(error.message); } };
  const button = (text, fn) => { const b = document.createElement('button'); b.textContent = text; b.onclick = action(async () => { b.disabled = true; try { await fn(); } finally { b.disabled = false; } }); return b; };
  const link = (text, url, filename) => { const a = document.createElement('a'); a.textContent = text; a.href = url; a.download = filename || ''; a.style.marginRight = '10px'; return a; };
  function details(asset) { return asset.status === 'decoded' ? `${asset.width}×${asset.height} · ${asset.frames} frame(s) · ${(asset.durationMs / 1000).toFixed(2)}s · format ${asset.format}${asset.layers ? ' · ' + asset.layers + ' layers' : ''}${asset.timingKnown === false ? ' · layer timing not stored in source' : ''}` : `Original retained · format ${asset.format} · ${asset.error}`; }
  function preview(card, asset) {
    card._asset = asset;
    const area = card.querySelector('.gallery-preview'); area.replaceChildren();
    if (asset.status === 'decoded') { const image = document.createElement('img'); image.src = asset.previewUrl; image.alt = asset.name; image.style.cssText = 'width:128px;height:128px;object-fit:contain;image-rendering:pixelated;background:#111'; area.append(image); }
    else area.textContent = 'Decoder does not support this resource';
    card.querySelector('.gallery-description').textContent = details(asset) + (asset.source === 'clock-face-resource' ? ' · rendered clock graphic; text may be baked in' : asset.source === 'clock-preview' ? ' · preview only' : '');
    const downloads = card.querySelector('.gallery-downloads'); downloads.replaceChildren(link('Original binary', asset.originalUrl, asset.id + '.dat'));
    if (asset.status === 'decoded') { downloads.append(link(asset.frames > 1 ? 'GIF animation' : 'GIF', asset.gifUrl, asset.id + '.gif'), link('PNG', asset.pngUrl, asset.id + '.png'), link('WebP', asset.previewUrl, asset.id + '.webp')); if (asset.layersUrl) downloads.append(link('Layer metadata', asset.layersUrl, 'layers.json')); }
  }
  function card(metadata) {
    const c = document.createElement('article'); c.style.cssText = 'border:1px solid #444;border-radius:8px;padding:12px;min-width:0';
    const title = document.createElement('strong'); title.textContent = metadata.FileName || metadata.name || `ClockId ${metadata.ClockId || ''}`;
    const author = document.createElement('p'); author.className = 'hint'; author.textContent = [metadata.UserName || metadata.NickName || metadata.author, metadata.GalleryId ? '#' + metadata.GalleryId : null, metadata.LikeCnt != null ? '♥ ' + metadata.LikeCnt : null].filter(Boolean).join(' · ');
    const image = document.createElement('div'); image.className = 'gallery-preview'; image.style.minHeight = '128px'; image.textContent = 'Loading original preview…';
    const description = document.createElement('p'); description.className = 'gallery-description hint';
    const downloads = document.createElement('div'); downloads.className = 'gallery-downloads';
    const controls = document.createElement('div'); controls.className = 'row';
    const metadataDetails = document.createElement('details'), summary = document.createElement('summary'), raw = document.createElement('pre');
    summary.textContent = 'Resource details and source'; raw.textContent = JSON.stringify(metadata, null, 2); raw.style.cssText = 'max-height:240px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px';
    metadataDetails.append(summary, raw); c.append(title, author, image, description, downloads, controls, metadataDetails); return c;
  }
  function renderMetadata(items) {
    const request = ++serial; el('results').replaceChildren();
    for (const metadata of items) {
      const c = card(metadata); el('results').append(c);
      c.querySelector('.row').append(button('Import to local library', async () => { const asset = await p.api('/import', { metadata }); preview(c, asset); info(asset.status === 'decoded' ? 'Imported: ' + asset.name : 'Original saved; decoding unavailable: ' + asset.error); await library(); }));
      if (metadata.LayerFileId) c.querySelector('.row').append(button('Import original layers', async () => { const asset = await p.api('/import', { metadata: { FileId: metadata.LayerFileId, FileName: (metadata.FileName || 'Artwork') + ' (layers)', GalleryId: metadata.GalleryId, UserName: metadata.UserName, speed: c._asset?.durations?.[0], source: 'divoom-layers' } }); info(details(asset)); await library(); }));
      if (metadata.source === 'clock-preview') { const notice = document.createElement('p'); notice.textContent = 'Preview graphic only — not an editable layout or a clean background'; c.append(notice); }
      if (!metadata.FileId) { c.querySelector('.gallery-preview').textContent = 'This entry does not include a graphical resource'; continue; }
      p.api('/preview?fileId=' + encodeURIComponent(metadata.FileId)).then(asset => { if (serial === request) preview(c, { ...asset, name: metadata.FileName || asset.name }); }).catch(error => { c.querySelector('.gallery-preview').textContent = error.message; });
    }
  }
  async function browse(reset = false) {
    const request = ++browseSerial;
    if (reset) { starts = [1]; cursor = 0; }
    const query = new URLSearchParams({ category: el('category').value, type: el('type').value, size: el('size').value, sort: el('sort').value, search: el('search').value, start: starts[cursor], count: 12 });
    info('Loading Divoom gallery…');
    const result = await p.api('/browse?' + query); if (request !== browseSerial) return; next = result.next;
    el('page').textContent = `Page ${cursor + 1} · ${result.received} results${result.connected ? '' : ' · anonymous'}`;
    el('prev').disabled = cursor === 0; el('next').disabled = !next;
    renderMetadata(result.items); info(result.items.length ? 'Previews are decoded from real Divoom files; animation frames are retained.' : 'No results in this page.');
  }
  async function library() {
    const assets = await p.api('/library'); el('library').replaceChildren();
    for (const asset of assets) {
      const c = card(asset); preview(c, asset); const controls = c.querySelector('.row');
      if (asset.status === 'decoded') {
        controls.append(button('Show on selected screens', async () => { const screens = [...p.el('#gallery-library').parentElement.querySelectorAll('.gallery-target:checked')].map(e => Number(e.value)); await p.api('/show', { id: asset.id, screens }); info('Playback command accepted; the device downloads and loops the GIF itself.'); }));
        controls.append(button('Use as composition background', async () => {
          const native = document.querySelector('#native-json'); if (!native) throw new Error('Enable Native compositions plugin');
          const config = await TG.plugin('native').api('/config'); if (!config.resourceBase) throw new Error('Configure resource base URL');
          const doc = JSON.parse(native.value); doc.BackgroudGif = config.resourceBase.replace(/\/$/, '') + asset.gifUrl; native.value = JSON.stringify(doc, null, 2);
          document.querySelector('#native-sync').click(); window.TGNavigation?.open('plugin-native'); info('Background selected; save or send the composition from its editor.');
        }));
      }
      controls.append(button('Rename', async () => { const name = prompt('Resource name', asset.name); if (name != null) { await p.api('/rename', { id: asset.id, name }); await library(); } }));
      controls.append(button('Delete', async () => { if (confirm('Delete this local resource? Compositions using its URL will need a replacement.')) { await p.api('/delete', { id: asset.id }); await library(); } }));
      el('library').append(c);
    }
  }
  async function account() { const state = await p.api('/account'); el('account').textContent = state.connected ? 'Connected account ' + state.userId : 'Anonymous access'; }
  el('browse').onclick = action(() => browse(true));
  el('search').onkeydown = event => { if (event.key === 'Enter') { event.preventDefault(); el('browse').click(); } };
  el('next').onclick = action(async () => { if (next) { starts[++cursor] = next; await browse(); } });
  el('prev').onclick = action(async () => { if (cursor) { cursor--; await browse(); } });
  el('refresh').onclick = action(library);
  el('login').onclick = action(async () => { await p.api('/login', { email: el('email').value, password: el('password').value }); el('password').value = ''; await account(); info('Account connected. Credentials remain on this server.'); });
  el('logout').onclick = action(async () => { await p.api('/logout', {}); await account(); });
  el('upload').onchange = action(async () => { const file = el('upload').files[0]; if (!file) return; info('Decoding uploaded resource…'); const response = await fetch('/api/gallery/upload?name=' + encodeURIComponent(file.name), { method: 'POST', body: file, headers: { 'X-TG-Unit': typeof unitId === 'undefined' ? '' : unitId || '' } }); const asset = await response.json(); if (!response.ok) throw new Error(asset.error); info(details(asset)); await library(); });
  el('clock-resources').onclick = action(async () => { info('Reading cloud ClockImagePixelId references…'); const items = await p.api('/clock-resources'); renderMetadata(items); info('Assigned clock resources. Decoded graphics are not assumed to be clean backgrounds or editable native layouts.'); });
  el('import-file').onclick = action(async () => { const asset = await p.api('/import', { metadata: { FileId: el('file-id').value, FileName: 'Divoom resource' } }); info(details(asset)); await library(); });
  el('store').onclick = action(async () => { const result = await p.api('/store-categories'); info(JSON.stringify(result)); });
  el('store-list').onclick = action(async () => { const result = await p.api('/store?category=' + encodeURIComponent(el('store-category').value)); renderMetadata((result.ClockList || []).map(item => ({ ...item, FileName: item.ClockName, FileId: item.ImagePixelId || item.ClockImagePixelId || item.PreviewImageId, source: item.ImagePixelId ? 'clock-face-resource' : 'clock-preview' }))); info('Clock store entries returned for the connected account and bound device. Preview images are labelled separately from original artwork.'); });
  p.api('/categories').then(categories => { for (const category of categories) { const option = document.createElement('option'); option.value = category.id; option.textContent = category.name; el('category').append(option); } }).catch(error => info(error.message));
  account().catch(error => info(error.message)); library().catch(error => info(error.message));
})();
