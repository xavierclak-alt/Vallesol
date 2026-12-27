require('./h.js')(process.argv[2], async({p,shot})=>{
 const r = await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'caribe',dinero:900000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0;
   for(const [a,b,t] of [[[400,400],[900,400],'avenida'],[[400,520],[900,520],'calle'],[[400,400],[400,520],'calle'],[[640,400],[640,520],'calle'],[[900,400],[900,520],'calle']]){ j.tool={k:'via',tipo:t}; j._trazarMulti([{x:a[0],z:a[1]},{x:b[0],z:b[1]}]); }
   const H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}); j.setTool({k:'lote',m:'hilera',zona:1}); j._loteClick(H(420,428)); j.hoverPt=H(600,428); j._loteClick(H(600,428));
   j.setTool({k:'lote',m:'hilera',zona:1}); j._loteClick(H(420,490)); j.hoverPt=H(600,490); j._loteClick(H(600,490));
   window.__obras&&window.__obras(); 
   const ids=V3.Servicios.items('se')||[]; const out={lotes:j.edificios.lotes.size, parc:j.manz.parcelas.filter(p=>p.zona).length, vac:j.manz.parcelas.filter(p=>p.zona&&p.estado==='vacio').length};
   const all=[]; for(const c of ['se','ed','sa','pa','cu','go']) for(const it of (V3.Servicios.items(c)||[])) all.push(it.tool.s); out.ids=all.slice(0,5);
   j.servicios.colocar(700,440,all[0]); out.serv=j.servicios.items.map(i=>[i.id,i.x|0,i.z|0,i.rot]); return out; });
 console.log(JSON.stringify(r));
 const r2 = await p.evaluate(async()=>{ let best=null; { const j=window.vallesol,C=j.calles; for(let x=420;x<900;x+=10)for(let z=300;z<650;z+=10){ const h=C.holgura(x,z); if(h>14&&C.cercano(x,z,60,c=>c.cls==='via'&&!c.nivel)&&(!best||h<best.h)&&h>14) best={x,z,h}; } window.__b=best; } const j=window.vallesol, H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}); const o={}, av=()=>document.getElementById('aviso')&&document.getElementById('aviso').textContent;
   const ps=j.manz.parcelas.filter(p=>p.zona&&p.estado==='vacio'); await j._restaurarEdificios(ps.slice(0,18).map(p=>({c:[[p.cx,p.cz]],s:7}))); o.lotes=j.edificios.lotes.size;
   j.setTool({k:'mover',m:'mover'}); let s=j.servicios.items[0]; j._toolApply(H(s.x,s.z),true); o.mv=!!V3.Mover.mv; j.hoverPt=H(__b.x,__b.z); j._cursor(); V3.Mover._accion('der'); V3.Mover._accion('der'); j._toolApply(H(__b.x,__b.z),true); o.tras=j.servicios.items.map(i=>[i.x|0,i.z|0,+i.rot.toFixed(2)]); o.mv2=!!V3.Mover.mv; o.av=av(); {const it=j.servicios.items[0]; const S=V3.Mover._sitio(j,it,__b.x,__b.z,0); o.S=[S.razon,it.w,it.d]; const C=j.calles; let m=1e9; for(let u=-it.w/2;u<=it.w/2;u+=it.w/4)for(let v=-it.d/2;v<=it.d/2;v+=it.d/4)m=Math.min(m,C.holgura(__b.x+u,__b.z+v)); o.hol=m; o.hol0=C.holgura(520,460);}
   j.setTool({k:'mover',m:'girar'}); s=j.servicios.items[0]; j._toolApply(H(s.x,s.z),true); o.girado=[+s.rot.toFixed(2), +j.servicios.items[0].rot.toFixed(2)]; o.av2=av();
   { j.setTool({k:'mover',m:'girar'}); const msgs=[]; for(const l of [...j.edificios.lotes.values()]){ const n0=j.edificios.lotes.size; j._toolApply(H(l.cx,l.cz),true); msgs.push(av().slice(0,30)+'|'+j.edificios.lotes.size); } o.msgs=[...new Set(msgs)]; console.log("MSGS",JSON.stringify(o.msgs)); }
 const l=[...j.edificios.lotes.values()][0]; if(l){ const n0=j.edificios.lotes.size; j._toolApply(H(l.cx,l.cz),true); o.girarLote=[n0,j.edificios.lotes.size,av()];
     j.setTool({k:'mover',m:'mover'}); const l2=[...j.edificios.lotes.values()][0]; j._toolApply(H(l2.cx,l2.cz),true); o.pick=!!V3.Mover.mv; const vac=j.manz.parcelas.find(p=>p.zona&&p.estado==='vacio'&&!p.sinAcceso); if(vac)j._toolApply(H(vac.cx,vac.cz),true); o.movLote=[j.edificios.lotes.size, vac&&vac.estado, av()]; }
   return o; });
 console.log(JSON.stringify(r2));
 await p.evaluate(()=>{const j=window.vallesol,H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}); j.setTool({k:'mover',m:'mover'}); const s=j.servicios.items[0]; j._toolApply(H(s.x,s.z),true); j.hoverPt=H(window.__b.x,window.__b.z); V3.Mover._accion('der'); j._cursor();}); await shot('/tmp/t/mv1.jpg',{x:(await p.evaluate(()=>window.__b.x)),z:(await p.evaluate(()=>window.__b.z)),d:90,p:1.0,y:0});
});
