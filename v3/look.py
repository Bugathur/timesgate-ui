from run import *
def sheet(keys,phase):
 a=np.vstack([np.hstack([frame(i,w,D[k][w],phase) for i in ii for k in keys for w in [0,3]]) for ii in [[0,1,2],[3,4,5],[6,7,8]]])
 Image.fromarray(a).save('/tmp/opt.png')
if __name__=='__main__':sheet(sys.argv[1:] or ['active','error'],.3)
