// The reflected sky uses the same mountain silhouettes, displaced by ripples.
vec3 scene(vec2 uv){
 float q=time, pan=.055*sin(q), water=.29;
 vec2 p=uv;
 float z=max(0.,water-p.y);
 float rip=noise(vec2(uv.x*17.+cos(q),uv.y*108.+2.*sin(q)));
 if(z>0.)p=vec2(uv.x+.04*(rip-.5),water+z*.87+(rip-.5)*(.025+z*.23));
 float h=p.y-water;
 float x=p.x+pan;
 vec3 col=mix(vec3(.24,.35,.60),vec3(.012,.024,.10),smoothstep(.0,.54,h));
 col+=stars(p+vec2(pan*.1,0),24.);
 vec2 moon=p-vec2(.78-pan*.25,.73);
 col+=vec3(.55,.78,1.)*(line(length(moon),.24)*.46+1.-smoothstep(.059,.064,length(moon)));
 // Integrate several translucent folds of light, with fine vertical rays.
 for(int i=0;i<7;i++){
  float k=float(i)/7.;
  float u=x+k*.13+.08*sin(q+k);
  float wave=.3+.10*sin(u*6.+q)+.055*sin(u*13.-q)+.045*sin(u*20.+q)+.15*k;
  float edge=h-wave+.09*power;
  float rays=noise(vec2(u*62.,k+sin(q)))+.6*noise(vec2(u*110.,k));
  float glow=smoothstep(-.018,.024,edge)*exp(-max(0.,edge)*(10.-power*4.));
  vec3 tint=mix(vec3(.06,1.,.61),vec3(.54,.18,1.),smoothstep(.015,.23,edge));
  col+=mix(tint,vec3(1.,.13,.37),alarm*.7)*glow*rays*(.19+.23*power);
 }
 for(int i=0;i<3;i++){
  float k=float(i);
  float u=p.x+pan*(.25+.46*k);
  float rock=fbm(vec2(u*5.,k*7.+.3));
  float ridge=.04+(rock-.27)*.35+.15*abs(u-.48)-.058*k;
  if(h<ridge){
   vec3 base=mix(vec3(.12,.2,.34),vec3(.008,.04,.08),k*.49);
   float ice=smoothstep(.15,.23,h+.09*noise(vec2(u*42.,h*22.))-.04*k);
   col=base*(.55+rock)+ice*vec3(.32,.54,.67)*smoothstep(.3,.7,noise(vec2(u*22.,h*6.)));
  }
 }
 if(z>0.)col=col*vec3(.4,.69,.84)*(.45+rip)+vec3(.14,.46,.51)*smoothstep(.72,.96,rip);
 // Close conifers slide faster than the peaks.
 for(int i=0;i<2;i++){
  float u=uv.x+pan*(1.55+float(i)*.45);
  float seed=floor(u*14.)+float(i)*37.;
  float size=(.08+.31*hash(vec2(seed,2.)))*smoothstep(.20,.52,abs(u-.5));
  float y=uv.y-.1+.11*float(i);
  float w=(size-y)*(.11+.12*fract(y*36.));
  if(y<0. || (y<size && abs(fract(u*14.)-.5)<14.*w))col=vec3(.006,.021,.047);
 }
 return col;
}
