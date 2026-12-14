from PIL import Image
import sys
from render import names
a=Image.new('RGB',(640,128*len(names)))
for i in range(len(names)):
 for w in range(5):
  try:
   p=Image.open(f'/tmp/tg-v3/{i}-{sys.argv[1]}-{w}.gif')
   p.seek(int(p.n_frames*float(sys.argv[2])));a.paste(p,(w*128,i*128))
  except FileNotFoundError:pass
a.save('/tmp/sheet.png')
