// cuadras llenas: node cuadra.js <html> <prefijo> [estilo]  — barrio de prueba con hileras, media, comercio y edificios de manzana
require('./h.js')(process.argv[2], async({p,shot})=>{
 const pre=process.argv[3]||'/tmp/t/cu',est=process.argv[4]||'norte';
 console.log(JSON.stringify(await p.evaluate(async(est)=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:est,dinero:900000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; j.horaCalendario=()=>14; const av=[]; j.aviso=(t)=>av.push(t); document.getElementById('hud').classList.remove('oculto');
  j.calles.segs.clear();j.calles.nodes.clear();j.calles.rebuild();j.manz.recalc();j.arboles.removeIf((x,z)=>x>280&&x<920&&z>280&&z<590); const X=[300,420,540,660,780,900],Z=[300,390,480,570]; const tr=(a,b,c,d,t)=>{j.tool={k:'via',tipo:t};j._trazarMulti([{x:a,z:b},{x:c,z:d}]);};
  for(const z of Z)tr(X[0],z,X[5],z,z===390?'avenida':'calle'); for(const x of X)tr(x,Z[0],x,Z[3],'calle');
  const H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}); const $=(i)=>document.getElementById(i);
  // tipo de zona por cuadra [col][fila]
  const plan=[[[11,2],[1,1],[11,2]],[[1,2],[2,2],[1,2]],[[2,2],[2,3],['M',2]],[['C',2],[10,3],['C',3]],[[1,1],[2,1],[3,2]]]; const t0=performance.now(); let nl=0;
  for(let a=0;a<5;a++)for(let b=0;b<3;b++){ const [tp,d]=plan[a][b],x0=X[a],x1=X[a+1],z0=Z[b],z1=Z[b+1],m=tp==='M'||tp==='C';
   if(m){ j.setTool({k:'lote',forma:'rect'}); j.setTool({k:'lote',tipo:tp==='M'?1:2}); j.setTool({k:'lote',forma:'rect'}); $('rzDens').value=d; for(const q of [[x0+13,z0+12],[x1-13,z0+12],[x1-13,z1-13]])j._loteClick(H(...q)); }
   else { j.setTool({k:'lote',forma:'hilera'}); j.setTool({k:'lote',tipo:tp}); $('rzDens').value=d; $('rzAncho').value=d===3?28:tp===11?18:d===1&&tp===1?14:20; for(const [z] of [[z0+12],[z1-12]]){ j._loteClick(H(x0+13,z)); j._loteClick(H(x1-13,z)); } }
  }
  const ed=j.edificios,mz=j.manz,res={},no=[]; for(const p of mz.parcelas.filter(p=>p.zona)){ if(p.estado!=='vacio')continue; const l=V3.loteDe([p],V3.Manzanas,mz); if(ed.construir(l)!==false){ed.terminarYa(l);const k=l.zona+'-'+l.dens+' '+(l.info.tipo||'-');res[k]=(res[k]||0)+1;}else no.push(p.zona+'-'+p.dens+' '+(p.motivo||'')); }
  let tri=0; for(const l of ed.lotes.values())for(const k in l.E.mbs)tri+=l.E.mbs[k].i.length/3; const th=[...ed.lotes.values()].filter(l=>l.info.tipo==='hilera').map(l=>{let t=0;for(const k in l.E.mbs)t+=l.E.mbs[k].i.length/3;return Math.round(t/l.info.casas)});
  j.sim._totales(); ed._lotes(); ed.refrescarOverlay(); j.setTool(null); return {parc:mz.parcelas.length,res,no,tri,th:th.slice(0,8),pop:j.sim.pop,emp:j.sim.empleos,d:mz.parcelas.slice(0,3).map(p=>p.d),av:[...new Set(av)].slice(0,8),ms:performance.now()-t0|0}; },est)));
 const V={a:{x:600,z:435,d:560,p:.75,y:.3},b:{x:360,z:345,d:110,p:.42,y:.35},c:{x:480,z:345,d:150,p:.5,y:-.5},d:{x:600,z:525,d:170,p:.7,y:.5},e:{x:720,z:345,d:190,p:.6,y:.4},f:{x:720,z:500,d:260,p:.55,y:-.4},g:{x:360,z:345,d:170,p:.9,y:.35},h:{x:600,z:345,d:170,p:.5,y:.3},i:{x:480,z:435,d:170,p:.5,y:.3}};
 for(const k of (process.argv[5]||'abcdefg'))await shot(pre+'_'+k+'.jpg',V[k]);
},{w:1300,h:800});
