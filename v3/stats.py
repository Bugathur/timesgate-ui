from run import *
for i,name in enumerate(names):
 r=json.loads((root/f'check{i}/report.json').read_text())
 s=[json.loads((root/f'{i}-active-{w}.json').read_text()) for w in range(5)]
 c=r['cold'];h=r['warm']
 print(name,r['importMs'],c['firstMs'],h['frameMs'],c['totalMs'],h['totalMs'],h['frames'],h['fps'],h['bytes']//1024,h['psnr'],r['rssKiB']//1024,r['resources45']['fps'],r['github40']['fps'],min(x['fps'] for x in s),r['repeatIdentical'],[round(x['seam']['mean'],1) for x in r['motion']])
