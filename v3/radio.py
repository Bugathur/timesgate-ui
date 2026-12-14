"""Last relay. Cel exposure sheets and monitor phosphors."""
from pathlib import Path
from functools import lru_cache
import zlib, cv2, numpy as np
from math import tau, cos, sin
sheet=cv2.imread(str(Path(__file__).with_name('pilot.png')))[:,:,::-1]
def ident(name):return zlib.crc32(name.encode())
def sat(x):return np.clip(x,0,1)
@lru_cache(120)
def cel(key,k,size):
    i,j=divmod(k,4)
    a=sheet[round(313.5*i)+1:round(313.5*(i+1))-3,round(313.5*j)+1:round(313.5*(j+1))-1].copy()
    h=cv2.cvtColor(a,cv2.COLOR_RGB2HSV)
    # Dye hair and flight suit separately from skin
    navy=(h[:,:,0]>82)&(h[:,:,1]>56)
    h[:,:,0][navy]=(h[:,:,0][navy].astype(int)+int(key%180)-120)%180
    cloth=(h[:,:,0]<19)&(h[:,:,1]>175)&(np.arange(a.shape[0])[:,None]>176)
    h[:,:,0][cloth]=(key//7)%175
    a=cv2.cvtColor(h,cv2.COLOR_HSV2RGB)
    return cv2.resize(a,(size,size),interpolation=cv2.INTER_AREA).astype('f')
acts={'error':(12,13,14,15,15,14,13,12),'work':(4,5,6,7,7,6,5,4),'ask':(0,1,2,3,3,2,1,0),
      'rest':(8,9,10,11,11,10,9,8),'idle':(8,8,8,9,9,8,8,8),'offline':(0,)*8}
def radio(d,t):
    img=np.zeros((128,128,3),'f')
    for i,r in enumerate(d['rows']):
        key=ident(r['name'])
        state=r['state']
        n,q,c,e=r['agents']
        phase=(t*(1+min(3,n//3) if state in ('work','both') else 2 if e else 1)+key%37/37)%1
        k=acts['work' if state=='both' else state][int(phase*8)]
        y,x=i*43,86*(i%2)
        a=cel(key,k,42)
        signal=(255,48,30) if e else (255,195,40) if q else (32,202,255) if n else (82,208,138)
        u=np.arange(86,dtype='f')
        v=np.arange(42,dtype='f')[:,None]
        if state=='offline':
            a=(a.mean(axis=2)[:,:,None]*(.2+.22*(v%3==0))[:,:,None])*np.array([.6,.8,1])
            a[abs(v[:,0]-phase*42)<2]=[60,86,121]
            signal=(68,88,109)
        else:
            burst=max(0,1-abs(phase-.48)*5)
            a=a+(.11+.24*burst)*(a[:,:,0:1]/255)*np.array(signal)
        img[y:y+42,x:x+42]=a if x==0 else a[:,::-1]
        z=phase*146-u-30
        wave=(.4 if state=='offline' else 2+min(n+q+e,10))*np.sin(z*(.6+.1*(c%6)))*np.exp(-.009*z*z)
        line=np.abs(v-19-wave)
        intensity=.08+.49*sat(1.3-line)+.18*np.exp(-line*.25)
        if not x:img[y:y+42,42:]=intensity[:,:,None]*signal
        if x:img[y:y+42,:86]=intensity[:,::-1,None]*signal
    return img
Y,X=np.mgrid[:128,:128].astype('f')
def tone(a,col):
    return a[...,None]*np.asarray(col,'f')
def stamp(pic,x,y,a):
    h,w=a.shape[:2]
    base=pic[y:y+h,x:x+w]
    mask=sat(a.max(axis=-1)/27)
    base[:]=base*(1-mask[...,None])+a
def links(d,t):
    pic=np.zeros((128,128,3),'f')
    for i,r in enumerate(d['rows']):
        key=ident(r['name'])
        code=r['state']
        color,k={'down':((252,49,32),12),'up':((26,226,168),4),'warn':((254,178,38),0),'unknown':((112,133,145),8)}[code]
        f=(t+key%70/70)%1
        z=X[:25]-158*f+20
        y=Y[:25]-11
        wave=(10 if k==12 else 6)*np.exp(-.002*z*z)*np.sin(.41*z+key%7)
        if k==12:wave+=6*np.sin(z*1.83)*np.exp(-.003*z*z)
        if k==8:wave*=0
        amp=np.exp(-.74*abs(y-wave))
        lamp=amp+.55*np.exp(-.02*(z*z+(y-wave)**2))
        pic[i*25:i*25+25]=tone(lamp,color)
        a=cel(key,k+int((1-cos(tau*f))*1.95),25)
        if k==8:a=np.repeat(a.mean(axis=2,keepdims=True),3,axis=2)*.5
        stamp(pic,94+key%6,25*i,a)
    return pic
def cabin(d,t):
    cpu,ram,gpu,heat,disk=[-.22 if v is None else v/100 for _,v in d['metrics']]
    # Approach to the plasma bow shock. Pilot ducks into cover on impact.
    q=t*tau
    panic=max(cpu,ram,gpu,heat,disk)>=.90
    jolt=(.5-.5*cos(q))**5
    x=X-35-32*gpu-9*jolt
    y=Y-56+23*cpu
    r=np.hypot(x,y)
    a=np.arctan2(y,x)
    depth=92/(3+r)
    lanes=np.sin(43*a+.2*np.sin(depth*3))
    speed=depth-(2+round(cpu*5))*q/tau
    streak=sat(lanes*6-4.9)*sat(7*np.cos(6.283*speed)-5.9)
    pic=tone(streak,(196,252,255))+tone(sat(1-r/80),(27,65,136))
    # Shock discontinuity and spectral burning of the viewport
    edge=r-(23+23*ram+16*jolt+4*np.sin(a*7-q)+2*np.sin(23*a+2*q))
    flare=np.exp(-abs(edge)*.14)
    pic+=tone(flare,(95+240*heat,198-108*heat,235-195*heat))
    rail=abs(X-64)-(15+disk*28+Y*.42)
    pic[rail>0]=[11,14,34]
    pic+=tone(np.exp(-.56*abs(rail)),(82,134,168))
    pic+=tone((rail>3)*sat(np.sin(.38*(Y-X*.5)+q)*6)*.25,(205,87,46))
    k=(12 if panic else 4)+int((.5-.5*cos(q)) *3.99)
    size=76+int(10*jolt)
    face=cel(4,k,size)
    stamp(pic,(128-size)//2,128-size,face*(1+.18*jolt))
    return pic
def ether(d,t):
    q=tau*t
    clock=d['clock']
    f=int(clock[-2:])/60 if clock else d['progress']/100
    x=X-27-67*f
    y=Y-50
    r=np.hypot(x,y)
    color=(143,154,168) if d['stale'] else (255,64,32) if d['urgent'] else (255,173,54) if d['warn'] else (44,192,241)
    pic=tone(sat(.66-r/150),(13,72,172))
    seq=(2 if d['state']=='end' else 1)
    bend=6*np.sin(.087*X-q*seq)
    wave=abs((r+bend-86*seq*t+43)%86-43)
    pic+=tone(np.exp(-.15*wave)*(1+.19*np.sin(Y*3)),color)
    pic+=tone(np.exp(-.041*r),color)
    k=12 if d['urgent'] or d['stale'] else 0 if d['warn'] else 4 if not clock else 8
    stamp(pic,72 if clock else 0,72,cel(4,k+int((1-cos(q))*1.98),56))
    return pic
def exchange(d,t):
    pic=np.zeros((128,128,3),'f')
    n,m=d['created'] or 0,d['merged'] or 0
    q=t*tau
    for i,count in enumerate((n,m)):
        x=X if not i else 127-X
        phase=(q*(1+min(3,count//10))+i*2.7)
        prev=(d['previousCreated'] if not i else d['previousMerged']) or 0
        path=(.5-.5*cos(phase))*85+20
        curve=64+(-1 if i else 1)*(5+18*count/(count+5))*np.sin((x-21)*.037)
        pulse=np.exp(-.008*(x-path)**2)
        amp=np.exp(-.42*abs(Y-curve-2*np.sin(x*.71+phase*2)))
        if not count:amp*=.13
        pic+=tone((.33+pulse)*amp+np.exp(-abs(Y-curve)*.13)*pulse*.64,(255,136,68) if i else (30,219,251))
        k=8 if not count else 0 if i else 4
        if d['stale']:k=12
        a=cel(173 if i else 4,k+int((1-cos(phase))*1.98),51)
        stamp(pic,77*i,34+12*i,(a if i else a[:,::-1])*(1+.15*np.sign(count-prev)))
    if not d['available']:pic[:]=pic.mean(axis=-1,keepdims=True)*.46
    return pic
def art(w,d,t):
    return np.clip((links,radio,ether,cabin,exchange)[w](d,t%1),0,255).astype('uint8')
