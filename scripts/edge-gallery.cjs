const { createCanvas } = require('@napi-rs/canvas');
const { tile, themes } = require('../dashboard/art');
const colors = require('../dashboard/edge').edgeColors(themes);
const canvas = createCanvas(1050, 1100), g = canvas.getContext('2d');
g.fillStyle='#0a0c12';
g.fillRect(0,0,canvas.width,canvas.height);
g.textAlign='center';
const clock={clock:'20:45',date:'сб, 12 дек.',title:'Встреч нет'};
Object.entries(colors).forEach(([name,color],i)=>{
  const x=105+210*(i%5), y=22+220*Math.floor(i/5);
  g.save();
  g.fillStyle=g.shadowColor=color;
  g.shadowBlur=15;
  for(const side of [-1,1]){
    g.beginPath();
    g.roundRect(x+side*75-3,y+8,6,112,3);
    g.fill();
  }
  g.restore();
  g.drawImage(tile('calendar',clock,name,0),x-64,y);
  g.fillStyle='#f0f3ff';
  g.font='bold 17px "DejaVu Sans"';
  g.fillText(name,x,y+155,196);
  g.font='14px "DejaVu Sans Mono"';
  g.fillStyle='#aab4ca';
  g.fillText(color.toUpperCase(),x,y+177);
});
require('node:fs').mkdirSync('screenshots',{recursive:true});
require('node:fs').writeFileSync('screenshots/dashboard-edges.png',canvas.toBuffer('image/png'));
