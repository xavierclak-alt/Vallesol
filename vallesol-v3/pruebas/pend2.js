const fs=require('fs');
require('./h.js')(process.argv[2], async({p,shot})=>{
 await p.exposeFunction('leer',()=>fs.readFileSync('/tmp/t/gran-vallesol.json','utf8'));
 console.log(await p.evaluate(async()=>{ const j=vallesol; await j.cargarCiudad(JSON.parse(await leer())); j.vel=0; const med=()=>{let n=0,m=0;for(const c of j.calles.chains) if(c.cls!=='rail') for(let i=1;i<c.pts.length;i++){const d=Math.abs(c.pts[i].y-c.pts[i-1].y)/Math.max(0.5,c.pts[i].s-c.pts[i-1].s); if(d>0.25)n++; m=Math.max(m,d);} return [n,+m.toFixed(2)];};
  const a=med(), ed=j.edificios.lotes.size; const r=j.calles.reparar(); let fl=0; for(const l of j.edificios.lotes.values()){ const c=j.calles.cercano(l.front[l.front.length>>1][0],l.front[l.front.length>>1][1],30); if(c&&Math.abs(c.p.y+0.2-l.y0)>1) fl++; } return JSON.stringify([a,'edif',ed,'segunda reparación',r,med(),'edificios desnivelados',fl]); }));
 await p.evaluate(()=>{document.getElementById('avisoGL')?.remove(); vallesol.hora=14;});
 await shot('/tmp/t/pa.jpg',{x:1112,z:1027,d:230,p:0.7}); await shot('/tmp/t/pb.jpg',{x:1040,z:2030,d:230,p:0.7}); await shot('/tmp/t/pc.jpg',{x:2279,z:1028,d:260,p:0.7});
});
