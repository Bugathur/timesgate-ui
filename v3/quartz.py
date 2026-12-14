"""Grow twinned quartz from seed points. Orthographic depth of prism and pyramidal cap."""
from math import sin,cos,tau
import numpy as np
import cv2
from impulses import actors,pr,control,severity,metrics
y,x=np.mgrid[:256,:256].astype('f')*.5
def rgb(v):return np.array(v,'f')
opal=rgb((45,224,207)); lilac=rgb((188,107,248)); ruby=rgb((255,31,76)); gold=rgb((255,176,39))
base=np.maximum(0,1-np.hypot(x-56,y-80)/81)[...,None]**3*rgb((69,76,151))+rgb((6,7,32))
base[np.random.default_rng(42).random(x.shape)<.002]+=112
def art(w,d,t):
    img=base.copy()
    p=t*tau
    def spike(ox,oy,r,h,a,c,phase=0):
        if h<2:return
        sa,ca=sin(a),cos(a)
        ex,ey=ox+h*sa,oy-h*ca
        sl=np.s_[max(0,int(2*(min(oy,ey)-r))):max(0,int(2*(max(oy,ey)+r))+1),max(0,int(2*(min(ox,ex)-r))):max(0,int(2*(max(ox,ex)+r))+1)]
        dx=x[sl]-ox;dy=y[sl]-oy
        v=dx*sa-dy*ca;u=(dx*ca+dy*sa)/r
        # project hexagonal faces, then intersect with tapered termination
        shear=.25*sin(phase+p)
        z=np.minimum(1-shear*u,1.66-1.6*abs(u))
        cap=(h-v)/r*.7-abs(u)*.56
        mask=(abs(u)<1)&(v>0)&(cap>0)
        z=np.minimum(z,cap)
        face=cap<=z
        internal=np.sin(5.3*z+v*.083+phase)+.45*np.cos(8*u-3*z+phase)
        L=.35+.26*internal+.36*v/h+.21*(u>0)+.24*face-.29*(u<-.38)
        edge=(abs(u)>.91)|(abs(cap-.98+shear*u)<.042)|(abs(z-1.66+1.6*abs(u))<.035)&(abs(u)<.47)
        shine=np.maximum(0,np.cos(6*u+z-2*p-phase))**24
        pigment=np.maximum(.07,L)[...,None]*c+(.13+.48*shine+edge*.78+face*.24)[...,None]*rgb((159,181,214))
        img[sl][mask]=(.14*img[sl]+.82*pigment)[mask]
    if w<2:
        for i,oy,k,s,f in actors(w,d,t):
            ox=107 if not w else (22 if i!=1 else 105)
            size=12 if not w else 20
            color={-1:rgb((57,57,57)),3:gold,2:gold,4:ruby,0:lilac,5:lilac}.get(s,opal)
            for j in [-2,2,-1,1,0]:
                a=j*(.47+k*.32)+(f-.5)*(1 if s==3 else .36)
                spike(ox+j*(4 if s==4 else 1),oy+size*.7,size*(.21+k*.14),size*(.84+f)*(1-.13*abs(j)),a,color if j%2==0 else lilac,k+j)
    elif w==2:
        f=control(d);q=severity(d)
        for j in range(19):
            a=j*tau/19
            size=46+16*cos(a*3+p)+14*f+11*q
            spike(64+82*sin(a),64-82*cos(a),10+5*cos(a*5),size,a+tau/2,ruby if q==2 else gold if q==1 else opal if j%2 else lilac,a)
    elif w==3:
        A,B,C,D,E=metrics(d)
        for j in range(11):
            a=(j-5)*.24
            spike(64+30*sin(a),124,6+6*B,19+E*55+14*sin(p+j),a,lilac if E<.9 else ruby,j)
        for sign,g in ((1,C),(-1,A)):
            for j in range(3):
                spike(65+sign*(4+j*6),111,8+B*8+3*j,36+g*60+13*sin(p-j),sign*(.19+j*.24+.09*sin(p)),ruby if g>=.9 else lilac if sign==1 else opal,j)
        spike(62,115,8+14*B,40+29*D+17*cos(p),.16*sin(p),opal*(1-D)+gold*D if D<.9 else ruby,1)
    else:
        a,b=pr(d)
        for j in range(10):
            side=(-1)**j
            spike(64+side*64,90-j*3,6+12*b,19+60*a+24*sin(p-.22*j),-side*(1.15+.09*j),lilac if side==1 else opal,j)
        for j in range(5):
            spike(64,91,5+5*b,14+b*47+11*sin(p-2),.49*(j-2),gold,j)
    img+=cv2.GaussianBlur(np.maximum(img-207,0),(15,15),3)*.65
    return cv2.resize(img.clip(0,255).astype('uint8'),(128,128),interpolation=cv2.INTER_AREA)
