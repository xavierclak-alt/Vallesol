/* estación de metro sin calle a menos de 40 m: node metro-sin-calle.js <html> — la ciudad guardada tiene que volver a abrir con todas sus estaciones. */
require('./h.js')(process.argv[2], async({p,errs})=>{
 const r=await p.evaluate(async()=>{ const j=vallesol, o={}; await j.cargarCiudad({reg:{seed:7,agua:0,mundo:'llanura',estilo:'norte',dinero:'inf'},sx:4,sy:4,nombre:'t',nueva:true}); j.vel=0; j.sim.ilimitado=true; j.mundo.comp=null;
  j.mundo.levelObb({x:640,z:640,rot:0,w:1200,d:1200},8,10); const C=j.calles; for(const z of [300,900]) C.aplicar(C.plan(120,z,1160,z,'avenida')); C.rebuild(); const T=j.transporte; T.tipoNuevo='metro'; V3.Accesos.def='escalera'; for(const x of [300,450,600]) T.clic(x,309,'metro'); T.terminar();
  const E=()=>T.lineas.flatMap(l=>l.paradas), F=()=>j.transporte.lineas.flatMap(l=>l.paradas), sin=()=>F().filter(q=>!j.calles.cercano(q.x,q.z,40,ch=>ch.cls==='via')).length; o.antes=E().length; for(let x=120;x<=1160;x+=20) C.demoler(x,300,5); const d=JSON.parse(JSON.stringify(j.serializar()));
  let err=''; try{ await j.cargarCiudad(d); }catch(e){ err=e.message; } const c=document.querySelector('.ccErr pre'); o.error=err||(c&&c.textContent.split('\n')[0])||''; if(!o.error&&j.mundo){ o.despues=F().length; o.sinCalle=sin(); o.accesos=F().filter(q=>q.est&&q.est.partes.some(P=>P.tipoAcc)).length; } return o; });
 const ok=!r.error&&r.antes===3&&r.despues===3&&r.sinCalle===3&&r.accesos===3; console.log(ok?'BIEN':'FALLA',JSON.stringify(r),errs.slice(0,3)); process.exitCode=ok?0:1;
});
