vec3 scene(vec2 p){
 vec2 a=fract((p-.5)*4.+.5)-.5;
 float l=length(a);
 float f=sin(8.*atan(a.y,a.x)+.05*sin(time));
 return vec3(1.,.98,.93)-vec3(.2,.14,.02)*(line(l-.29-.07*f,.065)+line(l-.12,.04)+.24*noise(p*90.));
}
