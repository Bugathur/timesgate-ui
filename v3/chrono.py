"""Chronolith — chrome funnels, standing waves and an optical lens."""
import zlib
import numpy as np
import cv2 as cv
from relief import X, Y, sky, rgb
from math import tau, sin, cos

ice = np.array([59, 159, 255], 'f')
fire = np.array([255, 104, 35], 'f')
gold = np.array([255, 207, 53], 'f')
silver = np.array([218, 234, 255], 'f')
gray = np.array([92, 112, 121], 'f')
green = np.array([50, 220, 121], 'f')
red = np.array([255, 36, 45], 'f')
colors = dict(up=green, down=red, warn=gold, unknown=gray,
              work=ice, both=ice, rest=green, ask=gold, error=red, idle=gray, offline=gray)


def sat(a):
    return np.clip(a, 0, 1)


def tint(a, c):
    return a[..., None]*c


def glow(c):
    return rgb(c + .43*cv.GaussianBlur(np.maximum(c-138, 0), (11, 11), 2))


def bell(a):
    return np.exp(-a*a)


def identity(row):
    return zlib.crc32(str(row['name']).encode())


def portals(w, d, s):
    # Project each local section of a twisted waveguide separately.
    image = tint(.115+.048*np.sin(.16*Y+.024*X), ice)
    for i, row in enumerate(d['rows']):
        x0, y0 = ((22 if i == 1 else 105), 21+43*i) if w else (107, 14+25*i)
        block = slice(max(0, y0-(21 if w else 12)), min(128, y0+(22 if w else 13)))
        x = (X[block]-x0)*(-1 if x0<64 else 1)
        y = Y[block]-y0
        code = identity(row)
        state = row['state']
        c = colors[state]
        phase = s+code%61*.1
        z = np.hypot(x, y)
        if not w:
            # Distinct states of the iris: open, constricted, fractured or dormant.
            radius = dict(up=8, warn=5, down=1, unknown=3)[state]
            travel = 1 if state == 'up' else -1
            stress = sum((k+1) for k, health in enumerate(row['history']) if health in ('warn','down'))/105
            radius *= 1-.27*stress
            r = np.hypot(x*.65, y)
            a = np.arctan2(y, x*.65)
            slit = np.sin((6+code%4)*a+phase)
            if state == 'down':
                r += np.sign(slit)*3*(.7+.3*sin(phase))
            hole = radius+1.6*cos(phase)+1.4*slit
            dist = r-hole
            depth = 46/(np.maximum(dist, 0)+3) + travel*phase*2
            layer = sat(1-np.abs(dist)*.19)
            shell = sat(.5+.5*np.cos(depth+slit))**4*layer
            neon = bell(dist*.85)
            body = tint(.22*layer+shell*.82+neon, c)+tint(shell*neon*.84, silver)
            # Energy leaves the iris and travels along the history channel.
            impulse = x+58-45*cos(phase)
            wire = bell((y-1.6*np.sin(x*.17+phase))*1.1)*sat(-x/26)
            body += tint(wire*(.21+bell(impulse*.085)*.8), c)
            if state == 'unknown':
                body *= .34
            if state == 'down':
                body += tint(bell((y-3*np.sin(.45*x+phase))*1.2)*bell(x*.05), red)
        else:
            work, ask, done, errors = row['agents']
            drive = 1+min(work, 5)
            if state == 'offline':
                echo = bell((z-12)*.48)*sat(.6+np.sin(.22*x+.18*y))
                image[block] += tint(echo*.6, gray)
                continue
            if state == 'error':
                drive = 3+errors%2
            u = phase*drive
            q = np.arctan2(y, x)
            harmonics = 3+code%6
            wave = np.sin(harmonics*q+u+.14*z)
            amp = dict(idle=.5, rest=1, ask=4, both=4, work=3, error=6)[state]
            r = z-amp*wave-amp*.7*cos(phase)
            if errors:
                r += np.sign(np.sin(q*5+phase))*3*abs(sin(phase))
            lip = r-(10+min(done, 10)*.22)
            envelope = sat(1-abs(lip)/7)
            # Reflections of a bright strip light in the resonating membrane.
            dy, dx = np.gradient(envelope)
            ny = dy*6/np.sqrt(1+36*(dx*dx+dy*dy))
            light = sat(.31+.63*ny)+.8*bell((ny-.13)*10)
            reflect = np.maximum(0, np.cos(lip*2.7+.75*wave))**5
            body = tint((.25+light+reflect)*envelope, c)
            body += tint((light*.57+reflect*.4)*envelope, silver)
            if ask:
                call = bell((z-13-5*cos(phase))*.9)*sat(2*np.cos(q+phase))
                body += tint(call*1.5, gold)
                for k in (0, 1):
                    ring = 22+8*k+6*sin(phase)
                    body += tint(bell((z-ring)*1.1)*sat(-x/24)*1.18, gold)
            if not errors and work:
                # A pressure wave propagates into the conduit behind the name.
                pulse = x+50+38*cos(phase)
                body += tint(bell(.47*(y-5*np.sin(x*.35+u)*bell(pulse*.04)))*sat(-x/32)*.65, ice)
        image[block] += body
    return glow(image)


