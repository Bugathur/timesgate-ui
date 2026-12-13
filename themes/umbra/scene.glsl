// Bent starlight and a turbulent rotating accretion disc.
vec3 scene(vec2 p){
 vec2 v=rot(-.34)*(p-vec2(.5,.52));
 float r=max(length(v),.001),q=time;
 float radius=.162+.055*power+.009*sin(q);
 vec2 lensed=v*(1.-radius*radius/(r*r));
 vec2 star=rot(.075*sin(q))*lensed;
 vec3 col=vec3(.027,.011,.068)+stars(star,21.)+stars(star+.11,39.)*.54;
 float dust=fbm(star*4.+vec2(4.,2.));
 col+=vec3(.38,.095,.46)*pow(dust,3.)*2.;
 vec3 hot=mix(vec3(1.,.37,.063),vec3(.16,.71,1.),power);
 hot=mix(hot,vec3(1.,.07,.15),alarm);
 float phi=atan(v.y,v.x);
 float bend=radius*exp(-abs(v.x)*5.);
 float d=length(vec2(v.x,(v.y-.045+bend*.42)*4.8));
 vec2 disk=vec2(v.x,(v.y-.045+bend*.42)*4.8);
 vec2 flow=rot(q+3.*d)*disk;
 float stream=fbm(flow*14.);
 float rings=.5+.5*sin(128.*d+5.*stream+2.*q);
 float band=exp(-d*2.7)*(1.-smoothstep(.33,.73,d));
 float doppler=1.+.62*cos(phi);
 float hide=smoothstep(radius-.005,radius+.005,r);
 col*=hide;
 col+=hot*exp(-12.*abs(r-radius))*hide*.54;
 float arc=radius+.028+.011*sin(3.*phi+q);
 float plasma=fbm(rot(-q)*v*18.);
 col+=hot*line(r-arc,.06)*plasma*1.7*hide;
 col+=vec3(1.,.94,.83)*line(r-radius,.014)*doppler;
 float front=max(hide,1.-smoothstep(-.02,.024,v.y));
 col+=front*doppler*band*(.43+.58*rings+1.6*stream)*hot;
 col+=front*vec3(1.,.89,.71)*line(disk.y,.067)*band*2.3;
 float spark=length(v-vec2(cos(q),sin(q))*radius);
 col+=vec3(1.,.94,.79)*exp(-27.*spark)*(1.+power*2.);
 return col;
}
