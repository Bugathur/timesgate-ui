from run import *
html="""<!doctype html><meta charset=utf-8><title>Times Gate V3</title>
<style>body{background:#08090d;color:#eef;font:16px sans-serif;text-align:center}img{margin:3px;image-rendering:pixelated}select{font:inherit}</style>
<h1>Times Gate V3</h1><select onchange="document.querySelectorAll('img').forEach(e=>e.src=e.dataset.path.replace('active',this.value))"><option>active</option><option>error</option><option>art</option></select>
<label><input type=checkbox onchange="document.querySelectorAll('img').forEach(e=>e.width=this.checked?256:128)">×2</label>"""
for i,name in enumerate(names):
 html+=f'<h3>{name}</h3>'
 for w in range(5):
  path=f'{i}-active-{w}.gif'
  html+=f'<img width=128 src="{path}" data-path="{path}">'
 for w in range(5):
  with Image.open(root/f'{i}-art-{w}.gif') as im:
   hashes=set()
   for k in range(im.n_frames):
    im.seek(k);hashes.add(hash(im.convert('RGB').tobytes()))
   if len(hashes)<20:print(i,w,len(hashes))
   assert len(hashes)>1
(root/'index.html').write_text(html)
