"""Mountains in motion. Bokashi, carved directional hatch and mottled ink."""
import cv2,numpy as np,zlib
from math import tau,cos,sin
Y,X=np.mgrid[:128,:128].astype('f')
rng=np.random.default_rng(59)
def grain(n):
    return cv2.resize(rng.standard_normal((n,n)).astype('f'),X.shape,interpolation=cv2.INTER_CUBIC)
fiber=grain(128)
clouds=grain(5)+grain(11)*.4+grain(23)*.2
cut=clouds+.1*grain(61)
ink=np.array([20,34,48],'f')
paper=np.array([252,226,169],'f')
blue=np.array([32,100,124],'f')
red=np.array([209,62,28],'f')
def clamp(x):return np.clip(x,0,1)
def blend(a,b,f):return a+(b-a)*clamp(f)[...,None]
def sky(x,y,r):
    a=blend(paper,[119,162,165],.71-Y*.011)
    f=np.hypot(X-x,Y-y)-r
    a=blend(a,red,.55-f)
    # horizontally drifting bands of bare mulberry paper
    return blend(a,paper,.67*clamp(3-abs((Y+.42*clouds-9)%13-7))*clamp(cut-.45))
def ridge(pic,surf,x,color,drift):
    above=Y-surf
    hatch=x+.65*above+cut*1.6+drift
    grooves=clamp(1.02-abs(hatch%4-2))
    material=blend(color,ink,above*.018+.48*grooves)
    material=blend(material,paper,.66*clamp(1-abs(above%12-3))*clamp(1-above*.026))
    material=blend(material,ink,1.8-abs(above-.5))
    return blend(pic,material,.5+above)
def mountain(d,t):
    q=t*tau
    lift,thrust,ash,flood,slide=[-.17 if v is None else v/100 for _,v in d['metrics']]
    beat=(.5-.5*cos(q))**3
    x0=36+slide*56+7*beat
    pic=sky(95-47*slide,47-25*lift,23)
    pic=ridge(pic,50+9*np.sin(.087*X)+6*cut,X,np.array([145,159,153]),0)
    x=X-x0
    peak=63-38*lift-11*beat
    # Ejected material rolls over itself while the converging strata buckle.
    e=peak-Y
    drift=x+e*.29+7*np.sin(.18*e-q)+4*cut
    f=abs(drift)-3-(ash+.22)*(e*.45+4*cut+6*beat)
    plume=blend(ink,red,clamp(1-e*.069)*.96)
    plume=blend(plume,paper,.56*clamp(np.cos(.8*f+.5*e+3*q)*4-2.9))
    pic=blend(pic,plume,clamp(-f)*clamp(2+e)*clamp(23+37*ash+13*beat-e))
    summit=peak+abs(x)*(.77+.21*np.sin(x*.08))+.54*cut+np.sin(x*.33)+3*clamp(1-abs(x)*.13)
    h=Y-summit
    flank=blend(blue,ink,clamp(.53-x*.14+cut*.17))
    flow=x/(1+clamp(h*.015)*1.5)+cut
    flank=blend(flank,paper,.65*clamp(np.sin(flow*2.7)*3-2))
    snow=clamp(14+cut*4+8*np.sin(flow*1.9)-h-abs(x)*.42)
    flank=blend(flank,paper,snow)
    lava=clamp((.9+3*ash)-abs(x+4*cut+3*np.sin(.21*Y-q)))*clamp(8+42*ash+9*beat-h)
    flank=blend(flank,red,lava)
    pic=blend(pic,flank,clamp(h+1))
    pic=ridge(pic,88-thrust*36+.69*X+cut*5-9*beat,X,blue,0)
    pic=ridge(pic,131-thrust*34-.47*X+cut*4+5*beat,-X,blue,0)
    # Tide in the foreground changes length and number of reflected cuts.
    tide=116-flood*31+2*np.sin(.078*X-q)+cut
    v=Y-tide
    wake=abs(x+6*np.sin(Y*.65+q)+4*cut)
    surf=blend(ink,blue,.54+.4*np.sin(v*.21))
    surf=blend(surf,paper,clamp(1-abs(v%6-3))*clamp(.9+cut))
    surf=blend(surf,red,clamp(11-wake)*clamp(1.6-abs(v%4-2)))
    pic=blend(pic,surf,clamp(v))
    return pic
