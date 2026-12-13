// Warm stop-motion confectionery line: belts, rollers, and hand-made sweets drift in depth.
vec3 scene(vec2 uv){
  float q=time, rush=.35+.65*power;
  vec3 col=vec3(.105,.035,.055)+vec3(.18,.055,.06)*uv.y;
  col+=vec3(.09,.025,.025)*fbm(uv*8.+q*.03);
  vec3 pink=vec3(1.,.20,.38), peach=vec3(1.,.63,.24), cream=vec3(1.,.88,.57), dark=vec3(.20,.045,.10);
  // Three conveyor belts move at different speeds, like a photographed miniature set.
  for(int i=0;i<3;i++){
    float k=float(i), y=.22+k*.22+.018*sin(q*1.4+k);
    float wave=.012*sin(uv.x*38.-q*(1.2+k*.35));
    float belt=line(uv.y-y-wave,.025);
    col+=dark*belt*.8;
    col+=peach*line(uv.y-y+.012-wave,.006)*(.5+.4*rush);
    float rollers=sin((uv.x+q*(.12+.05*k))*TAU*7.);
    col+=cream*belt*max(0.,rollers)*.12;
    for(int j=0;j<4;j++){
      float x=fract(float(j)*.27+k*.17+q*(.045+.018*k));
      vec2 candy=uv-vec2(x,y+.035);
      float cr=length(candy/vec2(.045,.027));
      vec3 candycol=(j%2==0)?pink:cream;
      col+=candycol*(1.-smoothstep(.76,1.,cr))*(.45+.35*rush);
       col+=peach*line(candy.x*cos(q+float(j))-candy.y*sin(q+float(j)),.006)*(1.-smoothstep(.2,1.,cr));
    }
  }
  // A slow overhead mixer arm gives the frame a recognizable mechanical silhouette.
  float armx=.5+.17*sin(q*.48), arm=abs(uv.x-armx-.05*(uv.y-.92));
  col+=dark*line(arm,.018)*smoothstep(.78,.97,uv.y);
  col+=cream*line(length(uv-vec2(armx,.91))-.055,.014);
  col+=pink*line(length(uv-vec2(armx,.78))-.018,.012);
  // Powder motes drift upward; alarm turns the factory beacon red and urgent.
  for(int i=0;i<12;i++){
    float k=float(i), x=hash(vec2(k,4.));
    vec2 mote=fract(vec2(x+q*(.02+.01*fract(k)),hash(vec2(k,8.))+q*.025));
    float d=length(uv-(mote*vec2(1.,.55)+vec2(0.,.45)));
    col+=mix(cream,vec3(1.,.08,.12),alarm)*line(d,.012)*(.15+.3*power);
  }
  vec2 beacon=uv-vec2(.88,.9);
  col+=mix(peach,vec3(1.,.05,.08),alarm)*line(length(beacon)-.035,.012)*(.35+alarm*.75);
  col+=mix(peach,vec3(1.,.05,.08),alarm)*line(beacon.x,.009)*line(beacon.y,.009)*(.15+alarm*.45);
  return col*(1.-.62*dot(uv-.5,uv-.5));
}
