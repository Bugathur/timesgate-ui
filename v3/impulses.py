import zlib,math
def actors(w,d,t):
    for i,r in enumerate(d.get("rows",[])[:5 if w==0 else 3]):
        key=zlib.crc32(str(r.get("name","")).encode())%101/101
        if w==0:
            s=r.get('state')
            state={'up':1,'warn':3,'down':4}.get(s,-1)
            amp=sum(x=='up' for x in r.get('history',[])[-14:])/14
        else:
            a,q,c,e=(r.get('agents') or [0]*4)
            state=-1 if d.get('off') or r.get('status') in ('OFFLINE','PASEO OFF') or r.get('connected')==False else 4 if e else 2 if a and q else 1 if a else 3 if q else 5 if c else 0
            amp=1-1/(1+.18*a+.13*q+.06*c+.22*e)
        f=(t*(2 if state in (1,2) else 3 if state==4 else 1)+key)%1
        pulse=(.5-.5*math.cos(f*math.tau))**2
        dist={-1:0,0:.16+.03*pulse,1:.28+(.48+.24*amp)*pulse,2:.3+.67*pulse,3:.45+.55*math.sin(math.pi*f),4:1-.79*pulse,5:.25+.15*pulse}[state]
        yield i,14+25*i if w==0 else 21+43*i,key,state,dist
def control(d):
    return float(d.get('progress',0))/100 if not d.get('clock') else int(d['clock'][-2:])/60
def pr(d):
    return [1-1/(1+(d.get(k) or 0)*.15) if d.get("available",True) else 0 for k in ('created','merged')]
def severity(d):
    return -1 if d.get("stale") else 2 if d.get('urgent') else 1 if d.get('warn') else 0
def metrics(d):
    v=[-.09 if x is None else min(1.1,x/100) for k,x in d.get('metrics',[])]
    return (v+[-.09]*5)[:5]
