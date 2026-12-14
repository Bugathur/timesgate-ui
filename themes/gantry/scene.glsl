vec3 scene(vec2 uv){
 vec2 p=uv*128.;
 float x=abs(p.x-64.);
 float girder=step(51.,x)*step(6.,mod(p.y+x,9.));
 vec3 c=mix(vec3(.045,.09,.19),vec3(.11,.35,.50),uv.y);
 float scanner=exp(-abs(p.y-64.-59.*cos(time))*.37);
 c+=scanner*mix(vec3(.12,.75,.9),vec3(.96,.24,.0),alarm);
 c*=1.-.6*girder;
 c+=vec3(.66,.32,.08)*step(60.,x)*step(10.,mod(p.y,14.));
 return c+vec3(.21,.02,.02)*alarm+vec3(.0,.04,.06)*power;
}
