"""python matrix.py out.gif columns scale in1.gif ..."""
import sys
from contextlib import ExitStack
from PIL import Image
import numpy as np
from encode import palette_for, indexed, header, frame, FPS, CYCLE


class Track:
    def __init__(self, im):
        self.im = im
        self.end = im.info.get("duration", 50)

    def at(self, timestamp):
        while self.end <= timestamp:
            try:
                self.im.seek(self.im.tell()+1)
            except EOFError:
                self.im.seek(0)
            self.end += max(10, self.im.info.get("duration", 50))
        return self.im.convert("RGB")


def matrix(dst, columns, scale, sources):
    with ExitStack() as stack:
        tracks = [Track(stack.enter_context(Image.open(path))) for path in sources]
        w = max(t.im.width for t in tracks)
        h = max(t.im.height for t in tracks)
        size = w*columns, h*((len(tracks)+columns-1)//columns)

        def at(t):
            page = Image.new("RGB", size)
            for i, track in enumerate(tracks):
                page.paste(track.at(t), (i%columns*w, i//columns*h))
            return page

        samples = [np.asarray(at(t).resize((min(512, size[0]), min(512, size[1])), Image.Resampling.NEAREST))
                   for t in range(0, 5000, 1000)]
        pal = palette_for(np.stack(samples))
        for tr in tracks:
            tr.im.seek(0)
            tr.end = tr.im.info.get("duration", 50)
        with open(dst, "wb") as stream:
            prev = None
            for k in range(CYCLE):
                t = round(k*100/FPS)*10
                img = indexed(np.asarray(at(t)), pal)
                if scale != 1:
                    img = img.resize(tuple(round(x*scale) for x in size), Image.Resampling.NEAREST)
                if not t:
                    header(stream, img)
                frame(stream, img, prev, round((k+1)*100/FPS)*10-t)
                prev = img
            stream.write(b";")


if __name__ == "__main__":
    matrix(sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), sys.argv[4:])
