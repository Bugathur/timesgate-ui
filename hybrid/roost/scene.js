const [K,W,G,R,M]=["#24132f","#fff0cd","#e1a335","#d33457","#73b4ac"];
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
   g.font='700 '+z+'px "exo-2","exo-2Cyr","DejaVu Sans"';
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
 function owl(x,y,c,u,r,s,z,scale=1){
   g.save();g.translate(x,y);g.scale(scale,scale);
   const v=u?sin(4*z):s?cos(3*z):r?sin(z)*.18:0;
   l('#ffe89f77',.6,0,-13,0,-130);
   o(0,14,14,2,K);o(-5,12,4,2,G);o(5,12,4,2,G);
   g.rotate(v*.22);
   o(0,1,12,12,c);o(0,5,8,7,W);
   for(const i of [-1,1]){
     const h=s&&(!u||i===-1)?-11+v*5:u?8*v*i:10;
     l(c,6,i*8,2,i*16,h);l(W,1,i*9,2,i*15,h);
     f(c,0,-6,12*i,-14,10*i,0);
     o(5*i,-4,6,6,W);o(5*i,-4,4,c===D||(!s&&!u&&r)?.7:4,K);
     if(u||s)o(i*5+1,-5,1.3,1.3,W);
   }
   f(G,-3,0,3,0,0,4+Math.abs(v)*3);
   if(s)txt(s===Y?'?':'!',0,8,10,K);
   if(c===D)l(K,2,-9,10,9,-10);
   g.restore();
 }
 if(id==='paseo'){
   rows.slice(0,3).forEach((row,i)=>{
     const y=22+42*i;
     b(41,y-18,85,36,K,10);l(G,2,1,y+16,42,y+16);
     const [s,u,c,r,z]=host(row,83,y,82);
     if(s)o(21,y,20,20,s+'aa');
     owl(21,y,c,u,r,s,z);
     if(u)l(G,2,34,y+10,39,y+8*sin(z*4));
   });
 }else if(id==='uptime'){
   rows.slice(0,5).forEach(({name,state,history=[]},i)=>{
     const x=14+i*25,z=q+i,c=col(state),fall=state==='down',h=fall?10+5*sin(z*3):0;
     txt(name,x,9,10,W,21);
     l(G,1,x,17,x+sin(z),91);
     history.slice(-14).forEach((s,j)=>o(x+sin(z+j*.3),86-5*(min(history.length,14)-1-j),j===history.length-1?6:3,2,col(s)));
     g.save();g.translate(x,91+h);g.rotate(sin(z*2)*(fall?.55:state==='warn'?.85:.22));
     o(3*sin(z*2),12,3,4,W);f(c,-10,11,-5,1,5,1,10,11);o(0,3,5,4,c);l(W,1,-9,10,9,10);g.restore();
   });
 }else if(id==='host-resources'){
   txt(d.name,64,9,14,W);
   metrics((i,k,v,c,p)=>{
     const x=[24,64,104,43,86][i],y=i<3?48:103,r=8+p*12;
     l(G,1,x,y-29,x,y);
     f(c+'45',x-4,y-24,x+4,y-24,x+r,y+6,x-r,y+6);
     o(x,y,r+1,r+1,c);o(x,y,r,r,K);
     for(let j=0;j<7;j++)o(x+r*cos(j*.89+q),y+r*sin(j*.89+q),1.6,1.6,c===E?E:W);
     b(x-17,y-11,34,23,K,9);txt(k,x,y-6,10,W,33);txt(v,x,y+6,13,c,32);
   });
 }else if(id==='calendar'){
   const z=d.stale?0:q*(alert?3:1);
   txt(heading,61,9,12,W,96);txt(stamp,116,9,13,alert||G,19);
   owl(19+90*prog,31,alert||M,true,false,alert,z,.72);
   b(4,44,120,clock?43:29,G,8);b(6,46,116,clock?39:25,K,7);
   txt(value,64,clock?65:58,clock?39:23,W,108);
   txt(d.title,64,clock?97:81,14,W);txt(clock?d.subtitle:d.range,64,clock?115:96,12,G);
   if(!clock){l(M,3,5,105,6+115*prog,105);txt(next,53,117,11,W,100);txt(d.count,116,117,12,G,18)}
 }else{
   txt(period,64,9,12,a&&!d.stale?W:E);
   pr((i,n,delta,label,p)=>{
     const x=33+62*i,y=60-p*14;
     f(G+'35',x-4,17,x+4,17,x+30,91,x-30,91);
     owl(x,y,i?M:R,p,false,null,q+i,1+p*.42);
     o(x,74,26,17,W);txt(n,x,74,25,K,42);txt(label,x,99,10,W,57);txt(delta,x,115,15,G,56);
   });
 }
}
module.exports={paint};
