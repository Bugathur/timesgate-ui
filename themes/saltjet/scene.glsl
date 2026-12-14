vec3 scene(vec2 uv){
  vec2 p=uv-vec2(.65,.48);
  float h=abs(p.y);
  vec3 c=mix(vec3(.92,.08,.51),vec3(.07,.02,.22),smoothstep(.0,.47,h));
  if(p.y<0.){
    float z=1./(.09+h);
    float run=pow(.5+.5*cos(z*12.+time*5.),9.);
    c+=vec3(.23,.68,.86)*run*exp(-abs(p.x+.04*sin(140.*h+time))*3.);
  }
  if(p.y>0.) c*=.52+.22*power;
  return c+vec3(.15,0.,0.)*alarm;
}
