vec3 scene(vec2 uv){
  float a=uv.x+.39*uv.y+.04*sin(time+5.*uv.x)+.013*sin(2.*time-11.*uv.y);
  float shafts=pow(.5+.5*cos(31.*a+sin(54.*a)),5.);
  return vec3(.01,.05,.16)+vec3(.04,.54,.75)*exp(-2.6*(1.-uv.y))*(.6+shafts+.2*power)+vec3(.22,.03,.01)*alarm*shafts;
}
