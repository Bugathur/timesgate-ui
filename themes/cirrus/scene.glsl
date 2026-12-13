// Only the distant shore and water are baked. The live field owns the sky lettering.
float disc(float d){return 1.-smoothstep(-.55,.55,d);}
vec3 scene(vec2 uv){
 vec2 p=vec2(uv.x,1.-uv.y)*128.;
 float z=p.y-105.,q=time;
 float wave=sin(p.y*2.7+q*3.+4.*noise(vec2(p.x*.13,p.y+sin(q))));
 vec2 s=z>0.?vec2(p.x+wave*z*(.37+.12*power),105.-z*.82+wave*1.6):p;
 float y=s.y;
 vec3 c=mix(vec3(.066,.06,.24),vec3(.44,.16,.41),smoothstep(0.,83.,y));
 c=mix(c,vec3(1.,.36,.14),smoothstep(77.,105.,y));
 float r=length(s-vec2(79.,98.+2.*sin(time)));
 c+=vec3(.46,.29,.09)*exp(-r*.088)+vec3(.61,.72,.56)*disc(r-9.);
 float shore=abs(s.x-73.)*.19+noise(vec2(s.x*.095,7.))*5.;
 c=mix(c,vec3(.34,.094,.25),disc(108.-shore-y));
 c=mix(c,vec3(.084,.041,.17),disc(112.-shore-y));
 if(z>0.){
  c=mix(c*vec3(.91,.48,.53),vec3(.07,.04,.22),.27+z*.028);
  c+=vec3(.99,.53,.18)*smoothstep(.0,.9,wave)*exp(-abs(s.x-79.)*.088);
 }
 float bx=155.*q/TAU-14.,by=114.+1.2*sin(3.*q);
 vec2 b=p-vec2(bx,by);
 c+=vec3(.9,.48,.26)*line(b.y-1.-.085*abs(b.x),1.)*smoothstep(-26.,-8.,b.x)*(1.-smoothstep(-7.,-4.,b.x))*(.6+.4*wave);
 if(b.y>1.){b.y=1.-(b.y-1.)*1.7;b.x+=2.*wave;}
 b.x+=b.y*.055*sin(q*3.);
 float hull=max(abs(b.x)-8.+b.y*1.6,abs(b.y)-1.4);
 float sail=max(max(-b.y-18.,b.y+2.7),abs(b.x+1.)-(18.+b.y)*.39);
 if(b.x>0.)sail=max(max(-14.-b.y,b.y+2.7),b.x-(14.+b.y)*.65);
 sail=max(sail,1.3-abs(b.x));
 float boat=min(hull,min(sail,max(abs(b.x)-.48,abs(b.y+9.)-10.)));
 return mix(c,vec3(.038,.021,.104),disc(boat)*(p.y>by+1.?.52:1.));
}
