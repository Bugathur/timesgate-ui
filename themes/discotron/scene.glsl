vec3 scene(vec2 uv){
 vec2 p=uv*128.;
  float a=p.x+.48*p.y+15.*sin(time+.012*p.y);
 vec3 c=mix(vec3(.08,.02,.22),vec3(.38,.04,.68),uv.y);
 if(mod(a,65.)<14.) c+=vec3(.19,.01,.14);
 c+=vec3(.34,.14,.4)*(1.-smoothstep(.6,1.,length(mod(p,7.)-3.5)))*step(30.,mod(a,65.));
 return c+vec3(.24*alarm,.06*power,.1*power);
}
