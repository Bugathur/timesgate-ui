"""Re-encode the two revised widgets and make paired GIF comparisons."""
from run import *
from matrix import matrix
from concurrent.futures import ProcessPoolExecutor
old=Path('/tmp/refit')
def make(i):
 for w in (0,3):
  for key in ('active','error','art'):run(i,key,w)
  for key in D:
   a=frame(i,w,D[key][w],.37)
   assert a.shape==(128,128,3) and a.dtype==np.uint8
   assert np.array_equal(frame(i,w,D[key][w],0),frame(i,w,D[key][w],1))
 for key in ['cpu','gpu','ink']:run(i,key,3)
def join(job):
 name,cols,scale,paths=job
 matrix(old/(name+'.gif'),cols,scale,paths)
def gallery():
 jobs=[]
 for w in (0,3):
  jobs.append((f'contrast{w}',4,1,[p/f'{i}-active-{w}.gif' for i in range(len(names)) for p in (old,root)]))
 for k in ['active','error','art']:
  jobs.append((k,4,1,[root/f'{i}-{k}-{w}.gif' for i in range(len(names)) for w in (0,3)]))
 for i in range(len(names)):
  jobs.append((str(i),4,2,[root/f'{i}-{k}-{w}.gif' for k in ['active','error'] for w in (0,3)]))
 jobs.append(('summary',4,1,[p/f'{i}-active-{w}.gif' for i in [2,8,4,0] for p in (old,root) for w in (0,3)]))
 with ProcessPoolExecutor(5) as pool:list(pool.map(join,jobs))
if __name__=='__main__':
 old.mkdir(exist_ok=True)
 if 'gallery' not in sys.argv:
  with ProcessPoolExecutor(10) as pool:list(pool.map(make,range(len(names))))
 gallery()
