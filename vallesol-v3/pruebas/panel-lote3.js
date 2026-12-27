// cuentagotas de ajustes de lote
require('./h.js')(process.argv[2], async({p})=>{
 const R=async(n,f)=>{ let r; try{ r=await p.evaluate(f);}catch(e){r='EXC '+e.message.slice(0,500);} console.log('·',n,JSON.stringify(r)); };
 await R('t',async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'caribe',dinero:500000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; document.getElementById('hud').classList.remove('oculto');
   for(const [a,b,t] of [[[400,400],[900,400],'avenida'],[[400,520],[900,520],'calle'],[[400,400],[400,520],'calle'],[[640,400],[640,520],'calle'],[[900,400],[900,520],'calle']]){ j.tool={k:'via',tipo:t}; j._trazarMulti([{x:a[0],z:a[1]},{x:b[0],z:b[1]}]); }
   const H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}); j.setTool({k:'lote',m:'hilera',zona:2}); document.querySelector('#rzPre button[data-i="2"]').click(); document.querySelector('#rzIng button[data-i="3"]').click();
   j._loteClick(H(420,428)); j._loteClick(H(620,428)); const p0=j.manz.parcelas.find(q=>q.zona===2);
   document.getElementById('rzDens').value=1; document.getElementById('rzSocio').value=0; document.getElementById('rzGota').click(); j._loteClick({x:p0.cx,z:p0.cz,y:0});
   const g=(i)=>document.getElementById(i).value; return {dens:g('rzDens'),pisos:g('rzPisos'),parq:g('rzParq'),socio:g('rzSocio'),reg:p0.reg,est:p0.estilo}; });
});
