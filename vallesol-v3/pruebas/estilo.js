// apariencia por edificio: cambia, se guarda, se recarga y se deshace
const fs=require('fs');
require('./h.js')(process.argv[2], async({p,shot})=>{
 await p.exposeFunction('leer',()=>fs.readFileSync('/tmp/t/gran-vallesol.json','utf8'));
 const r=await p.evaluate(async()=>{ const j=vallesol; const d=JSON.parse(await leer()); const cx=1000,cz=900; d.edificios=d.edificios.filter(e=>Math.hypot(e.c[0][0]-cx,e.c[0][1]-cz)<260); await j.cargarCiudad(d); j.vel=0; document.getElementById('avisoGL')?.remove(); const ed=j.edificios,N=ed.lotes.size,o={N};
  const L=[...ed.lotes.values()]; const cand=(z,dn)=>L.filter(l=>l.zona===z&&l.dens===dn&&l.estado==='listo'); let n=0,mal=[]; for(const c of Object.keys(V3.TECHOS)) for(const f of Object.keys(V3.FACHADAS)){ const l=L[(n*7)%L.length]; n++; if(!ed.lotes.has(l.id)||l.zona===3) continue; const k=j.aplicarEstilo([l],{c,f,p:0xe0b080,t:0x4f8a86,v:1}); if(!k) mal.push([c,f,l.zona,l.dens]); }
  o.prob=n; o.mal=mal; o.N2=ed.lotes.size; 
  const a=[...ed.lotes.values()].find(l=>l.zona===1&&l.dens===2&&!V3.persDe(l)); j._edAb=true; j._inspeccionar(a.cx,a.cz); const el=document.getElementById('inspector'); const s=el.querySelector('select[data-e=c]'); o.panel=!!s; const id=a.parcelas[0]; s.value='tejado'; s.onchange(); o.tras=id.pers; const b=document.querySelector('#inspector button[data-c=p][data-v="'+0xa85a48+'"]'); b.onclick(); o.tras2=id.pers; document.querySelector('#inspector [data-a=cuadra]').onclick(); o.cuadra=[...ed.lotes.values()].filter(l=>V3.persDe(l)&&V3.persDe(l).p===0xa85a48).length; o.N3=ed.lotes.size; window.__a=[a.cx,a.cz];
  const s1=JSON.parse(JSON.stringify(j.serializar())); o.guardados=s1.edificios.filter(e=>e.q).length; j.deshacer(); o.trasUndo=[...ed.lotes.values()].filter(l=>V3.persDe(l)&&V3.persDe(l).p===0xa85a48).length; o.N4=ed.lotes.size; j.deshacer(); o.un2=id.pers; j.deshacer(); o.un3=id.pers;
  await j.cargarCiudad(s1); j.vel=0; o.rec=[...j.edificios.lotes.values()].filter(l=>V3.persDe(l)).length; o.N5=j.edificios.lotes.size; j._inspeccionar(a.cx,a.cz); return o; });
 console.log(JSON.stringify(r)); const a=await p.evaluate(()=>window.__a); await shot('/tmp/t/s1.jpg',{x:a[0],z:a[1],d:170,p:0.7}); await p.evaluate(()=>{document.querySelectorAll('.capaCarga').forEach(e=>e.remove()); window.__draw=1;}); await p.waitForTimeout(400); await p.screenshot({path:'/tmp/t/s2.png'});
});
