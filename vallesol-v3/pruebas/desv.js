require('./h.js')(process.argv[2], async({p,shot})=>{
 const r=await p.evaluate(async()=>{ const j=vallesol; await j.cargarCiudad({reg:{seed:7,agua:0,mundo:'llanura',estilo:'norte',dinero:'inf'},sx:4,sy:4,nombre:'t',nueva:true}); j.vel=0; j.sim.ilimitado=true; j.hora=11; j.arboles.removeIf(()=>true); j.arboles.dirty=true; document.getElementById('avisoGL')?.remove();
  let Z=600; for(let z=200;z<1000;z+=40){ let ok=true; for(let x=560;x<900;x+=20){ if(j.mundo.heightAt(x,z)<3||j.mundo.heightAt(x,z-120)<3||j.mundo.heightAt(x,z+120)<3) ok=false; } if(ok){Z=z;break;} }
  j.setTool({k:'via',tipo:'calle'}); const t=(a,b,c,d)=>j._trazarMulti([{x:a,z:b},{x:c,z:d}]);
  t(600,Z,780,Z); t(700,Z,700,Z-110); // T hacia el norte en x=700
  const T3=[...j.calles.nodes.values()].find(n=>n.segs.size===3&&Math.abs(n.z-Z)<3); const X=T3.x+14; const n0=j.calles.nodes.size; const pl=j.calles.plan(X,Z+110,X,Z+2,'calle',{}); const ok=t(X,Z+110,X,Z+2);
  const N=[...j.calles.nodes.values()].filter(n=>n.segs.size===4).map(n=>[Math.round(n.x),Math.round(n.z)]); window.__Z=Z;
  return {Z,razon:pl.razon,alineado:pl.alineado,ok,cuatro:N,nodos:j.calles.nodes.size-n0,segs:j.calles.segs.size}; });
 console.log(JSON.stringify(r)); await shot('/tmp/t/dv.jpg',{x:700,z:r.Z,d:120,p:1.3,y:0.2});
});
