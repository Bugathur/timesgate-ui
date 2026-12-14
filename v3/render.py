from relief import *
import importlib
names='chrono forge radio bone isle synod weave wood quartz'.split()
colors=['64ceff','ffdd50','57ff92','ff615e']
status=dict(zip(['up','warn','down','unknown'],[colors[2],colors[1],colors[3],'969aaa']))
def color(c):return np.array(list(bytes.fromhex(c)))
def frame(i,w,d,t,mode='full'):
 t%=1
 if w in (0,3):
  module=('optics','sculpt','printworld','sculpt','printworld','ritual','optics','printworld','sculpt')[i]
  return importlib.import_module(module).frame(i,w,d,t,mode)
 a=np.zeros((128,128,3),'uint8') if mode=='ink' else importlib.import_module(names[i]).art(w,d,t).copy()
 bare=mode=='art'
 accent=color(['91dfff','ffbd4e','7ffffe','f7e6bd','ffef85','ffcc66','ff9adf','fff6d5','81ffe3'][i])
 def label(s,x,y,h=10,width=124,c='ffffff',face=0):
  if bare or s is None or s=='':return
  s=str(s)
  if len(s)>width//5+2:s=s[:width//5]+'…'
  b=min(width,max(4,round(sum(.45 if l in ' .:il' else .86 for l in s)*h)))
  x=max(0,min(128-b,int(x-b/2)));y=max(0,min(128-h,int(y-h/2)))
  m=mask(s,b,h,face)
  pad=np.pad(m,2);dark=cv.dilate(pad,np.ones((5,5),'uint8'))
  sl=np.s_[max(0,y-2):min(128,y+h+2),max(0,x-2):min(128,x+b+2)]
  u,v=max(0,2-y),max(0,2-x)
  a[sl]=a[sl]*(1-.93*dark[u:u+a[sl].shape[0],v:v+a[sl].shape[1],None])
  j=a[y:y+h,x:x+b]
  j[:]=j*(1-m[...,None])+m[...,None]*(color(c) if isinstance(c,str) else c)
 if w==1:
  if d['off'] or not d['rows']:label('PASEO OFF',64,64,15)
  else:
   for n,r in enumerate(d['rows']):
    left=['010','111','101','000','111','101','000','000','101'][i][n]=='1'
    x=85 if left else 42;y=21+43*n
    flip=i in (3,6)
    label(r['name'],x,y+(10 if flip else -10),10,81,accent,i%3)
    y+=-8 if flip else 10
    if not r['connected']:label(r['status'] or 'OFFLINE',x,y,11,80,'ff8766')
    else:
     for k,v in enumerate(r['agents']):label(v,x-30+20*k,y+([0,-3,-3,0][k] if i in (0,4,8) else [2,0,-2,-4][k] if i==6 else 0),13,18,colors[k])
 elif w==2:
  normal=d['state']=='clock'
  c='ff6050' if d['urgent'] else 'ffde55' if d['warn'] else accent
  label(d['date'] if normal else ('ДО НАЧАЛА' if d['state']=='start' else 'ДО КОНЦА'),64,8,11,120,c,i%3)
  if not bare:
   a=metal(a,d['clock'] if normal else d['duration'],t,[35,27,24,40,22,28,40,26,34][i] if normal else 19,35 if normal else 27,i)
  if not normal:
   label(d['range'],64,54,9)
   label(str(d['progress'])+'%',64,68,10,64,c)
   if not bare:a[75:77,:int(d['progress']*1.28)]=c if not isinstance(c,str) else color(c)
  label(d['title'],64,91 if normal else 85,12,124,'ffffff',i%3)
  label(d['subtitle'] if normal else d['next'],64,108 if normal else 101,10,124,accent)
  label(('УСТАРЕЛО ' if d['stale'] else '')+('' if normal else 'ЕЩЁ '+str(d['count'])),64,121,9,124,'ff9566' if d['stale'] else accent)
 elif w==4:
  label(('НЕДЕЛЯ' if d['week'] else 'СЕГОДНЯ')+(' • СТАРО' if d['stale'] else ' • PR'),64,7,10,124,'ff9566' if d['stale'] else accent)
  if not d['available']:label('НЕТ API',64,64,16)
  else:
   for k,key in enumerate(['created','merged']):
    x=[42,64,86,48,80,40,68,35,85][i];x=128-x if k else x
    v=d[key];p=d['previous'+key.capitalize()]
    label(('ВЛИТО' if k else 'СОЗДАНО'),((80 if not k else 43) if i in (1,3,7) else x),21 if not k else 99,9,76,accent)
    if i in (1,3,7):
     label(v,22 if not k else 105,39 if not k else 111,23,41,accent,i%3)
     label(('↑' if v>p else '↓' if v<p else '=')+str(p),61,38 if not k else 115,12,36)
     continue
    label(f'{v} '+('↑' if v>p else '↓' if v<p else '=')+str(p),x,38 if not k else 116,16,84)
 return a
