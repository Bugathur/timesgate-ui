"""Surface-local coordinates for engraved steel, ossified teeth and quartz inclusions."""
from math import sin, cos, tau, pi
from relief import mask, rgb, X, Y
from impulses import metrics
import numpy as np
import cv2 as cv
import forge,bone,quartz

palette={'up':(58,255,124),'down':(255,45,38),'warn':(255,204,44),'unknown':(119,127,150)}
def vec(a):return np.array(a,'f')
def mix(a,c,f):
    f=np.clip(f,0,1)[...,None]
    a[:]=a*(1-f)+c*f

def stamp(s,u,v,width,h,face):
    s=str(s)
    if len(s)>width//5+2:s=s[:max(1,width//5)]+'…'
    w=max(2,min(width,int(len(s)*h*.86)))
    return cv.remap(mask(s,w,h,face),u+(w-1)/2,v+(h-1)/2,1)

def body(a,i,x,y,angle,width,height,text,p,mode,second='',pigment=None,power=.5,hist=None):
    """Clip the local height field and the embedded glyphs with the same silhouette."""
    u=(X-x)*cos(angle)+(Y-y)*sin(angle)
    v=(Y-y)*cos(angle)-(X-x)*sin(angle)
    r=height*.5;w=width*.5
    if i==3:
        v=v+1.0*np.cos(3.2*u/w)+.55*np.sin(4*u/w+p)
    if second:
        s=stamp(text,u,v+6,width-5,8,2)
        s+=stamp(second,u,v-5,width-5,11,0)
    else:s=stamp(text,u,v,width-5,min(11,height-5),1 if i==3 else 0)
    if mode=='art':s*=0
    if mode=='ink':
        a+=s[...,None]*240
        return
    if i==1:
        # Machined collars and bevels. Negative relief cuts into the steel.
        edge=np.minimum(r-abs(v),w-abs(u)-np.maximum(abs(v)-r+3,0))
        z=np.sqrt(np.clip(1-(v/(r+1))**2,0,1))
        z=z*np.clip(edge*.52,0,1)-s*.48
        dy,dx=np.gradient(z)
        spec=np.maximum(0,np.cos(3*v/r+.45+.27*sin(p)))**28
        tone=.29+.58*z+.28*spec+.48*dy-.32*dx
        tone*=np.where((abs(u)>w-2)|(abs(v)>r-1.6),.26,1)
        if hist:
            tone*=np.where((v>r-3.5)&(np.sin(u*1.1+v)>.0),.32,1)
        c=tone[...,None]*vec(pigment)+12
        c=c*(1-s[...,None]) + s[...,None]*vec([20,13,16])
    elif i==3:
        # Teeth grow off the spine. Surface porosity and blood under enamel.
        z=1-(v/(r+1))**2-(u/(w+1))**8
        edge=np.minimum(r-abs(v)+.25*np.cos(1.7*u),w-abs(u)-2*(v/r)**2)
        if second:
            # Fangs taper as they descend from the sockets.
            root=abs(u)-w
            edge=np.minimum(-root-np.maximum(0,(v-7)*.78),np.minimum(v+16-.015*u*u,27-v-.4*abs(u)))
            z=np.maximum(0,1-(u/w)**4)*np.maximum(0,1-((v-2)/24)**2)
        h=np.sqrt(np.maximum(.001,z))-.5*s+.024*bone.grain
        dy,dx=np.gradient(h)
        c=(.59+.42*h+.38*dy-.25*dx+.046*np.sin(2*u+v*.5))[...,None]*vec(pigment)
        c+=np.maximum(0,-v/r)[...,None]*vec((32,14,9))
        c=c*(1-s[...,None])+s[...,None]*vec((43,6,8))
    else:
        # Orthographic crystal. Figure and transmitted ray traverse the same facets.
        edge=np.minimum(w-abs(u),r-abs(v)+(.68-.68*abs(v/r))*0)
        edge=np.minimum(edge,(w-abs(u))*.82+r-abs(v)-2.5)
        if second:
            h=29+13*power
            edge=np.minimum(np.minimum(w-abs(u),v+h-.62*abs(u)),24-v-.45*abs(u))
            z=np.minimum((w-abs(u))*1.6,np.minimum(v+h-.62*abs(u),24-v-.45*abs(u)))*.25
        else:z=np.minimum((w-abs(u))*1.6,r-abs(v))*.25
        z=np.minimum(z,1-.28*u/w)+s*.35
        dv,du=np.gradient(z)
        ref=cv.remap(a,X+du*13,Y+dv*13,1,borderMode=2)
        shine=np.maximum(0,np.cos(u*.15+v*.08+p))**15
        c=(.55+.33*shine+.24*z+.13*np.sin(4*z+u*.16))[...,None]*vec(pigment)+ref*.13
        if second:
            c+=((v < -h+.62*abs(u)+9)|(v>14-.45*abs(u)))[...,None]*(ref*.25+vec([42,39,80]))
            c*=np.where((v< -12)&(u<0),.55,1)[...,None]
            c+=np.exp(-abs(v+h-10-.23*u-.5*abs(u)))[...,None]*133
        c+=(edge<1.3)[...,None]*110
        c=c*(1-s[...,None])+s[...,None]*vec((12,8,47))
    a*=1-.78*np.clip(np.roll(edge,(2,1),(0,1)),0,1)[...,None]
    mix(a,c,edge+.55)

