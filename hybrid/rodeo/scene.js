const [K,W,G,R,M]=["#30172b","#fff0b2","#ffad38","#ba442f","#844135"];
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
   g.font='600 '+z+'px "oswald","oswaldCyr","DejaVu Sans"';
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
 function ride(x,y,c,v,s,scale){
   g.save();g.translate(x,y);g.scale(scale,scale);
   o(0,13,16,2,M);
   for(let j=0;j<4;j++){
     const a=j<2?-8:7,h=v*(j%2?1:-1);
     l(K,3,a,3,a+6*h,8,a+9*h,13-5*max(0,h));
   }
   g.translate(0,-2*Math.abs(v));
   l(K,3,-8,2,-14,0,-18,6*v);
   o(0,2,12,6,K);l(K,6,7,2,11,-7,16,-4);f(K,9,-7,10,-13,14,-6);
   o(12,-7,1,1,W);
   l(c,7,0,0,-2+v,-8);
   o(-2+v,-11,4,4,K);b(-6+v,-17,8,6,c);l(K,2,-11,-13,6,-13);
   if(s){l(K,1,-7,0,-12,-18);f(s,-12,-18,-21,-14+v*3,-12,-9)}
   g.restore();
 }
 if(id==='paseo'){
   rows.slice(0,3).forEach((row,i)=>{
     const y=22+i*42,x=[26,26,68][i];
     b(x-23,y-20,80,39,K,4);
     const [s,u,c,r,z]=host(row,x+17,y,76);
     const v=u?sin(6*z):s?cos(z*3):r?.13*sin(z):0;
     const X=i===2?21:106;
     l(K,2,X-20,y+16,X+19,y+16);
     if(u||s)for(let j=0;j<4;j++)o(X-10-10*sin(z+j),y+12-6*cos(z+j),3,2,s||W);
     if(!row.agents){
       l(D,2,X-15,y+9,X+15,y+9);l(D,3,X-11,y+16,X-11,y,X+11,y,X+11,y+16);
       l(E,3,X-13,y+11,X+13,y-12);
     }else{
       const gallop=u?4*sin(z*2):0;
       ride(X+gallop,y+2-(s===E?5*Math.abs(v):0),c,v,s,1);
       if(u){
         const a=z*4;
         l(W,1,X+gallop,y-5,X+8,y-11);
         o(X+10,y-12,9,2+2*Math.abs(cos(a)),W);
         o(X+10,y-12,7,1+2*Math.abs(cos(a)),R);
       }else if(!s&&r)txt('z',X+13,y-13+sin(z)*3,12,W,8);
     }
   });
 }else if(id==='uptime'){
   rows.slice(0,5).forEach(({name,state,history=[]},i)=>{
     const y=15+i*24,h=state==='down'?9:state==='warn'?5:0,c=col(state);
     l(K,3,4,y+6,124,y+6);b(1,y-11,43,18,K);txt(name,22,y-2,12,W,40);
     history.slice(-14).forEach((s,j)=>{
       const x=111-5*(min(history.length,14)-1-j),v=2*sin(q*2+j*.45+i);
       l(K,5,x,y+5,x,y-5+v);l(col(s),3,x,y+3,x,y-4+v);
     });
     l(K,5,117,y+5,118+h,y-9+h);l(c,3,117,y+5,118+h,y-9+h);
     o(119,y-6+sin(q*3+i)*h,5,4,c);
   });
 }else if(id==='host-resources'){
   txt(d.name,64,9,15,K);
   // Two ridges. At high load a buzzard takes off from the cactus.
   for(const [row,base] of [[0,66],[1,124]]){
     f(row?K:M,0,base-3,26,base-7,73,base,128,base-6,128,base+6,0,base+6);
     metrics((i,k,v,c,p)=>{
       if((i<3?0:1)!==row)return;
       const x=[20,64,108,38,90][i],y=base-4-17*p,z=q+i;
       l(K,9,x,base,x,y);
       for(const j of [-1,1]){
         const h=7+14*p+4*sin(z+j);
         l(K,5,x,y+3,x+17*j,y+4,x+17*j,y-h);
         l(c,1,x+16*j,y+4,x+16*j,y-h);
       }
       if(c===E){
         const X=x+11*sin(z),Y=y-22-5*cos(z);
         l(E,3,X-8,Y-4*sin(z*4),X,Y,X+8,Y-4*sin(z*4));
       }
       b(x-12,y-17,24,25,K);txt(k,x,y-12,10,W,23);txt(v,x,y,13,c,23);
     });
   }
 }else if(id==='calendar'){
   const z=d.stale?0:q*(alert?3:1),x=23+83*prog;
   txt(heading+' '+stamp,64,9,14,K);
   txt(value,64,clock?36:30,clock?43:25,K);
   const y=clock?80:66;
   ride(x+5*sin(z),y,alert||W,sin(z*6),alert,clock?1:.86);
   b(0,y+14,128,49,K,0);txt(d.title,64,y+22,14,W);txt(clock?d.subtitle:d.range,64,y+37,12,G);
   if(!clock){txt(next,53,117,12,W,97);txt(d.count,115,117,13,G,20)}
 }else{
   txt(period,64,10,14,K);
   pr((i,n,delta,label,p)=>{
     const x=32+64*i,r=13+p*16;
     o(x,48,r+2,r+2,K);o(x,48,r,r,G);
     const X=x+r*cos(q*2+i),y=48+r*sin(q*2+i);
     l(M,2,X,y,64,89);o(x,48,12,12,G);txt(n,x,48,23,K,31);o(X,y,3,3,W);
     b(x-30,79,60,18,K);txt(label,x,87,13,W,55);b(x-30,100,60,26,K);txt(delta,x,113,18,W,52);
   });
 }
}
module.exports={paint};
