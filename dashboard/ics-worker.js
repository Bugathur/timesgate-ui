const { parentPort, workerData } = require('node:worker_threads');
const https = require('node:https');
const dns = require('node:dns');
const ipaddr = require('ipaddr.js');
const ical = require('node-ical');
const { day } = require('./common');

// Validate actual socket destinations. Never follow a redirect with a private feed URL.
function lookup(host, options, done) {
  dns.lookup(host,{all:true},(error,records)=>{
    if (error) return done(error);
    const remote=records.filter(r=>ipaddr.process(r.address).range()==='unicast');
    if (!remote.length) return done(Error('No public address'));
    if (options.all) return done(null,remote);
    done(null,remote[0].address,remote[0].family);
  });
}
function download(url) {
  return new Promise((resolve,reject)=>{
    const req=https.get(url,{lookup,agent:false,signal:AbortSignal.timeout(15000),
      headers:{Accept:'text/calendar, */*;q=0.1'}},res=>{
      if (res.statusCode!==200) {
        res.destroy();
        return reject(Error('HTTP '+res.statusCode));
      }
      const chunks=[];
      let bytes=0;
      res.on('data',chunk=>{
        bytes+=chunk.length;
        if(bytes>16*1024*1024) res.destroy(Error('Too large'));
        else chunks.push(chunk);
      });
      res.on('error',reject);
      res.on('end',()=>resolve(Buffer.concat(chunks).toString('utf8')));
    });
    req.on('error',reject);
  });
}

function parse(text,now) {
  if (!/^BEGIN:VCALENDAR\s*$/im.test(text.trim()) || !/^END:VCALENDAR\s*$/im.test(text)) throw Error('Invalid calendar');
  const calendar=ical.sync.parseICS(text.trim());
  const range={from:new Date(now),to:new Date(now+8*86400000),expandOngoing:true};
  const items=[];
  for(const event of Object.values(calendar)) {
    if(event.type!=='VEVENT' || !event.start || event.status==='CANCELLED') continue;
    for(const entry of ical.expandRecurringEvent(event,range)) {
      if(entry.event.status==='CANCELLED') continue;
      const stamp=date=>entry.isFullDay ? {date:day(date.getTime(),event.start.tz)} : {dateTime:date.toISOString()};
      const summary=entry.summary?.val ?? entry.summary;
      items.push({iCalUID:event.uid,summary:typeof summary==='string'?summary:'',
        start:stamp(entry.start),end:stamp(entry.end),
        originalStartTime:entry.event.recurrenceid ? stamp(entry.event.recurrenceid) : undefined});
    }
  }
  return items;
}
if (parentPort && require.main===module) {
  download(workerData.url).then(text=>parse(text,workerData.now))
    .then(events=>parentPort.postMessage({events}))
    .catch(e=>parentPort.postMessage({error:/^HTTP \d{3}$/.test(e.message)?e.message:'Проверьте ссылку и формат ICS'}));
}
module.exports={parse,lookup};
