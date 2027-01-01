/* Comprueba que la ciudad solo pide lo desbloqueado por hitos y que el juego libre lo pide todo */
export default async({ev,foto})=>{
 await ev(`(async()=>{const j=vallesol;await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'europa',dinero:150000,gen:{relieve:'plano',rn:9}},sx:4,sy:4,n:'t'});return 1})()`);
 const q=`(()=>{const j=vallesol,D=V3.Desbloqueo;j.sim.pop=300;j.servicios.calcular(300,0);V3.Etapas.calcular(j.sim,[...j.edificios.lotes.values()],j.servicios.res,300,0);
  const nec=new Set();V3.Etapas.res.nec.forEach(l=>l.forEach(o=>nec.add(o.k)));
  const cons=V3.Consejeros.lista().map(c=>c.t+'|'+((c.ruta||[])[2]||''));
  const bloq=cons.filter(c=>{const id=c.split('|')[1];return id&&!D.ok(j,id)});
  return JSON.stringify({libre:D.abierto(j),cul:D.okCob(j,'cul'),necesidades:[...nec],bloqueadosAconsejados:bloq,hitoPlaza:V3.Hitos.HITOS.map(h=>h.da).join()})})()`;
 console.log('DINERO', await ev(q));
 await ev(`vallesol.sim.ilimitado=true`); console.log('LIBRE', await ev(q));
 await ev(`vallesol.sim.ilimitado=false;vallesol.sim.hitos=['p0','p1','p2','p3'];`); console.log('HITOS', await ev(q));
 await ev(`V3.Hitos.panel(vallesol)`); await foto('hitos');
};
