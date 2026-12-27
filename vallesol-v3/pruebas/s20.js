/* pone en un mapa nuevo todos los servicios y saca la miniatura de cada uno; comprueba guardar y cargar */
module.exports=async({p})=>{ const r=await p.evaluate(()=>{window.__draw=true;const j=vallesol,S=j.servicios,D=V3.Servicios.DEFS,out=[],mi=[];const mun=j.mundo;
 const ce=console.error;let er=[];console.error=(...a)=>{er.push(a.map(String).join(' ').slice(0,200))};
 for(const d of D){ if(d.libre||d.id==='plazaCultura')continue; let u='';try{u=V3.Guia.imagen({tool:{k:'servicio',s:d.id}})}catch(e){er.push('mini '+d.id+e)} mi.push([d.id,u]);
  try{ if(d.hidro){continue} const n=S.items.length,it=S._crear({id:d.id,x:600,z:600,rot:0.3,y0:mun.heightAt(600,600)+0.2}); const o=S.toSave()[n]; S.demoler(it); S.fromSave([JSON.parse(JSON.stringify(o))]); const b=S.items[n]; if(!b||b.w!==d.w||b.d!==d.d)out.push(d.id+' cambia al guardar'); b&&S.demoler(b);
   if(d.w0){S.fromSave([{i:d.id,x:600,z:600,r:0,y:o.y}]);const c=S.items[n];if(!c||c.w!==d.w0)out.push(d.id+' viejo mal');c&&S.demoler(c)} }catch(e){out.push(d.id+' '+e.message)} }
 console.error=ce;return {out,er,mi,k:Object.keys(V3.Guia||{}).join()}});
 console.log(r.out.join(' | ')||'guardar/cargar ok','\nerr',r.er.join('\n'),r.mi.length,r.mi.filter(m=>!m[1]).map(m=>m[0]).join(),r.k);
 const fs=require('fs');fs.rmSync('/tmp/t/m',{recursive:true,force:true});fs.mkdirSync('/tmp/t/m');r.mi.forEach((o,i)=>o[1]&&fs.writeFileSync('/tmp/t/m/'+String(i).padStart(2,'0')+'_'+o[0]+'.jpg',Buffer.from(o[1].split(',')[1],'base64'))); };
