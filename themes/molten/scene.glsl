vec3 scene(vec2 p){
 float h=noise(p*4.+.08*sin(time));
 return vec3(.023,.026,.037)+vec3(.23,.18,.16)*pow(h,4.)+vec3(.4,.062,.015)*pow(1.-p.y,8.)*(1.+alarm);
}
