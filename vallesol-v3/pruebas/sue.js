const fs=require('fs'); const D=fs.readFileSync('/tmp/t/gran-vallesol.json','utf8'), sal=process.argv[3], h=+(process.argv[4]||11);
require('/mnt/project-files/vallesol-v3/pruebas/h.js')(process.argv[2], async({p})=>{
 const R=async(n,f,a)=>{ const t=Date.now(); let r; try{ r=await p.evaluate(f,a);}catch(e){r='EXC '+e.message.slice(0,700);} console.log('·',n,Date.now()-t,'ms',JSON.stringify(r)); return r; };
 const ph=async(f,o)=>{ const u=await p.evaluate((o)=>{ const j=window.vallesol; const y=j.mundo.heightAt(o.x,o.z); j.camTarget.set(o.x,y,o.z); j.camDist=o.d; j._updateCam(); const a=o.a||0.6,e=o.e||0.45; j.cam.position.set(o.x+Math.sin(a)*Math.cos(e)*o.d,y+Math.sin(e)*o.d,o.z+Math.cos(a)*Math.cos(e)*o.d); j.cam.lookAt(o.x,y+1,o.z); j.cam.updateMatrixWorld(); j.edificios.refrescar(0.5); if(j.edificios.dirtyOverlay){j.edificios.dirtyOverlay=false; const t=performance.now(); j.edificios.refrescarOverlay(); window.__ov=performance.now()-t;} j.trafico._dibujar(); window.__r(); return [j.renderer.domElement.toDataURL('image/jpeg',0.88),j.renderer.info.render.triangles,j.renderer.info.render.calls]; },o); fs.writeFileSync(f,Buffer.from(u[0].split(',')[1],'base64')); console.log(f,u[1],u[2]); };
 const V=await R('ciudad',async([d,h])=>{ const j=window.vallesol,o=JSON.parse(d); const t=performance.now(); await j.cargarCiudad(o.ciudad||o); const ms=performance.now()-t; j.vel=0; j.horaCalendario=()=>h; j.hora=h; j._luz(); for(let i=0;i<60;i++) j.trafico.update(0.2);
  /* una muestra por zona y nivel: frente visto desde la calle */
  const v={}; let nt=0; for(const l of j.edificios.lotes.values()){ if(l.estado!=='listo') continue; const k=l.zona+'_'+l.dens; const ac=l.front.length>1?Math.hypot(l.front[0][0]-l.front[l.front.length-1][0],l.front[0][1]-l.front[l.front.length-1][1]):0; if(!v[k]||(l.id*7919)%1000<v[k].r) v[k]={r:(l.id*7919)%1000,x:l.front[l.front.length>>1][0],z:l.front[l.front.length>>1][1],a:Math.atan2(-l.nM[0],-l.nM[1])+0.45,id:l.id}; }
  let k=0; for(const it of j.servicios.items) if(['escuela','policia','comisaria','clinica','bomberos'].includes(it.id)&&k<2){ v['s'+k++]={x:it.x,z:it.z,a:it.rot+Math.PI+0.4,d:75}; }
  return {ms,v}; },[D,h]);
 await ph(sal+'pin.jpg',{x:1278,z:1468,d:75,a:2.2,e:0.8});
 await R('capa ms',()=>{ const j=window.vallesol,e=j.edificios,a=window.__ov; const t=performance.now(); e.refrescarOverlay(); const b=performance.now()-t; j.calles.version++; const t2=performance.now(); e.refrescarOverlay(); return [a,b,performance.now()-t2,e.acerasMesh.geometry.index.count/3]; });
 for(const k in V.v){ const o=V.v[k]; await ph(sal+k+'.jpg',{d:+k[2]===3?90:58,e:0.75,...o}); }
 await ph(sal+'aer.jpg',{x:1278,z:1468,d:330,a:0.6,e:0.8});
},{w:960,h:600});
