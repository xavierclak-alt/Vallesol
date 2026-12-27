// parque libre: dibujar área, caminos, elementos, niveles, guardado. Uso: node parques.js <html>
require('./h.js')(process.argv[2], async({p,shot})=>{
 const R=async(n,f)=>{ let r; try{ r=await p.evaluate(f);}catch(e){r='EXC '+e.message.slice(0,600);} console.log('·',n,JSON.stringify(r)); return r; };
 await R('ciudad',async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'caribe',dinero:900000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; document.getElementById('hud').classList.remove('oculto');
   for(const [a,b,t] of [[[400,400],[900,400],'avenida'],[[400,640],[900,640],'calle']]){ j.tool={k:'via',tipo:t}; j._trazarMulti([{x:a[0],z:a[1]},{x:b[0],z:b[1]}]); } return j.manz.parcelas.length; });
 await R('menu',()=>{ const U=V3.UI; U.modo='alcalde'; U.construir(); const c=U.menu.find(m=>m.id==='ciudad'); return c.subs.map(s=>s.nombre+':'+s.items.length); });
 await R('area',()=>{ const j=window.vallesol,H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}); j.setTool({k:'parque',m:'area'}); const d0=j.sim.dinero; let pos=null;
   for(let x=420;x<880&&!pos;x+=20) for(const dz of [38,-38-52]) { const S0={x:x+30,z:400+dz+26,rot:0,w:60,d:52}; if(!j.servicios._motivo(S0,j.servicios.def('parqueLibre'))) { pos=[x,400+dz]; break; } }
   if(!pos) return 'sin sitio'; for(const q of [[pos[0],pos[1]],[pos[0]+60,pos[1]],[pos[0]+60,pos[1]+52]]) j.servicios.parqueClic(H(...q)); const it=j.servicios.items.find(i=>i.def.libre); return {pos,n:j.servicios.items.length, w:it&&it.w, d:it&&it.d, rot:it&&it.rot, gasto:d0-j.sim.dinero, msg:document.getElementById('aviso')&&document.getElementById('aviso').textContent}; });
 await R('camino',()=>{ const j=window.vallesol,H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}); const it=j.servicios.items.find(i=>i.def.libre); const w=(u,v)=>{const c=Math.cos(it.rot),s=Math.sin(it.rot);return H(it.x+c*u-s*v,it.z+s*u+c*v);};
   j.setTool({k:'parque',m:'camino',mat:'adoquin'}); for(const [u,v] of [[-it.w/2,-it.d/2+1],[-8,-4],[0,2],[10,8],[it.w/2,12]]) j.servicios.parqueClic(w(u,v)); j.servicios._pkCaminoFin();
   j.setTool({k:'parque',m:'camino',mat:'grava'}); for(const [u,v] of [[0,it.d/2],[0,5]]) j.servicios.parqueClic(w(u,v)); j.servicios._pkCaminoFin(); return it.pk.paths.map(q=>q.m+':'+q.pts.length); });
 await R('elementos',()=>{ const j=window.vallesol,H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}); const it=j.servicios.items.find(i=>i.def.libre); const w=(u,v)=>{const c=Math.cos(it.rot),s=Math.sin(it.rot);return H(it.x+c*u-s*v,it.z+s*u+c*v);}; const out=[];
   const P=(e,u,v)=>{ j.setTool({k:'parque',m:'elem',e}); const n0=it.pk.props.length; j.servicios.parqueClic(w(u,v)); out.push(e+(it.pk.props.length>n0?'✓':'✗'+(document.getElementById('aviso')||{}).textContent)); };
   P('fuente',0,-10); P('infantil',-12,10); P('baloncesto',16,-9); P('estanque',-3,-3); P('banca',-7,-1.5); P('banca',4,3); P('farola',-1.5,0.5); P('mesa',-14,-6); P('flores',8,15); P('glorieta',14,10); P('quiosco',2,12); P('arboleda',-6,14); P('estatua',18,0); P('papelera',-4,-3.2);
   return {out, nivel:it.st.nivel, sc:it.st.sc, cap:it.st.cap, r:it.def.r, mant:it.def.mant}; });
 await p.evaluate(()=>{const j=window.vallesol;j.horaCongelada=true;j.hora=12;});
 const it=await p.evaluate(()=>{const i=window.vallesol.servicios.items.find(i=>i.def.libre);return {x:i.x,z:i.z};});
 await shot('/tmp/t/pk1.jpg',{x:it.x,z:it.z,d:90,p:1.0,y:0.6}); await shot('/tmp/t/pk2.jpg',{x:it.x,z:it.z,d:150,p:1.25,y:0.3});
 await R('quitar',()=>{ const j=window.vallesol,i=j.servicios.items.find(i=>i.def.libre),n0=i.pk.props.length; const p=i.pk.props[0],c=Math.cos(i.rot),s=Math.sin(i.rot); j.setTool({k:'parque',m:'quitar'}); j.servicios.parqueClic({x:i.x+c*p.u-s*p.v,z:i.z+s*p.u+c*p.v}); const o={antes:n0,despues:i.pk.props.length}; j.deshacer(); o.undo=i.pk.props.length; return o; });
 await R('inspeccionar',()=>{ const j=window.vallesol; const i=j.servicios.items.find(i=>i.def.libre); j._inspeccionar(i.x,i.z); return document.getElementById('inspector').innerText.slice(0,500); });
 await R('guardar',async()=>{ const j=window.vallesol; const d=JSON.parse(JSON.stringify(j.serializar())); const s=d.servicios.find(q=>q.pk); return {n:d.servicios.length,props:s&&s.pk.props.length,paths:s&&s.pk.paths.length,w:s&&s.w}; });
 await R('cargar',async()=>{ const j=window.vallesol; const d=JSON.parse(JSON.stringify(j.serializar())); await j.cargarCiudad(d); const i=j.servicios.items.find(i=>i.def.libre); return i&&{props:i.pk.props.length,paths:i.pk.paths.length,nivel:i.st.nivel}; });
 await R('demoler',()=>{ const j=window.vallesol; const i=j.servicios.items.find(i=>i.def.libre); j.servicios.demoler(i); return j.servicios.items.length; });
});
