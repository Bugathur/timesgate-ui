import json,sys,time
from render import *
from encode import encode, FPS, CYCLE
from pathlib import Path
root=Path('/tmp/tg-v3')
root.mkdir(exist_ok=True)
D=json.load(open('/tmp/d'))
def run(i,key,w):
 mode='art' if key=='art' else 'ink' if key=='ink' else 'full'
 d=D[key if mode=='full' else 'active'][w]
 start=time.perf_counter()
 clip=np.stack([frame(i,w,d,k/CYCLE,mode) for k in range(CYCLE)])
 ms=(time.perf_counter()-start)*1000
 path=root/f'{i}-{key}-{w}.gif'
 stats=encode(clip,str(path),5)
 stats.update(renderMs=ms,totalMs=(time.perf_counter()-start)*1000)
 path.with_suffix('.json').write_text(json.dumps(stats))
if __name__=='__main__':
 i=int(sys.argv[1])
 for key in sys.argv[2:]:
  for w in ([3] if key in ['ink','cpu','gpu'] else range(5)):run(i,key,w)
