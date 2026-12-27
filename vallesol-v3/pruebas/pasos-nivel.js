// pasos a nivel: node pasos-nivel.js <html> [carpeta]. Vía recta con calles, avenida y carretera a varios ángulos; tren, barreras, autos que esperan, guardar/cargar y rebuild repetido
const out=process.argv[3]||'/tmp/t';
require('/mnt/project-files/vallesol-v3/pruebas/h.js')(process.argv[2],async({p,shot,errs})=>{
 const r=await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:7,agua:0,mundo:'llanura',estilo:'norte',dinero:'inf'},sx:4,sy:4,nombre:'t',nueva:true}); j.sim.ilimitado=true; j.sim.pop=20000; j.mundo.comp=null; const C=j.calles;
  for(const s of [...C.segs.keys()]) C.segs.delete(s); C.nodes.clear();
  const R=(a,b,c,d,t)=>{ const q=C.plan(a,b,c,d,t,{}); if(!q||q.error||q.ok===false) console.log('plan',t,JSON.stringify(q&&(q.error||q.msg||Object.keys(q)))); C.aplicar(q); };
  R(100,600,1150,600,'rail'); R(250,450,250,760,'calle'); R(340,450,520,760,'avenida'); R(640,450,640,760,'carretera'); R(700,760,860,450,'calle'); R(940,450,940,760,'paseo'in V3.PERFILES?'avenida':'avenida');
  R(250,760,1000,760,'calle'); R(250,450,1000,450,'calle'); C.rebuild();
  const T=j.transporte; T.clic(130,600,'tren'); T.clic(1120,600,'tren'); (T.terminar||T.fin||(()=>{})).call(T);
  return {pasos:V3.Pasos.lista.map(q=>[q.ch.tipo,Math.round(q.s),+(q.a).toFixed(1),+(q.b).toFixed(1),+q.sin.toFixed(2),q.pa,q.pb]),bar:V3.Pasos.bar.length,lin:T.lineas.map(l=>[l.tipo,l.buses.length,Math.round(l.len||0)]),per:Object.keys(V3.TIPOS||V3.PERFILES||{}).join()};
 }); console.log(JSON.stringify(r));
 console.log('n', await p.evaluate(()=>{ const a=V3.Pasos.lista.length; vallesol.calles.rebuild(); return [a,V3.Pasos.lista.length,V3.Pasos.lista.map(q=>Math.round(q.x)).join()]; }));
 console.log('idem',await p.evaluate(()=>{ const C=vallesol.calles,f=()=>C.chains.map(c=>c.pts.map(q=>[q.x,q.y,q.z].map(v=>v.toFixed(2)).join()).join(';')).sort(); const a=f(); C.rebuild(); const b=f(); C.rebuild(true); const c=f(); let d=0; a.forEach((q,i)=>{ if(q!==b[i]) d++; }); let e=0; a.forEach((q,i)=>{ if(q!==c[i]) e++; }); return [a.length,d,e]; }));
 // tren hasta que una barrera cierre
 const m=await p.evaluate(()=>{ const j=vallesol,P=V3.Pasos; let t=0,mal=0,cierres=0,autosDentro=0; const ab=new Set(); j.camTarget.set(500,j.mundo.heightAt(500,600),600); V3.Vista.calc(j.cam,400);
  const T=j.transporte; for(;t<150;t+=0.1){ j.trafico.update(0.1); T.update(0.1); P.update(j,0.1);
   for(const l of T.lineas) for(const b of l.buses) for(const me of b.cars||[]) for(const q of P.lista){ const d=Math.hypot(me.position.x-q.x,me.position.z-q.z); if(d<13+q.ch.hw*0.5 && q.ang<0.95){ mal++; if(mal%15===1) console.log('sin',t.toFixed(1),q.ch.tipo,Math.round(q.x),q.cerrado,q.ang.toFixed(2),b.s.toFixed(0),b.dir,b.fr,b.ba,b.wait); } if(d<13&&t>8){ for(const c of j.trafico.cars) if(c.ch===q.ch&&c.st==='ch'){ const s=c.dir>0?c.d:c.ch.len-c.d; if(Math.abs(s-q.s)<c.L/2+3) autosDentro++; } } }
   for(const q of P.lista){ if(q.cerrado&&!ab.has(q)){ab.add(q);cierres++;} if(!q.cerrado) ab.delete(q);} }
  return {trenSinBarrera:mal,cierres,autosDentro,autos:j.trafico.cars.length}; }); console.log(JSON.stringify(m));
 const cerr=await p.evaluate(()=>{ const j=vallesol,P=V3.Pasos,T=j.transporte; for(let t=0;t<200;t+=0.1){ j.trafico.update(0.1); T.update(0.1); P.update(j,0.1); const q=P.lista.find(q=>q.ch.tipo==='avenida'); let c=1e9; for(const l of T.lineas) for(const b of l.buses) for(const me of b.cars) c=Math.min(c,Math.hypot(me.position.x-q.x-8,me.position.z-q.z)); if(q.ang>0.98&&c<12&&t>8) return [q.x,q.z]; } return null; }); console.log('cerrado',JSON.stringify(cerr));
 const V=[[250,600,55,0.5,0.6],[430,605,75,0.45,0.5],[640,600,60,0.5,-0.6],[780,605,60,0.7,2.4],[430,605,34,0.3,0.9],[250,585,24,0.28,0.35]]; let i=0; for(const [x,z,d,pi,y] of V){ await shot(`${out}/pn${i}.jpg`,{x,z,d,p:pi,y}); if(i<9){ await p.evaluate(()=>{ vallesol.trafico.update(0.05); V3.Pasos.pinta(); }); await shot(`${out}/pn${i}.jpg`,{x,z,d,p:pi,y}); } i++; }
 console.log('guardar',await p.evaluate(async()=>{ const j=vallesol,f=()=>V3.Pasos.lista.map(q=>[q.x,q.z,q.a,q.b].map(v=>v.toFixed(1)).join()).sort().join('|'); const a=f(),s=JSON.parse(JSON.stringify(j.exportar?j.exportar():j.guardarDatos?j.guardarDatos():j.calles.toSave())); if(!s.reg){ const C=j.calles; C.fromSave(s); C.rebuild&&C.rebuild(true); return [a===f(),'calles']; } await j.cargarCiudad(s); return [a===f(),'todo']; }));
},{w:1100,h:640});
