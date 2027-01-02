// Landmarks de Santo Domingo: coloca uno (o todos) y fotografía. Uso: node landmarks.js <html> <id> [salida.jpg]
const KD=+(process.env.KD||1), id=process.argv[3]||'faroColon', out=process.argv[4]||'/tmp/t/'+id;
require('./h.js')(process.argv[2], async({p,shot,fs})=>{
 fs.mkdirSync('/tmp/t',{recursive:true});
 const R=async(n,f,a)=>{ let r; try{ r=await p.evaluate(f,a);}catch(e){r='EXC '+e.message.slice(0,600);} console.log('·',n,JSON.stringify(r)); return r; };
 await R('ciudad',async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'caribe',dinero:'inf'},sx:4,sy:4,nombre:'C',nueva:true}); j.vel=0; j.sim.ilimitado=true; document.getElementById('hud').classList.remove('oculto'); return 1; });
 const it=await R('colocar',(id)=>{ const j=window.vallesol,S=j.servicios; const m=j.mundo; const x=900,z=900; const it=S.colocarEn(id,x,z,0,true); if(!it) return {def:!!S.def(id), m:S._motivo({x,z,rot:0,w:S.def(id).w,d:S.def(id).d},S.def(id))}; j.horaCongelada=true; j.hora=12; return {x:it.x,z:it.z,w:it.w,d:it.d}; },id);
 if(!it||!it.x) return;
 const vistas=[[1,0.75,0.6],[0.7,0.35,Math.PI],[0.7,0.35,0],[0.9,1.2,-0.7]];
 let n=0; for(const [k,pi,yw] of vistas){ await shot(out+'-'+(n++)+'.jpg',{x:it.x,z:it.z,d:Math.max(it.w,it.d)*k*1.3*KD,p:pi,y:yw}); }
 await R('noche',()=>{const j=window.vallesol;j.hora=22;return 1;}); await shot(out+'-noche.jpg',{x:it.x,z:it.z,d:Math.max(it.w,it.d)*1.6*KD,p:0.5,y:0.6});
});
