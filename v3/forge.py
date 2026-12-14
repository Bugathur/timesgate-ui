"""Red shift. Camera space in units of focal length."""
import numpy as np
import cv2
from functools import lru_cache
from math import tau, cos, sin
Y,X=np.mgrid[:192,:192].astype('f')/192-.5
R=np.stack([X,Y,np.ones_like(X)],axis=-1)
def sat(x):return np.clip(x,0,1)
def tint(a,col):return a[...,None]*np.array(col,'f')
def dot(v):return R@np.array(v,'f')
rng=np.random.default_rng(128)
rock=sum(cv2.resize(rng.standard_normal((i,i)).astype('f'),X.shape,interpolation=cv2.INTER_CUBIC)*(4/i)**.66 for i in [5,10,20,40,80,160])
stars=rng.random(X.shape)
@lru_cache(12)
def mine(ram,temp,disk):
    # Scarp, distant ridges and exposed incandescent veins
    sky=tint(sat(.25+Y+.12*rock),(85,118,180))+tint((stars>.998)*stars,(200,220,255))
    for j in range(3):
        cliff=Y+.22-.08*j+abs(X)*(.45+ram*.37)+.067*rock
        grain=rock+np.sin(90*cliff)*.05
        dy,dx=np.gradient(grain)
        face=sat(.27+dx*2-dy*1.6)
        c=tint(face,(136,132,142))+tint(1-face,(11,16,30))
        sky=np.where((cliff>0)[...,None],c*(.45+.23*j),sky)
    radius=np.sqrt((X+.025)**2+((Y-.214)*2.1)**2)
    ore=radius+.028*rock
    melt=sat((.09+disk*.32-ore)*26)
    fissure=sat((.08+.45*temp-np.abs(rock))*6)*sat((.65-radius)*5)
    heat=np.maximum(melt,fissure)
    hot=tint(heat,(230,52,2))+tint(heat*heat*(.2+.65*temp+.22*rock),(110,178,38))
    return sky*(1-.82*heat[...,None])+hot,heat
@lru_cache(6)
def coords(side):
    # closest approach between pixel ray and spindle axis
    axis=np.array([.58*side,.77,.26],'f');axis/=np.linalg.norm(axis)
    O=np.array([.07*side,.5,2.38],'f')
    U=np.cross(axis,[0.,0.,1.]).astype('f');U/=np.linalg.norm(U)
    V=np.cross(axis,U)
    a=dot(U);b=dot(V);u=O@U;v=O@V
    inv=1/(a*a+b*b+1.e-6)
    z=(u*a+v*b)*inv
    return a,b,u,v,inv,z,(z*a-u)**2+(z*b-v)**2,dot(axis),O@axis
def spindle(c,depth,side,load,t,heat):
    a,b,u,v,inv,z,d2,k,s=coords(side)
    phase=t*tau+(.91 if side<0 else 0)
    slam=(.5-.5*cos(phase))**2
    end=-.74+.58*load+.28*slam
    spin=phase*(2+round(load*4))
    r=.18+.106*load
    for radius,lo,hi,kind in [(r,end-1.6,end-.64,0),(r*1.23,end-.91,end-.68,1),(r*.55,end-.69,end-.05,2),(r*.87,end-.48,end,3)]:
        f=z-np.sqrt(np.maximum(0,(radius**2-d2)*inv))
        axial=f*k-s
        # plane at nose of each capped cylinder
        f=np.where(axial>hi,(s+hi)/np.maximum(.05,k),f)
        axial=f*k-s
        i=(d2<radius**2)&(axial>=lo)&(f<depth)&((f*a-u)**2+(f*b-v)**2<radius**2+.0001)
        if not i.any():continue
        angle=np.arctan2(f[i]*a[i]-u,f[i]*b[i]-v)
        h=axial[i]-hi
        nick=rock[i]
        lit=sat(.65+.57*np.sin(angle*side+.6))
        glint=np.maximum(0,np.cos(angle*side-.46))**48
        cap=h>-.002
        if kind==0:
            tone=(254,151,15) if side==1 else (53,190,204)
            seam=(h%.24<.015)|(np.sin(angle*12)>.94)
            paint=tint(lit,tone)*np.where(seam,.26,1)[:,None]
        elif kind==1:
            hazard=(h<-.14)|(h>-.06)|(np.sin(12*angle+h*37)>0)
            paint=tint(lit*hazard,(255,197,72))+tint(lit,(30,32,31))
        elif kind==2:
            paint=tint(.32+.45*np.cos(angle*4),(190,218,250))
        else:
            tooth=(h*46+3*(angle+spin))%tau/tau if side==1 else ((angle+spin)*9)%tau/tau
            paint=tint(lit*(.24+.95*tooth),(176,182,214))
            glint+=sat((tooth-.82)*9)*lit
        paint*=.82
        paint+=tint(glint,(119,134,152))+tint(.36+nick*.08,(41,49,82))
        paint[cap]*=.26
        paint+=tint((1-lit)*(.35+slam*.55)*(.55+load),(235,66,8))
        c[i]=paint;depth[i]=f[i]
    return slam
