// A descending cavern: crystal shelves recede toward a cold, reactive core.
vec3 scene(vec2 p){
  float q=time;
  vec3 deep=vec3(.008,.012,.045);
  vec3 col=deep+vec3(.015,.045,.12)*pow(1.-p.y,1.8);
  float drift=.035*sin(q*.7)+.018*sin(q*1.7);
  vec2 v=p-vec2(.5,.52);
  float core=length(v*vec2(1.0,.76));
  vec3 glow=mix(vec3(.12,.75,1.),vec3(1.,.12,.3),alarm);
  col+=glow*exp(-core*9.)*(.06+.22*power);
  for(int i=0;i<6;i++){
    float k=float(i);
    float y=.15+k*.14+.035*sin(q*.55+k);
    float width=.38-k*.038+.025*sin(q+k);
    float shelf=abs(p.y-y)-.012;
    float edge=line(shelf,.018)*smoothstep(.72,.12,abs(p.x-.5)/width);
    float facets=noise(vec2(p.x*30.+k*3.,p.y*18.-q*.3));
    vec3 tint=mix(vec3(.04,.18,.38),vec3(.32,.08,.65),k/6.);
    col+=tint*edge*(.5+facets*.8+power*.55);
  }
  for(int i=0;i<10;i++){
    float k=float(i);
    float x=fract(k*.173+.21)+drift*(.4+k*.03);
    float top=.86-.32*hash(vec2(k,4.));
    float bottom=top-.18-.27*hash(vec2(k,9.));
    float w=.012+.024*hash(vec2(k,15.));
    float shaft=line(p.x-x,w)*smoothstep(bottom-.03,bottom,p.y)*smoothstep(top+.03,top,p.y);
    float shard=shaft*(.35+.65*noise(vec2(p.x*44.+k,p.y*20.)));
    col+=mix(vec3(.14,.55,1.),vec3(.8,.3,1.),fract(k*.37))*shard*(.35+power*.9);
  }
  float shaft=line(p.x-(.5+.13*sin(q*.6)),.008+.012*power);
  col+=glow*shaft*(.1+.45*power)*smoothstep(.1,.8,p.y);
  float alarmPulse=.5+.5*sin(q*4.);
  col+=vec3(1.,.04,.08)*alarm*alarmPulse*line(core-.22,.035);
  col*=.72+.28*smoothstep(0.,.65,p.y);
  return col;
}
