// Display data only. Keep the same shape as each dashboard's view().
function themeDemo(mode) {
  const error=mode==='error', idle=mode==='idle';
  const agents=error ? [[0,0,1,2],[0,0,0,1],[0,0,0,0]]
    : idle ? [[0,1,2,0],[0,0,0,0],[0,1,0,0]] : [[4,0,1,0],[2,0,3,0],[1,0,1,0]];
  const hosts=['Atlas','Delta','Orion'];
  const resources=hosts.map((name,index)=>{
    const load=error ? 96 : idle ? 8 : 68-index*13;
    return {name,index,length:3,metrics:[['CPU',load],['RAM',load-3],['GPU',load+2],['TEMP',load/2+33|0],['DISK',error?98:62]]};
  });
  const github=[false,true].map(week=>{
    const n=week?5:1;
    return {week,stale:error,entry:{created:idle?0:8*n,merged:idle?0:4*n,previousCreated:6*n,previousMerged:5*n}};
  });
  return {
    uptime:{rows:['Portal','Cloud','API','Docs','Store'].map((name,i)=>{
      const state=error && i===2?'down':error && i===1?'warn':'up';
      return {name,state,history:Array.from({length:14},(_,j)=>j>10?state:!idle && (i*3+j)%11===0?'warn':'up')};
    })},
    paseo:{rows:hosts.map((name,i)=>({name,agents:agents[i]}))},
    calendar:idle ? {title:'Планирование',minutes:18,range:'15:00 – 15:30',progress:70,count:1,
      next:{time:'17:00',name:'Обзор'}} : {clock:'14:42',date:'ср, 16 дек.',title:error?'Нет данных':'Команда',subtitle:error?'КАЛЕНДАРЬ':'15:00 – 15:30',stale:error},
    'host-resources':{slides:resources,seconds:15},
    'github-activity':{slides:github,seconds:20}
  };
}
if (typeof module !== 'undefined') module.exports=themeDemo;
