#version 310 es
precision highp float;
precision highp int;
layout(local_size_x=8,local_size_y=8) in;
layout(std430,binding=0) readonly buffer Source { uint src[]; };
layout(std430,binding=1) readonly buffer Times { float phases[]; };
layout(std430,binding=2) buffer Palette { uint lookup[]; };
layout(std430,binding=3) writeonly buffer Output { uint dst[]; };
uniform uint mode, count;
shared uint indices[64];

uint nearest(uint key) {
  vec3 center=vec3((key>>11)*8u+4u,((key>>5)&63u)*4u+2u,(key&31u)*8u+4u);
  float best=1e9;
  uint result=0u;
  for(uint i=0u;i<count;i++) {
    vec3 d=center-vec3(uvec3(src[i])>>uvec3(0,8,16)&255u);
    float dist=dot(d,d);
    if(dist<best){best=dist;result=i;}
  }
  return result;
}
vec3 over(vec3 bg,uint data) {
  vec4 fg=unpackUnorm4x8(data);
  return mix(bg,fg.rgb,fg.a);
}
vec3 rgb(uint c){return vec3((c>>16)&255u,(c>>8)&255u,c&255u)/255.;}
uint outrun(int i,float t) {
  int x=i%128,y=i/128;
  float a=6.28318530718*t;
  vec3 color=unpackUnorm4x8(src[i]).rgb;
  if(y<84){
    // Star phase, speed and cross mask occupy unused rows of the car texture.
    uint star=src[49152+i];
    if(star!=0u){
      float layer=float((star>>16)&3u);
      float p=.5+.5*cos(float(star&65535u)*6.28318530718/65535.+layer*a);
      bool cross=p>.8 && (star&0x40000u)!=0u;
      if(cross || (star&0x80000u)==0u)
        color=mix(color,rgb(cross || layer==3.?0xffe9f8u:0xffa29au),.18+.69*p);
    }
    color=over(color,src[16384+i]);
    if(y>=36)for(int l=0;l<2;l++){
      float z=6.28318530718*(float(x)/128.+t*float(1+l));
      float h=(8.+sin(3.*z)*4.+cos(6.*z)*3.+sin(z*14.)*2.)*(.3+abs(float(x)-64.)/54.);
      int d=y-int(floor(84.5-h))+l*3;
      if(d>=0 && d<26)color=rgb(d==0?(l==1?0xb74ebau:0xed77c1u):(l==1?0x251442u:0x682375u));
    }
  }else{
    for(int k=0;k<8;k++){
      float p=fract(t*2.+float(k)/8.);
      int d=y-int(floor(84.5+p*p*45.));
      if(d==0 || (d==1 && p>.8))color=rgb(p>.8?0xff5cbbu:0xb436a3u);
    }
    int u=x-int(floor(.5+sin(a)*9.));
    if(u>=0 && u<128)color=over(color,src[49152+y*128+u]);
  }
  if(y==83 || y==84)color=rgb(0x4ae5ffu);
  color=over(color,src[32768+i]);
  return packUnorm4x8(vec4(color,1.));
}
uint matrixRain(int i,float t){
  int x=i%128,y=i/128,column=(x-1)/6;
  vec3 color=rgb(0x000903u);
  if(x>=1 && column<21 && (x-1)%6<3){
    float offset=uintBitsToFloat(src[column*2]);
    int n=int(src[column*2+1]);
    int head=int(floor(.5+128.*fract(t*float(1+column%3)+offset)));
    int d=(head+4-y+128)%128,j=d/7;
    int bit=(4-d%7)*3+(x-1)%6;
    int v=(column*757+j*128363+(column+int(floor(t*4.)))%4*247)%32768;
    if(j<n && bit>=0 && (((v*37)&(1<<bit))!=0))
      color=rgb(j==0?0x99ffb5u:j==1?0x12e86du:2*j<n?0x00a84du:0x095334u);
  }
  return packUnorm4x8(vec4(over(color,src[32768+i]),1.));
}
uint bellows(int i,float t){
  int x=i%128,y=i/128,row=(y-18)/22;
  if(y<18 || x<41 || x>99)return src[i];
  float load=uintBitsToFloat(src[16384+row]);
  float end=49.+load*.33+(5.+load*.05)*sin(12.566370614*t+float(row)*.9);
  int dy=y-(29+row*22),dx=x-int(floor(end+.5));
  if(x<44 && dy>=-8 && dy<8)return 0xffcdf0ffu;
  if(dx>=0 && dx<5 && dy>=-9 && dy<9)return load>=90.?0xff6552ffu:0xffcdf0ffu;
  if(x<43 || dx>0 || dy>=9 || dy< -10)return src[i];
  vec3 seam=rgb(0x813539u);
  bool middle=dy>=-6 && dy<6;
  vec3 color=middle && dx<0?seam:unpackUnorm4x8(src[i]).rgb;
  float w=(end-43.)/6.;
  for(int j=0;j<6;j++){
    float l=43.+float(j)*w;
    if(float(x+1)<l-.5 || float(x)>l+w)continue;
    float coverage=0.;
    // Integrate the triangular folds over each pixel, then composite the seam.
    for(int s=0;s<8;s++){
      float u=(float(x)+(float(s)+.5)/8.-l)/w;
      if(u<0. || u>1.)continue;
      float h=1.-abs(2.*u-1.);
      coverage+=clamp(min(7.+4.*h+float(dy),6.+3.*h-float(dy)),0.,1.);
    }
    color=mix(color,rgb(j%2==0?0xffb132u:0xe85533u),coverage/8.);
    if(middle)color=mix(color,seam,max(0.,1.-abs(float(x)+.5-l)));
  }
  return packUnorm4x8(vec4(color,1.));
}
void main(){
  uvec3 p=gl_GlobalInvocationID;
  if(mode==0u){uint k=p.y*256u+p.x;lookup[k]=nearest(k);return;}
  uint i=p.y*128u+p.x,offset=p.z*16384u+i;
  uint c=mode==1u?src[offset]:mode<4u?outrun(int(i),phases[p.z]):mode<6u?matrixRain(int(i),phases[p.z]):bellows(int(i),phases[p.z]);
  // Match egl.cc's output allocation for every scene pair: even = RGBA, odd = indexed.
  if((mode & 1u)==0u){dst[offset]=c;return;}
  uint k=((c&248u)<<8)|((c>>5)&2016u)|((c>>19)&31u);
  uint j=gl_LocalInvocationIndex;
  indices[j]=lookup[k];
  barrier();
  if((j&3u)==0u)dst[offset>>2]=indices[j]|(indices[j+1u]<<8)|(indices[j+2u]<<16)|(indices[j+3u]<<24);
}
