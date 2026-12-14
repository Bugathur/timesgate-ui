// Private Node addon. One worker, one persistent headless GLES compute context.
#include <node_api.h>
#include <EGL/egl.h>
#include <EGL/eglext.h>
#include <GLES3/gl31.h>
#include <cstring>
#include <stdexcept>
#include <string>

namespace {
GLuint program, buffers[4];
constexpr size_t pixels = 128*128, batch = 32;
void check(bool ok, const char* message) {
  if (!ok) throw std::runtime_error(message);
}
void* bytes(napi_env env, napi_value value, size_t required) {
  void* data;
  size_t size;
  check(napi_get_buffer_info(env,value,&data,&size)==napi_ok && size==required,"Bad GPU buffer");
  return data;
}
void upload(int slot, size_t size, const void* data) {
  glBindBuffer(GL_SHADER_STORAGE_BUFFER,buffers[slot]);
  glBufferData(GL_SHADER_STORAGE_BUFFER,size,data,GL_DYNAMIC_COPY);
  glBindBufferBase(GL_SHADER_STORAGE_BUFFER,slot,buffers[slot]);
}
napi_value init(napi_env env, napi_callback_info info) try {
  size_t n=1;
  napi_value source, result;
  napi_get_cb_info(env,info,&n,&source,nullptr,nullptr);
  check(n==1 && !program,"Expected one shader at startup");
  auto query = (PFNEGLQUERYDEVICESEXTPROC)eglGetProcAddress("eglQueryDevicesEXT");
  EGLDeviceEXT devices[16]; EGLint count=0;
  check(query && query(16,devices,&count),"EGL device enumeration failed");
  EGLDisplay display=EGL_NO_DISPLAY;
  for(int i=0;i<count;i++) {
    auto d=eglGetPlatformDisplay(EGL_PLATFORM_DEVICE_EXT,devices[i],nullptr);
    if(!d || !eglInitialize(d,nullptr,nullptr)) continue;
    if(strstr(eglQueryString(d,EGL_VENDOR),"NVIDIA")) { display=d; break; }
    eglTerminate(d);
  }
  check(display!=EGL_NO_DISPLAY,"No NVIDIA EGL display");
  EGLint attrs[]={EGL_SURFACE_TYPE,EGL_PBUFFER_BIT,EGL_RENDERABLE_TYPE,EGL_OPENGL_ES3_BIT,EGL_NONE};
  EGLConfig config;
  check(eglChooseConfig(display,attrs,&config,1,&count) && count,"No EGL config");
  EGLint version[]={EGL_CONTEXT_MAJOR_VERSION,3,EGL_CONTEXT_MINOR_VERSION,1,EGL_NONE};
  auto ctx=eglCreateContext(display,config,EGL_NO_CONTEXT,version);
  check(ctx && eglMakeCurrent(display,EGL_NO_SURFACE,EGL_NO_SURFACE,ctx),"EGL context failed");
  auto renderer=(const char*)glGetString(GL_RENDERER);
  check(renderer && strstr(renderer,"NVIDIA"),"Not an NVIDIA hardware renderer");
  char text[32768], log[2048]={}; size_t len;
  check(napi_get_value_string_utf8(env,source,text,sizeof text,&len)==napi_ok && len<sizeof(text)-1,"Bad shader");
  auto shader=glCreateShader(GL_COMPUTE_SHADER);
  const char* src=text;
  glShaderSource(shader,1,&src,nullptr);
  glCompileShader(shader);
  GLint ok;
  glGetShaderiv(shader,GL_COMPILE_STATUS,&ok);
  if(!ok){ glGetShaderInfoLog(shader,sizeof log,nullptr,log); throw std::runtime_error(log); }
  program=glCreateProgram(); glAttachShader(program,shader); glLinkProgram(program);
  glDeleteShader(shader);
  glGetProgramiv(program,GL_LINK_STATUS,&ok);
  if(!ok){ glGetProgramInfoLog(program,sizeof log,nullptr,log); throw std::runtime_error(log); }
  glUseProgram(program); glGenBuffers(4,buffers);
  upload(2,65536*4,nullptr);
  check(!glGetError(),"GL setup failed");
  napi_create_string_utf8(env,renderer,NAPI_AUTO_LENGTH,&result);
  return result;
} catch(const std::exception& e){napi_throw_error(env,nullptr,e.what());return nullptr;}

// 0: build RGB565 lookup. 1: Canvas -> indices. Pairs 2/3,4/5,6/7: scene RGBA/indices.
napi_value run(napi_env env, napi_callback_info info) try {
  napi_value args[4], result;
  size_t n=4; uint32_t mode, count;
  napi_get_cb_info(env,info,&n,args,nullptr,nullptr);
  check(program && n==4 && napi_get_value_uint32(env,args[0],&mode)==napi_ok && mode<=7 &&
    napi_get_value_uint32(env,args[1],&count)==napi_ok && count && count<=(mode?batch:127),"Bad dispatch");
  size_t input=mode==0?count*4:(mode==1?count:4)*pixels*4;
  upload(0,input,bytes(env,args[2],input));
  if(mode>=2) upload(1,count*4,bytes(env,args[3],count*4));
  size_t output=mode?count*pixels*(mode%2?1:4):0;
  upload(3,output?output:4,nullptr);
  glUniform1ui(glGetUniformLocation(program,"mode"),mode);
  glUniform1ui(glGetUniformLocation(program,"count"),count);
  glDispatchCompute(mode?16:32,mode?16:32,mode?count:1);
  glMemoryBarrier(GL_SHADER_STORAGE_BARRIER_BIT|GL_BUFFER_UPDATE_BARRIER_BIT);
  check(!glGetError(),"GL dispatch failed");
  if(!output){napi_get_undefined(env,&result);return result;}
  auto data=glMapBufferRange(GL_SHADER_STORAGE_BUFFER,0,output,GL_MAP_READ_BIT);
  check(data,"GL readback failed");
  auto rc=napi_create_buffer_copy(env,output,data,nullptr,&result);
  check(glUnmapBuffer(GL_SHADER_STORAGE_BUFFER) && rc==napi_ok,"GPU transfer failed");
  return result;
} catch(const std::exception& e){napi_throw_error(env,nullptr,e.what());return nullptr;}
}
NAPI_MODULE_INIT(){
  napi_property_descriptor methods[]={{"init",nullptr,init},{"run",nullptr,run}};
  napi_define_properties(env,exports,2,methods);
  return exports;
}
