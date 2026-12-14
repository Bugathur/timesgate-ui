from run import *
for key in sys.argv[1:]:
 a=np.vstack([np.hstack([frame(i,w,d,.38) for w,d in enumerate(D[key])]) for i in range(len(names))])
 Image.fromarray(a).save('/tmp/'+key+'.png')
