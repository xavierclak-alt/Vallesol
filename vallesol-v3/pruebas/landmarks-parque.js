// Parques emblemáticos (Plaza Juan Barón, Parque Hostos). Uso: node landmarks-parque.js <html> <clave>
const id=process.argv[3]||'plazaJuanBaron', out='/tmp/t/'+id;
require('./h.js')(process.argv[2], async({p,shot,fs})=>{
 fs.mkdirSync('/tmp/t',{recursive:true});
 const R=async(n,f,a)=>{ let r; try{ r=await p.evaluate(f,a);}catch(e){r='EXC '+e.message.slice(0,600);} console.log('·',n,JSON.stringify(r)); return r; };
 await R('ciudad',async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'caribe',dinero:'inf'},sx:4,sy:4,nombre:'C',nueva:true}); j.vel=0; j.sim.ilimitado=true; document.getElementById('hud').classList.remove('oculto'); return 1; });
 const it=await R('colocar',(id)=>{ const j=window.vallesol; const it=V3.Landmarks.colocarParque(j,id,900,900,0,true); if(!it) return null; j.horaCongelada=true; j.hora=12; return {x:it.x,z:it.z,w:it.w,d:it.d,n:it.pk.props.length}; },id);
 if(!it||!it.x) return;
 const vistas=[[1,0.75,0.6],[0.6,0.45,Math.PI],[0.5,0.3,0.0],[0.9,1.2,-0.7]];
 let n=0; for(const [k,pi,yw] of vistas){ await shot(out+'-'+(n++)+'.jpg',{x:it.x,z:it.z,d:Math.max(it.w,it.d)*k*1.3,p:pi,y:yw}); }
 await R('avanzar',async()=>{ const j=window.vallesol; for(let i=0;i<60;i++) await new Promise(r=>requestAnimationFrame(r)); return 1; });
 await shot(out+'-anim.jpg',{x:it.x,z:it.z,d:90,p:0.5,y:0.3});
});
