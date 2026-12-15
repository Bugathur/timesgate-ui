if (id === 'uptime') {
  tx('UPTIME',6,10,9,F,60);
  times(5,i=>{
    const row=sample('rows',i), y=22+i*20, state=sample('rows',i,'state');
    tx(sample('rows',i,'name'),6,y,10,W,52);
    oval(116,y-3,3,3,state==='up'?C:state==='warn'?E:D);
    times(14,j=>rect(6+j*8,y+5,6,3,sample('rows',i,'history',j)==='up'?C:sample('rows',i,'history',j)==='warn'?E:D));
  });
} else if (id === 'paseo') {
  tx('PASEO / WORK',5,9,9,F,80);
  times(3,i=>{
    const y=25+i*32;
    tx(sample('rows',i,'name'),5,y,11,W,55);
    tx('RUN',64,y,7,F,24); tx(sample('rows',i,'agents',0),92,y,13,C,20);
    tx('WAIT',5,y+13,7,F,28); tx(sample('rows',i,'agents',1),35,y+13,13,E,18);
    tx('DONE',64,y+13,7,F,28); tx(sample('rows',i,'agents',2),98,y+13,13,C,18);
    tx('FAIL',5,y+26,7,F,24); tx(sample('rows',i,'agents',3),35,y+26,13,D,18);
  });
} else if (id === 'calendar') {
  tx(sample('clock')?'14:42':'--:--',6,18,23,C,118);
  tx(sample('date')?sample('date'):'NO DATE',7,32,9,F,112);
  tx(sample('title')?sample('title'):'NO CALENDAR',6,55,14,W,116);
  tx(sample('subtitle')?sample('subtitle'):'18 min',6,72,9,E,116);
  rect(6,84,116,7,'#183447'); rect(6,84,sample('progress')?sample('progress'):52,7,C);
  tx(sample('duration')?sample('duration'):'18 min',6,108,11,F,60);
} else if (id === 'host-resources') {
  const ivory='#fff0ce', brass='#ffb643';
  rect(0,0,96,19,C); tx(sample('name'),48,10,14,B,89);
  tx('VU',112,10,13,brass,24);
  times(14,j=>{
    const note=(floor(t*10)*5+round(sample('metrics',0,1)))%14;
    rect(2+j*9,108,8,j===note?16:19,j===note?brass:j===(note+4)%14?C:ivory);
    if(j%7!==2) if(j%7!==6) rect(7+j*9,108,5,12,B);
  });
  if(!sample('metrics',0,0)) {
    tx(sample('status')?sample('status'):'НЕТ ДАННЫХ',64,63,14,brass,120);
  } else times(5,i=>{
    const key=sample('metrics',i,0), v=sample('metrics',i,1), y=29+i*17;
    const ink=v<90?i%2?brass:C:'#ff4848', temp=key==='TEMP'?true:key==='GTEMP';
    tx(key,17,y,10,ivory,31);
    times(12,j=>rect(35+j*5,y-4,4,9,j<round(v*.12)?ink:'#203955'));
    if(v===null) tx('—',111,y,13,ivory,28);
    else {
      tx(v,106,y,14,ink,21);
      tx(temp?'°':'%',122,y,10,ink,10);
    }
  });
} else if (id === 'github-activity') {
  tx('GITHUB / PULSE',5,10,9,F,118);
  times(2,i=>{
    const y=34+i*38, created=sample('entry',i?'previousCreated':'created'), merged=sample('entry',i?'previousMerged':'merged');
    tx(sample('week')?(i?'PREV 7D':'LAST 7D'):(i?'YESTERDAY':'TODAY'),5,y,8,W,70);
    tx('MADE',5,y+14,7,F,28); tx(created===null?'--':created,34,y+14,16,C,24);
    tx('MERGED',66,y+14,7,F,38); tx(merged===null?'--':merged,108,y+14,16,E,18);
    if(created!==null)rect(5,y+26,min(54,created*8+4),3,C);
    if(merged!==null)rect(66,y+26,min(54,merged*8+4),3,E);
  });
} else {
  translate(w/2,0); oval(0,0,r*.7,r*.7,C); dot(0,0,r*.35,B); oval(0,0,r*.12,r*.12,F);
}
