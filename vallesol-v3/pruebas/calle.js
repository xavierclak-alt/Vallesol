const H=require('./h.js'),fs=require('fs');const [,,html,cd,pre,...v]=process.argv;H(html,async({p,shot})=>{const d=JSON.parse(fs.readFileSync(cd));await p.evaluate(d=>vallesol.cargarCiudad(d),d);
await p.evaluate((process_q)=>{const j=vallesol;j.horaCalendario=()=>14;j.hora=14;V3.Calidad.aplicar(j,+(process_q));j.edificios.refrescarOverlay();},+(process.env.Q||2));
for(const s of v){const[n,x,z,D,P,dy]=s.split(',');const c=await p.evaluate(([x,z])=>{const c=vallesol.calles.cercano(x,z,3000);return{x:c.p.x,z:c.p.z,y:Math.atan2(c.p.tx,c.p.tz)}},[+x,+z]);await shot(pre+n+'.jpg',{...c,y:c.y+(+dy||0),d:+D,p:+P})}
await p.evaluate(()=>{});},{w:1400,h:900});
