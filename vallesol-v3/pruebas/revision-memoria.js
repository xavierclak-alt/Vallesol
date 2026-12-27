const fs=require('fs');require('/mnt/project-files/vallesol-v3/pruebas/h.js')(process.argv[2], async({p})=>{
 const c=await p.context().newCDPSession(p);await p.exposeFunction('leer',(f)=>fs.readFileSync(f,'utf8'));
 console.log(JSON.stringify(await p.evaluate(async f=>{const j=vallesol;await j.cargarCiudad(JSON.parse(await leer(f)));j.vel=0;j.edificios.dirty=true;j.edificios.refrescar(1);
 const seen=new Set(),mb=x=>Math.round(x/1e5)/10;const by=(arrs)=>{let s=0;for(const a of arrs)if(a&&a.buffer&&!seen.has(a.buffer)){seen.add(a.buffer);s+=a.buffer.byteLength}return s};
 const lot={};for(const l of j.edificios.lotes.values())for(const[k,m]of Object.entries(l.E&&l.E.mbs||{}))for(const q of Object.keys(m)){if(ArrayBuffer.isView(m[q]))lot[q]=(lot[q]||0)+by([m[q]]);}
 const G=m=>{const g=m.geometry;return g?by([...Object.values(g.attributes).map(a=>a.array||a.data&&a.data.array),g.index&&g.index.array,m.instanceMatrix&&m.instanceMatrix.array,m.instanceColor&&m.instanceColor.array]):0};
 let bat=0;for(const m of j.edificios.batch.values())bat+=G(m);const otros=[];j.scene.traverse(m=>{const s=G(m);if(s>5e5)otros.push([m.name||m.type,(m.material&&m.material.name)||'',s,m.parent===j.scene?'':(m.parent&&(m.parent.name||m.parent.type))])});let ot=0;otros.forEach(o=>ot+=o[2]);otros.sort((a,b)=>b[2]-a[2]);
 return{n:j.edificios.lotes.size,lot:Object.fromEntries(Object.entries(lot).map(([k,v])=>[k,mb(v)])),bat:mb(bat),nbat:j.edificios.batch.size,otros:mb(ot),top:otros.slice(0,8).map(o=>[o[0],o[1],mb(o[2]),o[3]]),extraLote:Object.keys([...j.edificios.lotes.values()][0].E)};},process.argv[3])));
 for(let i=0;i<2;i++)await c.send('HeapProfiler.collectGarbage');const m=await c.send('Runtime.getHeapUsage');console.log('heap',m.usedSize/1e6|0,'buf',m.backingStorageSize/1e6|0);
});
