const { createCanvas } = require('@napi-rs/canvas');
const { tile, themes } = require('../dashboard/art');
const { writeFileSync }=require('node:fs');
const data={
  uptime:{rows:['Portal','Store','Support','Blog','Jira'].map((name,i)=>{
    const state=['up','up','warn','down','up'][i];
    return {name,history:[...Array(12).fill('up'),i===3?'warn':'up',state],state};
  })},
  paseo:{rows:[{name:'NODE1',agents:[5,2,3,0]},{name:'NODE2',agents:[3,0,0,1]},{name:'NODE3',agents:[0,0,2,0]}]},
  calendar:{title:'Support Sync',minutes:18,range:'14:30 – 15:00',progress:46,next:{time:'16:00',name:'Review'},count:2},
  'host-resources':{name:'NODE2',index:1,length:3,metrics:[['CPU',34],['RAM',65],['GPU',92],['VRAM',53],['DISK',86]]},
  'github-activity':{week:true,entry:{created:35,merged:41,previousCreated:32,previousMerged:33}}
};
const classic=process.argv.includes('--classic');
const layouts=process.argv.includes('--layouts');
const names=classic ? Object.keys(themes).slice(0,5) : Object.keys(layouts ? require('../dashboard/layouts').palettes : require('../dashboard/styles').palettes);
const canvas=createCanvas(1360,322*names.length+14),g=canvas.getContext('2d');
g.imageSmoothingEnabled=false;
g.fillStyle='#10131b';g.fillRect(0,0,canvas.width,canvas.height);
names.forEach((name,j)=>{
  const y=j*322;
  g.fillStyle=themes[name][4];g.fillRect(16,y+18,6,26);
  g.fillStyle='#f0f3ff';g.font='bold 26px "DejaVu Sans"';g.fillText(name,34,y+40);
  Object.keys(data).forEach((id,i)=>g.drawImage(tile(id,data[id],name,0),16+i*268,y+54,256,256));
});
require('node:fs').mkdirSync('screenshots',{recursive:true});
writeFileSync(classic?'screenshots/dashboard-themes.png':layouts?'screenshots/dashboard-layouts.png':'screenshots/dashboard-new-themes.png',canvas.toBuffer('image/png'));
