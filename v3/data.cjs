// Adapt dashboard view()/preview() data. Identity is stable when rows reorder.
const {calendarDuration}=require('../dashboard/duration');
const widgets=['uptime','paseo','calendar','host-resources','github-activity'];
function behavior(a) {
  if (!a) return 'offline';
  const [work,ask,rest,error]=a;
  return error?'error':work?(ask?'both':'work'):ask?'ask':rest?'rest':'idle';
}
const state=s=>['up','down','warn'].includes(s)?s:'unknown';
function adapt(widget,data={}) {
  data??={};
  const rows=data.rows||[];
  switch(widget) {
    case 'uptime': return {rows:rows.slice(0,5).map(r=>{
      const history=(r.history||[]).slice(-14).map(state);
      return {id:r.id??r.name,name:r.name,state:state(r.state),samples:history.length,
        history:[...Array(14-history.length).fill('unknown'),...history]};
    })};
    case 'paseo': {
      const hosts=rows.slice(0,3).map(r=>{
        const connected=Array.isArray(r.agents)&&r.agents.length===4&&r.agents.every(n=>Number.isSafeInteger(n)&&n>=0);
        const agents=connected?r.agents:null;
        return {id:r.id??r.name,name:r.name,state:behavior(agents),agents:agents||[0,0,0,0],connected,
          status:connected?'':r.status||'PASEO OFF'};
      });
      return {rows:hosts,off:hosts.every(r=>r.status==='PASEO OFF')};
    }
    case 'calendar': {
      const {clock='',date='',title='',subtitle='',range='',progress=0,count=0,minutes=null,next,warning,urgent,stale,live}=data;
      return {clock,date,title,subtitle:subtitle||'',range,progress,count,minutes,duration:calendarDuration(minutes),
        next:next?[next.time,next.name].filter(Boolean).join(' '):'',state:clock?'clock':live?'end':'start',
        stale:!!stale,urgent:!!urgent,warn:!!warning};
    }
    case 'host-resources': {
      const metrics=(data.metrics||[]).slice(0,5).map(([k,v])=>[k,Number.isFinite(v)?v:null]);
      while(metrics.length<5) metrics.push(['—',null]);
      return {name:data.name||'',status:data.status||'',metrics,fields:metrics.map(([key,value])=>({
        key,value,unit:['TEMP','GTEMP'].includes(key)?'°':'%',present:value!==null,critical:value>=90
      }))};
    }
    case 'github-activity': {
      const {week,stale,entry}=data;
      const available=['created','merged','previousCreated','previousMerged'].every(k=>Number.isSafeInteger(entry?.[k])&&entry[k]>=0);
      const {created=null,merged=null,previousCreated=null,previousMerged=null}=available?entry:{};
      return {week:!!week,stale:!!stale,available,created,merged,previousCreated,previousMerged,
        createdTrend:available?Math.sign(created-previousCreated):null,mergedTrend:available?Math.sign(merged-previousMerged):null};
    }
    default: throw Error('Unsupported widget');
  }
}
function pages(widget,data) {
  return (data?.slides?.length?data.slides:[data]).map(d=>adapt(widget,d));
}
function snapshot(input,page=0) {
  return widgets.map(w=>{const list=pages(w,input[w]);return list[page%list.length]});
}
module.exports={widgets,adapt,pages,snapshot,behavior};
if(require.main===module) {
  if(process.argv[2]==='--stdin') {
    const input=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
    console.log(JSON.stringify(snapshot(input,Number(process.argv[3]||0))));
  } else console.log(JSON.stringify(require('./fixtures.cjs')()));
}
