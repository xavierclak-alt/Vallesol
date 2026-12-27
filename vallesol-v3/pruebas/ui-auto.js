// UI que se oculta sola: tras 2,2 s se oculta; al acercar el puntero al borde vuelve
require('./h.js')(process.argv[2], async({p,shot})=>{
 await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:1,agua:0,mundo:'llanura',estilo:'caribe',dinero:500000},sx:4,sy:4,nombre:'L',nueva:true}); j.vel=0; document.getElementById('hud').classList.remove('oculto'); });
 const est=()=>p.evaluate(()=>['barraSup','menuBtn','riel'].map(i=>document.getElementById(i).classList.contains('uiOculta')).join());
 console.log('inicio',await est());
 await p.mouse.move(600,300); await p.waitForTimeout(3200); console.log('tras 3s',await est()); await shot('/tmp/t/ui-oculta.jpg',{x:540,z:430,d:200,p:1.2,y:0});
 await p.mouse.move(600,5); await p.waitForTimeout(600); console.log('arriba',await est());
 await p.mouse.move(600,300); await p.waitForTimeout(3200); await p.mouse.move(600,p.viewportSize().height-10); await p.waitForTimeout(600); console.log('abajo',await est()); await shot('/tmp/t/ui-abajo.jpg',{x:540,z:430,d:200,p:1.2,y:0});
 await p.keyboard.press('u'); await p.mouse.move(600,300); await p.waitForTimeout(3000); console.log('fijo',await est());
});
