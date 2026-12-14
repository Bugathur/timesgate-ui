vec3 scene(vec2 uv){
  vec2 p=uv*2.-1.;
  float x=abs(p.x)+.33*sqrt(abs(p.y+.35));
  float bolus=pow(.5+.5*cos(7.*p.y+time*2.-3.*x),8.);
  float flute=pow(.5+.5*cos(68.*x-1.6*bolus),5.);
  float cuts=.5+.5*cos(244.*p.y+16.*x);
  return vec3(.012,.019,.04)+flute*(.55+.45*cuts)*(vec3(.11,.12,.13)+bolus*mix(vec3(.05,.56,.34),vec3(.74,.12,.02),alarm))
    +exp(-4.*dot(p,p))*mix(vec3(.0,.13,.09),vec3(.19,.02,.03),alarm)*(.45+.55*power);
}
