const fs=require('fs');require('/mnt/project-files/vallesol-v3/pruebas/h.js')(process.argv[2], async({p})=>{
 await p.exposeFunction('leer',()=>fs.readFileSync('/tmp/t/gran-vallesol.json','utf8'));
 console.log(JSON.stringify(await p.evaluate(async()=>{ const j=vallesol; await j.cargarCiudad(JSON.parse(await leer())); j.vel=0; j.horaCongelada=true; j.hora=13; const l=[...j.edificios.lotes.values()][1500]; j.camTarget.set(l.cx,j.mundo.heightAt(l.cx,l.cz),l.cz); j.camDist=160; j._updateCam(); const T=j.trafico; const quieto=new Map(); let max=0,big=0; const donde={};
  for(let i=0;i<3600;i++){ T.update(.1); for(const c of T.cars){ const q=quieto.get(c.id)||0,n=c.v<.1?q+.1:0; quieto.set(c.id,n); max=Math.max(max,n); if(Math.abs(n-60)<.05){ big++; const k=c.ch?c.ch.tipo+(c.node!=null?'':''):c.st; donde[k]=(donde[k]||0)+1; } } }
  const act=T.cars.map(c=>[quieto.get(c.id),c]).filter(q=>q[0]>25).slice(0,12).map(([n,c])=>[Math.round(n),c.st,c.ch&&c.ch.tipo,Math.round(c.x),Math.round(c.z),c.ch&&Math.round(c.d1-c.d),c.hasOcc]);
  const s=T.cars.map(c=>quieto.get(c.id)).sort((a,b)=>a-b); return {max:Math.round(max),mas60:big,donde,p50:s[s.length>>1],p90:s[(s.length*.9)|0],act}; })));
});
