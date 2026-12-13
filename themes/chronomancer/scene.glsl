// A brass escapement: concentric gears mesh, advance, and flare when work arrives.
vec3 scene(vec2 uv){
  float q=time, pulse=.5+.5*sin(q*2.);
  vec3 col=vec3(.035,.018,.012)+vec3(.10,.055,.018)*(.7+.3*uv.y);
  float vign=1.-.7*dot(uv-.5,uv-.5);
  // Fine workshop grain keeps the dark plate alive while the mechanism rests.
  col+=vec3(.035,.019,.009)*noise(uv*92.+q*.08);
  vec3 brass=vec3(1.,.51,.16), gold=vec3(1.,.82,.38), shadow=vec3(.18,.055,.018);
  for(int i=0;i<4;i++){
    float k=float(i), side=mod(k,2.)*2.-1.;
    vec2 c=vec2(.31+side*.22,.57+(k-1.5)*.045);
    float r=.19-.018*k, a=q*(.45+power*.8)*(side)-k*.7;
    vec2 p=rot(a)*(uv-c);
    float wheel=abs(length(p)-r), teeth=abs(length(p)-r-.019*sin(atan(p.y,p.x)*18.));
    float rim=line(wheel,.012)+line(teeth,.008)*.7;
    float spokes=line(p.x,.006)*smoothstep(r,.02,length(p))+line(p.y,.006)*smoothstep(r,.02,length(p));
    col+=shadow*(rim*.8)+brass*(rim*.42+spokes*.22);
    col+=gold*line(length(p)-r*.34,.009)*(.25+.35*power);
    col+=gold*line(length(p)-.022,.009);
  }
  // Pendulum and escapement visibly carry the cycle from one beat to the next.
  float swing=.12*sin(q*1.7)*(1.+power*.7), bx=.64+.1*swing;
  vec2 bob=uv-vec2(bx,.27);
  col+=shadow*line(uv.x-(.64+.1*swing*(uv.y-.27)/.32),.012);
  col+=brass*line(length(bob)-.052,.014)+gold*line(length(bob)-.026,.018);
  float tick=abs(uv.x-.64)-(.025+.012*sin(q*3.4));
  col+=gold*line(tick,.009)*smoothstep(.2,0.,abs(uv.y-.61));
  // Alarm winds the warning hand red and lights the edge of the dial.
  vec2 dial=uv-vec2(.73,.76);
  float dr=length(dial);
  vec3 warning=mix(gold,vec3(1.,.08,.025),alarm);
  col+=warning*line(dr-.105,.012)*(.35+alarm*.7);
  float hand=abs(dot(normalize(dial),rot(-q*.8)*vec2(0.,1.)));
  col+=warning*line(hand,.018)*smoothstep(.13,.01,dr)*(.2+alarm*.8);
  for(int i=0;i<12;i++){
    float a=float(i)*TAU/12.;
    vec2 mark=vec2(.73,.76)+vec2(cos(a),sin(a))*.092;
    col+=gold*line(length(uv-mark),.007)*(.45+.25*power);
  }
  return col*vign;
}
