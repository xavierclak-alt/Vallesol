// frentes a la calle y puertas de servicio al callejón: node callejon-frentes.js <html> <prefijo>
require('./h.js')(process.argv[2], async({p,shot})=>{ const pre=process.argv[3]||'/tmp/cj';
 console.log(JSON.stringify(await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'norte',dinero:900000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; j.horaCalendario=()=>14; const av=[]; j.aviso=(t)=>av.push(t); document.getElementById('hud').classList.remove('oculto');
  j.calles.segs.clear();j.calles.nodes.clear();j.calles.rebuild();j.manz.recalc();j.arboles.removeIf((x,z)=>x>280&&x<920&&z>280&&z<460); const X=[300,420,540,660,780]; const tr=(a,b,c,d,t)=>{j.tool={k:'via',tipo:t};j._trazarMulti([{x:a,z:b},{x:c,z:d}]);};
  for(const z of [300,402])tr(300,z,780,z,'calle'); for(const x of X)tr(x,300,x,402,'calle'); for(let i=0;i<4;i++)tr(X[i],351,X[i+1],351,'callejon');
  const H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}),$=(i)=>document.getElementById(i),plan=[[1,1],[11,2],[2,2],[3,2]];
  for(let a=0;a<4;a++){ const [tp,d]=plan[a]; j.setTool({k:'lote',forma:'hilera'}); j.setTool({k:'lote',tipo:tp}); $('rzDens').value=d; $('rzAncho').value=d===1?15:tp===3?32:20; for(const z of [310,392]){ j._loteClick(H(X[a]+11,z)); j._loteClick(H(X[a+1]-11,z)); } }
  const M=j.manz,ed=j.edificios,no=[],r={}; const solo=M._parcelaManual([[330,347],[350,347],[350,337],[330,337]]); r.solo=solo.motivo||'ACEPTADO'; const doble=M._parcelaManual([[320,347],[340,347],[340,310],[320,310]]); r.doble=doble.p?doble.p.front:doble.motivo;
  for(const p of M.parcelas.filter(p=>p.zona&&p.estado==='vacio')){ const l=V3.loteDe([p],V3.Manzanas,M); if(ed.construir(l)!==false)ed.terminarYa(l); else no.push(p.motivo); }
  let mal=0,tras=0,n=0; for(const l of ed.lotes.values()){n++; const m=l.front[l.front.length>>1],m2=[(l.front[0][0]+l.front[l.front.length-1][0])/2,(l.front[0][1]+l.front[l.front.length-1][1])/2],c=j.calles.cercano(m2[0],m2[1],40); if(V3.esCallejon(c.ch))mal++; if(V3.Traseras.dibujar(new V3.MB(),j.calles,j.mundo,l))tras++; }
  Object.assign(r,{n,mal,tras,no,av:[...new Set(av)].slice(0,5)}); ed._lotes(); ed.refrescarOverlay(); for(let i=0;i<5;i++)j.cielo.update(j,1); j.setTool(null);
  /* reparto automático de la manzana */
  const L=M.repartirManzana(M.contornoEn(360,325),()=>16); r.auto=L&&L.map(q=>j.calles.cercano((q.front[0][0]+q.front[q.front.length-1][0])/2,(q.front[0][1]+q.front[q.front.length-1][1])/2,40).ch.tipo).join(); return r; })));
 await shot(pre+'1.jpg',{x:360,z:351,d:95,p:.75,y:.5}); await shot(pre+'2.jpg',{x:480,z:351,d:95,p:.75,y:.5}); await shot(pre+'3.jpg',{x:600,z:351,d:95,p:.75,y:.5}); await shot(pre+'4.jpg',{x:720,z:351,d:95,p:.75,y:.5});
},{w:1000,h:640});
