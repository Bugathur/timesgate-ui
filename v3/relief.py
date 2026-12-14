import numpy as np, cv2 as cv
from PIL import Image,ImageFont,ImageDraw
from functools import lru_cache
Y,X=np.mgrid[:128,:128].astype('f')
pi=np.pi
def rgb(v):return np.clip(v,0,255).astype('uint8')
@lru_cache(1024)
def mask(s,width,height,face=0):
 f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVu'+['SansCondensed-Bold','Serif-Bold','SansMono-Bold','SansCondensed-Oblique','SerifCondensed-BoldItalic'][face%5]+'.ttf',80)
 x,y,r,b=f.getbbox(s)
 im=Image.new('L',(max(1,r-x),max(1,b-y)))
 ImageDraw.Draw(im).text((-x,-y),s,255,font=f)
 return cv.resize(np.asarray(im),(width,height),interpolation=cv.INTER_AREA).astype('f')/255
def metal(base,s,t,y=40,h=36,style=0,debug=False):
 a=np.zeros_like(X);a[y:y+h,4:124]=mask(s,120,h,style)
 z=cv.distanceTransform((a>.45).astype('uint8'),2,5)
 z=cv.GaussianBlur(np.sqrt(z), (5,5),.72)
 u,v=np.gradient(z)
 l=np.sin(2*pi*t+style)
 n=np.sqrt(1+u*u*5+v*v*5)
 f=(1+u*2+v*l*2)/n
 q=np.cos(9*u+v*5+Y*.17+l*2)
 env=np.array([[45,136,240],[255,145,35],[35,235,192],[233,55,98],[170,110,255]])[style%5]
 light=np.maximum(f,0)*.46+q*.22+.38
 c=68+light[...,None]*env+180*np.maximum(q,0)[...,None]**6
 if style%3==1:c=env*(.8+.28*np.sin(Y*.65+t*pi*2))[...,None]+190*z[...,None]/3
 if style%3==2:c=base*.36+env*np.clip(z,0,1)[...,None]+140*np.abs(u[...,None])
 # Optical and pigment passes share the height field, not the surface response.
 if style==3:
  veins=np.sin(Y*.82+np.sin(X*.13+2*pi*t)*3+z*2)**8
  c=(.62+.23*z)[...,None]*[250,220,172]-veins[...,None]*[12,89,79]
 if style==4:
  c=base*.26+np.array([255,202,105])*(.75+.27*f[...,None])+62*np.sin(Y*.15+l)[...,None]
 if style==5:
  c=np.array([255,99,19])+np.minimum(z**3,3)[...,None]*[22,57,38]+80*np.maximum(q[...,None],0)
 if style==6:
  c=(.8+.2*np.sin(1.7*X+Y+l*4))[...,None]*[255,119,197]+(np.sin(Y*2-X+l*5)**4)[...,None]*[0,135,81]
 if style==7:
  c=np.array([255,231,173])*(.94+.06*np.sin(X*13+Y*83))[...,None]
 if style==8:
  c=cv.remap(base,X+u*12,Y+v*12,1,borderMode=2)*.48+np.array([88,184,238])+np.floor(f*3)[...,None]*19
 if style==9:
  c=np.array([235,164,43])*(.85+.22*np.cos(Y*.4+l+z*3))[...,None]+np.maximum(q[...,None],0)**3*124
 if debug:return rgb(np.stack((z*85,127+u*110,127+v*110),2))
 out=base*(1-.86*cv.GaussianBlur(np.roll(a,(6,int(l*4)),(0,1)),(11,11),2))[...,None]
 for k in range([5,4,2,3,2,4,1,1,3,5][style],0,-1):
  m=np.roll(a,(k,k//2),(0,1))[...,None]
  out=out*(1-m)+m*(env*(.08+.34*(k%2)))
 return rgb(out*(1-a[...,None])+c*a[...,None])
def sky(t):
 r=np.hypot(X-66,Y-56)
 b=np.arctan2(Y-56,X-66)
 s=2*pi*t
 q=310/(r+3)+2*s
 a=b*12+s
 rib=np.maximum(np.cos(q),0)**10
 tile=np.maximum(np.sin(a+.6*np.sin(q)),0)**16
 l=(.13+.7*rib+.62*tile)*np.minimum(r/48,1)
 return rgb(l[...,None]*[52,102,171]+(rib*tile)[...,None]*[255,216,118]+np.exp(-abs(r-39-22*np.sin(s))*.21)[...,None]*[255,74,16])
if __name__=='__main__':
 from encode import encode
 from encode import CYCLE
 print(encode(np.stack([metal(sky(i/CYCLE),'14:42',i/CYCLE) for i in range(CYCLE)]),'/tmp/a.gif',5))
