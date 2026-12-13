// Pulsed swimming. Tentacles inherit the bell impulse with a depth delay.
vec3 scene(vec2 p){
 float q=time;
 float beat=mix(cos(q),cos(q*2.),power);
 float pulse=pow(.5+.5*beat,3.);
 vec2 center=vec2(.48+.09*sin(q),.60+(.042+.068*power)*sin(q*2.-.65)+.035*sin(q));
 vec2 v=p-center;
 vec3 col=vec3(.012,.018,.104)+vec3(.012,.22,.33)*pow(p.y,2.);
 float beams=fbm(vec2((p.x-.42)*7./(1.45-p.y)+.4*sin(q),.2*cos(q)));
 col+=vec3(.04,.31,.33)*beams*beams*p.y;
 vec3 neon=mix(vec3(.22,.96,1.),vec3(1.,.11,.36),alarm);
 vec3 rim=mix(vec3(.85,.21,1.),vec3(1.,.59,.18),alarm);
 float depth=-v.y;
 col+=rim*.24*exp(-5.*length(v));
 for(int i=0;i<13;i++){
  float k=float(i), side=(k-6.)/6.;
  float len=.24+.29*hash(vec2(k,11.));
  float delay=depth*11.+k*.52;
  float u=v.x-side*(.185-.045*cos(2.*q-depth*8.))-
   (.012+depth*.083)*sin(2.*q-delay)-depth*.16*sin(3.*q-depth*16.+k);
  float alpha=smoothstep(-.04,.04,depth)*(1.-smoothstep(len*.55,len,depth));
  float charge=pow(.5+.5*cos(2.*q-depth*23.-side),6.);
  float width=(.012+.006*sin(delay*3.))*(1.-.7*depth);
  col+=mix(rim,neon,charge)*alpha*(.32+charge*(.48+power))*(line(u,width)+.28*line(u,.045));
 }
 vec2 b=v/vec2(.326-.085*pulse,.225+.066*pulse);
 float r=length(b);
 float angle=atan(b.y,b.x);
 float edge=b.y+.105+.056*cos(b.x*22.+sin(q*2.));
 float mask=(1.-smoothstep(.97,1.,r))*smoothstep(-.04,.03,edge);
 float ribs=pow(abs(cos(8.*angle+.7*r)),8.);
 vec3 tissue=mix(rim,neon,.5+.48*b.y)*(.24+.54*r*r+.27*ribs);
 float core=length(b-vec2(0.,.09));
 tissue+=rim*(.28+power*.65)*exp(-4.*core)*2.5;
 tissue+=neon*.62*line(r,.055)*.2;
 tissue+=vec3(.67,.91,1.)*line(length((b-vec2(-.35,.61))*vec2(.6,1.)),.24);
 col=mix(col,tissue,mask);
 col+=neon*(line(r-1.,.052)*smoothstep(-.12,.1,edge)+line(edge,.11)*(1.-smoothstep(.89,1.,r)));
 col+=neon*.18*line(r-1.,.25)*smoothstep(-.2,.25,edge);
 for(int i=1;i<=3;i++){
  float k=float(i);
  vec2 g=vec2(11.-2.*k,9.-k)*p+vec2(.14*sin(q+k),-k*q/TAU);
  float a=hash(vec2(floor(g.x),mod(floor(g.y),k)));
  col+=neon*line(length(fract(g)-.5)-.055,.046)*smoothstep(.78,.97,a)*.57;
 }
 return col;
}
