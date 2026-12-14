"""Leviathan. Rigid jaw joints over a growing 3D skeleton.
The four painted reference pieces are a vertebra, throat, thorax and skull.
"""
from pathlib import Path
from math import sin,cos,tau
import cv2
import numpy as np
from impulses import actors,pr,control,severity,metrics
S,C=np.sin,np.cos
sheet=cv2.imread(str(Path(__file__).with_name('3.png')))[:,:,::-1]
parts=[]
for i in range(4):
    a=sheet[i//2*627:(i//2+1)*627,i%2*627:(i%2+1)*627]
    parts.append(cv2.resize(a,(160,160),interpolation=cv2.INTER_AREA).astype('f'))
del sheet
Y,X=np.mgrid[:128,:128].astype('f')
grain=np.random.default_rng(77).normal(size=X.shape).astype('f')
base=(cv2.resize(parts[2],(152,165),interpolation=cv2.INTER_AREA)[12:140,12:140]*[.28,.13,.14]).astype('f')
def plate(c,n,x,y,r,tint=1,angle=0,flip=False):
    size=32 if r<15 else 48 if r<30 else 96 if r<56 else 160
    a=mip[size][n]
    m=cv2.getRotationMatrix2D((size/2,size/2),angle,r*2/size)
    if flip:
        m[:,2]+=m[:,0]*size
        m[:,0]*=-1
    m[:,2]+=[x-size/2,y-size/2]
    b=cv2.warpAffine(a,m,(128,128))
    b*=np.array(tint,'f')
    alpha=np.minimum(1,b.max(axis=2)*.028)
    c*=1-alpha[...,None]
    c+=b
uy,ux=np.mgrid[:160,:160]
jaw=parts[1]
parts.extend([jaw*(uy<80)[...,None],jaw*(uy>=80)[...,None]])
mip={s:[cv2.resize(a,(s,s),interpolation=cv2.INTER_AREA) for a in parts] for s in (32,48,96,160)}
# Project swept spheres using a depth buffer. Constant circular samples
# along centre lines keep the changing cross section continuous.
oy,ox=np.mgrid[-7:8,-7:8].reshape(2,-1).astype('i')
def ossify(c,curves,heat):
    if not curves:return
    x,y,z,r=np.hstack(curves).astype('f')
    # perspective, camera at z=240
    mag=240/(240-z)
    x,y,r=((x-64)*mag+64)[:,None],((y-64)*mag+64)[:,None],(r*mag)[:,None]
    u=x.astype('i')+ox;v=y.astype('i')+oy
    D=r*r-(u-x)**2-(v-y)**2
    valid=(D>0)&(u>=0)&(u<128)&(v>=0)&(v<128)
    idx=(v*128+u)[valid]
    dz=(z[:,None]+np.sqrt(np.maximum(0,D)))[valid]
    depth=np.full((128,128),-80,'f')
    np.maximum.at(depth.ravel(),idx,dz)
    mask=depth>-79
    depth+=grain*.18
    dy,dx=np.gradient(depth)
    # Backlit rim and occlusion at the sockets
    nz=(1+dx**2+dy**2)**-.5
    diffuse=np.clip((.7*dx+dy+.52)*nz,0,1)
    specular=np.maximum(0,(.33*dx+.44*dy+.835)*nz)**20
    shadow=cv2.GaussianBlur(mask.astype('f'),(7,7),2)
    c*=1-.76*np.roll(shadow,(3,1),axis=(0,1))[...,None]
    ivory=(.13+.86*diffuse+.68*specular+.047*grain)[...,None]*np.array([231,197,158],'f')
    ivory+=(np.maximum(0,-dy*nz)*heat)[...,None]*np.array([192,29,9],'f')
    c[mask]=ivory[mask]
u=np.linspace(0,1,80,dtype='f')
def art(w,d,t):
    p=t*tau
    c=base.copy()
    curves=[]
    glow=.62
    def rib(x,y,z,r):curves.append(np.stack(np.broadcast_arrays(x,y,z,r)))
    if w<2:
        for i,y,k,s,f in actors(w,d,t):
            tint={2:[1.65,1.35,.72],3:[2.,1.7,.4],4:[2.3,.46,.39],-1:[.32,.39,.44]}.get(s,[1.22,1.27,1.31])
            if not w:
                plate(c,0,106,y,9+4*f,tint,23*(f-.5)+k*18)
                for side in (-1,1):
                    rib(101-(11+13*f)*u,y+side*(4+4*S(u*3+f)+2*u),2*S(4*u),1.7-u)
            else:
                x=104+3*sin(k*tau)
                r=17+4*k
                if s<=0 or s==5:
                    plate(c,3,x,y,r,tint,-6+17*f,True)
                else:
                    # painted jaw pivots at the rear hinge, closing on the tendon
                    a=28*(1-f)
                    for n,sign in ((4,1),(5,-1)):
                        plate(c,n,x+r*.75*(1-cos(a*tau/360)),y+sign*r*.75*sin(a*tau/360),r,tint,sign*a,True)
                rib(x-7-u*(18+10*f),y+3*S(8*u+p+3*k)*u,1+2*C(7*u),2.1-u*1.6)
                if s in (2,3,4):
                    for j in (-1,1):rib(x-12-u*(8+10*f),y+j*(7+11*u),2*C(u*4),2*(1-u))
    elif w==2:
        event=severity(d)
        h=control(d)
        plate(c,2,64,65,68,[.7+.26*event,.49,.5])
        glow=.72+event*.31
        for sign in (-1,1):
            for j in range(8):
                bend=(.5+.5*cos(p-j*.61))
                extent=12+27*bend+15*h+event*4
                rib(64+sign*(59-extent*u),9+j*15+13*S(u*3+j*.24)+5*bend*u,19*S(u*2.9),4*(1-u**2)+.32)
        plate(c,3,64,97,26,[1.16,.94,.98],10*sin(p))
    elif w==3:
        A,B,D,E,F=metrics(d)
        glow=.5+E
        plate(c,2,64,65,47+17*F,[.54+E,.64,.65])
        for sign,g in ((-1,A),(1,D)):
            for j in range(6):
                flex=sin(p-j*.57)*.45+.53
                a=u*(1.3+1.6*g+.53*flex)
                rib(64+sign*((24+22*g)*S(a)+5),24+j*14+S(a*2)*(5+B*12)+flex*6,7-13*C(a),(.3+3.1*B+flex*1.2)*(1-u**4)+.48)
        plate(c,0,64,71,13+14*F,[1+E,.9,.86],7*sin(p))
    else:
        a,b=pr(d)
        grow=.5-.5*cos(p)
        plate(c,3,31,53,25+13*a,1.19,-24+18*grow)
        plate(c,1,98,68,24+13*b,[1.4,.85,.82],18*grow,True)
        for j in range(5):
            side=(-1)**j
            rib(64-side*(50-u*(15+35*(a if side>0 else b)+18*grow)),90-j*6+(10+8*grow)*S(u*4+j),7*C(4*u+j),2.2*(1-u)+.7)
        plate(c,0,64,73,4+12*b*grow,[1.7,.95,.94],grow*40)
    ossify(c,curves,glow)
    c[:,:,0]+=cv2.GaussianBlur(np.maximum(c[:,:,0]-c[:,:,1]*1.3,0),(11,11),3)*glow
    return c.clip(0,255).astype('uint8')
