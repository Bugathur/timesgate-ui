vec3 scene(vec2 p){
 vec2 a=rot(.61)*(p-.5);
 float d=abs(a.x+.07*sin(a.y*5.+time));
 return vec3(.06,.018,.14)+vec3(.06,.1,.3)*exp(-6.*d)+vec3(.13,.01,.15)*line(d-.24,.08)+vec3(.05,.06,.12)*line(fract(a.x*9.)-.5,.07);
}
