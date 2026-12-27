// estilos de manzana: node estilos-manzana.js <html> <carpeta>  — una cuadra por estilo (captura del panel y de la cuadra)
const fs=require('fs');
require('./h.js')(process.argv[2], async({p,shot})=>{
 const dir=process.argv[3]||'/tmp/t/em'; fs.mkdirSync(dir,{recursive:true});
 const n=await p.evaluate(()=>V3.ESTILOS_MANZANA.length);
 for(let i=0;i<n;i++){
  const r=await p.evaluate(async(i)=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'norte',dinero:900000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; j.horaCalendario=()=>14; const av=[]; j.aviso=(t)=>av.push(t); document.getElementById('hud').classList.remove('oculto');
   j.calles.segs.clear();j.calles.nodes.clear();j.calles.rebuild();j.manz.recalc();j.arboles.removeIf((x,z)=>x>280&&x<700&&z>280&&z<520);
   const tr=(a,b,c,d,t)=>{j.tool={k:'via',tipo:t};j._trazarMulti([{x:a,z:b},{x:c,z:d}]);}; const X=[300,420,540],Z=[300,420]; for(const z of Z)tr(X[0],z,X[2],z,'calle'); for(const x of X)tr(x,Z[0],x,Z[1],'calle');
   const H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}); const $=(id)=>document.getElementById(id);
      j.setTool({k:'lote',forma:'hilera'}); const E=V3.ESTILOS_MANZANA[i]; j._estilo(E); const ant=$('rzAncho').value;
   // dos manzanas (cuadras 300-420 y 420-540)
   for(let a=0;a<2;a++){ const x0=X[a],x1=X[a+1]; if(E.ll==='toda'){ j._loteClick(H((x0+x1)/2,(Z[0]+Z[1])/2)); } else { for(const z of [Z[0]+12,Z[1]-12]){ j._loteClick(H(x0+13,z)); j._loteClick(H(x1-13,z)); } } }
   const ed=j.edificios,mz=j.manz,res={}; let n=0,no=0; for(const p of mz.parcelas.filter(p=>p.zona)){ if(p.estado!=='vacio')continue; const l=V3.loteDe([p],V3.Manzanas,mz); if(ed.construir(l)!==false){ed.terminarYa(l);n++;const k=(l.info.tipo||'-')+'/'+(l.info.mov||'');res[k]=(res[k]||0)+1;}else no++; }
   ed._lotes&&ed._lotes(); ed.refrescarOverlay&&ed.refrescarOverlay(); j.setTool({k:'lote',forma:'hilera'}); return {n,no,res,av:[...new Set(av)].slice(0,4),ancho:ant,movLote:V3.movLote};
  },i);
  console.log(i,JSON.stringify(r));
  await shot(`${dir}/${String(i+1).padStart(2,'0')}-${await p.evaluate(i=>V3.ESTILOS_MANZANA[i].id,i)}.jpg`,{x:420,z:360,d:190,p:.55,y:.4});
  if(i===0) await p.screenshot({path:dir+'/panel.png'});
 }
},{w:1300,h:800});
