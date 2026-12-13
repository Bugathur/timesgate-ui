const heat=min(1,level);
const peak=r*(0.48-heat*0.68);
poly(E,0,r,w*0.39,peak,w*0.61,peak,w,r);
poly(color,w*0.39,peak,w*0.61,peak,w*0.82,r,w*0.55,r*0.48,w*0.42,r,w*0.45,r*0.36,w*0.25,r*0.66);
oval(w/2,peak,w*0.14,r*0.15,F);
times(7,i=>{
  const u=(t*2+i/7)%1;
  const x=w*(0.5+u*0.42*sin(i*4));
  const y=peak-4*u*(1-u)*r*(0.26+heat*0.61)+u*r*0.34;
  dot(x,y,(1-u)*min(w*0.09,r*0.22),i%2?color:D);
});
if (level>0.899) path(red,2,0,0,w*0.18,-r*0.7,w*0.13,0,w*0.3,-r*0.6);
