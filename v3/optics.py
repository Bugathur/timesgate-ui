"""Chronolith: etch names in apertures. Weave: dye the warp before projection."""
import numpy as np
import cv2 as cv
from math import tau, sin, cos
from relief import X,Y,mask,rgb
from chrono import colors,identity,glow,singularity,ice,fire,gold,gray,red,silver,bell,sat,tint

def glyph(s,u,v,width,h,mode,face=0):
    if mode=='art' or not s:return np.zeros_like(u)
    if len(s)>width//5+2:s=s[:width//5]+'…'
    b=min(width,max(4,round(len(s)*h*.79)))
    g=cv.remap(mask(s,b,h,face),(u+(b-1)/2).astype('f'),(v+(h-1)/2).astype('f'),1)

    if isinstance(mode,list):mode.append(g)
    return g

def value(f):
    return str(f['value'])+f['unit'] if f['present'] else '—'

def etch(a,m,c):
    # Recessed edge and reflection of the incisions in the neighbouring metal.
    g=cv.GaussianBlur(m,(7,7),1.25)
    a*=1-.93*m[...,None]
    a+=tint(g*.31+np.maximum(0,np.roll(m,1,0)-m)*.18,c)

def optics(w,d,s,mode):
    if w==0:
        a=tint(.05+.07*np.cos(.27*np.hypot(X-64,Y-64)+s),ice)
        for row,(cx,cy) in zip(d['rows'],[(31,22),(96,22),(64,64),(31,105),(96,105)]):
            p=s+identity(row)%23
            x,y=X-cx,Y-cy
            r=np.hypot(x*.68,y)
            angle=np.arctan2(y,.72*x)
            c=colors[row['state']]
            stress={'up':0,'warn':.42,'unknown':.6,'down':1}[row['state']]
            lens=13+2*np.sin(4*angle+p)+2*sin(p)-stress*5
            z=r-lens
            shell=bell(z*.21)*(.27+.67*np.cos(23/(3+np.abs(z))+p+angle*3)**6)
            a+=tint(shell,c)+tint(bell(z)*.86,silver)
            # Fourteen cut facets form the upper arch from left to right.
            k=(np.arctan2(.74*x,-y)+1.4)*5
            index=np.clip(k.astype(int),0,13)
            rim=19+1.5*np.cos(angle*5+p)
            step=sat((2.3+(index==13)*1.3-abs(r-rim))*2)*sat((.44-abs(k-index-.5))*11)
            a*=1-step[...,None]
            a+=np.array([colors[j] for j in row['history']])[index]*step[...,None]
            a+=tint(bell((r-rim)*1.5)*bell((k-13.5)*3),silver)
            m=glyph(row['name'],x,y-1-.003*x*x,42,10,mode)
            a*=1-.94*bell((r/12)**3)[...,None]
            etch(a,m,c)
            a+=tint(m,c*.62+silver*.52)
        if not d['rows']:a+=tint(glyph('НЕТ САЙТОВ',X-64,Y-64,110,14,mode),silver)
        return glow(a)
    a=singularity(d,s).astype('f')
    em=np.zeros_like(a)
    # Undulating accretion strips. Glyphs are voids in the plasma density.
    for sign,ids in [(1,[0,1]),(-1,[2,3,4])]:
        origin=64+6*sin(s)
        u=X-origin
        bow=(u*.079)**2
        y=(Y-64)*sign+44-bow
        for slot,n in enumerate(ids):
            f=d['fields'][n]
            power=min(1,(f['value'] or 0)/100)
            x0=([34,94] if sign==1 else [21,64,107])[slot]
            x=X-x0
            c=red if f['critical'] else gray if not f['present'] else [ice,gold,ice,fire,silver][n]
            # Changes to the mass pull the words toward the photon sphere.
            v=y-(power-.5)*8
            radius=30 if sign==1 else 21
            m=glyph(f['key'],x,(v+sign*7)*sign,33,7,mode,2)+glyph(value(f),x,(v-sign*4)*sign,35,12,mode)
            warp=v*.37+np.sin(.052*u+s)*.64
            streams=np.cos(3*warp+.13*u+3*s)**8
            width=11+4*power+2*np.sin(.07*u+s)
            weight=sat((radius+4-abs(x))*.16)
            falloff=sat((width+6-abs(v))*.17)*weight
            a*=1-falloff[...,None]*.93
            flow=.08+.27*streams+.54*bell((abs(v)-width)*.65)
            a+=tint(falloff*flow*(1-.98*m),c)
            em+=tint(m,c*.78+silver*.36)
            em+=tint(cv.GaussianBlur(m,(3,15),3)*falloff*.22,c)
    m=glyph(d['name'],X-64,Y-61,61,11,mode,2)
    a*=1-.88*bell(((Y-60)*.13)**3)[...,None]
    em+=tint(m,gold+.46*silver)
    return glow(a+em+cv.GaussianBlur(em,(9,9),2)*.29)

