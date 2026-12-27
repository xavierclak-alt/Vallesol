import pickle,math,numpy as np,sys,json,shapely
from collections import defaultdict
from tipos import S
ty=sys.argv[1]; D=pickle.load(open(f't_{ty}.pkl','rb')); G=defaultdict(list)
BIEN=set('''hospital clinic doctors school university college kindergarten fire_station police government public civic courthouse townhall embassy library museum theatre arts_centre cinema stadium grandstand sports_centre sports_hall hotel supermarket retail mall kiosk commercial office warehouse industrial manufacture parking service train_station transportation church cathedral mosque religious post_office greenhouse barn hangar terminal bank prison
cemetery landfill wastewater_plant recycling plaza park garden pitch golf_course military depot construction quarry logging works water_works brewery factory fairground winter_sports grave_yard churchyard allotments zoo theme_park farm
power_plant plant substation water_tower generator communication_tower mast sewage airport aerodrome international_airport regional_airport municipal_airport private_airport heliport helipad runway pier silo storage_tank gasometer reservoir_covered pumping_station water_well recycling bus_station railway_station subway_station ferry_terminal parking_space parking multi_storey dam charging_station fuel'''.split())
cnt=defaultdict(int)
for k,(n,la,lo,r) in S.items():
    kx=111320*math.cos(math.radians(la))
    L=[d for d in D.get(k,[])]
    for d in L: cnt[d['class']]+=1
    L=[d for d in L if d['class'] in BIEN]; gs=shapely.from_wkb([d['geometry'] for d in L])
    gs=shapely.transform(gs,lambda c:np.c_[(c[:,0]-lo)*kx,(c[:,1]-la)*110540]); A=shapely.area(gs); mr=shapely.minimum_rotated_rectangle(gs)
    for d,a,m in zip(L,A,mr):
        if a<20 or m.geom_type!='Polygon': continue
        c=list(m.exterior.coords);s=sorted((math.dist(c[0],c[1]),math.dist(c[1],c[2])));G[d['class']].append((s[1],s[0],a,d.get('height'),d.get('num_floors')))
print(ty,sorted(cnt.items(),key=lambda x:-x[1])[:90])
R={}
for c,v in sorted(G.items(),key=lambda x:-len(x[1])):
    q=lambda i:[round(float(x)) for x in np.percentile([w[i] for w in v],(25,50,75))]; h=[w[3] for w in v if w[3]];f=[w[4] for w in v if w[4]]
    R[c]=dict(n=len(v),largo=q(0),corto=q(1),area=q(2),alto=[round(float(x),1) for x in np.percentile(h,(25,50,75))]+[len(h)] if h else None,pisos=[float(x) for x in np.percentile(f,(25,50,75))]+[len(f)] if f else None)
    r=R[c];print(f"{c:18}{r['n']:6} largo{r['largo']} corto{r['corto']} m2{r['area']} alto{r['alto']} pisos{r['pisos']}")
json.dump(R,open(f'tipos_{ty}.json','w'),indent=1)
