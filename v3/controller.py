"""One trusted render job from stdin. No imports or paths from request data."""
import io,json,sys
import numpy as np
from PIL import Image
from render import frame
from encode import FPS, palette_for, indexed, header, frame as delta

def render(job):
    pages=job['pages']
    duration=job['seconds']
    fps=job.get('fps',FPS)
    count=5*fps if job['animate'] else 1
    clips=np.stack([[frame(job['world'],job['widget'],page,k/count) for k in range(count)] for page in pages])
    if job.get('still'):
        return clips[0,0].tobytes()
    if job.get('rawFrames'):
        return clips[0].tobytes()
    # Map each page independently onto one cached five-second cycle. Long
    # rotations need no duplicated RGB buffers, even for 600 second pages.
    samples=clips.reshape(-1,128,128,3)
    pal=palette_for(samples)
    out=io.BytesIO()
    header(out,pal)
    steps=round(duration*fps) if job['animate'] else 1
    for clip in clips:
        frames=[indexed(rgb,pal) for rgb in clip]
        cache={}
        for k in range(steps):
            i=k%count
            if i in cache:
                out.write(cache[i])
                continue
            start=round(k*duration*100/steps)
            end=round((k+1)*duration*100/steps)
            pos=out.tell()
            delta(out,frames[i],frames[i-1] if k else None,(end-start)*10)
            if k and k+count<steps:
                cache[i]=bytes(out.getbuffer()[pos:])
    return out.getvalue()+b';'

if __name__=='__main__':
    sys.stdout.buffer.write(render(json.load(sys.stdin)))
