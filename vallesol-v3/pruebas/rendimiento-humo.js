const fs=require('fs');
require('/mnt/project-files/vallesol-v3/pruebas/h.js')(process.argv[2], async({p,shot})=>{
 await p.exposeFunction('leer',()=>{const d=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));return JSON.stringify(d);});
 const r=await p.evaluate(async()=>{const j=window.vallesol,o={},R=j.renderer; const espera=(n)=>{const raf=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;for(let i=0;i<n;i++){j._t0=performance.now()-16.7;j.loop();}window.requestAnimationFrame=raf;};
  o.sombraAlArrancar=j.sun.castShadow; await j.cargarCiudad(JSON.parse(await leer())); document.getElementById('hud').classList.remove('oculto'); j.vel=0; j.camTarget.set(1214,j.mundo.heightAt(1214,1313),1313); j.camDist=300; espera(5); V3.Calidad.aplicar(j,2,true);
  const ed=j.edificios, n0=ed.lotes.size, tri=()=>[...ed.batch.values()].reduce((a,m)=>a+m.geometry.index.count/3,0), sum=()=>{let t=0;for(const l of ed.lotes.values())if(l.estado==='listo'||l.estado==='abandonado')for(const m of Object.values(l.E.mbs))if(!m.empty)t+=m.i.length/3;return t;};
  o.piezas=ed.batch.size; o.tri=[tri(),sum()]; const L=[...ed.lotes.values()].sort((a,b)=>Math.hypot(a.cx-1214,a.cz-1313)-Math.hypot(b.cx-1214,b.cz-1313)).slice(0,5); L.forEach(l=>ed.demoler(l)); espera(40); o.trasDemoler=[n0-ed.lotes.size,tri(),sum()];
  j.transporte.setVista('subte'); espera(3); o.subte=[V3.Subsuelo.activa(),j.sun.castShadow]; j.transporte.setVista('subte'); espera(3); o.vuelta=[V3.Subsuelo.activa(),j.sun.castShadow];
  j.camYaw+=3; espera(3); o.arbolesTrasGirar=j.arboles.meshes.concat(j.arboles.lejos).reduce((a,m)=>a+(m.visible?m.count:0),0); o.post=V3.Calidad.conPost(); o.sinPost=!!V3.Calidad._sinPost; return o;});
 console.log(JSON.stringify(r)); await p.evaluate(()=>{const j=window.vallesol;j.hora=9;j.horaCongelada=true;j.camTarget.set(1214,j.mundo.heightAt(1214,1313),1313);j.camDist=420;j.camYaw=.6;j.camPitch=.62;j._updateCam();V3.Vista.calc(j.cam,420);j.arboles.rebuild();for(let i=0;i<30;i++)j.sim.update(.05);});
 await shot('/home/user/t/final.jpg',{x:1214,z:1313,d:420,y:.6,p:.62});
});
