"""Embedded masks. Relief prints, radiophosphor exciter and cloud lettering."""
import numpy as np, cv2 as cv
from math import tau, cos, sin
from relief import mask,rgb,X,Y
import radio,wood,isle

sat=wood.clamp
mix=wood.blend
state={'up':[67,247,143],'down':[255,55,43],'warn':[255,207,18],'unknown':[147,153,167]}
def ink(text,u,v,h,maxw,mode,face=0):
    if mode=='art' or not text:return np.zeros_like(u)
    text=str(text)
    if len(text)>maxw//5+1:text=text[:maxw//5]+'…'
    w=min(maxw,max(4,round(h*.77*len(text))))
    return cv.remap(mask(text,w,h,face),(u+(w-1)*.5).astype('f'),(v+(h-1)*.5).astype('f'),1)
def history(r):
    return np.array([state[s] for s in r['history']],'f')
def val(f):
    return str(f['value'])+f['unit'] if f['present'] else '—'
def strength(f):
    return min(1,(f['value'] or 0)*.01)
def activation(f):
    return [255,64,39] if f['critical'] else [140,145,159] if not f['present'] else [84,244,255]
def halo(m,r=1.5):return cv.GaussianBlur(m,(0,0),r)
def arcades(d,t,mode):
    # Five independently curved message tracks circling a single operator
    q=t*tau
    pic=np.zeros((128,128,3),'f')
    hot=any(r['state']=='down' for r in d['rows'])
    face=radio.cel(4,(12 if hot else 0)+int((1-cos(q))*1.93),58)
    if mode!='ink':
        pic+=radio.tone(np.exp(-np.hypot(X-64,Y-67)*.04),[36,91,157])
        radio.stamp(pic,35,34,face)
    for i,r in enumerate(d['rows']):
        x,y,tilt=[(32,16,-.15),(96,16,.15),(30,111,.17),(98,111,-.17),(64,78,0)][i]
        u=X-x
        v=Y-y-u*tilt
        if i==4:
            u=X-64;v=Y-79-3*np.cos(u*.046)
        key=radio.ident(r['name'])
        code=r['state']
        carrier=np.sin((u+key%16)*.36-q*3)*(1+2*(code=='down'))
        edge=v-7-carrier
        window=sat((56 if i==4 else 31)-abs(u))
        g=ink(r['name'],u,v+5,10,75 if i==4 else 57,mode,2)
        c=state[code]
        if mode!='ink':
            shade=sat(14-abs(v))*window
            pic=mix(pic,[2,14,30],shade*.91)
            pic+=radio.tone((.06+.23*np.exp(-abs(edge)*.41))*window,c)
            # travelling call pulse feeds from letters, interference on dropped channels
            pulse=np.exp(-((u-27*sin(q+i))**2)*.018)
            pic+=radio.tone(halo(g,2)*(.72+1.9*pulse),c)
            if code=='down':
                pic+=radio.tone(np.exp(-abs(u+6*np.sin(.39*Y+q*4))*.58)*sat(26-abs(v)),c)
            uu=(u+28)*.25
            k=uu.astype(int).clip(0,13)
            strength=sat(1.95-abs(uu%1-.5)*4)*sat(2.1+(k==13)*3-abs(edge))
            pic=mix(pic,history(r)[k],strength*sat(u+28)*sat(28-u))
            pic=mix(pic,[240,244,249],sat(1-abs(u-28))*sat(5-abs(edge)))
        pic=mix(pic,np.array(c)*1.1+32,g)
    return pic
