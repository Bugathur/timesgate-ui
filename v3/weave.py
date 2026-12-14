"""Loom of light. Integrate additive radiance from densely sampled parametric yarn."""
import numpy as np
from math import tau,sin,cos
import cv2
from impulses import actors,pr,control,severity,metrics
S,C=np.sin,np.cos
indigo=(69,95,255); fire=(255,48,19);rose=(240,27,110);sun=(255,140,26);aqua=(11,202,163)
def art(w,d,t):
    p=t*tau
    buf=np.zeros((128,128,3),'f')
    def threads(n,length,warp,rgb,power=1):
        u,v=np.mgrid[0:1:complex(length),-1:1:complex(n)].astype('f')
        x,y,z=warp(u,v)
        x,y=np.broadcast_to(x,u.shape),np.broadcast_to(y,u.shape)
        i=x.astype('i');j=y.astype('i')
        mask=(x>=0)&(x<127)&(y>=0)&(y<127)
        idx=(i+128*j)[mask]
        f=(x-i)[mask];g=(y-j)[mask]
        light=(.22+.78*C(1.7*z+u*5)**2)*(.54+.46*C(v*55)**2)
        weight=np.broadcast_to(light,u.shape)[mask]
        total=sum(np.bincount(idx+k,weights=weight*b,minlength=16384) for k,b in ((0,(1-f)*(1-g)),(1,f*(1-g)),(128,(1-f)*g),(129,f*g)))
        buf[:]+=total.reshape(128,128,1).astype('f')*np.array(rgb,'f')*(power*.12)
    if w<2:
        for i,y,k,s,f in actors(w,d,t):
            scale=10 if not w else 18
            color={2:sun,3:sun,4:fire,-1:(60,59,61),5:indigo,0:indigo}.get(s,aqua)
            def warp(u,v):
                a=tau*u+p+.47*S(2*tau*u-p)
                b=(2+int(k*4))*a+f*3+v+.4*S(p)
                r=scale*(.47+f*.42+.21*C(b)+v*.14)
                return 105+r*S(a)+v*(10 if s==4 else 3),y+r*C(a)+scale*.29*S(b+v),S(a)*C(b)
            threads(32,165,warp,color,1.44)
            threads(18,162,lambda u,v:(102*u,y+scale*(.45*S(9*u-p+k*6+v)+v*.24)*(1+f),u*5+v),rose if s==4 else sun if s==2 else indigo,1.35)
    elif w==2:
        q=severity(d);a=control(d)
        for side in (-1,1):
            def warp(u,v):
                h=7*u+v*1.6+side*p
                z=1.6*S(h)+v
                return u*149-10,63+side*(36-18*a+v*21+16*S(h)+9*S(h*2+v)+q*8*C(7*u)),z
            threads(120,320,warp,fire if q==2 else sun if q==1 else rose if side>0 else aqua,1.52)
    elif w==3:
        A,B,D,E,F=metrics(d)
        # rope converges under tension, twists, splits and ties into two loops
        for sign,m,col in [(-1,A,sun),(1,D,aqua)]:
            def warp(u,v):
                h=u*tau
                r=(16+m*30+6*C(h*2-p)+v*(9+6*B))
                a=h+sign*F*.85*S(2*h-p)+v*.23
                b=3*h+v*1.2+p*sign
                return 64+sign*19+r*S(a)+10*B*S(b),64+r*C(a)+E*23*S(b+u)+7*sign*S(p),C(a)*2+v*S(b)
            threads(111,332,warp,fire if m>.89 else col,.94)
        threads(40,290,lambda u,v:(u*150-11,64+(14+16*E)*S(7*u+p+v*F*3)+v*5,u*4+v),rose,.76)
    else:
        a,b=pr(d)
        for sign,col in ((-1,rose),(1,aqua)):
            def warp(u,v):
                h=11*u+v*1.4+p
                gather=S(np.pi*u)**2
                return 128*u,64+sign*((18+v*18)* (1-b*gather)+a*24*S(h)+13*C(u*4-p)),S(h)*v+u*4
            threads(80,292,warp,col,1)
        threads(39,180,lambda u,v:(64+(8+b*23+4*v)*S(u*tau),64+(10+b*32)*S(2*u*tau+p+v*.63),u*3+v),sun,.65)
    buf+=cv2.GaussianBlur(buf,(15,15),3)*.33
    return (255*(1-np.exp(-buf/239))+[5,2,13]).clip(0,255).astype('uint8')
