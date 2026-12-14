const [K,W,G,R,M]=["#301337","#fff4de","#ffaf24","#f74e4b","#59e392"];
const {sin,cos,min,max,PI}=Math;
const B='#4cdfff',Y='#ffdd3d',L='#59fa99',E='#ff5a64',D='#aeb0bd';
function paint(g,id,d,t){
 const q=t*2*PI,rows=d.rows||[],a=d.entry;
 g.lineJoin=g.lineCap='round';
 function fill(c){g.fillStyle=c;g.fill()}
 function o(x,y,w,h,c){g.beginPath();g.ellipse(x,y,w,h,0,0,2*PI);fill(c)}
 function b(x,y,w,h,c,r=3){g.beginPath();g.roundRect(x,y,w,h,r);fill(c)}
 function path(p){g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1])}
 function l(c,w,...p){path(p);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
 function f(c,...p){path(p);fill(c)}
 function txt(s,x,y,z,c,w=120){
   s=String(s??'');
   g.font='700 '+z+'px "comfortaa","comfortaaCyr","DejaVu Sans"';
   g.textAlign='center';g.textBaseline='alphabetic';g.fillStyle=c;
   if(g.measureText(s).width>w*1.6){
    while(s&&g.measureText(s+'…').width>w*1.45)s=s.slice(0,-1);
    s+='…';
   }
   g.fillText(s,x,Math.round(y+g.measureText('H0').actualBoundingBoxAscent*.5),w);
 }
 const col=s=>({up:L,warn:Y,down:E}[s]||D);
 function metrics(fn){
   (d.metrics||[]).slice(0,5).forEach(([k,v],i)=>fn(i,k,v==null?'—':v+(/TEMP/.test(k)?'°':'%'),v==null?D:v>=90?E:G,v==null?0:min(1,max(0,v/100))));
 }
 function host({name,agents:u,status},x,y,w){
   txt(name,x,y-8,12,W,w);
   if(u)u.forEach((v,j)=>txt(v,x+(j-1.5)*w/4,y+8,15,[B,Y,L,E][j],w/4-2.5));
   else txt(status||'PASEO OFF',x,y+8,11,D,w);
   const h=Array.from(name||'').reduce((n,c)=>n*31+c.codePointAt(0)>>>0,0);
   return [u?.[3]?E:u?.[1]?Y:null,u&&!u[3]&&u[0],!u?D:[G,M,R,B,W][h%5],u?.[2],q+h%7];
 }
 const clock=d.clock,alert=d.stale?D:d.urgent?E:d.warning?Y:null;
 const heading=clock?d.date:d.live?'ДО КОНЦА':'ДО СТАРТА';
 const value=clock||d.duration||'—';
 const prog=clock?Number(clock.slice(-2))/60:(d.progress||0)/100;
 const stamp=d.stale?'×':d.urgent?'!!':d.warning?'!':'';
 const next=d.next?d.next.time+' '+d.next.name:'';
 const period=(d.week?'НЕДЕЛЯ':'СЕГОДНЯ')+(!a?' · API ×':d.stale?' · !':' · ✓');
 function pr(fn){
   ['created','merged'].forEach((key,i)=>{
     const n=a?.[key],prev=a?.[i?'previousMerged':'previousCreated'];
     fn(i,n??'—',n==null||prev==null?'—':n===prev?'=':n>prev?'+'+(n-prev):String(n-prev),i?'ВЛИТО':'СОЗДАНО',min(1,(n||0)/12));
   });
 }
 if((id==='uptime'||id==='paseo')&&!rows.length||id==='host-resources'&&!d.metrics?.length){
   b(4,49,120,30,K);txt(id==='paseo'?'PASEO OFF':'НЕТ ДАННЫХ',64,64,14,W);return;
 }
 function bun(x,y,c,v,s,eyes){
   g.save();g.translate(x,y);g.rotate(v*.17);
   b(-17,5,34,11,K,5);b(-15,6,30,8,G,4);
   b(-17,1,34,7,R);l(M,4,-16,1,-11,4,-6,0,2,4,11,0,16,2);
   g.translate(0,-v*6);
   o(0,-4,17,11,K);o(0,-4,15,10,c);b(-15,-4,30,6,c);
   for(const i of [-1,1]){
     l(W,1.3,6*i,-11,4*i,-10);
     o(i*6,-5,2,eyes?3:1,K);
     l(K,2,i*15,-2,i*20,s?-12:6-v*6);
   }
   if(s){o(0,-3,5,6,s);txt(s===E?'!':'?',0,-3,10,K)}
   g.restore();
 }
 if(id==='paseo'){
   rows.slice(0,3).forEach((row,i)=>{
     const x=i===1?105:23,y=i*42+22,X=i===1?43:85;
     b(X-42,y-18,84,36,K,14);
     const [s,u,c,r,z]=host(row,X,y,81);
     o(x,y+15,21,5,W);
     bun(x,y,c,u?sin(z*4):s?cos(z*2):r?.1*sin(z):0,s,(s||u||!r)&&c!==D);
     if(u||s)for(let j=0;j<3;j++)o(x-16+j*16,y-10-9*Math.abs(sin(4*z+j)),2,2,s||R);
   });
 }else if(id==='uptime'){
   rows.slice(0,5).forEach(({name,state,history=[]},i)=>{
     const y=13+i*25,z=q+i,c=col(state);
     b(1,y-10,126,21,K,10);txt(name,22,y,11,W,40);
     b(43,y-6,70,12,G,6);
     history.slice(-14).forEach((s,j)=>o(109-4.7*(min(14,history.length)-1-j),y+sin(z*2+j),2.2,4,col(s)));
     const h=state==='down'?9:state==='warn'?5:1;
     l(c,4,111,y,116,y-h,122,y+h*sin(z*3));o(117,y-h*sin(z*3),6,5,c);o(119,y-h*sin(z*3),1,1,K);
   });
 }else if(id==='host-resources'){
   b(8,1,112,17,K,8);txt(d.name,64,9,13,W,108);
   o(64,75,61,51,K);o(64,73,60,51,W);o(64,73,55,47,G);
   metrics((i,k,v,c,p)=>{
     const z=i*2*PI/5-PI/2,x=64+38*cos(z),y=73+33*sin(z);
     l(W,2,64,73,64+55*cos(z+.63),73+47*sin(z+.63));
     const r=6+p*17;
     o(x,y,r,r,c===E?E:R);for(let j=0;j<6;j++)o(x+r*cos(q+j),y+r*sin(q+j),2,2,c===E?K:W);
     b(x-18,y-12,36,25,K,10);txt(k,x,y-6,10,W,32);txt(v,x,y+6,12,c,33);
   });
 }else if(id==='calendar'){
   const z=d.stale?0:q*(alert?3:1);
   o(64,105,70,23,W);b(5,42,118,69,K,17);
   b(9,43,110,clock?34:27,R,13);
   for(let i=0;i<8;i++)o(20+13*i,42,7,3+3*Math.abs(sin(z+i)),M);
   bun(22+84*prog,24,alert||G,sin(z*2),alert,true);
   txt(value,64,clock?62:58,clock?31:20,W,103);
   txt(heading+' '+stamp,64,clock?84:77,11,G,100);
   txt(d.title,64,clock?99:89,13,W,106);txt(clock?d.subtitle:d.range,64,clock?118:104,11,clock?K:W,101);
   if(!clock){txt(next,57,120,10,K,88);txt(d.count,110,120,11,K,16)}
 }else{
   b(3,3,122,19,K,9);txt(period,64,12,12,W);
   pr((i,n,delta,label,p)=>{
     const y=47+i*53,h=p*(7+5*cos(3*q+i));
     o(65,y+14,63,9,W);b(5,y-17,78,34,K,13);txt(label,31,y-7,10,W,49);txt(delta,31,y+7,12,G,46);txt(n,67,y,21,W,28);
     for(let j=0;j<6;j++)l(W,2,93+j*4,y+12,95+j*4,y-h);
     l(K,3,95,y-h,140,y-h-4);o(102,y-h-3,8,7,i?M:R);
   });
 }
}
module.exports={paint};
