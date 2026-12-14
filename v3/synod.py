from relief import *
from impulses import *
from pathlib import Path
@lru_cache
def cast():
 a=cv.imread(str(Path(__file__).with_name('5.png')))[:,:,::-1]
 return [cv.resize(s,(128,128)) for r in np.vsplit(a,2) for s in np.hsplit(r,2)]
def art(w,d,t):
 p=2*pi*t
 wave=.5-.5*np.cos(p)
 a,b,c,h,e=metrics(d) if w==3 else [.3,control(d),.6,.3,.2]
 if w==4:a,c=pr(d)
 if w==2:h=severity(d)*.5
 x=X-64;y=Y-58
 r=np.hypot(x,y)
 angle=np.arctan2(y,x)
 sun=31+20*b+6*wave
 rays=(1+np.cos(angle*(23 if w==2 else 12)+p+np.sin(.12*r-p*2)))**4
 light=np.exp(-abs(r-sun)*.09)*(.7+.07*rays)
 out=light[...,None]*[176,68,16]
 def priest(k,x,y,size,force,tint):
  nonlocal out
  u=(X-x)*128/size+64
  v=(Y-y)*128/size+64
  s=cv.remap(cast()[k],u.astype('f'),v.astype('f'),1)
  heat=(70-v+15*np.sin(u*.21+p*3+v*.09)+9*np.cos(u*.5-p*4+v*.14))
  f=np.exp(-abs(u-64-10*np.sin(v*.12+p*2))*.075)*np.exp(-abs(heat-30*force)*.045)*force
  out=out*(1-np.minimum(1,s.max(2)/38))[...,None]+s*tint+f[...,None]*[480,154,23]
 if w<2:
  out*=.15
  for i,j,key,state,f in actors(w,d,t):
   priest(int(key*4),110 if not w or i==1 else 20,j,24+16*w,f,[.3,.3,.3] if state<0 else [1,.35,.32] if state==4 else [1,1.6,.5] if state in(2,3) else [1,1,1])
 elif w==4:
  priest(1,21,80-18*a*wave,76,a*wave,[1,1,1])
  priest(2,98,68,54+31*c,c*(1-wave),[1,1,1])
  out+=np.exp(-np.hypot(X-22-77*wave,Y-60+22*np.sin(pi*wave))*.22)[...,None]*[1200*a,400*c,60]
 elif w==3:
  priest(0,16,101-40*a,49,a,[1,1,1])
  priest(1,112,95-33*c,54,c,[1,1,1])
  priest(2,64,87,74+34*e,h+wave,[1,1,1])
 else:
  priest(3,64,100-21*b,95,wave+h,[1,1,1])
 return rgb(out)
