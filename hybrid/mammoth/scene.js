const {sin,cos,PI,min,max,round}=Math;
const dark='#160f20',rock='#302034',rust='#863239',gold='#e89c50',bone='#fff3c6',red='#ff5948',yellow='#ffdc49',blue='#71deff',green='#64ffae',grey='#9994a2';
const signal=s=>({up:green,warn:yellow,down:red}[s]||grey);
module.exports.paint=function(g,id,d,t){
 const q=t*2*PI,w=(1-cos(q))/2;
 function rect(c,x,y,a,b){g.fillStyle=c;g.fillRect(x,y,a,b)}
 function disc(c,x,y,r){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*PI);g.fill()}
 function path(c,a,...p){g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);if(a){g.strokeStyle=c;g.lineWidth=a;g.stroke()}else{g.fillStyle=c;g.fill()}}
 const poly=(c,...p)=>path(c,0,...p);
 function txt(v,x,y,h,c=bone,b=122){
  if(v==null)return;
  g.save();g.font=`bold ${h}px "DejaVu Sans",sans-serif`;g.textAlign='center';g.textBaseline='middle';
  let s=String(v);if(s.length>Math.ceil(b*2.7/h))s=s.slice(0,Math.ceil(b*2.7/h)-1)+'…';
  g.translate(x,y+.5);g.scale(min(1,b/max(1,g.measureText(s).width)),1);
  g.lineJoin='round';g.lineWidth=h>20?4:2.4;g.strokeStyle=dark;g.strokeText(s,0,0);g.fillStyle=c;g.fillText(s,0,0);g.restore();
 }
 function sky(y,x,r,alarm=false){
  const grad=g.createLinearGradient(0,y-r*2,0,y);['#38102d',alarm?'#e50c37':'#bb193e','#ff5730','#ffc05b'].forEach((c,i)=>grad.addColorStop(i/3,c));g.globalAlpha=.6;rect(grad,0,0,128,128);g.globalAlpha=1;
  disc('#ff9944',x,y-r*.83,r+2);disc('#ffeb99',x,y-r*.83,r);
  for(let i=0;i<32;i++){
   let a=i*71%171-24+4*sin(q+i),b=y-(i*17%43)*r/18;
   poly(i%2?'#ffcd7b55':'#87144166',a-21,b+3,a,b-1,a+7,b,a+26,b-2,a+3,b+1);
  }
  for(let k=0;k<2;k++)for(let i=0;i<12;i++){
   let a=i*13-6,b=y-4-(1+sin(i*35+k*4))*(k?5:10);
   poly(k?'#632039':'#a32a39',a-22,y+3,a-6,b+5,a-5,b+6,a,b,a+12,y+3);
   poly(k?rust:'#ff8254',a,b,a-3,b+8,a-3,b+5,a-10,b+10);
  }
  poly(dark,0,y-3,18,y,31,y-3,56,y+1,89,y-2,112,y,128,y-6,128,128,0,128);
 }
 function flame(x,y,h,c){
  disc(c+'55',x,y-h*.4,h*.75);
  for(let i=0;i<4;i++){
   let a=x+(i-1.5)*h*.19,b=h*(.68+.26*sin(q*3+i*5));
   poly(i===3?bone:c,x,y+1,a-2,y-b*.46,a+3*sin(q*2+i),y-b,a+2,y-b*.33);
  }
 }
 // Feet stay planted as the shoulder turns and the mantle catches up.
 function guard(x,y,s,mode,seed=0){
  g.save();g.translate(x,y);g.scale(s,s);
  let a=q+seed,u=(1-cos(a))/2,work=mode===blue,call=mode===red||mode===yellow;
  let bend=work?6*u:mode===green?4:0,dx=bend*.6,dy=-22+bend;
  let trail=-9+5*sin(a),trim=[rust,'#534063','#913329','#4d354c'][seed%4];
  poly(dark,-4,-16,3,-17,9,0,4,0,0,-10,-6,0,-11,0);
  poly(trim,dx,dy-1,-11,dy+1,-22,trail-4,-28,trail,-18,trail-1,-23,trail+3,-11,-5,-5,-6);
  poly(dark,dx,dy,-9,dy+6,-21,trail+2,-13,trail+1,-17,-3,-5,-4,1,-10);
  path(gold,.8,dx,dy-1,-10,dy+1,-22,trail-4);
  g.translate(dx,dy);
  poly(dark,-8,3,-5,-2,1,-3,6,0,3,8,6,13,-8,12,-4,7);
  path(gold,1,-4,7,3,7,4,5);disc(gold,-4,0,2);disc(rust,-4,0,1);
  disc(dark,0,-5,4);poly(dark,-4,-5,-7,-12,-2,-8,3,-7,5,-4,3,-4,2,0,-2,-1);
  path(gold,1,-4,-6,2,-7,4,-5,1,-5,1,-2);
  let hx=call?10+4*u:work?9:7,hy=call?2-6*u:work?6-12*(1-u)**3:6;
  path(dark,4,3,1,7,call?0:4,hx,hy);path(gold,1,5,0,7,2,hx,hy-1);
  if(call){path(dark,2,hx,hy,hx,hy-6);flame(hx,hy-5,10,mode);txt(mode===red?'!':'?',hx,hy-9,11,bone,8)}
  if(work){path(dark,2,hx-2,hy+3,hx+3,hy-4);path(blue,4,hx,hy-6,hx+6,hy-2);if(u>.65)for(let i=0;i<6;i++)path(blue,1,12,4,12+8*cos(i),4-18*(u-.65)*(i%3+1))}
  g.restore();
 }
 function mammoth(x,y,s,lift,stride){
  g.save();g.translate(x,y);g.scale(s,Math.abs(s));
  for(let i=0;i<4;i++){
   let a=[-16,5,-11,10][i],b=a+stride*sin(q*2+i*3.4),h=min(0,stride*cos(q*2+i*3.4));
   poly(i<2?rock:dark,a-4,-16,a+5,-15,b+3,h-3,b+5,h,b-4,h);
  }
  poly(dark,-26,-9,-22,-26,-15,-33,-3,-38,7,-38,16,-32,19,-18,12,-9,10,-13,7,-8,4,-12,1,-9,-3,-11,-6,-8,-10,-12,-21,-16);
  path(gold,1,-22,-26,-14,-33,-3,-38,7,-38,15,-32);
  for(let i=0;i<10;i++){let a=-19+i*3,b=-35+Math.abs(a)*.56;poly(i%2?rock:'#592538',a,b,a+5,b-3,a-3,b+7,a,b+1,a-3,b+3)}
  g.translate(13,-26);g.rotate(-lift);
  disc(dark,1,0,11);poly(dark,-7,-4,-5,-12,0,-10,3,-13,11,-6,13,4,17,14,20,13,22,9,23,15,18,19,13,18,6,7,-4,10);
  poly('#692937',-8,-5,0,-8,-3,6,-6,10,-6,6,-10,7);disc(gold,6,0,1.3);
  g.fillStyle=bone;g.beginPath();g.moveTo(6,4);g.bezierCurveTo(13,10,25,11,30,-6);g.bezierCurveTo(29,12,15,16,5,8);g.fill();
  path(gold,1,6,8,12,11,18,11);g.restore();
 }
 function notice(s){txt(s||'НЕТ ДАННЫХ',64,63,16)}
 if(id==='calendar'){
  const c=d.stale||d.urgent?red:d.warning?yellow:bone;
  sky(88,79,25,c===red);mammoth(76+5*sin(q),88,.94,.13+w*(c===bone?.32:.87),3);
  guard(29,88,1.22,c===bone?null:c);txt(d.clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА',64,7,12);
  txt(d.clock||d.duration||'—',64,31,d.clock?36:30,c,116);
  if(!d.clock){let x=5+118*min(1,max(0,(d.progress||0)/100));rect(rock,5,86,118,3);rect(gold,5,86,x-5,3);disc(bone,x,87,2.5)}
  txt(d.title,64,d.clock?100:97,15,d.stale?red:bone);txt(d.clock?d.subtitle:d.range,64,d.clock?117:110,13,gold);
  if(!d.clock){txt(d.next?.time||'—',19,122,11,bone,35);txt(d.next?.name,71,122,11,bone,66);txt(d.count,116,122,11,yellow,19)}
 }else if(id==='uptime'){
  const rows=d.rows?.slice(0,5)||[],bad=rows.some(r=>r.state==='down'),warn=rows.some(r=>r.state==='warn');
  sky(40,52,19,bad);mammoth(39+6*sin(q),40,.82,.1+w*(bad?.91:.32),3);guard(98,40,1,bad?red:warn?yellow:null);
  if(!rows.length)return notice('НЕТ САЙТОВ');
  rows.forEach(({name,state,history},i)=>{
   let y=50+17*i,c=signal(state),a=(history||[]).slice(-14);
   rect(rock,2,y+7,124,1);poly(c,6,y-6,10,y,6,y+6,2,y);if(state==='down'||state==='warn')flame(6,y+2,7+4*w,c);
   txt(name,32,y,12,bone,40);
   for(let j=0;j<14;j++){let x=54+j*5.2,k=j+a.length-14,h=signal(a[k]);poly(k<0?rock:h,x,y-4,x+4,y-6,x+4,y+4,x,y+6);path(dark,.8,x,y-2,x+3,y+1)}
  });
 }else if(id==='paseo'){
  let rows=d.rows?.slice(0,3)||[];sky(106,38,47);if(!rows.length)return notice('PASEO OFF');
  rows.forEach(({name,agents,status},i)=>{
   let y=64+(i-(rows.length-1)/2)*42,seed=[...String(name)].reduce((a,c)=>(a*31+c.charCodeAt(0))%997,0);
   let [r,b,f,e]=agents||[],c=!agents?grey:e?red:r?blue:b?yellow:f?green:gold;
   disc(c===grey?grey:'#ffcf69',21,y,20);poly(dark,0,y+16,29,y+14,51,y+21,0,y+21);
   if(agents){guard(20,y+17,.9,c,seed);if(r&&b&&!e)txt('?',6,y-10,16,yellow);if(f&&c===green)txt('Z',32,y-9,11,green)}
   else path(dark,4,10,y-10,31,y+10,21,y,31,y-10,10,y+10);
   poly(dark,40,y-15,47,y-19,128,y-19,128,y+19,44,y+19,40,y+14);path(c,1,41,y-10,46,y-17,123,y-17);
   txt(name,84,y-9,13,c,80);
   if(!agents)txt(status||'PASEO OFF',84,y+7,12,bone,80);
   else agents.forEach((v,j)=>txt(v??'—',52+j*21,y+8,18,[blue,yellow,green,red][j],19));
  });
 }else if(id==='host-resources'){
  sky(93,64,39);txt(d.name,64,9,16);if(!d.metrics?.length)return notice(d.status);
  const slots=[],extra=[];
  for(const item of d.metrics.slice(0,5)){
   const j=[/^cpu|proc/i,/ram|mem/i,/gpu|gfx/i,/temp|°|heat|tctl/i,/disk|ssd|hdd|storage/i].findIndex(re=>re.test(item[0]));
   if(j<0||slots[j])extra.push(item);else slots[j]=item;
  }
  for(let j=0;j<5;j++)if(!slots[j])slots[j]=extra.shift();
  const load=j=>min(1,max(0,(slots[j]?.[1]||0)/100));
  const metal=(j,c)=>slots[j]?.[1]==null?grey:load(j)>=.9?red:c;
  // The crest opens like a fan. Each tusk grows from its own socket.
  const power=load(0),crest=metal(0,gold);
  for(let side of [-1,1]){
   g.save();g.translate(64,0);g.scale(side,1);
   for(let n=0;n<4;n++){
    let reach=power*(.83+.17*sin(q+n*.6)),x=17+n*3+reach*(7+5*n),y=43+n*3-reach*24;
    poly(dark,11,54,x,y,32,55);poly(crest,15,51,x,y,26,52);path(bone,1,x,y,19,49);
   }
   poly(dark,0,38,19,42,30,51,26,73,18,80,11,97,5,121,0,126);
   poly('#713338',0,43,21,49,26,55,18,71,12,65,8,79,0,86);
   poly('#bc7546',0,46,19,51,8,60,4,82,0,99);
   poly(dark,5,54,23,55,12,67,6,64);path(crest,2,9,61,17,58);
   path(gold,1,1,51,9,53,2,66,2,102);
   const j=side<0?1:2,p=load(j),x=23+37*p,y=81-14*p-4*p*sin(q+j),th=3+6*p;
   g.beginPath();g.moveTo(11,70);g.bezierCurveTo(16,87,x-4,85,x,y);
   g.bezierCurveTo(x-1,86+th,15,92+th,9,73);g.closePath();
   g.strokeStyle=dark;g.lineWidth=3;g.stroke();g.fillStyle=metal(j,bone);g.fill();
   path(gold,3,9,75,17,70);path(rust,2,12,80,19,75);
   g.restore();
  }
  for(let i=0;i<5;i++)path(gold,1,58+i*.6,87+i*7,64,92+i*7,70-i*.6,87+i*7);
  const heat=load(3),disk=load(4);
  if(heat){
   flame(23,96,5+30*heat,metal(3,'#ff752a'));
   flame(23,96,3+19*heat,bone);
  }
  poly(metal(3,gold),5,95,41,95,32,102,14,102);path(bone,1,5,95,41,95);
  disc(dark,105,107,21);disc('#65343a',105,107,19);
  for(let i=0;i<24;i++){
   const a=PI*.5+i*PI/12,r=14+4*min(1,max(0,24*disk-i));
   path(i>=24*disk?rock:metal(4,cos(a-q)>.8?bone:gold),3,105+11*cos(a),107+11*sin(a),105+r*cos(a),107+r*sin(a));
  }
  disc(dark,105,107,12);
  slots.forEach((item,j)=>{
   if(!item)return;
   const [key,v]=item,x=[64,19,109,23,105][j],y=[23,46,46,105,105][j];
   txt(key,x,y,11,metal(j,'#ffca78'),36);
   txt(v==null?'—':`${v}${/temp|°|heat|tctl/i.test(key)?'°':'%'}`,x,y+14,16,metal(j,bone),37);
  });
 }else if(id==='github-activity'){
  sky(96,64,35,d.stale);txt(d.week?'НЕДЕЛЯ':'СЕГОДНЯ',64,10,15);disc(d.stale||!d.entry?red:green,116,10,4);
  if(!d.entry)return notice(d.message||'API OFF');
  const e=d.entry;
  [[e.created,e.previousCreated,'СОЗДАНО'],[e.merged,e.previousMerged,'ВЛИТО']].forEach(([v,prev,label],i)=>{
   const dir=i?-1:1,x=64-32*dir,p=min(1,(v||0)/(d.week?50:10));
   const a=(1-cos(q+i*PI))/2,charge=a*a,scale=.46+.64*p;
   // Pivot on the rear foot: the larger herd leader rears and lands in dust.
   g.save();g.translate(x-dir*(4+4*p*(1-charge)),95);g.scale(dir,1);
   for(let k=0;k<8*p;k++){
    const f=(t+.5*i+k*.032+.47)%1;
    disc('#ffd07899',14-42*f,0-14*p*sin(PI*f),p*4*(1-f));
   }
   g.translate(-13*scale,0);g.rotate(-p*(.06+.22*charge));
   mammoth(13*scale,0,scale,-.25+p*(.78+.31*charge),p*4);
   g.restore();
   txt(v??'—',x,31,28,bone,56);txt(label,x,103,10,gold,60);
   let diff=v==null||prev==null?null:v-prev;
   txt(diff==null?'—':`${diff>0?'▲':diff<0?'▼':'='} ${prev}`,x,119,15,diff>0?green:diff<0?red:bone,56);
  });
 }
};