def art(w,d,t):
    if w!=3:return satellite(w,d,t)
    v=metrics(d)
    cpu,ram,gpu,temp,disk=v
    base,heat=mine(ram,temp,disk)
    c=base.copy()
    depth=np.full_like(X,12)
    for side,load in [(1,cpu),(-1,gpu)]:
        slam=spindle(c,depth,side,load,t,heat)
        # ballistic chips launched during compression
        for j in range(int(10+load*62)):
            dt=(t+(.91/tau if side<0 else 0)-.36-(j%13)*.017)%1
            if dt>.43: continue
            x=96+side*(-22+21*load+dt*152*sin(j*77))
            y=121-(1-load)*32-dt*(92+126*cos(j)**2)+518*dt**2
            cv2.line(c,(int(x),int(y)),(int(x+side*2*sin(j*77)),int(y+14*dt-2)),(500,231,67) if j%3 else (22,17,31),1+j%2)
    c+=cv2.GaussianBlur(np.maximum(c-192,0),(21,21),5)*0.72
    return cv2.resize(c.clip(0,255).astype('uint8'),(128,128),interpolation=cv2.INTER_AREA)
from impulses import actors,pr,control,severity,metrics
def satellite(w,d,t):
    p=t*tau
    if w<2:
        c=mine(.65,.24,.14)[0].copy()*.55
        for i,y,k,s,f in actors(w,d,t):
            scale=18 if w==0 else 31
            cx=160 if not w else 32
            cy=int(y*1.5)
            side=1 if k>.5 else -1
            patch=mine(.2,f if s>0 else 0,.72 if s==4 else .06)[0].copy()
            depth=np.full_like(X,12)
            spindle(patch,depth,side,f,(t+k)%1 if s>0 else k,None)
            if s==4:patch*=np.array([2,.31,.25])
            if s in (2,3):patch[depth==12]*=[2,2,.25]
            if s<0:patch[:]=patch.mean(axis=2,keepdims=True)*.28
            patch=cv2.resize(patch,(2*scale,2*scale),interpolation=cv2.INTER_AREA)
            u,v=np.mgrid[-scale:scale,-scale:scale]/scale
            r=(abs(u)**3+abs(v)**3)**(1/3)
            rim=(r>.82)&(r<1)
            patch[rim]=np.maximum(.04,.44-.6*u[rim,None]-.4*v[rim,None])*[194,171,140]
            if s in (3,2):patch[rim]+=[172,109,0]
            c[cy-scale:cy+scale,cx-scale:cx+scale][r<1]=patch[r<1]
    elif w==2:
        a=control(d);q=severity(d)
        c=mine(.5,.4+.29*q,.1)[0].copy()
        radius=np.hypot(X,Y-.07)
        angle=np.arctan2(Y-.07,X)
        # segmented blast furnace iris
        throat=.18+.16*a+.054*sin(p)+.02*q
        u=radius-throat+.034*np.sin(angle*12+p*2)
        ribs=(angle*12+u*18+p*2)%tau
        steel=sat(.49+.3*np.sin(angle*3)+.19*rock+.15*np.cos(ribs*.5))
        mask=(u>0)&(u<.21)
        c[mask]=(tint(steel,(135,132,153))+tint(np.exp(-u*16).clip(0,1),(255,95,19)))[mask]
        c[mask&(ribs<.36)]*=.25
        c+=tint(sat(-u*16),[164+42*q,45+22*sin(p),9])
    else:
        a,b=pr(d)
        c=mine(.25,.36+b*.42,b*.75)[0].copy()
        spindle(c,np.full_like(X,12),1,a,t,None)
        for j in range(2+round(22*a)):
            u=(t+j*.618)%1
            xx=.42-.55*u+.08*cos(j*42)
            yy=-.39+.65*u*u
            size=.028+.035*a
            rho=np.hypot(X-xx,Y-yy)+rock*.011
            face=(rho<size)
            c[face]=(tint(sat(.66+(X-xx)/size+rock*.23),(235,145,69))+tint(1-rho/size,(254,146,63)))[face]
        c+=tint(sat(1-np.hypot(X+.06,(Y-.199)*2)/(.06+b*.44)),(255,131,8))
    return cv2.resize(c.clip(0,255).astype('uint8'),(128,128),interpolation=cv2.INTER_AREA)
if __name__=='__main__':
    from PIL import Image
    for i,vals in enumerate([[100,5,5,40,30],[5,5,100,40,30]]):
        frames=[Image.fromarray(art(3,dict(metrics=list(enumerate(vals))),f/80)) for f in range(80)]
        from encode import encode
        print(encode(np.asarray(frames),"/tmp/forge%d.gif"%i,5))
        im=Image.open('/tmp/forge%d.gif'%i)
        sheet=Image.new('RGB',(512,128))
        for j,f in enumerate([0,31,43,79]):
            im.seek(f*im.n_frames//80);sheet.paste(im,(128*j,0))
        sheet.save('/tmp/forge%d.png'%i)
