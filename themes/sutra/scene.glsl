vec3 scene(vec2 p){
 return mix(vec3(246.0,232.0,203.0)/255.,vec3(.30,.29,.26),.09*fbm(p*8.)+.05*hash(floor(p*128.))+.18*line(p.y-.7+.18*fbm(p*4.),.2));
}
