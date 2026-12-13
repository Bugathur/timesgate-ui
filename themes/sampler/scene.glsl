// Plain weave: alternating floats, slubs along the warp and sun-faded folds.
vec3 scene(vec2 uv){
 vec2 p=floor(128.*uv);
 float warp=mod(floor(p.x*.5)+floor(p.y*.5),2.);
 float fiber=mix(mod(p.x,2.),mod(p.y,2.),warp);
 float slub=hash(vec2(p.x,floor(p.y/23.)))+hash(vec2(p.y,82.));
 float weave=.026*fiber+.018*slub+.023*hash(p);
 float fold=.025*sin(.14*p.x+.041*p.y)+.035*noise(p*.06);
 float hem=smoothstep(.35,.52,abs(uv.x-.5));
 return vec3(.926,.865,.746)+weave+fold-.056*hem+vec3(.008,-.033,-.027)*alarm+.009*power;
}
