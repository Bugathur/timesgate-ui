if (id === 'uptime') {
  poly(C,0,124,18,90,36,110,54,78,72,102,92,68,112,92,128,80);
  tx('SITE LOG',6,11,9,F,70);
  times(5,i=>{
    const y=24+i*20, state=sample('rows',i,'state');
    tx(sample('rows',i,'name'),6,y,10,W,54); rect(72,y-8,48,3,'#274965');
    times(14,j=>rect(72+j*3.4,y-8,2,3,sample('rows',i,'history',j)==='down'?D:sample('rows',i,'history',j)==='warn'?E:C));
    dot(123,y-6,3,state==='down'?D:state==='warn'?E:C);
  });
} else if (id === 'paseo') {
  tx('PASEO',5,10,10,F,55); tx('AGENT LEDGER',70,10,8,F,58);
  times(3,i=>{
    const y=28+i*31;
    poly('#274965',5,y-7,123,y-7,118,y+22,10,y+22);
    tx(sample('rows',i,'name'),10,y+3,10,W,45);
    tx(sample('rows',i,'agents',0),66,y+3,14,C,14); tx('RUN',82,y+3,7,F,28);
    tx(sample('rows',i,'agents',1),10,y+16,12,E,14); tx('WAIT',26,y+16,7,F,28);
    tx(sample('rows',i,'agents',2),66,y+16,12,C,14); tx('DONE',82,y+16,7,F,32);
    tx(sample('rows',i,'agents',3),110,y+16,12,D,14);
  });
} else if (id === 'calendar') {
  tx('TIDE TABLE',6,11,9,F,80); tx(sample('clock')?'14:42':'--:--',6,39,26,W,115);
  tx(sample('date')?sample('date'):'NO DATE',7,54,9,E,110); tx(sample('title')?sample('title'):'NO EVENT',6,74,14,C,116);
  tx(sample('subtitle')?sample('subtitle'):'15:00 - 15:30',6,91,9,F,116);
  tx(sample('duration')?sample('duration'):'18 min',6,111,12,W,70);
  path(C,3,6,119,122,119);
} else if (id === 'host-resources') {
  const paper='#fff1d2', navy='#122e52', sea='#23618a', foam='#fffbed';
  rect(0,0,128,128,paper);
  tx(sample('name'),64,8,12,navy,112);
  path(navy,1,6,16,122,16);
  const swell=sin(q)*3, drift=cos(q)*4;
  dot(97,64,10,'#da5639');
  poly(sea,0,74,22,63,48,76,71,70,94,77,128,61,128,91,0,91);
  poly(navy,0,82,15,73,28,58,40,52,54,53,64,59,68,67,56,61,48,65,47,72,57,80,78,84,108,74,128,72,128,91,0,91);
  times(5,j=>{
    const h=j*2;
    path(j%2?sea:'#91c4c6',1,0,83+h,17+h,72+h,30+h,59+h,42,55+h,53-h,57+h);
    path(j%2?foam:sea,1,42,70+h,52,79+h,72,84+h*.6,91,82+h*.6+swell,113,74+h,128,72+h);
  });
  times(12,j=>{
    const x=25+j*4, y=53+(j-5)*(j-5)*.39;
    dot(x,y,2.6+sin(q+j),foam);
    dot(x+drift,y-3+sin(q+j)*2,1.2,sea);
  });
  if(!sample('metrics',0,0)) {
    tx(sample('status')?sample('status'):'НЕТ ДАННЫХ',64,34,14,navy,120);
  } else times(5,i=>{
    const key=sample('metrics',i,0), v=sample('metrics',i,1), top=i<2;
    const x=top?32+i*64:22+(i-2)*42, y=top?40:116;
    const ink=v<90?navy:'#c32222', temp=key==='TEMP'?true:key==='GTEMP';
    tx(key,x,top?24:99,10,sea,39);
    if(v===null) tx('—',x,y,17,navy,30);
    else {
      tx(v,x-(top?7:5),y,top?23:17,ink,top?42:28);
      tx(temp?'°':'%',x+(top?17:12),y,top?14:11,ink,top?15:11);
    }
  });
} else if (id === 'github-activity') {
  tx('GITHUB / SWELL',5,11,9,F,118);
  times(2,i=>{
    const y=34+i*38, a=sample('slides',i,'entry','created')?sample('slides',i,'entry','created'):0, m=sample('slides',i,'entry','merged')?sample('slides',i,'entry','merged'):0;
    tx(i===0?'CURRENT':'PREVIOUS',5,y,8,W,58);
    poly(C,5,y+24,5+a*9,y+24,5+a*9,y+18,5,y+18);
    poly(E,67,y+24,67+m*9,y+24,67+m*9,y+18,67,y+18);
    tx(a,24,y+9,14,C,20); tx(m,86,y+9,14,E,20); tx('CREATED',5,y+34,7,F,45); tx('MERGED',67,y+34,7,F,42);
  });
} else {
  translate(w/2,0); times(3,i=>poly(i===1?E:C,0,0,(i-1)*r*.7,-r*.7,(i-1)*r*.9,r*.3,0,r*.55));
}
