// A sheltered strait. Reflect the actual cliff edges in the moving water.
vec3 scene(vec2 uv){
 float q=time, z=max(.0,.4375-uv.y);
 float wind=.4+power+alarm;
 float chop=noise(vec2(uv.x*9.+sin(q),uv.y*105.+cos(q)));
 float ripple=sin(uv.y*255.+q*3.+chop*7.);
 vec2 p=uv;
 if(z>0.)p+=vec2((chop-.5)*(.05+.22*z)*wind,2.*z+(.006+.07*z)*ripple);
 float x=p.x, h=max(0.,p.y-.4375);
 vec2 sun=p-vec2(.55+.024*sin(q),.563+.036*cos(q));
 float r=length(sun);
 vec3 sky=mix(vec3(1.,.34,.14),vec3(.75,.16,.35),smoothstep(.0,.24,h));
 sky=mix(sky,vec3(.115,.075,.29),smoothstep(.13,.53,h));
 sky+=vec3(.48,.36,.065)*exp(-4.3*r);
 sky+=vec3(.34,.48,.65)*(1.-smoothstep(.111,.12,r));
 vec2 cloud=vec2(x*3.2+.22*sin(q),h*24.+.14*cos(q));
 float n=fbm(cloud);
 float veil=smoothstep(.49,.69,n+.1*alarm)*smoothstep(.025,.19,h);
 sky=mix(sky,vec3(.24,.09,.28)+vec3(.94,.32,.11)*line(n-.55,.16),veil*.86);
 for(int i=0;i<3;i++){
  float k=float(i), side=abs(x-.54)*2.;
  float hill=side*(.12+.105*noise(vec2(x*9.,k*5.)))-.032-k*.062;
  hill+=.04*noise(vec2(x*36.,k*3.))-.017;
  if(h<hill)sky=mix(vec3(.58,.17,.29),vec3(.085,.055,.17),k*.49);
 }
 if(z>0.){
  float strip=exp(-abs(sun.x+wind*.075*(chop-.5))*(12.+z*25.));
  sky=mix(sky*vec3(.88,.52,.62),vec3(.11,.065,.24),.32+z);
  sky+=vec3(1.,.65,.21)*strip*(.31+1.6*smoothstep(.25,.95,ripple));
  sky+=vec3(.24,.09,.12)*smoothstep(.85,1.,ripple);
 }
 // Migrating birds fold their wings in sequence.
 for(int i=0;i<5;i++){
  float k=float(i);
  vec2 b=uv-vec2(1.45-1.95*q/TAU+.065*k,.692+.031*sin(q+k*.5)+.028*abs(k-2.));
  float wing=abs(b.x)*(.22+.64*sin(q*(5.+floor(3.*power))+k*2.));
  sky=mix(sky,vec3(.12,.05,.16),line(b.y-wing,.011)*(1.-smoothstep(.019,.032,abs(b.x))));
 }
 return sky;
}
