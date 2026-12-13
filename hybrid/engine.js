// Inputs are the same single-slide view models used by dashboard/renderer.
function signals(id,d) {
  const rows=d.rows || [];
  const sum=i=>rows.reduce((s,r)=>s+(r.agents?.[i]||0),0);
  const bad=rows.filter(r=>r.state==='down').length;
  const warn=rows.filter(r=>r.state==='warn').length;
  const peak=Math.max(0,...(d.metrics||[]).map(m=>m[1]||0));
  const e=d.entry;
  const [power,alarm]={
    uptime:[(2*bad+warn)/Math.max(1,rows.length),bad?1:warn ? .45:0],
    paseo:[(sum(0)+sum(1)*3+sum(2)*.3)/10,sum(3)?1:sum(1) ? .55:0],
    calendar:[d.clock?Number(d.clock.split(":")[0])/24:(d.progress||0)/100,d.urgent?1:d.warning ? .5:0],
    'host-resources':[peak/100,peak>=90?1:0],
    'github-activity':[e?(e.created+e.merged)/(d.week?80:16):0,e&&e.merged<e.previousMerged ? .35:0]
  }[id];
  return {power:Math.max(0,Math.min(1,power)),alarm:d.stale?1:alarm};
}
function hybrid(canvas,sources,fields={}){
  const surface=document.createElement('canvas');
  surface.width=surface.height=canvas.width=canvas.height=128;
  const gl=surface.getContext('webgl2',{alpha:false,antialias:false});
  if(!gl)throw Error('Для просмотра нужен WebGL 2');
  const g=canvas.getContext('2d');
  function compile(kind,source){
    const s=gl.createShader(kind);
    gl.shaderSource(s,source);
    gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  const vertex=compile(gl.VERTEX_SHADER,`#version 300 es
    void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`);
  const programs=new Map();
  for(const [name,source] of Object.entries(sources)){
    const p=gl.createProgram();
    gl.attachShader(p,vertex);
    gl.attachShader(p,compile(gl.FRAGMENT_SHADER,source));
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    programs.set(name,{p,locations:['time','power','alarm'].map(k=>gl.getUniformLocation(p,k))});
  }
  // Trusted lab only: raster masks and per-object attributes precede shading.
  const textures=new Map();
  return function draw(name,id,data,t,show=true,uniforms){
    const {p,locations}=programs.get(name);
    const {power,alarm}=uniforms||signals(id,data);
    gl.useProgram(p);
    const field=Object.hasOwn(fields,name) && fields[name];
    if(field){
      const {mask,objects}=field(id,data,t);
      if(!textures.has(p))textures.set(p,gl.createTexture());
      gl.bindTexture(gl.TEXTURE_2D,textures.get(p));
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,mask);
      gl.uniform4fv(gl.getUniformLocation(p,'objects[0]'),objects);
    }
    [2*Math.PI*(t%1),power,alarm].forEach((value,i)=>gl.uniform1f(locations[i],value));
    gl.drawArrays(gl.TRIANGLES,0,3);
    g.drawImage(surface,0,0);
    if(show&&!field){g.save();overlay(g,name,id,data,t);g.restore();}
  };
}

if(typeof module!=='undefined')module.exports={signals};
