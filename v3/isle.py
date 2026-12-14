"""Mirabelle. Three layers of aerial perspective, wind-driven cataracts."""
from functools import lru_cache
from pathlib import Path
from math import tau, cos, sin
import zlib
import cv2,numpy as np
Y,X=np.mgrid[:128,:128].astype('f')
sheet=cv2.imread(str(Path(__file__).with_name('4.png')))[:,:,::-1]
rng=np.random.default_rng(814)
def noise(n):
    return cv2.resize(rng.standard_normal((n,n)).astype('f'),(128,128),interpolation=cv2.INTER_CUBIC)
weather=noise(6)+.47*noise(13)+.27*noise(26)+.15*noise(52)
spray=noise(87)
def sat(x):return np.clip(x,0,1)
def tint(a,col):return a[...,None]*np.asarray(col,'f')
def mix(a,b,x):return a+(b-a)*sat(x)[...,None]
def sky(q,sun=65,horizon=56,storm=0):
    dx=X-sun
    dy=Y-horizon
    r=np.hypot(dx,dy)
    c=mix(np.array([44,68,124],'f'),[244,140,126],1-abs(dy)*.016)
    c=mix(c,[39,27,84],.78*storm)
    c+=tint(np.exp(-.022*r),[143,101,28])
    c=mix(c,[255,246,191],13-r)
    m=cv2.remap(weather,X+7*sin(q),Y*1.85+6*cos(q),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
    cumulus=sat(m*.68-abs(dy)*.013+.18)
    return mix(c,[255,212,182],.47*cumulus)
@lru_cache(120)
def island(k,size):
    y,x=divmod(k,2)
    a=sheet[y*627:y*627+627,x*627:x*627+627]
    a=cv2.resize(a,(size,size),interpolation=cv2.INTER_AREA).astype('f')
    return a,sat(a.max(axis=-1)/65)
def place(pic,k,cx,cy,size,depth=0,light=(1,1,1)):
    a,mask=island(k,size)
    x,y=round(cx-size/2),round(cy-size/2)
    dx,dy=max(0,-x),max(0,-y)
    x,y=x+dx,y+dy
    w,h=min(size-dx,128-x),min(size-dy,128-y)
    if min(w,h)<1:return
    img=pic[y:y+h,x:x+w]
    part=a[dy:dy+h,dx:dx+w]*np.asarray(light,'f')
    img[:]=mix(img,part,(1-depth)*mask[dy:dy+h,dx:dx+w])
def cascade(pic,x,y,width,length,wind,q,heat=0):
    # Constant acceleration and conservation of flux narrow the falling sheet.
    h=Y-y
    rel=sat(h/max(1,length))
    speed=np.sqrt(1+8*rel)
    u=X-x-wind*rel*rel-1.6*rel*np.sin(7*rel-2*q)
    phase=speed*11-6*q
    ripple=.48+.31*np.sin(phase+u*.44)+.12*spray
    thin=width/speed
    edge=abs(u)-thin*(1+.4*ripple)
    emit=sat(.6-edge)*sat(h+1)*(1-rel**4)
    gold=tint(ripple,[80,129,89])+np.asarray([202,146-108*heat,44],'f')
    pic[:]=mix(pic,gold,emit)
    pic+=tint(np.exp(-abs(edge)*.43)*emit,(105,106,82))
    mist=sat((.38+.38*weather+.21*spray+.19*cos(q))*1.6)
    impact=np.exp(-((X-x-wind)/(width*2+3))**2-((h-length)/(4+.46*width))**2)
    pic+=tint(impact*mist,(250,191,134))
def gardens(pic,d,q,paseo):
    for i,r in enumerate(d['rows']):
        key=zlib.crc32(r['name'].encode())
        a=q+(key%51)*tau/51
        k=(key>>3)%4
        if paseo:
            n,ask,c,e=r['agents']
            y=21+43*i
            x=22
            state=r['state']
            drop=8 if state=='offline' else 0
            lift=sin(a)*min(n+1,5)+drop
            shade=(1.42,.37,.31) if e else (.29,.33,.5) if drop else (1,1,1)
            place(pic,k,x,y+lift,38,0,shade)
            if not drop:
                cascade(pic,x+(4 if k==0 else 0),y+lift+4,1+min(5,n),15+min(c,5),sin(a)*7,a,min(1,e))
                if e or ask:
                    ray=X-x-3*sin(a)*(Y-y)/10
                    cone=sat(y-Y)*sat(19+Y-y)*sat(3-abs(ray)+.16*(y-Y))
                    pic+=tint(cone,(250,23,10) if e else (243,198,12))
            if e:pic+=tint(sat(1-abs(X-x+weather*2))*sat(21-abs(Y-y)),(255,87,52))
        else:
            y=13+i*25
            x=106+6*sin(a)
            down=r['state']=='down'
            warn=r['state']=='warn'
            shade=(1.42,.34,.28) if down else (.31,.34,.53) if r['state']=='unknown' else (1.3,1,.41) if warn else (1,1,1)
            place(pic,k,x,y+(7*cos(a) if down else 0),26,0,shade)
            if not down:cascade(pic,x,y+3,4 if warn else 2,10,9*sin(a),a)
            else:pic+=tint(sat(2-abs(X-x-4*weather))*sat(11-abs(Y-y)),(255,69,26))
def art(w,d,t):
    q=tau*(t%1)
    if w<2:
        pic=sky(q,19 if w==0 else 100,55,.65)*.49
        gardens(pic,d,q,w==1)
    elif w==2:
        f=int(d['clock'][-2:])/60 if d['clock'] else d['progress']/100
        x=24+80*f
        pic=sky(q,x,78-25*f+5*cos(q),d['stale'] or d['urgent'])
        place(pic,1,94+8*cos(q),40,64,.55)
        place(pic,0,28-10*cos(q),88,79,.27)
        place(pic,2,84+17*cos(q),94+4*sin(q),89)
        cascade(pic,84+17*cos(q),107+4*sin(q),4+6*f,37,8*sin(q),q,d['urgent'])
        if d['warn']:pic+=tint(np.exp(-abs(Y-72+weather)*.3),(183,59,12))
        if d['stale']:pic*=.55
    elif w==3:
        flow,wind,loft,fire,reserve=[-.1 if v is None else v*.01 for _,v in d['metrics']]
        pic=sky(q,92,42,fire)
        place(pic,2,102+6*cos(q),30,47,.54)
        x=54+9*sin(q)
        y=51-31*loft+4*cos(q)
        base=127-reserve*33
        place(pic,1,x,y,89)
        place(pic,0,78,base,77,0,(1,1-fire*.26,1-fire*.52))
        cascade(pic,x+5,y+9,1.5+flow*13,base-y-19,32*wind+8*sin(q),q,fire)
        cascade(pic,x-7,y+1,2+3*flow,base-y-9,24*wind+7*cos(q),q+.3,fire)
        cascade(pic,86,base+3,2+reserve*8,31,9*sin(q),q)
    else:
        n,m=d['created'] or 0,d['merged'] or 0
        pic=sky(q,48,53,d['stale'])
        join=(.5-.5*cos(q))**2
        place(pic,3,69,64,118 if d['week'] else 93,1-join)
        for i,count in enumerate((n,m)):
            side=2*i-1
            x=64+side*(45-join*(19+count/(1+count)*18))
            trend=(d['createdTrend'] if i==0 else d['mergedTrend']) or 0
            y=63+side*13+6*sin(q+i)-6*trend*(1-join)
            size=32+round(37*count/(8+count))
            place(pic,i,x,y,size,join*.78)
            if count:cascade(pic,x,y+7,2+count/(count+3)*5,29,-side*(8+13*join),q+i)
        if not d['available']:pic[:]=pic.mean(axis=-1,keepdims=True)*.46
    return np.clip(pic,0,255).astype('uint8')
