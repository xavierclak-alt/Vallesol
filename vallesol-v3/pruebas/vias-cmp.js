const H=require('/mnt/project-files/vallesol-v3/pruebas/h.js'),fs=require('fs');const [,,html,cd,out]=process.argv;
H(html,async({p})=>{const d=JSON.parse(fs.readFileSync(cd));await p.evaluate(d=>vallesol.cargarCiudad(d),d);
const r=await p.evaluate(()=>{const j=vallesol,c=j.calles;j.vel=0;let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;const N=[...c.nodes.values()];const P=[];
 for(let i=0;i<20000&&P.length<14;i++){const n=N[(r()*N.length)|0],a=r()*6.283,L=30+r()*40,q=[n.x,n.z,n.x+Math.cos(a)*L,n.z+Math.sin(a)*L],k=c.plan(...q,'calle',{});if(k.ok&&!k.puente)P.push(q);}
 /* árboles fijos para comparar la limpieza */
 for(let i=0;i<6000;i++)j.arboles.add(r()*V3.CFG.SZ,r()*V3.CFG.SZ,0,0.6+r()*0.5,0,0);
 const hu=(a)=>{let h=0;const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);for(let i=0;i<u.length;i++)h=(Math.imul(h,31)+u[i])|0;return h};
 const foto=()=>{const o={};for(const [k,t] of c.teselas)for(const m of ['via','luz'])if(t[m]){const A=t[m].geometry.attributes,co=A.color.array;let sc=0;for(let i=0;i<co.length;i++)sc+=co[i];o[k+m]=[hu(A.position.array),hu(A.normal.array),hu(A.uv.array),hu(t[m].geometry.index.array),A.position.count,co.constructor.name,sc]}const w={};for(const q of j.arboles.o)w[q===0?'nat':q===-1?'calle':'lote']=(w[q===0?'nat':q===-1?'calle':'lote']||0)+1;return{o,w,sem:c.semaforos.length}};
 const R=[],F=[];for(const q of P){const k=c.plan(...q,'calle',{});if(!k.ok)continue;const t=performance.now();c.aplicar(k);R.push(Math.round(performance.now()-t));}
 F.push(foto());c._todo=true;c.rebuild(true);F.push(foto());return{R,F}});
fs.writeFileSync(out,JSON.stringify(r));console.log(html,cd,r.R.join(' '),'mediana',r.R.slice().sort((a,b)=>a-b)[r.R.length>>1],JSON.stringify(r.F[0].w),JSON.stringify(r.F[1].w));});
