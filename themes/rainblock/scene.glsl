vec3 scene(vec2 uv){
 vec2 p=uv*128.;
 float mist=exp(-abs(p.y-71.)*.033);
 vec3 c=vec3(.04,.035,.15)+mist*vec3(.35,.07,.45);
 for(int i=0;i<2;i++){
   float k=float(i), x=p.x+13.*k, b=floor(x/17.);
   float h=12.+33.*k+41.*fract(sin(53.*b+k)*271.);
   if(p.y>h && mod(x,17.)<16.){
     c=vec3(.055,.055,.18)*(1.55-k*.64);
     if(mod(x,4.)<2. && mod(p.y,6.)<2. && fract(sin(b+floor(p.y/6.))*89.)<.28+power*.4)
       c+=mix(vec3(.02,.26,.45),vec3(.55,.05,.22),alarm);
   }
 }
 float shaft=p.x+18.*sin(time+.035*p.y)-64.;
 float light=exp(-abs(shaft)*.08)*exp(-abs(p.y-75.)*.018);
 return c+light*mix(vec3(.03,.52,.9),vec3(.95,.05,.22),alarm);
}
