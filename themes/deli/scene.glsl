vec3 scene(vec2 uv){
vec2 p=uv*9.+vec2(0.,sin(time)*.15);
return mix(vec3(.96,.43,.23),vec3(.98,.64,.32),mod(floor(p.x)+floor(p.y),2.));
}
