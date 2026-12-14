vec3 scene(vec2 p){
 return mix(vec3(0.0,37.0,87.0)/255.,vec3(.02,.58,1.),smoothstep(.42,.43,p.x+p.y*.47)*.33+step(.96,fract((p.y+.25*p.x)*6.))*.32);
}
