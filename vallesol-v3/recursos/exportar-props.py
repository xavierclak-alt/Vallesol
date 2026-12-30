import trimesh, numpy as np, base64, json, fast_simplification as fs
import sys
X=sys.argv[1]+'/'
lp=trimesh.load(X+'lp/GLTF/LampPostTrachCanBench.gltf')
def nodo(n):
    T,gn=lp.graph[n]; return lp.geometry[gn].copy().apply_transform(T)
def tex_slot(m,cls):
    mat=m.visual.material; tex=mat.baseColorTexture; W,H=tex.size; a=np.array(tex.convert('RGB')); uv=m.visual.uv; out=[]
    for f in m.faces:
        c=uv[f].mean(0); x=int((c[0]%1)*(W-1)); y=int((1-(c[1]%1))*(H-1)); out.append(cls(a[y,x].astype(int)))
    return np.array(out)
def trocear(m,slots,names):
    return {k:trimesh.Trimesh(m.vertices,m.faces[slots==i],process=False) for i,k in enumerate(names)}
def juntar(partes):
    return {k:trimesh.util.concatenate(v) if len(v)>1 else v[0] for k,v in partes.items()}
def pieza(m,k): return m
M={}
# banca: madera (a) / metal (b)
b=nodo('Bench'); sl=tex_slot(b,lambda c:0 if c[0]>c[1]+20 else 1); M['banca']=trocear(b,sl,['a','b'])
# papelera: cuerpo (a) y tapa (b)
M['papelera']={'a':nodo('TrashCan'),'b':nodo('TrashCanLid')}
def glb(f):
    s=trimesh.load(X+f); out={}
    for n,g in s.geometry.items():
        g=g.copy(); 
        for nn in s.graph.nodes_geometry:
            T,gn=s.graph[nn]
            if gn==n: g.apply_transform(T)
        out[n]=g
    return out
sw=glb('GLTF/swing.glb'); M['columpio']={'a':trimesh.util.concatenate([sw['Cube.002'],sw['Cube']]),'b':sw['Cube.002_1']}
sd=glb('GLTF/slide.glb'); M['tobogan']={'a':sd['Cube.003'],'b':sd['Cube.003_1']}
# normalizar: base en y=0, centrado en x/z (por caja de todas las partes), frente +Z
ALTO={'banca':0.9,'papelera':0.95,'columpio':2.3,'tobogan':2.4}
META={'banca':dict(rotar=0),'papelera':{}, 'farola':{}, 'columpio':{}, 'tobogan':{}}
OBJ=dict(banca=158,papelera=70,farola=170,columpio=482,tobogan=576)
datos={}
for id,pt in M.items():
    allv=np.vstack([g.vertices for g in pt.values()]); lo=allv.min(0); hi=allv.max(0)
    cx=(lo[0]+hi[0])/2; cz=(lo[2]+hi[2])/2
    if id=='banca':
        # respaldo: caras altas de la madera; si queda en +Z, girar medio giro para que mire a +Z
        w=pt['a'].vertices; alto=w[w[:,1]>0.6]; zb=alto[:,2].mean()
        rot=-1 if zb<cz else 1   # respaldo en -Z (mira a +Z) -> rot=1
        sgn=1 if zb>cz else -1
    else: sgn=1
    esc=ALTO[id]/(hi[1]-lo[1])
    SX=0.9 if id=='farola' else 1.0 # poste mas fino
    S=[]; tot=0; raw=sum(len(g.faces) for g in pt.values())
    for k,g in pt.items():
        v=g.vertices.copy(); v[:,0]-=cx; v[:,2]-=cz; v[:,1]-=lo[1]
        if id=='banca' and zb>cz: v[:,0]*=-1; v[:,2]*=-1   # girar 180° (x,z)
        v*=esc; 
        if id=='farola': v[:,0]*=SX; v[:,2]*=SX
        f=g.faces
        objetivo=max(8,int(len(f)*OBJ[id]/raw))
        if len(f)>objetivo*1.15:
            v2,f2=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=objetivo,agg=5); v,f=v2,f2
        tot+=len(f); S.append((k,v,f))
    allv=np.vstack([s[1] for s in S]); sc=np.abs(allv).max()/32000.0
    partes=[]
    for k,v,f in S:
        q=np.round(v/sc).astype('<i2'); partes.append({'k':k,'v':base64.b64encode(q.tobytes()).decode(),'i':base64.b64encode(f.astype('<u2').tobytes()).decode(),'n':int(len(f))})
    ext=(allv.max(0)-allv.min(0)).round(2).tolist()
    datos[id]={'q':float(sc),'ext':ext,'p':partes}
    print(id,'tris',raw,'->',tot,'ext',ext)
js='/* Vallesol v3 — datos de los modelos de props (CC0, ver recursos/CREDITOS.md). Generado por exportar.py: no editar a mano. */\n(function () { window.V3 = window.V3 || {}; V3.PropsDatos = '+json.dumps(datos,separators=(',',':'))+'; })();\n'
open(sys.argv[2],'w').write(js); print(len(js)//1024,'KB')
