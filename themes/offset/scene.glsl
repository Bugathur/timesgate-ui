vec3 scene(vec2 p){
 vec2 a=floor(p*128.);
 float tooth=hash(a);
 float ink=step(length(fract(rot(.52)*a/5.)-.5),.17+.12*power);
 return vec3(1.,.92,.76)*(.98+.08*tooth)-ink*vec3(.02,.13,.14);
}
