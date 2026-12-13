// Soft material glyphs drift through a typographic laboratory.
float glyph(vec2 p,float seed){
  float a=line(abs(p.x)-.055,.018);
  float b=line(abs(p.y)-.055,.018);
  float c=line(abs(p.x+p.y*.55)-.02,.016);
  float d=line(abs(p.x-p.y*.55)-.02,.016);
  return max(max(a,b),mix(c,d,step(.5,fract(seed*.73))));
}
vec3 scene(vec2 p){
  float q=time;
  vec3 ink=mix(vec3(.06,.018,.11),vec3(.015,.12,.13),p.y);
  float wave=fbm(p*4.+vec2(q*.25,-q*.17));
  vec3 warm=vec3(1.,.29,.34);
  vec3 cool=vec3(.12,1.,.72);
  vec3 material=mix(warm,cool,.5+.5*sin(q*.8+p.x*4.));
  ink+=material*wave*.045;
  for(int i=0;i<8;i++){
    float k=float(i);
    vec2 cell=vec2(fract(k*.19+.08),.18+fract(k*.47)*.67);
    vec2 local=p-cell;
    local=rot((k-3.)*.11+.08*sin(q+k))*local;
    local.x*=1.1+.45*sin(q*.5+k);
    float g=glyph(local,.7+k);
    float bevel=g-line(length(local)-.067,.014);
    vec3 base=mix(material,vec3(1.,.84,.5),.35+.4*hash(vec2(k,6.)));
    ink+=base*g*(.12+.32*power);
    ink+=base*max(0.,bevel)*(.18+.5*wave);
  }
  for(int i=0;i<5;i++){
    float k=float(i);
    float y=.13+k*.19+.028*sin(q*1.2+k);
    float rail=line(p.y-y,.006);
    float pulse=.5+.5*sin(q*3.-k*1.7+p.x*18.);
    ink+=mix(cool,warm,alarm)*rail*(.08+.24*pulse*power);
  }
  float cursor=line(p.x-(.5+.22*sin(q*.6)),.004);
  ink+=mix(cool,warm,alarm)*cursor*(.12+.35*power);
  ink+=vec3(1.,.04,.12)*alarm*(.35+.65*sin(q*5.)*.5)*line(length(p-vec2(.5,.5))-.31,.018);
  return ink;
}
