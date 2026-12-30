// paradas sueltas + líneas que las unen (transbordo), guardado, mover y demoler: node paradas-lineas.js <html> <prefijo>
require('./h.js')(process.argv[2], async({p,shot})=>{ const pre=process.argv[3]||'/tmp/pl';
 const r=await p.evaluate(async()=>{ const j=window.vallesol,o={}; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'norte',dinero:9e6},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; const av=[]; j.aviso=(t)=>av.push(t); document.getElementById('hud').classList.remove('oculto');
  j.calles.segs.clear();j.calles.nodes.clear();j.calles.rebuild();j.arboles.removeIf((x,z)=>x>150&&x<1050&&z>200&&z<900); const tr=(a,b,c,d,t)=>{j.tool={k:'via',tipo:t};return j._trazarMulti([{x:a,z:b},{x:c,z:d}]);};
  tr(300,400,900,400,'avenida');tr(600,250,600,800,'avenida'); const B=j.transporte;
  j.tool={k:'bus',modo:'parada'}; const P=[[340,407],[500,407],[600,300],[600,520],[740,407]]; o.ok=P.map(([x,z])=>!!B.clic(x,z,'bus','parada')); o.libres=B.libres.length;
  o.dinero=j.sim.dinero;
  j.tool={k:'bus'}; o.sinParada=B.clic(450,700,'bus'); // no hay parada ahí
  for(const [x,z] of [[340,407],[500,407],[740,407]]) B.clic(x,z,'bus'); B.terminar(); // línea 1
  const t2=B.todas().filter(q=>Math.abs(q.x-600)<5); for(const [x,z] of [[600,300],[500,407],[600,520]]) B.clic(x,z,'bus'); B.terminar(); // línea 2 comparte la parada (500,407)
  o.lineas=B.lineas.length; o.libresDesp=B.libres.length; o.comp=B.lineas[0].paradas.filter(q=>B.lineas[1].paradas.includes(q)).length; o.buses=B.lineas.map(l=>(l.buses||[]).length);
  // guardar / cargar
  const s=JSON.parse(JSON.stringify(B.toSave())); o.save=[s.ps.length,s.ls.length,s.ls.map(l=>l.i.join('-')).join('|')];
  const B2=new V3.Transporte(j); const old=j.transporte; j.transporte=B2; B2.fromSave(s); o.carga=[B2.todas().length,B2.lineas.length,B2.libres.length]; j.transporte=old;
  // mover parada compartida
  const q=B.lineas[0].paradas[1]; const x0=q.x; o.mover=B.moverParada(q,520,407); o.movido=Math.round(q.x-x0);
  // sacar de una línea y demoler
  B.quitarParadaDe(B.lineas[1],0); o.l2=B.lineas.length; B.demolerParada(740,407,5); o.tras=[B.lineas.length,B.todas().length,B.libres.length];
  j.camTarget.set(560,j.mundo.heightAt(560,420),420); j.camDist=240; j._updateCam(); B.setVista('transporte'); o.av=av.slice(-4); return o;});
 console.log(JSON.stringify(r)); await shot(pre+'-paradas.jpg'); });
