vec3 scene(vec2 uv){
float y=uv.y;float h=.19+.12*floor(noise(vec2(uv.x*10.,7.))*4.);
vec3 c=mix(vec3(1.,.77,.25),vec3(.87,.24,.18),y);
c+=.24*line(max(0.,length(uv-vec2(.76,.54))-.21),.014);
if(y<h)c=vec3(.69,.21,.15);
if(y<.17+.08*sin(uv.x*5.))c=vec3(.32,.08,.14);
return c+hash(floor(uv*128.))*.05;
}
