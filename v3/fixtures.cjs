const demo=require('../public/theme-demo');
const {snapshot}=require('./data.cjs');
module.exports=function fixtures() {
  const fixtures={};
  function add(name,mutate=()=>{},mode='active',page=0) {
    const input=demo(mode);
    const {uptime:u,paseo:p,calendar:c,'host-resources':r,'github-activity':g}=input;
    mutate(u.rows,p.rows,c,r.slides[0],g.slides[0],input);
    fixtures[name]=snapshot(input,page);
  }
  add('active');
  add('error',(u,p,c,r,g,d)=>{
    p[0].agents=[4,1,3,2]; p[1].agents=[2,1,0,0]; p[2].agents=[0,1,2,0];
    d.calendar={...demo('idle').calendar,minutes:2,progress:97,urgent:true,warning:true};
    r.metrics=[['CPU',100],['RAM',0],['GPU',null],['GTEMP',95],['DISK',89]];
    g.entry={created:1,merged:16,previousCreated:6,previousMerged:5};
  },'error');
  add('idle',(u,p)=>{p[0].agents=[0,0,6,0]},'idle');
  add('high',(u,p,c,r,g)=>{
    p.forEach(row=>row.agents=[123,456,789,100]);
    r.metrics=[['VRAM',92],['SWAP',78],['TEMP',84],['GTEMP',103],['DISK',90]];
    g.entry={created:126,merged:102,previousCreated:97,previousMerged:104};
  });
  add('empty',(u,p,c,r,g)=>{
    u.length=0; p.length=0; c.title='Встреч нет'; c.subtitle='';
    r.metrics=null;r.status='OFFLINE';g.entry=null;
  });
  add('short',u=>{
    u[0].history=['up'];u[1].history=[];u[1].state='unknown';
    u[2].history=['down','warn','up'];
  });
  add('long',(u,p,c,r)=>{
    u[1].name=p[0].name=r.name=c.title='Межпланетная исследовательская станция';
  });
  add('swap',(u,p)=>{p.reverse();u.reverse()});
  add('offline',(u,p)=>{p[1].agents=null;p[1].status='OFFLINE'});
  add('off',(u,p)=>p.forEach(h=>h.agents=null));
  add('zero',(u,p,c,r,g)=>{
    p.forEach(h=>h.agents=[0,0,0,0]);u.forEach(s=>s.history.fill('up'));
    r.metrics.forEach(m=>m[1]=0);Object.keys(g.entry).forEach(k=>g.entry[k]=0);
  });
  for(const [name,v] of Object.entries({cpu:[100,5,5,40,30],gpu:[5,5,100,40,30]}))
    add(name,(u,p,c,r)=>r.metrics.forEach((m,i)=>m[1]=v[i]));
  for(let i=0;i<5;i++){
    add('metric'+i,(u,p,c,r)=>r.metrics[i][1]=100);
    add('site'+i,u=>{u[i].state='down';u[i].history[13]='down'});
  }
  for(const [name,a] of Object.entries({alarm:[4,1,3,2],both:[2,1,0,0],ask:[0,1,2,0],rest:[0,0,6,0],quiet:[0,0,0,0],triple:[123,456,789,100],lost:null}))
    for(let i=0;i<3;i++)add(name+i,(u,p)=>{p[i].agents=a;if(!a)p[i].status='OFFLINE'});
  for(const [name,minutes] of Object.entries({start:45,end:7,warn:10,urgent:1,m1008:1008,m60:60,m45:45}))
    add(name,(u,p,c)=>Object.assign(c,{minutes,live:name==='end',warning:minutes<=10&&name!=='end',urgent:minutes===1||name==='end',
      progress:name==='end'?83:Math.max(0,100-Math.round(minutes*100/60)),title:name==='m1008'?'Большое совещание научного совета':c.title}),'idle');
  add('stale',(u,p,c,r,g)=>{c.stale=g.stale=true});
  add('week',undefined,'active',1);
  add('third',undefined,'active',2);
  add('created',(u,p,c,r,g)=>g.entry.created+=31);
  add('merged',(u,p,c,r,g)=>g.entry.merged+=31);
  add('equal',(u,p,c,r,g)=>Object.assign(g.entry,{created:6,merged:5}));
  add('noapi',(u,p,c,r,g)=>g.entry=null);
  return fixtures;
};
