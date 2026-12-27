// parque de forma libre: clic por vértice (curvo y con esquinas), trazo a mano alzada, caminos/elementos dentro, guardar/cargar. Uso: node parques-libre.js <html>
require('./h.js')(process.argv[2], async({p,shot})=>{
 const R=async(n,f)=>{ let r; try{ r=await p.evaluate(f);}catch(e){r='EXC '+e.message.slice(0,700);} console.log('·',n,JSON.stringify(r)); return r; };
 await R('ciudad',async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'caribe',dinero:900000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; document.getElementById('hud').classList.remove('oculto'); j.tool={k:'via',tipo:'avenida'}; j._trazarMulti([{x:400,z:400},{x:900,z:400}]); return 1; });
 const pos=await R('sitio',()=>{ const j=window.vallesol; for(let x=420;x<860;x+=20) for(const dz of [30,-130]) { const S0={x:x+50,z:400+dz+50,rot:0,w:100,d:100}; if(!j.servicios._motivo(S0,j.servicios.def('parqueLibre'))) return [x,400+dz]; } return null; });
 await R('libre curvo (clics)',()=>{ const j=window.vallesol,[x,z]=window.__pos||[0,0]; return 0; });
 await R('libre curvo',()=>{ const j=window.vallesol,H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}); const [x,z]=[+arguments[0]||0,0]; return 0; });
 const r1=await p.evaluate(([x,z])=>{ const j=window.vallesol,H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}); j.setTool({k:'parque',m:'libre',curvo:true}); const d0=j.sim.dinero;
   const pts=[[0,10],[40,0],[85,15],[95,50],[60,80],[30,60],[10,85],[-5,45]]; for(const q of pts) j.servicios.parqueClic(H(x+q[0],z+q[1])); const antes=j.servicios.items.length; j.servicios.parqueClic(H(x,z+10)); const it=j.servicios.items.find(i=>i.def.libre); return {antes,n:j.servicios.items.length,w:it&&it.w,d:it&&it.d,area:it&&it.area,pv:it&&it.poly&&it.poly.length,gasto:d0-j.sim.dinero,msg:document.getElementById('aviso').textContent}; },pos);
 console.log('· libre curvo',JSON.stringify(r1));
 const r2=await p.evaluate(()=>{ const j=window.vallesol,it=j.servicios.items.find(i=>i.def.libre),H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}); const w=(u,v)=>{const c=Math.cos(it.rot),s=Math.sin(it.rot);return H(it.x+c*u-s*v,it.z+s*u+c*v);}; const P=it.poly; const c0=[P.reduce((a,q)=>a+q[0],0)/P.length,P.reduce((a,q)=>a+q[1],0)/P.length];
   j.setTool({k:'parque',m:'camino',mat:'adoquin'}); const a=P[0],b=P[(P.length>>1)]; for(const q of [a,[c0[0]*0.5+a[0]*0.5,c0[1]*0.5+a[1]*0.5],c0,[c0[0]*0.5+b[0]*0.5,c0[1]*0.5+b[1]*0.5],b]) j.servicios.parqueClic(w(q[0],q[1])); j.servicios._pkCaminoFin();
   const out=[]; const pe=(e,u,v)=>{ j.setTool({k:'parque',m:'elem',e}); const n0=it.pk.props.length; j.servicios.parqueClic(w(u,v)); out.push(e+(it.pk.props.length>n0?'✓':'✗'+document.getElementById('aviso').textContent)); };
   pe('fuente',c0[0]+8,c0[1]+8); pe('banca',c0[0]-6,c0[1]); pe('estanque',c0[0]-12,c0[1]-14); pe('infantil',c0[0]+14,c0[1]-8); pe('baloncesto',P[0][0]-30,P[0][1]-30); pe('flores',c0[0],c0[1]+18);
   return {paths:it.pk.paths.length,out,nivel:it.st.nivel}; });
 console.log('· contenido',JSON.stringify(r2));
 const rr=await p.evaluate(([x,z])=>{ const j=window.vallesol,H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}); j.setTool({k:'parque',m:'libre',curvo:true}); const n0=j.servicios.items.length; const sp=[x+190,z+10]; const mal=j.servicios._parquePoly([{x:0,z:0},{x:50,z:50},{x:50,z:0},{x:0,z:50}],false,false); return {cruzado:mal.mal}; },pos);
 console.log('· cruzado',JSON.stringify(rr));
 const it=await p.evaluate(()=>{const i=window.vallesol.servicios.items.find(i=>i.def.libre);return {x:i.x,z:i.z};});
 await p.evaluate(()=>{const j=window.vallesol;j.horaCongelada=true;j.hora=12;});
 await shot('/tmp/t/pl-libre1.jpg',{x:it.x,z:it.z,d:170,p:1.25,y:0.3});
 // mano alzada
 const r3=await p.evaluate(([x,z])=>{ const j=window.vallesol,H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}); j.setTool({k:'parque',m:'libre',curvo:true}); let p0=null;
   for(let dx=300;dx<620;dx+=10) for(const dz of [30,-150]) { const q=[dx,400+dz]; const pts=[]; for(let a=0;a<6.28;a+=0.2){ const r=35+10*Math.sin(a*3); pts.push([q[0]+60+Math.cos(a)*r,q[1]+60+Math.sin(a)*r*0.8]); } const r=j.servicios._parquePoly(pts.map(t=>({x:t[0],z:t[1]})),true,true); if(!r.mal && j.servicios._parqueVerPoly(r).ok){p0=pts;break;} } if(!p0) return 'sin sitio';
   const n0=j.servicios.items.length; j.servicios.parqueDown(H(p0[0][0],p0[0][1])); for(const q of p0) j.servicios.parqueDrag(H(q[0],q[1])); const fin=j.servicios.parqueUp(false,H(p0[0][0],p0[0][1])); const it=j.servicios.items[j.servicios.items.length-1]; return {fin,n:j.servicios.items.length-n0,area:it&&it.area,pv:it&&it.poly&&it.poly.length,msg:document.getElementById('aviso').textContent,x:it.x,z:it.z}; },pos);
 console.log('· mano alzada',JSON.stringify(r3));
 if(r3&&r3.x) await shot('/tmp/t/pl-libre2.jpg',{x:r3.x,z:r3.z,d:150,p:1.25,y:0.3});
 await R('guardar/cargar',async()=>{ const j=window.vallesol; const d=JSON.parse(JSON.stringify(j.serializar())); await j.cargarCiudad(d); return j.servicios.items.filter(i=>i.def.libre).map(i=>({poly:!!i.poly,pv:i.poly&&i.poly.length,props:i.pk.props.length,area:Math.round(i.area||0)})); });
 await R('bloqueo',()=>{ const j=window.vallesol,i=j.servicios.items.find(i=>i.def.libre); const P=i.pw; let fuera=null; for(let k=0;k<400&&!fuera;k++){ const x=i.x+(Math.random()-0.5)*i.w*1.1,z=i.z+(Math.random()-0.5)*i.d*1.1; if(V3.inObb(i,x,z,0)===false) continue; if(!V3.inPolyGrow(P,x,z,0)) fuera=[x,z]; } return {fueraDelContorno_enCaja:!!fuera, inObbFuera: fuera?V3.inObb(i,fuera[0],fuera[1],0):null}; });
 await R('demoler',()=>{ const j=window.vallesol; for(const i of [...j.servicios.items.filter(i=>i.def.libre)]) j.servicios.demoler(i); return j.servicios.items.length; });
});
