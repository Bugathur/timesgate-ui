// Shallow lagoon, two travelling foam fronts and backlit limestone islands.
vec3 scene(vec2 uv){
 vec2 p=vec2(uv.x,1.-uv.y)*128.;
 float x=p.x,y=p.y,q=time;
 vec3 sky=mix(vec3(.09,.62,.94),vec3(.88,.98,.89),smoothstep(0.,52.,y));
 float sun=length(p-vec2(95.,24.));
 sky+=vec3(.75,.35,.01)*exp(-sun*.065);
 sky=mix(sky,vec3(1.,.98,.67),1.-smoothstep(11.,12.,sun));
 float cloud=fbm(vec2(.037*x+.22*sin(q),y*.125+.07*cos(q)));
 sky=mix(sky,vec3(1.,.99,.91),smoothstep(.51,.68,cloud)*smoothstep(24.,38.,y));
 for(int i=0;i<2;i++){
  float k=float(i),u=i==0?x:128.-x;
  float peak=(1.-smoothstep(0.,47.-k*11.,u))*(16.+9.*noise(vec2(u*.18,5.+k)));
  float edge=y-52.+peak;
  if(edge>0.&&y<53.)sky=mix(vec3(.07,.45,.52),vec3(.34,.72,.44),line(edge,4.)*noise(p*.56));
 }
 if(y<52.)return sky;
 float water=y-52.;
 float surf=92.+6.*sin(x*.044+.4)+4.*sin(2.*q+x*.045)+2.*cos(q-x*.062)+alarm*3.;
 float swell=noise(vec2(x*.13+.28*sin(q),y*.9+1.5*cos(q)));
 float grain=hash(floor(p));
 float d=y-surf+(grain-.5)*1.6;
 vec3 sand=mix(vec3(1.,.72,.38),vec3(1.,.91,.65),smoothstep(0.,16.,d))*(.96+.07*grain);
 if(d>2.)return sand;
 vec3 sea=mix(vec3(.015,.39,.66),vec3(.025,.84,.8),smoothstep(0.,16.,water));
 sea=mix(sea,vec3(.66,.97,.8),smoothstep(16.,47.,water));
 float caustic=noise(vec2(x*.18+sin(q),y*.39+cos(q)));
 sea+=vec3(.14,.08,.04)*line(caustic-.54,.069);
 sea+=vec3(1.,.91,.52)*smoothstep(.64,.91,swell)*(.25+.85*line(x-95.,26.));
 float front=fract(water*.053-q/TAU*2.+.13*sin(x*.047)+.07*swell);
 sea+=vec3(.52,.38,.27)*line(front-.52,.075)*smoothstep(.22,.62,swell);
 vec3 color=mix(sea,sand,smoothstep(-1.,1.,d));
 return mix(color,vec3(.98,1.,.97),max(line(d,2.7),line(d+3.+2.*swell,1.3)*swell));
}
