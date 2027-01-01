/* el tren se detiene con su centro en el andén y el andén mide lo que el tren. node tren-anden.js <html> [carpeta] */
const D=process.argv[3];
require('./h.js')(process.argv[2], async({p,shot})=>{
 console.log(JSON.stringify(await p.evaluate(async()=>{ const j=vallesol; await j.cargarCiudad({reg:{seed:7,agua:0,mundo:'llanura',estilo:'norte',dinero:'inf'},sx:4,sy:4,nombre:'t',nueva:true}); j.vel=0; j.sim.ilimitado=true; j.sim.pop=2000;
  const C=j.calles,T=j.transporte; C.aplicar(C.plan(130,300,1150,300,'rail')); C.rebuild();
  for(const x of [250,700,1050]) T.clic(x,303,'tren'); T.terminar(); T.setVeh(T.lineas[0],2); T.update(0.001);
  const l=T.lineas[0],b=l.buses[0],o={tren:Math.round(b.fr+b.ba),andenes:l.paradas.map(q=>2*q.hl),paradas:0,err:[]};
  for(let i=0;i<30*300&&o.paradas<3;i++){ T.update(1/30); if(b.wait>4.5&&!b._m){ b._m=1; const k=l.sParadas.findIndex(s=>Math.abs(s+b.dir*(b.ba-b.fr)/2-b.s)<2); const q=l.paradas[k]; const cx=(b.cars[0].position.x+b.cars[b.cars.length-1].position.x)/2,cz=(b.cars[0].position.z+b.cars[b.cars.length-1].position.z)/2; o.err.push(k<0?'no-en-parada':+Math.hypot(cx-q.x,cz-q.z).toFixed(1)); o.paradas++; } if(b.wait<=0) b._m=0; }
  return o; })));
 if(D){ const c=await p.evaluate(()=>{ const T=vallesol.transporte,l=T.lineas[0],b=l.buses[0]; let k=0; const ok=()=>b.wait>4.5&&Math.abs(l.sParadas[1]+b.dir*(b.ba-b.fr)/2-b.s)<2; while(!ok()&&k++<20000) T.update(1/30); T.update(0.05); return {x:l.paradas[1].x,z:l.paradas[1].z,ok:ok(),s:b.s,bw:b.wait,vis:b.cars.map(m=>m.visible),pos:b.cars.map(m=>[m.position.x|0,m.position.z|0]),q:[l.paradas[1].x|0,l.paradas[1].z|0]}; });
  console.log(JSON.stringify(c));const cam={x:c.x,z:c.z-8,d:140,p:0.5,y:0.5}; await shot('/tmp/t/_.jpg',cam); await p.evaluate(()=>vallesol.trafico.update(0.05)); await shot(D+'/tren-anden.jpg',cam); }
},{w:1280,h:720});
