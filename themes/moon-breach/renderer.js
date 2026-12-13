const wide=id==='calendar'?sample('clock'):false;
if (wide) {
  const sun=12+level*86;
  dot(sun,-7,10,sample('stale')?grey:F);
  times(6,i=>{dot(4+i*19,-13+5*sin(i*8),1,W);});
}
const jump=(1-cos(q))*0.5;
const x=w*(0.36+0.18*sin(q));
const y=r*(0.56-jump*(0.48+level*0.68));
poly(D,x,y,x+w*0.32,y+r*0.21,x+w*0.44,y-r*0.42,x+w*0.43,y+r*0.53,x,y+r*0.44);
poly(C,x+w*0.38,y,x+w*0.34,y-r*0.64,x+w*0.44,y-r*0.36,x+w*0.49,y-r*0.65,x+w*0.46,y);
oval(x,y,w*0.25,r*0.62,D);
oval(x-w*0.04,y+r*0.25,w*0.2,r*0.34,W);
oval(x,y-r*0.14,w*0.24,r*0.43,D);
dot(x-w*0.13,y-r*0.13,r*0.14,K);
dot(x-w*0.15,y-r*0.17,r*0.05,W);
poly(C,x,y,x+w*0.14,y+r*0.18,x+w*0.09,y+r*0.6);
rect(0,r*0.62,w,r*0.38,E);
times(9,i=>{
  oval((i+0.5)*w/9,r*(0.65+0.14*sin(i+q)),w/16,r*0.19,C);
});
