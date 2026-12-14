"""Incised temple seals. Text is sampled in material UV."""
import numpy as np
import cv2 as cv
from math import pi,cos,sin,tau
from relief import mask,rgb,X,Y
import synod
from impulses import actors, metrics
from functools import lru_cache

gold=np.array([255,172,54],'f')
sun=np.array([255,225,129],'f')
fire=np.array([255,47,19],'f')
status={'up':[43,255,124],'warn':[255,215,34],'down':[255,51,59],'unknown':[130,137,149]}
def dye(c):
    return np.array(status.get(c,status['unknown']),'f')
def mix(a,c,m):
    a+=(c-a)*np.clip(m,0,1)[...,None]
def band(q,c):
    return q[...,None]*c

def uv(s,u,v,width,height,face,mode):
    if mode=='art' or not s:return np.zeros_like(u)
    text=str(s)
    if len(text)>width//4+1:text=text[:width//4]+'…'
    b=min(width,max(4,round(len(text)*height*.79)))
    return cv.remap(mask(text,b,height,face),u+(b-1)/2,v+(height-1)/2,1)

def enamel(a,m,tint,p,mode):
    if mode=='ink':
        a+=band(m,tint)
        return
    # Engraved foil: dark bevel on the underside, a moving gold reflection,
    # bounced light including an upwards streak from each luminous stroke.
    fy,fx=np.gradient(m)
    shine=.85+.22*np.cos(X*.13+p+Y*.05)
    a*=1-.96*cv.dilate(m,np.ones((3,3),'uint8'))[...,None]
    mix(a,band(shine+.34*fy-.17*fx,tint)+band(.29*shine,sun),m)
    aura=cv.GaussianBlur(m,(5,7),1.2)
    a+=band(.29*aura+.16*np.roll(aura,-2,axis=0),tint)

def altars(d,t,mode):
    p=t*tau
    a=np.zeros((128,128,3),'f')
    if mode!='ink':
        # The living coals between the five shrines.
        r=np.hypot(X-64,Y-64)
        a+=band((.16+.13*np.sin(26*np.arctan2(Y-64,X-64)+p))*np.exp(-abs(r-34)*.048),fire)
    for n,_,key,state,f in actors(0,d,t):
        row=d['rows'][n]
        cx,cy=[(31,22),(96,22),(64,63),(31,105),(96,105)][n]
        col=dye(row['state'])
        u=X-cx;v=Y-cy
        flare=f*(1.9 if state==4 else 1)
        if mode!='ink':
            r=np.hypot(u,v)
            theta=np.arctan2(u,-v)
            a+=band((.25+flare)*np.exp(-abs(r-12-6*flare)*.35),col)
            # Fourteen tapered sun rays fired in chronological order across a crown.
            j=theta*4.75+6.5
            k=np.clip(np.rint(j),0,13).astype('int32')
            hues=np.stack([dye(x) for x in row['history']])
            front=np.maximum(0,np.cos(p-2*pi*k/14+key))**5
            radius=17+4*front+2*(k==13)
            rays=np.clip(.53-abs(j-k),0,.38)*2.8*np.clip(radius-r,0,1)*np.clip(r-12,0,1)
            a+=band(rays*(1+.6*front),hues[k])
            a+=band(np.exp(-np.hypot(u-22,v+4)),sun*2)
            portrait=synod.cast()[int(key*4)]
            scale=128/(24+9*flare)
            z=cv.remap(portrait,u*scale+64,(v-4)*scale+64,1)
            tint=[1,.27,.25] if state==4 else [1,1,1] if state>0 else [.35,.35,.4]
            mix(a,z*tint,z.max(2)/18.)
        y=v-13+.004*u**2
        w=min(27,8+len(row['name'])*3.3)
        edge=np.maximum(abs(y)-6,abs(u)-w+.5*abs(y))
        if mode!='ink':
            mix(a,band(.13+.12*np.cos(u*.21)+.72*np.exp(-abs(edge)*1.6),gold),1-edge)
        m=uv(row['name'],u,y,int(2*w-6),8,1,mode)
        enamel(a,m,col,p,mode)
    return a

def vestment(d,t,mode):
    p=t*tau
    a=synod.art(3,d,t).astype('f') if mode!='ink' else np.zeros((128,128,3),'f')
    vals=metrics(d)
    # Sacramental fire flows up from the raised letters on votive ribbons.
    for n,(cx,cy,bend) in enumerate([(22,42,-.19),(64,25,0),(106,42,.19),(23,98,.12),(105,98,-.12),(64,119,0)]):
        host=n==5
        f=d['fields'][n] if not host else None
        val=vals[n] if not host else 0
        text=d['name'] if host else str(f['value'])+f['unit'] if f['present'] else '—'
        scale=1 if host else .74+.26*max(0,val)
        u=X-cx
        v=Y-cy+u*bend+1.15*np.cos(u*.13+p+n)
        c=sun if host else fire if f['critical'] else gold if f['present'] else dye(None)
        half=7 if host else 14
        edge=np.maximum(abs(u)-20+.19*abs(v),abs(v)-half+.012*u*u)
        if mode!='ink':
            goldwork=(.11+.065*np.sin(u*.39+p)+.08*np.cos(u*.81))+.77*np.exp(-abs(edge)*1.85)
            mix(a,band(goldwork,c),1-edge)
        m=uv(text,u,v-(0 if host else 4),35,10 if host else 3 if not f['present'] else 12,1,mode)
        if not host:
            m+=uv(f['key'],u,v+8,33,7,0,mode)
            if mode!='ink':
                # The actual apertures seed the vertical convection field.
                glow=cv.GaussianBlur(m,(5,5),1.)
                for k in range(1,5):
                    a+=band(.27*scale*cv.remap(glow,X+np.sin(.17*Y+2*p+k)*k*.5,Y+k*(1+4*val),1),c)
        enamel(a,m,c,p,mode)
    return a

def frame(i,w,d,t,mode='full'):
    if w==0 and not d['rows']:
        a=np.zeros((128,128,3),'f')
        enamel(a,uv('НЕТ САЙТОВ',X-64,Y-64,110,13,1,mode),sun,t*tau,mode)
        return rgb(a)
    return rgb({(5,0):altars,(5,3):vestment}[i,w](d,t%1,mode))
