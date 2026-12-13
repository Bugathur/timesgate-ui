// Out-of-focus glory hole behind iron shutters, scratched black marver below.
vec3 scene(vec2 uv){
  vec2 p=vec2(uv.x,1.-uv.y)*128.;
  float x=p.x,y=p.y;
  float heat=.65+.23*power+.12*alarm;
  vec3 ember=vec3(1.,.32-.19*alarm,.048);
  float r=length((p-vec2(120.,64.))*vec2(.85,1.));
  vec3 c=vec3(.025,.024,.044)+ember*.18*exp(-r*.021);
  float door=1.-smoothstep(27.,36.,r);
  float grille=smoothstep(.15,.83,cos(.28*x+.045*y));
  float fire=fbm(p*.046+vec2(.3*cos(time),.4*sin(time)));
  c+=heat*ember*(.46*line(r-35.,5.)+door*(.24+grille*fire*1.24));
  c+=vec3(.12,.28,.36)*line(x+6.-y*.19,12.)*(.25+.75*line(y-41.,54.));
  for(int i=0;i<18;i++){
    float k=float(i);
    vec2 a=vec2(hash(vec2(k,1.)),hash(vec2(k,2.)))*128.;
    float d=length(p-a),w=1.+5.*hash(a);
    c+=ember*(.12+.34*hash(a.yx))*(1.-smoothstep(.5*w,1.4*w,d)+.25*line(d-w,.9));
  }
  if(y>102.){
    float n=noise(p*vec2(.05,1.8))+.27*hash(p);
    c=vec3(.042,.037,.06)+n*(ember*line(x-104.,55.)*.38+vec3(.06,.14,.18)*line(x-19.,32.));
    c+=heat*ember*line(y-103.,1.4)*n;
  }
  return c+hash(p)*.014;
}
