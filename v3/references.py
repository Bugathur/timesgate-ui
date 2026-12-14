"""Pair real decoded V2 frames, original V3 and revised V3."""
from refit import *
from matrix import Track
def refs():
 paths=[]
 for id,i in [('cirrus',4),('sunbreak',2),('gantry',1),('xenozoo',8)]:
  with Image.open('/tmp/old/'+id+'.gif') as im:
   for w in [0,3]:
    im.seek(0)
    track=Track(im)
    frames=np.stack([np.asarray(track.at(k*50).crop((128*w,0,128*w+128,128))) for k in range(100)])
    path=old/f'{id}-{w}.gif'
    encode(frames,str(path),5)
    paths.append(path)
  paths.extend(p/f'{i}-active-{w}.gif' for p in (old,root) for w in (0,3))
 matrix(old/'references.gif',6,1,paths)
if __name__=='__main__':refs()
