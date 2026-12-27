// node diag.js html ciudad.json salida.json
const H=require('./h.js'),fs=require('fs');const [,,html,cd,out,...v]=process.argv;
H(html,async({p,shot})=>{const d=JSON.parse(fs.readFileSync(cd));await p.evaluate(d=>vallesol.cargarCiudad(d),d);
const o=await p.evaluate(()=>{const j=vallesol,L=[...j.edificios.lotes.values()],r=a=>a.map(q=>[+q[0].toFixed(1),+q[1].toFixed(1)]);
 return JSON.stringify({L:L.map(l=>({p:r(l.poly),h:l.info&&l.info.h,z:l.zona,d:l.dens,t:l.info&&l.info.tipo,m:!!l.manzanaCompleta,e:!!l.esq,hu:l.E?l.E.pies.map(q=>r(q.p)):0})),V:j.manz.parcelas.filter(p=>p.estado==='vacio').map(p=>r(p.poly)),C:j.calles.chains.map(c=>({t:c.tipo,hw:c.hw,p:c.pts.map(q=>[+q.x.toFixed(1),+q.z.toFixed(1)])})),S:j.servicios.items.map(i=>[i.id,i.x,i.z,i.w,i.d,i.rot]),n:j.manz.parcelas.length,pop:j.sim.pop})});
fs.writeFileSync(out,o);
await p.evaluate(()=>{const j=vallesol;j.horaCalendario=()=>14;j.hora=14;j.edificios.refrescarOverlay&&j.edificios.refrescarOverlay();const q=document.createElement('style');q.textContent='';document.head.append(q)});
for(const s of v){const [n,x,z,D,P,Y]=s.split(',');await shot(n+'.jpg',{x:+x,z:+z,d:+D,p:+P,y:+Y})}
},{w:1400,h:900});
