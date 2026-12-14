vec3 scene(vec2 uv){
  vec2 p=uv-vec2(.5,.85);
  float fan=step(0.,cos(24.*atan(p.x,p.y)+2.*sin(time)));
  vec3 c=mix(vec3(.06,.1,.27),vec3(.13,.29,.63),fan*(.35+.4*power));
  c+=vec3(.46,.29,.12)*(1.-smoothstep(.0,.13,abs(abs(p.x)-.36+(.45+.34*sin(time))*(1.-uv.y))));
  float x=abs(p.x)+.13*p.y*p.y;
  if(x>.46)c=mix(vec3(.82,.09,.16),vec3(1.,.94,.76),step(.5,fract(x*42.)));
  return c+vec3(.14,0.,0.)*alarm;
}
