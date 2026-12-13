uniform sampler2D density;
uniform vec4 objects[11];
vec3 signalColor(float n){
 return n==1.?vec3(.32,1.,.72):n==2.?vec3(1.,.82,.16):n==3.?vec3(1.,.15,.24):vec3(.56,.54,.69);
}
float disc(float d){return 1.-smoothstep(-.55,.55,d);}
vec3 sky(vec2 p){
 float y=p.y;
 vec3 c=mix(vec3(.066,.06,.24),vec3(.44,.16,.41),smoothstep(0.,83.,y));
 c=mix(c,vec3(1.,.36,.14),smoothstep(77.,105.,y));
 float r=length(p-vec2(79.,98.+2.*sin(time)));
 c+=vec3(.46,.29,.09)*exp(-r*.088)+vec3(.61,.72,.56)*disc(r-9.);
 float shore=abs(p.x-73.)*.19+noise(vec2(p.x*.095,7.))*5.;
 c=mix(c,vec3(.34,.094,.25),disc(108.-shore-y));
 c=mix(c,vec3(.084,.041,.17),disc(112.-shore*.95-y));
 return c;
}
vec3 scene(vec2 uv){
 vec2 p=vec2(uv.x,1.-uv.y)*128.;
 float z=p.y-105.,q=time;
 float wave=sin(p.y*2.7+q*3.+4.*noise(vec2(p.x*.13,p.y+sin(q))));
 vec2 s=z>0.?vec2(p.x+wave*z*.43,105.-z*.82+wave*1.6):p;
 vec3 c=sky(s);
 if(z>0.){
  c=mix(c*vec3(.91,.48,.53),vec3(.07,.04,.22),.27+z*.028);
  c+=vec3(.99,.53,.18)*smoothstep(.0,.9,wave)*exp(-abs(s.x-79.)*.088);
 }
 float mode=objects[5].x,git=mode==1.?1.:0.;
 vec2 wind=vec2(cos(q),sin(q));
 float billow=noise(p*.44+wind*.65);
 vec2 coord=p+.84*(vec2(billow,noise(p*.56-wind*.7))-.5);
 vec3 core=texture(density,coord/128.).rgb;
 vec3 haze=vec3(0.);
 for(int j=0;j<8;j++){
  float a=float(j)*TAU/8.;
  haze+=texture(density,(coord+vec2(cos(a),sin(a))*(1.55+1.4*billow))/128.).rgb*.125;
 }
 vec3 light=vec3(1.,.9,.76);
 float fog=0.,rim=0.;
 for(int i=0;i<5;i++){
  vec4 o=objects[i];if(o.x==0.)continue;
  float k=float(i), len=o.y*(40.-git*19.);
  if(z>0.)c+=light*.075*o.y*line(s.x-o.w-len*.5,12.)*abs(wave);
  if(abs(p.y-o.x)>17.)continue;
  float h=p.y-o.x;
  if(abs(h)<10. && o.z==-1.)light=vec3(1.,.45,.29);
  if(abs(h)<10. && o.z==-2.)light=vec3(.67,.62,.76);
  if(o.y<=0.)continue;
  float dist=100.;
  float radiance=0.;
  for(int j=0;j<8;j++){
   float u=float(j)/7.,a=q+u*5.+k*3.;
   vec2 v=vec2(o.w+u*len,o.x+sin(a)*1.25+2.);
   float size=(2.+sin(u*3.14)*(3.+git*2.)+1.4*cos(a*2.))*(.67+.4*o.y);
   vec2 local=(p-v)*vec2(.73,1.);
   float shell=length(local)-size;
   if(shell<dist){
    dist=shell;
    radiance=.42+.31*local.y/size+.17*local.x/size+.16*cos(a);
   }
  }
  dist+=.86*(billow-.5);
  float volume=disc(dist);
  fog=max(fog,volume*(.42+.2*billow));
  c=mix(c,mix(vec3(.32,.18,.42),vec3(1.,.79,.59),radiance),volume);
  rim=max(rim,line(dist,.95)*smoothstep(-1.,3.,h));
 }
 float mass=max(core.r,core.g),halo=max(haze.r,haze.g);
 // Construct soft volumes from neighbouring glyph samples. Light from below.
 float vapor=0.,shine=0.;
 for(int i=0;i<16;i++){
  float a=float(i)*2.39996;
  vec2 stepv=vec2(cos(a),sin(a))*sqrt(float(i)+.5)*.8;
  vec2 m=texture(density,(coord+stepv)/128.).rg;
  float puff=max(m.x,m.y)-length(stepv)*(.23+.14*billow);
  vapor=max(vapor,puff);
  shine=max(shine,puff-stepv.y*.16);
 }
 c=mix(c,vec3(.61,.33,.48),max(.36*fog,smoothstep(.02,.53,vapor)*.77));
 c+=rim*vec3(.43,.39,.19)+vec3(.4,.22,.11)*max(0.,shine-vapor);
 if(mode==3.){
  light=p.x<62.5?vec3(.34,.81,1.):p.x<83.5?signalColor(2.):p.x<104.5?signalColor(1.):vec3(1.,.31,.41);
  for(int i=0;i<3;i++){
   vec4 row=objects[6+i];if(row.x==0.)continue;
   float d=p.y-row.x-9.-sin(p.x*.15+q+float(i));
   float trail=1.-smoothstep(3.+min(row.y,9.)*4.,8.+min(row.y,9.)*4.,p.x);
   c+=vec3(.38,.25,.32)*trail*line(d,1.8);
   if(row.z>0.)c+=vec3(.5,.27,.03)*line(length(p-vec2(73,row.x))-9.,1.4)*(.7+.3*cos(q*2.));
  }
 }
 vec3 material=mix(vec3(1.,.94,.85),light,core.g*(mode==3.?1.:.77));
 c=mix(c,material*(.85+.28*billow)+.21*halo,smoothstep(.02,.72,mass));
 c=mix(c,vec3(1.,.81,.51),smoothstep(.05,.81,core.b));
 if(mode==4.&&objects[5].z>0.)c+=vec3(.8,.55,.3)*line(p.y-73.-.55*sin(q+p.x*.15),1.25)*step(p.x,128.*objects[5].z);
 if(mode==2.)for(int i=0;i<5;i++){
  vec4 row=objects[6+i];if(row.w==0.)continue;
  float dy=p.y-row.w;
  int j=int(floor((p.x-54.)/5.));
  if(j>=0&&j<14){
   float n=mod(floor((j<7?row.y:row.z)/exp2(float(j%7)*2.)),4.);
   float a=float(i)+float(j)*.34+q;
   float r=length(vec2(p.x-56.5-5.*float(j),dy-2.*sin(a)));
   c=mix(c,signalColor(n),disc(r-(j==13?2.3:1.75)));
  }
  float r=length(vec2(p.x-48.,dy));
  c=mix(c,signalColor(row.x),disc(r-3.4));
  c+=signalColor(row.x)*.5*line(r-4.9,1.)*(.6+.4*sin(q*2.));
 }
 // Sails and hull occult the sun; reflected hull breaks up on the ripples.
 float bx=155.*fract(q/TAU+mode*.19)-14.,by=114.+1.2*sin(3.*q);
 vec2 b=p-vec2(bx,by);
 float wake=line(b.y-1.-.085*abs(b.x),1.)*smoothstep(-26.,-8.,b.x)*(1.-smoothstep(-7.,-4.,b.x));
 c+=vec3(.9,.48,.26)*wake*(.6+.4*wave);
 if(b.y>1.){b.y=1.-(b.y-1.)*1.7;b.x+=2.*wave;}
 b.x+=b.y*.055*sin(q*3.);
 float hull=max(abs(b.x)-8.+b.y*1.6,abs(b.y)-1.4);
 float sail=max(max(-b.y-18.,b.y+2.7),abs(b.x+1.)-(18.+b.y)*.39);
 if(b.x>0.)sail=max(max(-14.-b.y,b.y+2.7),b.x-(14.+b.y)*.65);
 sail=max(sail,1.3-abs(b.x));
 float boat=min(hull,min(sail,max(abs(b.x)-.48,abs(b.y+9.)-10.)));
 c=mix(c,vec3(.038,.021,.104),disc(boat)*(p.y>by+1.?.52:1.));
 return c;
}
