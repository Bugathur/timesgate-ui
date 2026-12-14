from run import *
from matrix import matrix
from concurrent.futures import ProcessPoolExecutor
def finish(i):
 for k in ['active','error']:run(i,k,2)
 if i==2:run(i,'idle',1)
 for k,w in [('metric0',3),('created',4),('merged',4)]:
  clip=np.stack([frame(i,w,D[k][w],j/CYCLE,'art') for j in range(CYCLE)])
  encode(clip,str(root/f'{i}-{k}-{w}.gif'),5)
if __name__=='__main__':
 with ProcessPoolExecutor(10) as pool:list(pool.map(finish,range(len(names))))
