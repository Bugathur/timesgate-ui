from relief import *
@lru_cache
def samples(i):
 y,x=np.mgrid[-5:6,-2:3]
 return [abs(y-np.cos(x)*2)<2, (abs(y)<=3)&(abs(x+y%2)<2),abs(y)<=np.maximum(1,4-abs(x*3)),abs(x-y*y*.14+1)<1.6,(x*x+(y+1)**2<8)|((abs(x)<1)&(y>0)),abs(x+np.sin(y*.6))<(y+6)*.27,abs(y-x*1.35)<2.5, (y>=x-2)&(y<=2-abs(x)/2),abs(y)+abs(x)*1.6<4.5,((y+2)**2+x*x<6)|((x==2)&(y>=-2))][i],x,y
def chain(a,i,history,n,y,t,status,color):
 f,x,v=samples(i)
 for k,state in enumerate(history):
  u=4+6*k
  offset=np.sin(k*(.35+.08*i)+t*pi*2+n)
  j=min(122,int(y+5+offset*(1 if i in (3,4,5) else 2)))
  q=a[j-5:j+6,u-2:u+3]
  q[cv.dilate(f.astype('uint8'),np.ones((3,3),'uint8'))>0]//=5
  c=color(status[state])
  q[f]=np.minimum(255,c*(.94-.045*v[f,None]-.09*x[f,None]))
  if k==13:a[j-3:j+4,u+3]=255
