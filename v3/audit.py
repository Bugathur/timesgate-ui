from run import *
from check import inspect_data
import zipfile
import csv
with open(root/'stats.csv','w') as stream:
 writer=csv.writer(stream)
 writer.writerow(['name','state','widget','assetBytes','zipBytes','bytes','fps','frames','seconds','psnr','mae','renderMs','totalMs'])
 for i,name in enumerate(names):
  folder=root/f'check{i}'
  path=folder/'report.json'
  report=json.loads(path.read_text())
  inspect_data(i,D,folder,report)
  path.write_text(json.dumps(report,indent=2,ensure_ascii=False))
  asset=Path('pilot.png' if i==2 else f'{i}.png')
  archive=root/(name+'.zip')
  with zipfile.ZipFile(archive,'w',8) as z:
   group=next(g for g in [('optics','chrono','weave'),('sculpt','forge','bone','quartz'),('printworld','radio','isle','wood'),('ritual','synod')] if name in g)
   for file in [*(n+'.py' for n in group),'impulses.py','render.py','relief.py','encode.py','data.cjs']:
    z.write(file)
   for n in group:
    if n in names:
     source=Path('pilot.png' if n=='radio' else str(names.index(n))+'.png')
     if source.exists():z.write(source)
  print(name,asset.stat().st_size if asset.exists() else 0,archive.stat().st_size,min(m['half']['mean'] for m in report['motion']))
  for state in ('active','error','art'):
   for w in range(5):
    p=root/f'{i}-{state}-{w}.gif'
    m=json.loads(p.with_suffix('.json').read_text())
    assert p.stat().st_size==m['bytes'] and m['fps']==FPS
    writer.writerow([name,state,w,asset.stat().st_size if asset.exists() else 0,archive.stat().st_size]+[m[k] for k in ['bytes','fps','frames','seconds','psnr','mae','renderMs','totalMs']])
