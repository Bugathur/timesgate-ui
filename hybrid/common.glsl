#version 300 es
precision highp float;
uniform float time, power, alarm;
out vec4 frag;
const float TAU=6.28318530718;
float hash(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){
 vec2 f=fract(p),i=floor(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
            mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){
 float s=0.,a=.53;
 for(int i=0;i<5;i++){
  s+=a*noise(p);
  p=mat2(1.63,1.22,-1.22,1.63)*p+13.4;
  a*=.49;
 }
 return s;
}
float line(float d,float w){return 1.-smoothstep(0.,w,abs(d));}
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float stars(vec2 p,float scale){
 vec2 g=p*scale;
 float n=hash(floor(g));
 float d=length(fract(g)-.5);
 return smoothstep(.87,1.,n)*line(d,.19)*(.7+.3*sin(time+n*320.));
}
vec3 scene(vec2 p);
void main(){
 vec2 uv=gl_FragCoord.xy/128.;
 vec3 rgb=scene(uv);
 rgb*=1.08-.72*dot(uv-.5,uv-.5);
 frag=vec4(clamp(rgb,0.,1.),1.);
}
