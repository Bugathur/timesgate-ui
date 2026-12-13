// RGB density seeds: names, numbers, secondary information. No final ink.
function cirrusField(mask=document.createElement('canvas')){
 mask.width=mask.height=512;
 const g=mask.getContext('2d');g.scale(4,4);
 let previous,widget,objects;
 return (id,d)=>{
  if(d===previous&&id===widget)return {mask,objects};
  widget=id;
  previous=d;objects=new Float32Array(44);
  g.fillStyle='black';g.fillRect(0,0,128,128);
  function seed(text,x,y,size,width,channel,align='center'){
   g.fillStyle=['red','#00ff00','blue'][channel];g.textAlign=align;
   g.font=`700 ${size}px "exo-2","exo-2Cyr","DejaVu Sans",sans-serif`;
   const m=g.measureText('H0');
   g.fillText(text,x,y+m.actualBoundingBoxAscent/2,width);
  }
  if(id==='uptime'){
   objects[20]=2;
   const state=s=>({up:1,warn:2,down:3})[s]||0;
   if(!d.rows?.length)seed('НЕТ САЙТОВ',64,42,15,118,2);
   d.rows?.slice(0,5).forEach(({name,state:now,history},i)=>{
    const y=10+i*17;
    seed(name,3,y,13,39,0,'left');
    const offset=24+i*4;
    objects[offset]=state(now);
    for(let j=0;j<14;j++)objects[offset+1+Math.floor(j/7)]+=state(history?.at(j-14))*4**(j%7);
    objects[offset+3]=y;
   });
   return {mask,objects};
  }
  if(id==='paseo'){
   objects[20]=3;
   if(!d.rows?.length)seed('PASEO OFF',64,42,15,118,2);
   d.rows?.slice(0,3).forEach(({name,agents,status},i)=>{
    const y=15+i*29;
    seed(name,3,y,14,37,0,'left');
    if(!agents){seed(status||'PASEO OFF',84,y,12,78,2);return}
    agents.forEach((v,j)=>seed(v,52+j*21,y,17,19,1));
    objects.set([y,agents[0],agents[1],agents[3]],24+i*4);
   });
   return {mask,objects};
  }
  if(id==='calendar'){
   objects[20]=4;
   if(!d.clock){
    if(d.minutes==null){seed('НЕТ ДАННЫХ',64,42,14,118,2);return {mask,objects}}
    seed(d.live?'ДО КОНЦА':'ДО СТАРТА',64,7,11,114,2);
    seed(d.duration,64,28,26,116,0);
    seed(d.title,64,50,14,118,1);
    seed(d.range,64,65,12,115,2);
    seed(d.next?.time||'—',19,82,11,35,2);
    seed(d.next?.name||'',73,82,11,66,2);
    seed(d.count??'',117,82,11,17,2);
    objects[22]=Math.max(0,Math.min(1,d.progress/100||0));
    return {mask,objects};
   }
   seed(d.date,64,9,13,114,2);
   seed(d.clock,64,38,41,115,0);
   seed(d.title,64,66,15,118,1);
   seed(d.subtitle,64,82,12,112,2);
   return {mask,objects};
  }
  const git=id==='github-activity',e=d.entry;
  objects[20]=git?1:0;objects[21]=d.stale?1:0;
  seed(git?(d.week?'НЕДЕЛЯ':'СЕГОДНЯ')+(d.stale?' · !':''):d.name||'—',64,7,12,116,2);
  if(git?!e:!d.metrics?.length){seed(d.message||d.status||'НЕТ ДАННЫХ',64,44,14,119,2);return {mask,objects}}
  const rows=git?[['СОЗДАНО',e.created,e.previousCreated],['ВЛИТО',e.merged,e.previousMerged]]:d.metrics.slice(0,5);
  rows.forEach(([key,v,prev],i)=>{
   const y=git?27+37*i:21+i*15;
   const delta=v==null||prev==null?null:v-prev;
   const length=v==null?0:git?v/(v+(d.week?25:5)):Math.min(1,Math.max(0,v/100));
   const origin=git?i?21:5:4+(i%2)*7;
   const span=git?i?43:58:32;
   const start=origin+span-3;
   const end=start+length*(git?21:40);
   objects.set([y,length,v==null?-2:git?Math.sign(delta||0):v>=90?-1:0,start],4*i);
   seed(key,origin,y,git?16:14,span,0,'left');
   seed(v==null?'—':String(v)+(git?'':key.endsWith('TEMP')?'°':'%'),end+6,y,git?25:15,Math.min(42,119-end),1,'left');
   if(git)seed(delta==null?'—':delta===0?'=':delta>0?'+'+delta:String(delta),origin+span*.5,y+14,12,45,2);
  });
  return {mask,objects};
 };
}
if(typeof module!=='undefined')module.exports={cirrusField};
