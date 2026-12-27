// panel de lote (preajustes, ingreso, paleta), contorno verde con círculos, parqueo pintado, casa del perro
require('./h.js')(process.argv[2], async({p,shot})=>{
 const R=async(n,f)=>{ let r; try{ r=await p.evaluate(f);}catch(e){r='EXC '+e.message.slice(0,500);} console.log('·',n,JSON.stringify(r)); };
 await R('ciudad',async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'caribe',dinero:500000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; document.getElementById('hud').classList.remove('oculto');
   for(const [a,b,t] of [[[400,400],[900,400],'avenida'],[[400,520],[900,520],'calle'],[[400,400],[400,520],'calle'],[[640,400],[640,520],'calle'],[[900,400],[900,520],'calle']]){ j.tool={k:'via',tipo:t}; j._trazarMulti([{x:a[0],z:a[1]},{x:b[0],z:b[1]}]); } return j.manz.parcelas.length; });
 await R('panel',()=>{ const j=window.vallesol,H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}); j.setTool({k:'lote',m:'hilera',zona:2}); document.querySelector('#rzPre button[data-i="1"]').click(); document.querySelector('#rzIng button[data-i="3"]').click(); document.querySelector('#rzPal button[data-i="7"]').click(); document.getElementById('rzPmin').value=6; document.getElementById('rzPmax').value=8;
   for(const q of [[420,410],[620,410],[620,445]]) j._loteClick(H(...q)); j.setTool({k:'lote',m:'hilera',zona:1}); document.querySelector('#rzPre button[data-i="2"]').click(); document.getElementById('rzPmin').value=2; document.getElementById('rzPmax').value=3; document.querySelector('#rzPal button[data-i="0"]').click();
   for(const q of [[660,412],[880,412],[880,445]]) j._loteClick(H(...q)); j.edificios.refrescarOverlay&&j.edificios.refrescarOverlay(); return {dens:document.getElementById('rzDens').value,pal:V3.paletaLote,pers:j.manz.parcelas.filter(q=>q.pers).length,zon:j.manz.parcelas.filter(q=>q.zona).length}; });
 await shot('/tmp/t/pl1.jpg',{x:540,z:430,d:200,p:1.2,y:0});
 await R('crecer',()=>{ const j=window.vallesol; j.setTool(null); for(let i=0;i<900;i++)j.sim.update(1); console.log(JSON.stringify(j.manz.parcelas.filter(q=>q.zona===2).map(q=>[q.estado,q.motivo,q.sinAcceso,q.reg,Math.round(q.area)]).slice(0,6))); return [...j.edificios.lotes.values()].map(l=>[l.info.zona,l.info.pisos,Math.round(l.info.h||0)]); });
 await p.evaluate(()=>{const j=window.vallesol;j.horaCongelada=true;j.hora=11;});
 await shot('/tmp/t/pl2.jpg',{x:770,z:430,d:110,p:.8,y:0});
});
