const { randomUUID } = require('node:crypto');
const { isIP } = require('node:net');
const { Worker } = require('node:worker_threads');
const { check } = require('./common');

function address(value) {
  let url;
  try { url = new URL(value.trim().replace(/^webcal:/i,'https:')); } catch {}
  check(url && url.protocol==='https:' && !url.username && !url.password && !url.hash &&
    !url.port && url.hostname.includes('.') && !isIP(url.hostname) && !url.hostname.includes(':') &&
    url.href.length<=8192, 'Укажите ссылку HTTPS или webcal на календарь ICS');
  return url.href;
}

function edit(previous, rows) {
  check(Array.isArray(rows),'Укажите список календарей ICS');
  const used = new Set();
  return rows.map(row=>{
    const old = previous.find(item=>item.id===row?.id);
    check(row && (!row.id || old) && typeof row.name==='string' && row.name.trim() &&
      row.name.length<=100 && typeof row.enabled==='boolean','Проверьте название и настройки календаря');
    const url = address(row.url || old?.url);
    const id = old?.id || randomUUID();
    check(!used.has(url) && !used.has(id),'Этот календарь уже добавлен');
    used.add(id); used.add(url);
    return {id,name:row.name.trim(),enabled:row.enabled,url};
  });
}

// Keep parsing and recurrence expansion off the device queue's event loop.
function load(url, now) {
  return new Promise((resolve,reject)=>{
    const worker = new Worker(require.resolve('./ics-worker'),{
      workerData:{url:address(url),now},resourceLimits:{maxOldGenerationSizeMb:128},stdout:true,stderr:true
    });
    worker.stdout.resume();
    worker.stderr.resume();
    const timer=setTimeout(()=>worker.terminate(),20000);
    worker.once('message',result=>result.events ? resolve(result.events) : reject(Error(result.error)));
    worker.once('error',()=>reject(Error('Ошибка чтения ICS')));
    worker.once('exit',()=>{ clearTimeout(timer); reject(Error('Не удалось обработать ICS')); });
  });
}
module.exports={address,edit,load};
