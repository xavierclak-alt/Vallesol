import pickle,math,numpy as np,json
from shapely import wkb
from shapely.ops import transform
from shapely.geometry import LineString,Point
from shapely.strtree import STRtree
from sitios import S
Bd=pickle.load(open('building.pkl','rb'));Sg=pickle.load(open('segment.pkl','rb'))
R={}
OK={'residential','tertiary','secondary','primary','unclassified','living_street','trunk','pedestrian'}
for k,(n,la,lo,rad) in S.items():
    kx=111320*math.cos(math.radians(la));f=lambda x,y,z=None:((x-lo)*kx,(y-la)*110540)
    st=[]
    for s in Sg.get(k,[]):
        if s['subtype']=='road' and s['class'] in OK:
            g=transform(f,wkb.loads(s['geometry']));c=list(g.coords)
            st+=[LineString(c[i:i+2]) for i in range(len(c)-1) if math.dist(c[i],c[i+1])>.5]
    T=STRtree(st);L=[];tot=0;mn=45 if k not in('caribe','asia','rowhouse') else 25
    alt=[];pis=[]
    for b in Bd[k]:
        g=transform(f,wkb.loads(b['geometry']))
        if g.geom_type!='Polygon': g=max(g.geoms,key=lambda q:q.area)
        if g.area<mn: continue
        tot+=g.area if math.hypot(*g.centroid.coords[0])<rad else 0
        i=T.nearest(g);l=st[i];d=g.distance(l);(x0,y0),(x1,y1)=l.coords;q=math.hypot(x1-x0,y1-y0);ux,uy=(x1-x0)/q,(y1-y0)/q
        P=np.array(g.exterior.coords);U=(P[:,0]-x0)*ux+(P[:,1]-y0)*uy;V=(P[:,0]-x0)*-uy+(P[:,1]-y0)*ux;sg=1 if V.mean()>0 else -1
        # orientación: ¿alineado con la calle?
        L.append((round(math.degrees(math.atan2(uy,ux))%180/4),round((-uy*x0+ux*y0)/4),sg,U.min()+x0*ux+y0*uy,U.max()+x0*ux+y0*uy,d,np.ptp(V),g.area))
        if b['height']: alt.append(b['height'])
        if b['num_floors']: pis.append(b['num_floors'])
    pr=[x for x in L]
    dm=np.percentile([x[5] for x in pr],50)
    fr=[x for x in pr if x[5]<dm*1.9]
    G={}
    for x in fr: G.setdefault(x[:3],[]).append(x)
    esp=[];gap=[]
    for v in G.values():
        v.sort(key=lambda x:x[3]+x[4])
        for a,b in zip(v,v[1:]):
            e=(b[3]+b[4]-a[3]-a[4])/2
            if 2<e<200: esp.append(e);gap.append(b[3]-a[4])
    m=lambda A,q=50:round(float(np.percentile(A,q)),1) if len(A) else None
    R[k]=dict(lugar=n,n=len(fr),ancho=[m([x[4]-x[3] for x in fr],q) for q in(25,50,75)],fondo=[m([x[6] for x in fr],q) for q in(25,50,75)],area=[m([x[7] for x in fr],q) for q in(25,50,75)],paso=[m(esp,q) for q in(25,50,75)],hueco=m(gap),eje=[m([x[5] for x in fr],q) for q in(25,50,75)],alto=[m(alt,q) for q in(25,50,75,90)],pisos=[m(pis,q) for q in(25,50,75)]+[len(pis)],ocup=round(tot/(math.pi*rad*rad),2))
    r=R[k];print(f"{k:12}{r['n']:5} an{r['ancho']} fo{r['fondo']} m2{r['area'][1]} paso{r['paso']} hueco{r['hueco']} eje{r['eje']} alto{r['alto']} pi{r['pisos']} oc{r['ocup']}")
json.dump(R,open('medidas.json','w'),ensure_ascii=False,indent=1)
