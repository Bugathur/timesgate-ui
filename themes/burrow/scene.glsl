// Torn strata, mica and the fine roots behind the puppet stage.
vec3 scene(vec2 uv){
  vec2 p=128.*vec2(uv.x,1.-uv.y);
  float grain=hash(floor(p));
  float clay=fbm(p*vec2(.036,.105));
  float seam=fract(p.y*.067+clay*1.6);
  float light=1.-length(uv-.5);
  vec3 c=mix(vec3(.16,.069,.112),vec3(.62,.27,.12),clay*light+.19*seam);
  c+=vec3(.11,.055,.009)*smoothstep(.88,1.,seam);
  c+=light*vec3(.135*alarm,.048*power,.01);
  for(int i=0;i<2;i++){
    float x=i==0?p.x:128.-p.x;
    float y=p.y+float(i)*17.;
    float a=8.+4.*sin(y*.092)+2.*cos(y*.18);
    float d=x-a;
    float twig=d-mod(y,31.)*.62+2.*sin(y*.28);
    if(abs(d)<2.4||abs(twig)<1.4-mod(y,31.)*.042)
      c=mix(vec3(.26,.108,.088),vec3(.8,.42,.18),line(d-1.,2.)+.46*line(twig,1.));
  }
  c+=(grain-.5)*.064+step(.986,grain)*.14;
  return c+vec3(.8,.52,.16)*stars(uv,12.);
}