def loom(w,d,s,mode):
    a=np.zeros((128,128,3),'f')
    if w==0:
        for i,row in enumerate(d['rows']):
            p=s+identity(row)%29
            y0=[5,19,4,19,6][i]
            y=Y-y0
            c=colors[row['state']]
            fault=row['state'] in ('warn','down')
            x=X-(13+25*i)-np.sin(y*.077+p)*(3 if fault else 1.6)
            # History is a vertical herringbone braid, newest weft at the hem.
            k=(y-16)/5.65
            j=np.clip(k.astype(int),0,13)
            v=(k-j-.5)*5.65
            wave=np.sin(.09*y+p)
            fold=x-3.1*np.sin(k*np.pi)
            stitch=sat(2.6-abs(v+.21*abs(fold)))*sat(5.1-abs(fold))*(k>=0)*(k<14)
            color=np.array([colors[jj] for jj in row['history']])[j]
            strand=sat(9-abs(x))*sat(y-10)*sat(102-y)
            a+=tint(strand*(.08+.21*np.cos(x*1.6+y*.04)**2),c)
            a+=color*(stitch*(.75+.21*wave))[...,None]
            a+=tint(bell((k-13.55)*3)*bell(fold*.45),silver)
            r=np.hypot(x,y-101)
            a+=tint(bell((r-5-2*np.cos(3*np.arctan2(x,y-101)+p)-sin(p))*.9),c)
            # Alternating shuttles span two strands and feed the braid.
            dx=X-[18,34,64,92,110][i]
            dy=y-5-.065*dx*cos(p)
            h=sat(7-abs(dy)-.007*dx**2)*sat(18-abs(dx))
            m=glyph(row['name'],dx,dy,30,8,mode)
            a*=1-h[...,None]
            a+=tint(h*(1-.98*m)*(.84+.17*np.cos(dy*.7)),c)
        if not d['rows']:a+=tint(glyph('НЕТ САЙТОВ',X-64,Y-64,110,14,mode),silver)
    else:
        for i,f in enumerate(d['fields']):
            q=min(1,(f['value'] or 0)*.01)
            c=red if f['critical'] else gray if not f['present'] else np.array([[255,70,153],[12,224,207],[255,172,40],[142,119,255],[121,222,255]][i],'f')
            sign=(-1)**i
            x=X if sign==1 else 127-X
            u=x-(36+q*30)
            p=s+i*2.35
            # Loose ends converge under tension; transverse yarn carries the digits.
            z=np.sin(x*.06+p)
            y=Y-(24+i*22)-(.5+sat(abs(u)/39)**2*6)*z
            width=9.8+sat((abs(u)-24)*.04)*(4+6*np.cos(x*.11+p))
            v=y/width
            selvage=sat((1-abs(v))*6)
            twist=np.cos(v*17+x*.05+p)**2
            silk=(.6+.4*np.cos(x*.05+p)*np.sin(2*v))*(.76+.24*twist)
            front=sat((34-u)*.13)
            tail=bell((y-10*np.sin(u*.086+p+v))*.25)
            m=glyph(f['key'],sign*u+17,y,25,8,mode,2)+glyph(value(f),sign*u-13,y,31,12,mode)
            pattern=(1-.97*m)*front*selvage
            a*=1-(selvage*front)[...,None]
            a+=tint(pattern*silk*1.64+tail*(1-front)*.6+bell((abs(v)-.91)*14)*.55,c)
        a+=tint(glyph(d['name'],X-64,Y-6,104,10,mode,1),silver)
    return glow(a+.33*cv.GaussianBlur(a,(9,9),2))

def frame(i,w,d,t,mode):
    ink=[]
    result=(optics if i==0 else loom)(w,d,t*tau,ink if mode=='ink' else mode)
    return rgb(tint(np.maximum.reduce(ink),silver)) if mode=='ink' else result
