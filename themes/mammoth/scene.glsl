// Strata of volcanic dust
vec3 scene(vec2 uv){
 float h=1.-uv.y+.09*uv.x;
 float ash=sin(h*87.+sin(uv.x*9.+time)*.7)*sin(34.*h);
 vec3 c=mix(vec3(.21,.035,.16),vec3(1.,.34,.12),smoothstep(.0,.65,h));
 float smoke=fbm(vec2(uv.x*2.,h*6.)+vec2(cos(time),sin(time))*.35);
 return c+vec3(.11,.05,.01)*ash+vec3(.08*alarm,.06*power,.0)-vec3(.45,.18,.05)*smoothstep(.42,.64,smoke);
}