def trace(a,hist,u,v,kind,p):
    colors=vec([palette[s] for s in hist])
    slot=np.floor(u).astype('i')
    f=u-slot-.5
    rad=np.where(slot==13,1.3,1)
    if kind==1:
        h=np.minimum((.41-abs(f))*4,2.4*rad-abs(v))
        h=np.minimum(h,3.2-abs(f*4)-abs(v))
    elif kind==3:
        h=np.minimum((.46-abs(f))*5,2.9*rad-abs(v)-.68*f**2-v*abs(f)*1.3)
    else:
        h=3.5*rad-abs(v)-abs(f)*7
    valid=(slot>=0)&(slot<14)
    b=.78+.15*np.cos(f*5)+.12*np.cos(slot*.42-p*2)
    c=colors[slot.clip(0,13)]*b[...,None]
    c+=((slot==13)&(v<-.6))[...,None]*92
    mix(a,vec((8,5,16)),(h+1.35)*valid)
    mix(a,c,(h+.3)*valid)

def uptime(i,d,p,mode):
    a=({1:lambda:cv.resize(forge.mine(.8,.6,.4)[0],(128,128))*.56,
        3:lambda:bone.base.copy()*1.7,
        8:lambda:cv.resize(quartz.base,(128,128))}[i])().astype('f')
    if mode=='ink':a*=0
    if i==3 and mode!='ink':
        for j in range(7):
            bone.plate(a,0,64+4*sin(p+j*.8),12+18*j,15,(1.6,.7,.56),j*27)
    if i==8 and mode!='ink':
        a+=quartz.art(2,{'clock':'00:00'},p/tau)*.35
    for j,row in enumerate(d['rows']):
        hist=row['history']
        color=vec(palette[row['state']])
        wave=sin(p+j*2)
        alarm={'down':3,'warn':1.7}.get(row['state'],1)
        if i==1:
            # Descending conveyor belts. Name is the moving elevator car.
            x=13+25.5*j
            y=30+12*(j%3)+4*wave+4*alarm
            rail=abs(X-x)
            if mode!='ink':
                mix(a,vec((20,23,29)),11-rail)
                mix(a,(.6+.35*np.sin(Y*1.6-p*3))[...,None]*vec((152,171,187)),1.6-abs(rail-9))
                trace(a,hist,(Y-4)/8.6,X-x-7,1,p)
            body(a,i,x-3,y,pi/2,50,16,row['name'],p,mode,pigment=color,hist=hist)
            if mode!='ink':
                fall=(Y-y-25)
                sparks=np.exp(-abs(X-x+3)/4)*np.exp(-abs(fall)/17)*(.5+.5*np.sin(Y*.73-3*p))*(fall>0)
                a+=color*(sparks*alarm)[...,None]
        elif i==3:
            side=1 if j%2 else -1
            x=64+side*35
            y=14+j*24
            body(a,i,x,y-5,.03*wave,54,14,row['name'],p,mode,pigment=color*.8+vec([42,29,25]))
            if mode!='ink':
                trace(a,hist,(X-x+26)/3.7,Y-y-8-0.8*np.sin((X-x)*.086+p),3,p)
                bone.plate(a,0,64,y,6+alarm*.55*(wave+1),color/130,25*wave)
        else:
            # Alternating crystals orbit a central seed. History follows the lower facet.
            x,y=[(31,20),(96,24),(63,63),(31,101),(96,105)][j]
            angle=.15*sin(j*4+p)+(.19 if j%2 else -.19)
            u=(X-x)*cos(angle)+(Y-y)*sin(angle)
            v=(Y-y)*cos(angle)-(X-x)*sin(angle)
            edge=np.minimum(29-abs(u),18-abs(v)-abs(u)*.21)
            if mode!='ink':
                mix(a,((.34+.3*np.sin(abs(v)*.78+p)+.35*(u<0))[...,None]*color+28),edge)
            body(a,i,x+5*sin(angle),y-5*cos(angle),angle,54,14,row['name'],p,mode,pigment=color)
            if mode!='ink':trace(a,hist,(u+28)/4,v-7,8,p)
    if not d['rows']:body(a,i,64,64,0,108,19,'НЕТ САЙТОВ',p,mode,pigment=(182,176,160))
    return rgb(a)

