# mide cierre: python3 cob.py dump.json x0 z0 x1 z1 [png]
import json,sys,shapely
from shapely.geometry import Polygon,LineString,box
G=json.load(open(sys.argv[1]));b=[float(v) for v in sys.argv[2:6]];Z=box(*b)
u=lambda S:shapely.unary_union([s for s in S if s.intersects(Z)]) 
P=lambda p:Polygon(p).buffer(0)
calles=u([LineString(c['p']).buffer(c['hw']+2.8,cap_style='flat') for c in G['C'] if len(c['p'])>1])
ser=u([shapely.affinity.rotate(box(s[1]-s[3]/2,s[2]-s[4]/2,s[1]+s[3]/2,s[2]+s[4]/2),0) for s in G['S']])
lot=u([P(l['p']) for l in G['L']]);hu=u([P(q) for l in G['L'] for q in (l['hu'] or []) if len(q)>2])
M=Z.difference(calles).buffer(-3).buffer(3)
bl=[m for m in getattr(M,'geoms',[M]) if 1500<m.area<60000 and not m.touches(Z.boundary) and not m.intersects(ser) and lot.intersection(m).area>.1*m.area]
A=sum(m.area for m in bl);per=sum(m.exterior.length for m in bl)
ft=sum(m.exterior.intersection(hu.buffer(6)).length for m in bl);fl=sum(m.exterior.intersection(lot.buffer(4)).length for m in bl)
print('manzanas',len(bl),'lotes %.0f%%'%(100*sum(lot.intersection(m).area for m in bl)/A),'huella %.0f%%'%(100*sum(hu.intersection(m).area for m in bl)/A),'frente con edificio (6 m) %.0f%%'%(100*ft/per),'frente con lote %.0f%%'%(100*fl/per))
if len(sys.argv)>6:
    import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
    f,a=plt.subplots(figsize=(14,14*(b[3]-b[1])/(b[2]-b[0])))
    def d(g,**k):
        for q in getattr(g,'geoms',[g]):
            if q.geom_type=='Polygon':a.fill(*q.exterior.xy,**k)
    for l in G['L']:
        if P(l['p']).intersects(Z):
            d(P(l['p']),fc='#cfe8c0',ec='#393',lw=.8)
            for q in l['hu'] or []:
                if len(q)>2:d(P(q),fc='#c44' if l['e'] else '#46a' if not l['m'] else '#a4a',ec='k',lw=.4)
    d(calles.intersection(Z),fc='#555',alpha=.55);d(ser.intersection(Z),fc='#fd0')
    for v in G['V']:
        if P(v).intersects(Z):d(P(v),fc='none',ec='orange',lw=1)
    a.set_xlim(b[0],b[2]);a.set_ylim(b[3],b[1]);f.tight_layout();f.savefig(sys.argv[6],dpi=80)
