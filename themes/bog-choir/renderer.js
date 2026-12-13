const x=w/2;
const puff=(1-cos(q))*0.5*level;
oval(x,r*0.77,x*0.96,r*0.18,D);
times(2,i=>{
  const s=i*2-1;
  oval(x+s*x*0.65,r*0.46,x*0.29,r*0.32,color);
});
oval(x,0,x*0.76,r*0.58,color);
oval(x,r*0.32,x*(0.3+puff*0.42),r*(0.19+puff*0.51),F);
oval(x,-r*0.02,x*0.43,r*(0.05+0.2*puff),K);
times(2,i=>{
  const a=x+(i*2-1)*min(x*0.46,r);
  dot(a,-r*0.45,r*0.4,color);
  oval(a,-r*0.45,r*0.29,sleep?r*0.05:r*0.29,W);
  oval(a,-r*0.45,r*0.14,sleep?r*0.04:r*0.21,K);
  oval(x+(i*2-1)*x*0.53,r*0.7,x*0.18,r*0.11,C);
});
