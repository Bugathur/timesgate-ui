vec3 scene(vec2 uv){
float c=cos(uv.x*69.+sin(time)*uv.y);
return mix(vec3(.09,.025,.13),vec3(.69,.06,.22),(.62+.3*c)*pow(abs(uv.x-.5)*2.,2.)+.1*uv.y)+hash(floor(uv*128.))*.033;
}