def cockpit(d,t,mode):
    # Contoured HUD side shields; their leading edges close in under stress
    q=t*tau
    pic=radio.cabin(d,t) if mode!='ink' else np.zeros((128,128,3),'f')
    m=ink(d['name'],X-64,Y-10,10,54,mode,2)
    if mode!='ink':
        rim=abs(X-64)-32+Y*.55
        pic=mix(pic,[4,17,33],sat(19-Y)*sat(-rim))
        pic+=radio.tone(halo(m,2),[30,164,255])
    pic=mix(pic,[180,236,255],m)
    for i,f in enumerate(d['fields']):
        side,y=[(-1,23),(-1,67),(1,23),(1,67),(0,112)][i]
        z=strength(f)
        u=X-64 if side==0 else X-(106 if side==1 else 21)
        v=Y-y-.27*u*side
        contour=abs(u)-21+np.maximum(0,abs(v)-11)*.85
        edge=np.maximum(contour,abs(v)-17)
        if not side:edge=np.maximum(abs(u)-37+abs(v)*.75,abs(v)-14)
        key=ink(f['key'],u if side else u+16,v+8 if side else v,8,33 if side else 26,mode,2)
        number=ink(val(f),u if side else u-13,v-4 if side else v,12,36 if side else 31,mode,2)
        carrier=key+number
        col=activation(f)
        if mode!='ink':
            pic=mix(pic,[4,12,24],sat(-edge+1)*.98)
            phase=abs((v-52*t+26)%52-26)
            charge=sat(17*z*2-v-17)
            pic+=radio.tone((.1+.75*charge)*np.exp(-abs(edge)*1.42)+
                            halo(carrier)*(.4+.56*np.exp(-phase*.26)),col)
            pic+=radio.tone(sat(-edge)*sat(1-abs(v-14))*sat(34*z-u-17),col)
        pic=mix(pic,col,key)
        pic=mix(pic,np.array(col)*.86+90,number)
    return pic

def pennants(d,t,mode):
    q=t*tau
    pic=wood.sky(74,54,41)
    pic=wood.ridge(pic,86+19*np.sin(X*.09)+wood.cut*6,X,wood.blue,0)
    if mode=='ink':pic*=0
    for i,r in enumerate(d['rows']):
        k=radio.ident(r['name'])
        code=r['state']
        wave=q+k%5
        length=92+k%19+int(4*sin(wave))-12*(code=='down')
        # split silk pennants; vertical inscription and woven history warp together
        u=X-(14+25*i)-sat(Y*.012)*2*np.sin(Y*.072-wave)
        v=Y-(i%2)*9
        tail=length-v-abs(u)*.6+1.2*np.sin(u*.75+wave)
        if code=='down':tail-=4*sat(np.sin(u*1.7))
        cloth=sat(10.8-abs(u))*sat(tail)*sat(v+3)
        f=1-.12*np.cos(v*.19-wave)-.075*np.sin(u*.7)
        if mode!='ink':
            pigment=mix(wood.ink,wood.blue,sat(f*.5))
            pigment=mix(pigment,wood.red,sat(1.1-abs(abs(u)-9)))
            pigment=mix(pigment,state[code],sat(12-tail))
            pic=mix(pic,pigment*f[...,None],cloth)
            checker=(v-5)/(length-23)*14
            slot=checker.astype(int).clip(0,13)
            weft=sat(2.3+.5*(slot==13)-abs(u-5.7))*sat(2.7-abs(checker%1-.5)*6)
            pic=mix(pic,history(r)[slot],weft*sat(checker*6)*sat((14-checker)*6))
            pic=mix(pic,wood.paper,sat(1.3-abs(v-length+16))*sat(3-abs(u-5)))
        g=ink(r['name'],v-length*.44,-u-3,10,length-20,mode,1)
        pic=mix(pic,wood.paper*f[...,None],g)
    return pic+(wood.fiber*5)[...,None] if mode!='ink' else pic
def landscape(d,t,mode):
    pic=wood.mountain(d,t)
    if mode=='ink':pic*=0
    q=t*tau
    # Red publisher's seal, and inscriptions cut from the plate before pigment
    seal=ink(d['name'],X-63,Y-8,9,47,mode,1)
    if mode!='ink':pic=mix(pic,wood.red,sat(16-Y)*sat(27-abs(X-63)+wood.cut))
    pic=mix(pic,wood.paper,seal)
    for i,f in enumerate(d['fields']):
        z=strength(f)
        x,y=[(23,21),(24,75),(104,21),(64,112),(104,76)][i]
        u=X-x
        v=Y-y+[0,.24,0,.03,-.25][i]*u
        if i==3:v+=np.sin(.12*u+q)*.8
        k=ink(f['key'],u,v+8,8,37,mode)
        n=ink(val(f),u,v-5,13,39,mode,1)
        glyph=k+n
        # Negative space contours follow raised ink and fall away into carved strata
        margin=cv.dilate(glyph,np.ones((7,7),'uint8'))
        col=wood.red if f['critical'] else wood.ink
        if mode!='ink':
            ridge=abs(v)-12-5*z+2*np.sin(.19*u+q)-wood.cut
            carve=sat(-ridge)*sat(22-abs(u)+wood.cut*1.4)
            pigment=mix(wood.paper,wood.ink,.07*wood.fiber+.15*sat(np.sin(2*u+v)-.2))
            pic=mix(pic,pigment if i<3 else wood.ink,np.maximum(margin,carve*.84))
        pic=mix(pic,col if i<3 else wood.red if f['critical'] else wood.paper,glyph)
    return pic+(wood.fiber*5)[...,None] if mode!='ink' else pic
