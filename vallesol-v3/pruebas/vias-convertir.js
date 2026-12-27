// convierte cruces en rotondas en una ciudad y revisa conexiones, deshacer, guardado y tráfico: node vias-convertir.js <html> <ciudad.json> [cuántos] [foto.jpg]
const h=require('./h.js'), [,,html,ciudad,N,foto]=process.argv;
h(html, async({p,shot,fs})=>{
 await p.exposeFunction('leer',()=>fs.readFileSync(ciudad,'utf8')); await p.evaluate(async()=>{ const j=vallesol; await j.cargarCiudad(JSON.parse(await leer())); j.vel=0; j.horaCongelada=true; j.hora=13; });
 const r=await p.evaluate((N)=>{ const j=window.vallesol, C=j.calles, out={hechas:0,no:{},ejemplos:[]};
  const conecta=()=>{ const v=new Set(); let g=0; for(const n of C.nodes.values()){ if(v.has(n.id)||![...n.segs].some(q=>V3.TIPOS_VIA[C.segs.get(q).tipo].cls==='via')) continue; g++; const st=[n.id]; v.add(n.id); while(st.length){ const m=C.nodes.get(st.pop()); for(const q of m.segs){ const s=C.segs.get(q), o=s.a===m.id?s.b:s.a; if(!v.has(o)){ v.add(o); st.push(o);} } } } return g; };
  out.gruposAntes=conecta(); j.sim.dinero=1e9;
  const L=[...C.nodes.values()].filter(n=>n.segs.size>=3&&V3.TIPOS_VIA[C.segs.get([...n.segs][0]).tipo].cls==='via').map(n=>[n.x,n.z]); const paso=Math.max(1,Math.floor(L.length/(N*3)));
  j.setTool({k:'via',tipo:'calle'}); j.setModoVia('rotonda'); const f=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)});
  for(let i=0;i<L.length&&out.hechas<N;i+=paso){ const n=C.nodeAt(L[i][0],L[i][1],'via',2); if(!n||n.segs.size<3) continue; const pl=C.planConvertir(n.id); if(!pl.ok){ out.no[pl.razon]=(out.no[pl.razon]||0)+1; continue; }
    const antes=C.rotondas.length, br=n.segs.size, s0=JSON.stringify(C.toSave()); j._viaClick(f(n.x+1,n.z+1)); if(C.rotondas.length!==antes+1){ out.no['no se hizo']=(out.no['no se hizo']||0)+1; continue; }
    out.hechas++; const g=conecta(); if(out.hechas===1){ j.deshacer&&j.deshacer(); out.deshacer=JSON.stringify(C.toSave())===s0; out.rotTrasDeshacer=C.rotondas.length; const m=C.nodeAt(L[i][0],L[i][1],'via',2); j._viaClick(f(m.x,m.z)); }
    out.ejemplos.push([Math.round(pl.x),Math.round(pl.z),pl.R,pl.tipo,br,g]); }
  j._viaClick(f(out.ejemplos[0][0]+out.ejemplos[0][2],out.ejemplos[0][1])); out.rot=C.rotondas.length; j._viaFin();
  let mx=0; for(let t=0;t<600;t++) j.trafico.update(0.2); out.pisan=0; for(const r of C.rotondas) for(const l of j.edificios.lotes.values()){ const P=l.poly; let m=V3.insidePoly(P,r.x,r.z)?0:1e9; for(let i=0;i<P.length;i++){ const a=P[i], b=P[(i+1)%P.length]; m=Math.min(m,V3.ptSeg(r.x,r.z,a[0],a[1],b[0],b[1]).d); } if(m<r.r*.965+V3.TIPOS_VIA[r.tipo].hw) out.pisan++; } const T=j.trafico; for(const e of out.ejemplos){ let c=0,q=0; for(const a of T.cars) if(Math.hypot(a.x-e[0],a.z-e[1])<e[2]+10){ c++; if(a.v<.3) q++; } e.push('autos '+c+' parados '+q); } out.autos=T.cars.length; out.nan=T.cars.filter(c=>!(c.x===c.x)).length; return out; },+N||8);
 console.log(JSON.stringify(r)); if(foto&&r.ejemplos.length){ const e=r.ejemplos.find(e=>e[4]>=4)||r.ejemplos[0]; await shot(foto,{x:e[0],z:e[1],d:130}); }
});
