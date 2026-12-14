vec3 scene(vec2 uv){
 vec2 p=floor(uv*128.);
 float dust=fract(sin(dot(p,vec2(13.71,71.9)))*3141.59);
 float wind=sin(5.*uv.x-time)+.4*sin(11.*uv.x-2.*time);
 float dune=smoothstep(.0,.018,.58+.055*wind-uv.y);
 return mix(vec3(.84,.43,.22),vec3(1.,.84,.49),uv.y)+.045*dust+vec3(.07,-.04,0.)*alarm-dune*vec3(.08,.21,.08);
}