def singularity(d, s):
    # Thin lens approximation. Trace rays back to a spiral accretion sheet;
    # fold the far half of the sheet above the photon orbit.
    cpu, ram, gpu, heat, disk = [0 if x is None else min(1, x/100) for _, x in d['metrics']]
    radius = 7+cpu*17
    phi = .78*gpu-.45+.14*sin(s)
    x, y = X-64-8*ram*cos(s), Y-65-5*sin(s)
    u, v = x*cos(phi)-y*sin(phi), x*sin(phi)+y*cos(phi)
    r = np.hypot(u, v)
    angle = np.arctan2(v, u)
    capture = (radius+4)**2/np.maximum(1, r*r)
    U, V = u*(1-capture), v*(1-capture)
    # Refracted background lattice breaks at the caustic.
    mesh = np.maximum(np.cos(.4*U+s), np.cos(.4*V))**2
    light = .12+.38*sat((mesh-.83)*5)*sat(.9-r/120)
    scene = tint(light, ice)
    width = 4+heat*5
    jet = bell((u-1.6*np.sin(v*.22+2*s))/(width*.54))*sat(1-abs(v)/(19+heat*67))
    scene += tint(jet*(1+np.cos(.17*v+3*s)*.32), fire+silver*.42)
    bend = np.sqrt(np.maximum(0, (radius+6)**2-u*u))
    # RAM feeds the far arc, DISK sets the density and extent of matter.
    for h, z in ((v+bend*(.88+.77*ram), .85), (v, .97)):
        j = h*(5.2-2.7*ram)
        dist = np.hypot(u, j)
        a = np.arctan2(j, u)
        spiral = dist*.55+3*a+3*s+1.5*np.sin(a*2+s)
        w = sat(1-(dist-radius)/(16+disk*46))*sat((dist-radius)*.3)
        strands = .25+.57*sat(np.sin(spiral))**3+.44*sat(np.cos(spiral*2.1-a*.3-.3*s))**4
        flow = 1+.47*np.sin(a+2*s)*np.cos(dist*.09)
        scene += tint(w*strands*flow*z, fire+.53*silver)
    scene *= sat((r-radius)*.8)[..., None]
    rim = r-radius-.4
    scene += tint(bell(rim*.62)*(1+.38*np.sin(angle*5+s)), gold+.45*silver)
    if not any(f['present'] for f in d['fields']):
        return rgb(tint(light, gray))
    if not d['fields'][2]['present']:
        scene *= (.32+.68*(u>0))[..., None]
    return glow(scene)


def seam(d, s):
    # New PRs pull the nickel sheet apart. A second travelling front fuses
    # the seam behind them, casting a heated reflection into both walls.
    created = min(1, np.log1p(d['created'] or 0)/4)
    joined = min(1, np.log1p(d['merged'] or 0)/4)
    if not d['available']:
        return rgb(tint(.19+.28*sat(np.cos(X*.18-Y*.24))**14, gray))
    x, y = X-64, Y-64
    axis = y+.24*x+6*np.sin(.072*x+s)
    origin = 39*cos(s)-10
    front = 46*cos(s-.97)+8
    split = bell((x-origin)/31)
    weld = bell((x-front)/22)
    gap = (2+(2+34*created)*split)*(1-.97*joined*weld)
    distance = abs(axis)-gap
    z = np.sqrt(sat(distance*.063))
    dy, dx = np.gradient(z)
    shine = np.cos(.15*axis+18*dy+.21*x+14*dx+s)
    steel = tint(.15+.65*sat(shine)**5+.39*sat(.42+dy*4), gray if d['stale'] else ice)
    steel += tint(bell((distance-2)*.7), silver)
    stars = sky(s/tau).astype('f')*.52
    edge = bell(distance*.38)
    hot = tint(edge*(.14+split*2.7*created), fire)
    hot += tint(weld*(.1+joined*3.1)*bell(axis/(3+joined*12))*sat(.62+np.cos(.68*x+4*s)), green)
    return glow(np.where((distance>0)[...,None], steel, stars)+hot)


def calendar(d, t):
    s = t*tau
    c = sky(t).astype('f')
    p = float(d['progress'] or 0)/100
    if d['clock']:
        hh, mm = map(int, d['clock'].split(':'))
        p = ((hh%12)*60+mm)/720
    angle = tau*p+s*(-1 if d['state']=='end' else 1)
    r = 21+29*p
    a = X-65-r*cos(angle)
    b = Y-56-r*sin(angle)
    size = 12 if d['urgent'] else 8 if d['warn'] else 5
    lens = (size*size*2)/(5+a*a+b*b)
    warped = cv.remap(c, X-lens*a, Y-lens*b, cv.INTER_LINEAR)
    c = warped+tint(bell((np.hypot(a,b)-size)*.91), red if d['urgent'] else gold if d['warn'] else silver)
    if d['stale']:
        c = tint(c.mean(axis=2)*(.44+.3*(Y%3==0)), gray/100)
    return glow(c)


def art(w, d, t):
    t %= 1
    if w < 2:
        return portals(w, d, t*tau)
    if w == 2:
        return calendar(d, t)
    if w == 3:
        return singularity(d, t*tau)
    return seam(d, t*tau)
