vec3 scene(vec2 p){
 return mix(vec3(87.0,18.0,126.0)/255.,vec3(.98,.12,.43),.33*step(length(fract(p*23.)-.5),.18+.1*sin(p.x*7.+p.y*4.))+.34*line(length(p-.5)-.45,.17));
}