def pass_sun(d,t):
    q=t*tau
    clock=d['clock']
    f=int(clock[-2:])/60 if clock else d['progress']/100
    x=61+int(clock[:2])*.46 if clock else 91-56*f if d['state']=='end' else 35+56*f
    y=87-27*f+6*sin(q)
    pic=sky(x,y,21+9*d['warn']+7*d['urgent'])
    # Mist from the pass flows behind the standing offshore rocks.
    for i in range(3):
        v=Y-80+8*i-3*cut-6*np.sin(.054*X+q+i)
        plume=clamp(2.4-abs(v))*clamp(cut+.63+np.cos(.081*X+q))
        pic=blend(pic,paper,.85*plume)
    for i in range(3):
        u=X+sin(q)*i*3
        gap=abs(u-70)
        ridge_y=92+12*i-gap*(1.34-.28*i)+9*cut-9*np.sin(u*.2+i)
        pic=ridge(pic,ridge_y,u,blend(blue,ink,.34*i),0)
    water=Y-103-3*np.sin(X*.09+q)-cut
    reflection=blend(blue,red,clamp(12-abs(X-x+6*np.sin(Y+q)+cut*4)))
    reflection=blend(reflection,paper,clamp(.8-abs(water%4-2)))
    pic=blend(pic,reflection,clamp(water))
    if d['urgent']:
        pic=blend(pic,red,clamp(1.5-abs(X-99+cut*6+4*np.sin(Y*.22+q)))*clamp(57-Y))
    return blend(pic,ink,.63) if d['stale'] else pic
def flight(d,t):
    pic=sky(102,37,24)
    pic=ridge(pic,88+15*np.sin(X*.09)+cut*7,X,blue,0)
    for i,r in enumerate(d['rows']):
        key=zlib.crc32(r['name'].encode())
        f=tau*(t+(key%101)/101)
        fail=r['state']=='down'
        warn=r['state']=='warn'
        for j in range(3):
            s=1 if not j else .47
            phase=f+j*.95
            x=(X-106+j*17-6*cos(phase))/s
            y=(Y-12-i*25+3*sin(phase)-6*fail*cos(phase)-j*2)/s
            if fail:x,y=y,-x
            # Wing feather tips split as the pinions fold.
            span=abs(x)
            wing=y-.17*x+(sin(phase*(3 if warn else 2))*.72+.46)*span-.033*span**2
            feather=clamp(3.8-span*.18+.91*np.cos(2.4*x)-abs(wing))*clamp(15-span)
            body=clamp(2.4-abs(y)*.54-abs(x-.3*y))
            pic=blend(pic,[ink,red,blue,paper][['up','down','warn','unknown'].index(r['state'])],np.maximum(body,feather))
    return pic
def eddies(d,t):
    pic=sky(99,64,28)
    for i,r in enumerate(d['rows']):
        k=zlib.crc32(r['name'].encode())
        n,q,c,e=r['agents']
        s=r['state']
        f=t*tau
        y=Y-21-43*i
        x=X-105+3*cos(f+k%7)
        a=np.arctan2(y,x)
        radius=np.hypot(x,y)
        fold=radius+.43*cut+min(5,e*2)*np.sin(8*a-f)
        scroll=a*(2+k%3)+fold*.64+f*(1+min(5,n+e))
        swell=14+min(n,4)+4*sin(f+k%13)+2*np.sin(3*a-f)
        stream=clamp(swell-fold)
        curl=blend(blue,ink,.51+.49*np.cos(scroll))
        curl=blend(curl,paper,clamp(6*np.sin(scroll)-4.5))
        curl=blend(curl,red,clamp(8-fold+4*np.sin(5*a+2*f))*(e>0))
        if q:curl=blend(curl,[253,177,23],clamp(4*np.sin(a+f)-2.4))
        if s=='offline':curl=blend(ink,paper,clamp(y%6-4))
        if s in ('idle','rest'):stream*=clamp((y+1+min(c,7))*.37)
        pic=blend(pic,curl,stream)
    return pic
def delta(d,t):
    pic=sky(63,47,27 if d['week'] else 19)
    pic=ridge(pic,50+.21*X+cut*4,X,blue,0)
    pic=ridge(pic,77-.26*X+cut*3,-X,ink,0)
    q=t*tau
    n,m=d['created'] or 0,d['merged'] or 0
    for i,count in enumerate((n,m)):
        v=Y-31
        side=1 if i else -1
        x=X-64-side*clamp(1-v*.019)**2*45-cut*3-5*np.sin(v*.15-q)
        prev=(d['previousMerged'] if i else d['previousCreated']) or 0
        width=2+15*count/(count+7)+.1*v+np.sign(count-prev)*np.sin(.12*v-q)*2.1
        if not i:x=abs(x)-11*clamp(.96-v*.021)*min(1,count*.32)
        z=abs(x)-width
        color=red if not i else blue
        flow=blend(color,paper,.87*clamp(np.sin(z*1.8+.45*v-3*q)*7-5))
        if not count:flow*=.34
        pic=blend(pic,flow,clamp(-z)*clamp(v))
    if d['stale'] or not d['available']:pic=blend(pic,ink,.48 if d['available'] else .87)
    return pic
def art(w,d,t):
    t%=1
    pic=flight(d,t) if w==0 else eddies(d,t) if w==1 else pass_sun(d,t) if w==2 else mountain(d,t) if w==3 else delta(d,t)
    return np.clip(pic+(5*fiber+2*clouds)[...,None],0,255).astype('uint8')
