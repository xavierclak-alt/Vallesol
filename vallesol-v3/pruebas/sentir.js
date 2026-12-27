// prueba rápida del game feel: node sentir.js html json
const H=require('./h.js'),fs=require('fs');const [,,html,cd]=process.argv;
H(html,async({p,shot})=>{const d=JSON.parse(fs.readFileSync(cd));await p.evaluate(d=>vallesol.cargarCiudad(d),d);
const info=await p.evaluate(()=>{const j=vallesol;j.vel=1;j.horaCongelada=true;j.hora=21;V3.Calidad.aplicar(j,2);const ls=[...j.edificios.lotes.values()].filter(l=>l.estado==='listo'&&l.info&&l.info.h>8&&l.info.h<30&&l.poly);const c=j.camTarget;ls.sort((a,b)=>Math.hypot(a.cx-c.x,a.cz-c.z)-Math.hypot(b.cx-c.x,b.cz-c.z));const l=ls[0];window.__l=l;j.camTarget.set(l.cx,j.mundo.heightAt(l.cx,l.cz),l.cz);j.camDist=120;j.camPitch=0.6;j._updateCam();V3.Sentir.esc=0;for(let i=0;i<60;i++){V3.Sentir.update(j,0.1);}
V3.Sentir.tocar(j,l);V3.Sentir.mejora(l);return {n:ls.length,lv:V3.Sentir.lv.size,P:V3.Sentir.P.length,near:V3.Sentir.near.length,err:V3.Sentir.err||0,pk:V3.Sentir.pk.length};});
console.log(JSON.stringify(info));
await p.evaluate(()=>{const j=vallesol;for(let i=0;i<8;i++)V3.Sentir.update(j,0.05);});await shot('/tmp/t/s1.jpg');
// rebote + nivel
const r=await p.evaluate(()=>{const j=vallesol,l=__l,ed=j.edificios,T=THREE;const g=new T.Group(),ms=[];for(const [k,mb] of Object.entries(l.E.mbs)){if(mb.empty||!mb.geometry)continue;const me=new T.Mesh(mb.geometry(),k==='plain'?V3.mat.plain:V3.mat.facade[k]);g.add(me);ms.push(me);}j.scene.add(g);return V3.Sentir.rebote(j,l,{group:g,meshes:ms,y0:l.y0});});
await p.evaluate(()=>{const j=vallesol;for(let i=0;i<8;i++)V3.Sentir.update(j,0.05);});await shot('/tmp/t/s2.jpg');
// derrumbe
await p.evaluate(()=>{const j=vallesol;for(let i=0;i<20;i++)V3.Sentir.update(j,0.05);j.edificios.demoler(__l);for(let i=0;i<10;i++)V3.Sentir.update(j,0.05);j.edificios.refrescar(1);});await shot('/tmp/t/s3.jpg');
console.log('rebote',r,JSON.stringify(await p.evaluate(()=>({g:V3.Sentir.ghosts.length,err:V3.Sentir.err||0}))));
});
