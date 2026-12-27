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
    T=STRtree(st);L=[];tot=0;mn={'autoave':700,'parqueof':1500,'strip':900,'centro':600,'hoteles':250,'fabril':600,'agro':2500,'centrocom':1500,'parqueind':900,'logistica':3000,'pesada':300,'talleres':180,'comercio':90,'torresparque':500}.get(k,45 if k not in('caribe','asia','rowhouse') else 25)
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
    prof=[]
    for b in Bd[k]:
        g=transform(f,wkb.loads(b['geometry']))
        if g.area<mn: continue
        c=g.centroid;i=T.nearest(c);l=st[i];p=l.interpolate(l.project(c));dx,dy=c.x-p.x,c.y-p.y;q=math.hypot(dx,dy)
        if q<1 or q>dm*3+30: continue
        dx/=q;dy/=q;ray=LineString([(c.x,c.y),(c.x+dx*260,c.y+dy*260)]);h=[c.distance(ray.intersection(st[j])) for j in T.query(ray) if ray.intersects(st[j])]
        if h: prof.append(min(h)+q)
    m=lambda A,q=50:round(float(np.percentile(A,q)),1) if len(A) else None
    R[k]=dict(lugar=n,n=len(fr),ancho=[m([x[4]-x[3] for x in fr],q) for q in(25,50,75)],fondo=[m([x[6] for x in fr],q) for q in(25,50,75)],area=[m([x[7] for x in fr],q) for q in(25,50,75)],paso=[m(esp,q) for q in(25,50,75)],hueco=m(gap),eje=[m([x[5] for x in fr],q) for q in(25,50,75)],alto=[m(alt,q) for q in(25,50,75,90)],pisos=[m(pis,q) for q in(25,50,75)]+[len(pis)],ocup=round(tot/(math.pi*rad*rad),2))
    r=R[k];print(f"{k:12}{r['n']:5} an{r['ancho']} fo{r['fondo']} m2{r['area'][1]} paso{r['paso']} hueco{r['hueco']} eje{r['eje']} alto{r['alto']} pi{r['pisos']} oc{r['ocup']} ENTRECALLES{[m(prof,q) for q in(25,50,75)]}")
json.dump(R,open('medidas2.json','w'),ensure_ascii=False,indent=1)
