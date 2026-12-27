module.exports=async({p})=>{ const r=await p.evaluate(()=>{window.__draw=true;const L=[];for(const z of V3.UI.MENU?[]:[0]){}
 const U=V3.UI,out=[],all=[];for(const c of (U.menu||U.cats||U.M||[]))if(c.id==='zonas')for(const s of c.subs)if(s.uso)all.push(...s.items.filter(V3.Muestra.vale));
 if(!all.length)return {k:Object.keys(U).join()};
 for(const it of all){const t=performance.now(),u=V3.Muestra.de(it);out.push([it.id,it.nombre,u,Math.round(performance.now()-t)])}return {out}});
 if(!r.out){console.log(r.k);return} console.log(r.out.map(o=>o[0]+':'+o[3]+(o[2]?'':' FALLA')).join(' '));
 const fs=require('fs');fs.rmSync('/tmp/t/m',{recursive:true,force:true});fs.mkdirSync('/tmp/t/m');r.out.forEach((o,i)=>o[2]&&fs.writeFileSync('/tmp/t/m/'+String(i).padStart(2,'0')+'.jpg',Buffer.from(o[2].split(',')[1],'base64'))); };
