from run import *
from matrix import matrix
from concurrent.futures import ProcessPoolExecutor
def tile(i,w,key='active'):return root/f'{i}-{key}-{w}.gif'
def join(job):
 name,cols,scale,paths=job
 matrix(root/(name+'.gif'),cols,scale,paths)
if __name__=='__main__':
 jobs=[]
 for key in ['active','art','error']:
  jobs.append((key,5,1,[tile(i,w,key) for i in range(len(names)) for w in range(5)]))
 for i,w in enumerate([2,3,1,2,3,4,3,2,4]):
  for key in ['active','error']:jobs.append((str(i)+key,5,1,[tile(i,j,key) for j in range(5)]))
  jobs.append(('big'+str(i),1,2,[tile(i,w)]))
 jobs.append(('load',4,1,[tile(i,3,k) for i in range(len(names)) for k in ['cpu','gpu','ink','art']]))
 jobs.append(('delta',5,1,[tile(i,w,k) for i in range(len(names)) for k,w in [('art',3),('metric0',3),('art',4),('created',4),('merged',4)]]))
 jobs.append(('best',5,1,[tile(i,w) for w,i in enumerate([8,2,0,1,6])]))
 jobs.append(('poses',3,2,[tile(2,1,k) for k in ['active','error']]+[tile(2,1,'idle')]))
 for n,old,i in [('sun','sunbreak',2),('g','gantry',1),('c','cirrus',7)]:
  jobs.append((n,5,1,[tile(i,w) for w in range(5)]))
 z=np.stack([metal(sky(k/CYCLE),'14:42',k/CYCLE,35,35,0,True) for k in range(CYCLE)])
 encode(z,str(root/'normal.gif'),5)
 jobs.append(('passes',4,1,[tile(0,3,'ink'),tile(0,3,'art'),tile(0,3),tile(0,3,'error'),root/'normal.gif',tile(0,2,'art'),tile(0,2),tile(0,2,'error')]))
 with ProcessPoolExecutor(7) as pool:list(pool.map(join,jobs))
 join(('compare',1,1,[s for n,old in [('sun','sunbreak'),('g','gantry'),('c','cirrus')] for s in [Path('/tmp/old/'+old+'.gif'),root/(n+'.gif')]]))
