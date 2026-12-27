// info en vivo del lote y preajustes propios
require('./h.js')(process.argv[2], async({p})=>{
 const R=async(n,f)=>{ let r; try{ r=await p.evaluate(f);}catch(e){r='EXC '+e.message.slice(0,500);} console.log('·',n,JSON.stringify(r)); };
 await R('t',async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'caribe',dinero:500000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; document.getElementById('hud').classList.remove('oculto');
   for(const [a,b,t] of [[[400,400],[900,400],'avenida'],[[400,520],[900,520],'calle'],[[400,400],[400,520],'calle'],[[640,400],[640,520],'calle'],[[900,400],[900,520],'calle']]){ j.tool={k:'via',tipo:t}; j._trazarMulti([{x:a[0],z:a[1]},{x:b[0],z:b[1]}]); }
   const H=(x,z)=>({x,z,y:j.mundo.heightAt(x,z)}); j.setTool({k:'lote',m:'hilera',zona:2}); j._loteClick(H(420,428)); j.hoverPt=H(620,428); j._cursor();
   const info=document.getElementById('rzInfo'); const a=[info.textContent,info.style.display,j._loteInfo,j.lotePts.length,(j._lotePolys(j.hoverPt)||[]).length,j._loteMotivo];
   window.prompt=()=>'Mi comercio'; document.querySelector('#rzMis button[data-g]').click(); const b=[...document.querySelectorAll('#rzMis button')].map(x=>x.textContent);
   document.getElementById('rzDens').value=3; document.querySelector('#rzMis button[data-i="0"]').click();
   return {a,b,dens:document.getElementById('rzDens').value,ls:localStorage.getItem('vallesol3.preajustes').length}; });
});