def frame(i,w,d,t,mode='full'):
    p=t*tau
    if w==0:return uptime(i,d,p,mode)
    a=np.zeros((128,128,3),'f') if mode=='ink' else {1:forge,3:bone,8:quartz}[i].art(w,d,t).astype('f')
    A,B,C,D,E=metrics(d)
    if i==3 and mode!='ink':
        bone.plate(a,3,64,60,21+6*E,(1.15,.85,.85),10*sin(p))
    if i==1:
        layout=[(24+7*A,19+10*A,.18),(64,119,0),(104-7*C,19+10*C,-.18),(23,93-5*D,.08),(105,93-5*E,-.08)]
        hues=[(255,188,51),(182,200,215),(83,210,237),(255,169,68),(224,197,135)]
        host=(64,8,0,49,15)
    elif i==3:
        layout=[(24,22+5*A,-.14),(104,40+6*B,.14),(22,68-4*C,.10),(105,91-4*D,-.10),(39,101+5*E,0)]
        hues=[(252,215,171)]*5
        host=(83,10,0,68,16)
    else:
        layout=[(24,49-14*A,-.24),(64,70-15*B,0),(104,49-14*C,.24),(29,106-10*D,-.18),(99,106-10*E,.18)]
        hues=[(61,251,219),(202,158,255),(191,141,255),(255,198,69),(90,224,255)]
        host=(64,118,0,67,16)
    for j in ([3,4,0,2,1] if i==1 else range(5)):
        f=d['fields'][j];x,y,theta=layout[j]
        v=f['value']
        hue=(255,71,55) if f['critical'] else hues[j] if v!=None else (137,141,153)
        if i==1 and j in (3,4):
            # Molten lettering in the ore crust. Character strokes feed the heat field.
            u=X-x;v=Y-y
            m=stamp(f['key'],u,v+4,39,9,2)+stamp(str(f['value'])+f['unit'] if f['value']!=None else '—',u,v-8,43,12,0)
            if mode=='ink':a+=m[...,None]*240
            else:
                z=(Y-66+4*cv.resize(forge.rock,(128,128)))*.2
                heat=cv.GaussianBlur(m,(11,11),2) if mode=='full' else 0
                tinge=vec((255,31,9) if f['critical'] else (254,145,24))
                pit=np.clip(z,0,1)*np.clip((27-abs(u))*.18,0,1)
                a*=1-.88*pit[...,None]
                if mode=='full':
                    a+=np.maximum(0,(heat*.48)*(1+.4*sin(p)))[...,None]*tinge
                    mix(a,tinge+vec((0,43,21))*(1+.35*np.sin(v+p))[...,None],m)
        elif i==1 and j==1:
            body(a,i,64,118,0,79,17,f["key"]+' '+(str(v)+f['unit'] if v!=None else '—'),p,mode,pigment=hue)
        else:
            body(a,i,x,y,theta,36 if i==8 else 39 if i==3 else 42,28,f['key'],p,mode,str(v)+f['unit'] if v!=None else '—',hue,(v or 0)/100)
    body(a,i,*host,d['name'],p,mode,pigment=(223,209,171) if i!=8 else (172,222,255))
    return rgb(a)
