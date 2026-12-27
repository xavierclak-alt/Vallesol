require('./h.js')(process.argv[2], async({p,shot})=>{
 console.log(JSON.stringify(await p.evaluate(async()=>{ const j=vallesol; const reg={seed:7,agua:0,mundo:'llano',estilo:'norte',dinero:'inf'}; await j.cargarCiudad({nueva:1,reg,sx:3,sy:3,nombre:'x'}); j.vel=0; document.getElementById('avisoGL')?.remove(); const C=j.calles; j.setTool({k:'via',tipo:'calle'});
  let P=null; for(let x=200;x<1100&&!P;x+=40) for(let z=200;z<1100;z+=40){ let ok=1; for(let a=-150;a<=150&&ok;a+=25) for(let b=-150;b<=150;b+=25) if(j.mundo.heightAt(x+a,z+b)<8||C.holgura(x+a,z+b)<20){ok=0;break;} if(ok){P={x,z};break;} }
  if(!P) return 'sin sitio'; const {x,z}=P; const o=[P]; j._rotondaHacer({x,z},26); for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) o.push(j._trazarMulti([{x:x+a*26,z:z+b*26},{x:x+a*140,z:z+b*140}])); window.__P=P;
  const r=C.rotondas[0]; o.push(C.rotondas.length, C.chains.filter(c=>c.cls==='via').slice(0,30).map(c=>[c.rot,c.len|0,c.nodes.map(i=>+(Math.hypot(C.nodes.get(i).x-r.x,C.nodes.get(i).z-r.z)-r.r).toFixed(1)).join(),+(Math.min(...c.pts.map(v=>Math.hypot(v.x-r.x,v.z-r.z)))/r.r).toFixed(2)]));
  const T=j.trafico; T.update(.1); let mal=0,en=0; const d0=T._stepCar.bind(T); T._stepCar=(c,dt)=>{ d0(c,dt); if(c.st==='ch'&&c.ch.rot){en++; if(c.dir!==c.ch.rot)mal++;} }; for(let i=0;i<300;i++) T.update(.2); o.push({en,mal,autos:T.cars.length,sem:C.semaforos.length});
  return o; })));
 const P=await p.evaluate(()=>window.__P); await shot('/tmp/t/r.jpg',{x:P.x,z:P.z,d:120,p:1.0});
});
