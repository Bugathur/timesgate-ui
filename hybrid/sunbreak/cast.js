// Local, trusted Canvas animation. All poses use the same host-specific coat.
const ink='#152640',white='#fff9de',coral='#f34540',lemon='#ffd541';
function behavior(a){
 if(!a)return 'away';
 if(a[3])return 'alarm';
 if(a[0])return 'type';
 if(a[1])return 'wave';
 return 'nap';
}
function brushes(g){
 g.lineJoin=g.lineCap='round';
 function shape(c,outline=0){g.fillStyle=c;g.fill();if(outline){g.strokeStyle=ink;g.lineWidth=outline;g.stroke()}}
 function oval(x,y,w,h,c,b=0,a=0){g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);shape(c,b)}
 function box(x,y,w,h,c,r=0,b=0){g.beginPath();g.roundRect(x,y,w,h,r);shape(c,b)}
 function line(c,w,...pts){g.beginPath();for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
 function poly(c,b,...pts){g.beginPath();for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.closePath();shape(c,b)}
 function text(s,x,y,size,c,w,face='oswald'){
  g.font=(face==='oswald'?'600 ':'700 ')+size+'px "'+face+'","'+face+'Cyr","DejaVu Sans"';
  g.fillStyle=c;g.textAlign='center';g.textBaseline='alphabetic';
  g.fillText(String(s??''),x,Math.round(y+g.measureText('H0').actualBoundingBoxAscent*.5),w);
 }
 return {oval,box,line,poly,text};
}
function cat(g,x,y,name,agents,t,scale=1){
 const {oval,box,line,poly,text}=brushes(g),mode=behavior(agents);
 const hash=Array.from(name||'').reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,0);
 const coat=['#ff9b37','#fff0c9','#9399be','#df8655','#ffc955'][hash%5];
 const dark=['#b44826','#8c5136','#515779','#773333','#c66423'][hash%5];
 const q=t*2*Math.PI,phase=q+(hash%7)*.7;
 g.save();g.translate(x,y);g.scale(scale,scale);
 oval(0,14,18,3,'#18395162');
 if(mode==='away'){
  line(ink,2,-9,14,8,-4);line(ink,2,10,14,-4,4);
  poly('#dbaa65',1,-12,6,2,6,10,-9,15,-9,6,9,-11,9);
  g.restore();return;
 }
 const alarm=mode==='alarm',nap=mode==='nap',typing=mode==='type';
 const beat=Math.sin(q*(5+Math.min(5,agents[0]))+hash),jump=alarm?Math.max(0,Math.sin(phase*3))*7:0;
 g.translate(0,-jump);
 // Curled tail has inertia relative to the body.
 const tip=nap?9:2+4*Math.sin(phase*2);
 for(const [color,w] of [[ink,5],[coat,3]])line(color,w,-6,10,-13,10,-16,tip+3,-14,tip);
 oval(0,8,9,7,coat,1.3);oval(1,9,5,5,white);
 oval(-6,13,3,2,white,1);oval(6,13,3,2,white,1);
 g.save();g.translate(nap?2:0,nap?5+.7*Math.sin(phase*2):typing?-2+.8*beat:-3);
 g.rotate(nap?-.19:alarm?.13*Math.sin(phase*6):.05*Math.cos(phase*2));
 poly(coat,1.4,-10,-2,-10,-11,-3,-6,3,-6,10,-11,10,-1);
 poly('#ff9390',0,-9,-5,-9,-9,-5,-6);poly('#ff9390',0,9,-5,9,-9,5,-6);
 oval(0,0,11,8,coat,1.2);
 for(let i=-1;i<=1;i++)line(dark,1.7,i*3,-6,i*2.7,-4+(i===0?1:0));
 oval(0,3,6,4,white);
 for(const s of [-1,1]){
  if(nap||(!alarm&&Math.cos(phase)>.985))line(ink,1.4,s*6,-1,s*4,0,s*3,-1);
  else{oval(s*4,-.7,alarm?2.1:1.55,alarm?2.7:2.1,ink);oval(s*4-.4,-1.5,.55,.55,white)}
  oval(s*7,2,1.8,.85,'#fc8170');
  line(ink,.8,s*8,3,s*13,2);
 }
 poly(ink,0,-1.6,1,1.6,1,0,2.6);
 if(alarm)oval(0,4.4,2.2,1.9,coral,1);else line(ink,.9,-2,3.8,0,3,2,3.8);
 g.restore();
 if(typing){
  poly('#356587',1,-11,11,10,11,13,15,-13,15);
  for(const s of [-1,1])oval(s*5,9+s*beat*2.5,3.5,2.5,white,1);
  box(-10,10,20,7,'#5fc9d3',1.5,1.3);oval(0,13,1.7,1.5,white);
  if(agents[1]){oval(14,-8,5,6,lemon,1);text('?',14,-8,10,ink,8)}
 }else if(nap){
  oval(3,13,8,2.5,white,1);
  const u=(t*2)%1;g.globalAlpha=Math.sin(Math.PI*u);text('Z',12+2*u,-6-u*9,8+u*3,ink,10);
 }else{
  for(const s of alarm?[-1,1]:[1]){
   const a=phase*(alarm?5:3),px=s*(13+2*Math.cos(a)),py=-1+4*Math.sin(a);
   line(ink,5,s*7,8,px,py);line(white,3,s*7,8,px,py);oval(px,py,3,3,white,1);
   if(alarm){line(ink,1.5,px,py,px,py-10);poly(coral,.8,px,py-10,px+s*6,py-8,px,py-5)}
  }
  if(!alarm){oval(-13,-9,5,6,lemon,1);text('?',-13,-9,11,ink,8)}
 }
 g.restore();
}
module.exports={cat,brushes,behavior,ink,white,coral,lemon};
