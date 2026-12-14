vec3 scene(vec2 uv){
  vec2 p=floor(uv*128.);
  float dotScreen=step(4.5,mod(p.x+2.*p.y,5.5));
  float wave=sin(time+uv.y*8.)*.05+sin(2.*time+uv.x*9.)*.02;
  float edge=smoothstep(.37,.51,length(uv-.5)+wave);
  return vec3(1.,.973,.647)-vec3(.22,.21,.01)*dotScreen*edge-vec3(.0,.09,.13)*edge;
}
