const open=(1-cos(q))*0.5*level;
const x=w/2;
const y=r*(0.27-open*0.69);
times(9,i=>{
  const a=(i-4)*0.32;
  const dx=x*0.82*sin(a);
  const dy=y-r*(0.3+open*0.24)*cos(a);
  path(i%2?C:E,min(7,w/7),x,r*0.36,x+dx,dy);
  dot(x+dx,dy,min(3,w/14),C);
});
oval(x,r*0.35,x*0.89,r*0.39,E);
oval(x,r*0.31,x*0.79,r*0.28,B);
if (level>0) {
  const cy=r*(0.27-open*0.64);
  dot(x,cy,r*(0.15+0.32*level),D);
  dot(x-r*0.09,cy-r*0.1,r*(0.09+0.21*level),F);
}
oval(x,r*0.63,x*0.76,r*0.21,C);