def vapor(pic,g,c,mode):
    if mode!='ink':
        a=halo(g,2)
        pic[:]=mix(pic,[33,16,50],sat(a*5))
        pic+=isle.tint(halo(g,4),[97,52,58])
    pic[:]=mix(pic,c,g)
def hanging(d,t,mode):
    q=t*tau
    pic=isle.sky(q,24,61,.38)
    if mode=='ink':pic*=0
    for i,r in enumerate(d['rows']):
        key=radio.ident(r['name'])
        code=r['state']
        x,y=[(31,20),(96,19),(63,62),(30,103),(96,103)][i]
        u=X-x
        h=sin(q+key%7)*(5 if code=='down' else 1.4)
        v=Y-y-h
        if mode!='ink':
            shade=(1.5,.4,.27) if code=='down' else (1,1,1)
            isle.place(pic,key%4,x,y+h-4,46,0,shade)
            if code=='down':pic+=isle.tint(sat(1.7-abs(u+4*isle.weather))*sat(21-abs(v)),[255,50,24])
            else:isle.cascade(pic,x,y+h+4,3,22,6*sin(q+i),q)
            # Hanging orchard, last fruit larger than its neighbours
            k=((u+28)*.25).astype(int).clip(0,13)
            vv=v-17+.004*u*u+np.sin(.14*u+q)*1.5
            pic[:]=mix(pic,[41,21,50],sat(28-abs(u))*sat(3.6-abs(vv)))
            rho=np.hypot((u%4-2)*1.15,vv*.7)
            pic[:]=mix(pic,history(r)[k],sat(28-abs(u))*sat(2.15+.68*(k==13)-rho))
            pic[:]=mix(pic,[255,246,170],sat(1-abs(u-28))*sat(4-abs(vv)))
        g=ink(r["name"],u,v-4+.005*u*u,10,57,mode,1)
        vapor(pic,g,state[code],mode)
    return pic
def clouds(d,t,mode):
    q=t*tau
    pic=isle.art(3,d,t).astype('f')
    if mode=='ink':pic*=0
    vapor(pic,ink(d['name'],X-64,Y-8,10,66,mode,4),[255,237,180],mode)
    for i,f in enumerate(d['fields']):
        z=strength(f)
        x,y=[(24,36),(104,62),(102,24),(24,77),(65,111)][i]
        u=X-x
        v=Y-y+.005*u*u
        k=ink(f['key'],u,v+8,8,36,mode,1)
        n=ink(val(f),u,v-5,13,39,mode,4)
        # Numbers cut into the condensation layer feed the normal field.
        g=k+n
        if mode=='ink':
            pic[:]=mix(pic,[255,213,167],g)
            continue
        air=cv.remap(isle.weather,X+6*sin(q+i),Y+3*cos(q+i),1,borderMode=3)
        billows=1.5*np.sin(.39*u+q+i)+1.2*np.sin(.71*u-q)+.7*isle.spray
        r=np.sqrt((u/(21+z*8))**2+(v/(15+z*6))**2)
        height=sat((1.13-r)*2.1+.23*air+.1*billows)
        height=np.maximum(height,halo(cv.dilate(g,np.ones((6,6),'uint8')),.85))
        cuts=height-g*.91
        dy,dx=np.gradient(halo(cuts,.94))
        light=sat(.71+1.6*dy+.73*dx+.15*air-.019*v)
        cloud=mix(np.array([122,52,89] if f['critical'] else [137,99,144],'f'),[255,92,55] if f['critical'] else [255,238,180],light)
        cloud+=isle.tint(sat(1.7*dy+.8*dx),[92,83,67])
        pic[:]=mix(pic,cloud,sat(height*2.7))
        pic[:]=mix(pic,np.array([78,4,10] if f['critical'] else [22,7,32])+isle.tint(sat(-dy),[55,30,53]),g)
    return pic
def frame(i,w,d,t,mode='full'):
    fn={2:(arcades,cockpit),4:(hanging,clouds),7:(pennants,landscape)}[i][w==3]
    pic=fn(d,t%1,mode)
    if w==0 and not d['rows']:vapor(pic,ink('НЕТ САЙТОВ',X-64,Y-64,13,120,mode),[255,237,180],mode)
    return rgb(pic)
