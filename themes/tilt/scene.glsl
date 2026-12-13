// Lacquered fan, silk-screened keylines, polished side rails.
vec3 scene(vec2 uv){
 vec2 p=128.*uv;
 float x=abs(p.x-64.),y=p.y;
 float a=atan(p.x-64.,y+18.);
 float fan=smoothstep(-.1,.1,cos(34.*a));
 vec3 c=mix(vec3(.045,.054,.16),vec3(.034,.24,.31),fan*.6+.22*power);
 c+=vec3(.12,.0,.01)*alarm;
 float d=x+y*.22;
 vec3 lacquer=mix(vec3(.04,.64,.65),vec3(.91,.065,.16),step(65.,d));
 if(d>57.)c=lacquer*(.68+.21*cos(d*.61));
 c=mix(c,vec3(1.,.73,.32),line(d-55.,1.)+line(d-66.,1.3));
 float r=x+.089*y-61.;
 if(r>0.)c=vec3(.06,.046,.13);
 if(r>4.)c=vec3(.59,.039,.08);
 c+=vec3(.72,.86,.96)*(line(r,2.)+.46*line(r-3.,1.4));
 float s=fract((y+5.)/16.);
 if(r>6.&&r<10.)c+=vec3(.94,.68,.24)*line(s-.5,.21)*(.68+.32*sin(time*2.+y*.08));
 return c;
}
