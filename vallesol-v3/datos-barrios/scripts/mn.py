import pickle,math,re,numpy as np,shapely
from tipos import S
def dims(D,f):
    o=[]
    for k,(n,la,lo,r) in S.items():
        kx=111320*math.cos(math.radians(la));L=[d for d in D.get(k,[]) if f(d)]
        if not L: continue
        g=shapely.transform(shapely.from_wkb([d['geometry'] for d in L]),lambda c:np.c_[(c[:,0]-lo)*kx,(c[:,1]-la)*110540])
        for d,a,m in zip(L,shapely.area(g),shapely.minimum_rotated_rectangle(g)):
            if a<40 or m.geom_type!='Polygon': continue
            c=list(m.exterior.coords);s=sorted((math.dist(c[0],c[1]),math.dist(c[1],c[2])));o.append((s[1],s[0],a,d.get('height') or np.nan,d.get('num_floors') or np.nan,(d.get('names')or{}).get('primary')))
    return o
def pr(t,o):
    if not o: print(t,0);return
    A=np.array([x[:5] for x in o],float);q=lambda i:[round(float(x)) for x in np.nanpercentile(A[:,i],(25,50,75))] if np.isfinite(A[:,i]).any() else None
    print(f"{t:14}{len(o):5} largo{q(0)} corto{q(1)} m2{q(2)} alto{q(3)} pisos{q(4)}",[x[5] for x in o[:3]])
B=pickle.load(open('n_building.pkl','rb'));n=lambda d:((d.get('names')or{}).get('primary')or'').lower()
for t,p in dict(museo=r'\bmuse(um|o)\b',teatro=r'\bthea(ter|tre)\b|\bteatro\b',juzgado='court ?house|juzgado|palacio de justicia',ayunt='city hall|town hall|village hall|ayuntamiento|rathaus',cine=r'cinema|\bcines?\b|\bkino\b|amc |movie',policia='police (station|dep|head)|comisar|polizei|police$',bomberos='fire station|fire dep',conciertos='concert|philharm|auditori|symphony',embajada='embassy|embajada|botschaft',galeria=r'galler(y|ies)|galer[ií]a',cultural='cultural cent|centro cultural|community center|kulturzentrum',correos='post office',capitolio='capitol\\b|congres|parliament',arena=r'\barena\b',crema='cremator',medico='medical center|clinic\\b',convencion='convention',concesion='toyota|honda|dealership',energia='power (station|plant)|generating',depura='treatment|wastewater',basura='transfer station|recycl|incinerat',mercado=r'\bmarket\b',distrib='distribution').items(): pr(t,dims(B,lambda d:re.search(p,n(d))))
I=pickle.load(open('n_infrastructure.pkl','rb'))
def tg(d): return dict(d.get('source_tags') or [])
for s in ['nuclear','wind','solar','gas','oil','coal','hydro','waste','battery','geothermal']: pr('p_'+s,dims(I,lambda d:d['class']=='plant' and s in (tg(d).get('plant:source')or'')))
L=pickle.load(open('n_land_use.pkl','rb'))
for t,p in dict(depura='wastewater|sewage|water reclam|water pollution|kläranlage|depurad|wwtp|treatment',agua='water (works|plant|filt|purif)|wasserwerk',refin='refin',transf='transfer|recycl',acero='steel|foundry').items(): pr('l_'+t,dims(L,lambda d:d['class'] in('works','landfill','recycling','plant') and re.search(p,n(d))))
from collections import Counter
print(Counter(tg(d).get('man_made','') for k in L for d in L[k] if d['class']=='works').most_common(5)); print(Counter((tg(d).get('plant:source')) for k in I for d in I[k] if d['class']=='plant').most_common(12))
for w in ['wastewater_plant','water_works']: pr(w,dims(L,lambda d:tg(d).get('man_made')==w));pr('i_'+w,dims(I,lambda d:tg(d).get('man_made')==w))
