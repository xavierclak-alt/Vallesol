// prueba: node importados.js <html> <modelo> [salida.jpg]  — importa un modelo, lo coloca, guarda/recarga y fotografía
const fs0 = require('fs'); const path = require('path');
require('./h.js')(process.argv[2], async ({ p, shot, errs }) => {
  const f = process.argv[3], b64 = fs0.readFileSync(f).toString('base64'), nombre = path.basename(f);
  const r = await p.evaluate(async ([b64, nombre, process_fn]) => {
    const j = window.vallesol; await j.cargarCiudad({ reg: { seed: 12345, agua: 0, mundo: 'llanura', estilo: 'caribe', dinero: 900000 }, sx: 4, sy: 4, nombre: 'L', nueva: true }); j.vel = 0;
    j.tool = { k: 'via', tipo: 'calle' }; j._trazarMulti([{ x: 400, z: 520 }, { x: 900, z: 520 }]);
    const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), file = new File([bin], nombre), o = {};
    const leido = await V3.Imp.leer([file]); o.tris = leido.col.length / 3; o.unidad = leido.unidad; o.med = (({ w, h, d }) => ({ w, h, d }))(V3.Imp.medidas(leido, leido.unidad, 0));
    const mod = V3.Imp.construir(leido, { escala: leido.unidad, giro: 0, nombre: 'Casa de prueba', costo: 4000, fn: process_fn }); V3.Imp.registrar(mod); o.mod = [mod.id, mod.w, mod.d, mod.h, mod.tris, mod.v.length + mod.i.length];
    o.items = V3.Imp.items().length; o.def = (({cob,r,cat,mant,fn})=>({cob,r,cat,mant,fn}))(S0=V3.Servicios.DEFS.find(d=>d.id===mod.id));
    const ok = j.servicios.colocar(600, 560, mod.id); o.ok = ok; o.it = j.servicios.items.map((i) => [i.id, i.x | 0, i.z | 0, +i.rot.toFixed(2)]);
    j.servicios.calcular(j.sim.pop,j.sim.empleos); o.cob=j.servicios.res.cob; window.__mid = mod.id; window.__pos = j.servicios.items[0] && [j.servicios.items[0].x, j.servicios.items[0].z];
    return o; }, [b64, nombre, process.argv[4] && process.argv[4] !== "-" ? process.argv[4] : undefined]);
  console.log(JSON.stringify(r));
  await shot('/tmp/imp/a.jpg', { x: (await p.evaluate(() => window.__pos[0])), z: (await p.evaluate(() => window.__pos[1])), d: 55, p: 0.7, y: 0.4+Math.PI });
  const r2 = await p.evaluate(async () => { const j = window.vallesol, s = j.serializar(), o = {}; o.modelos = (s.modelos || []).map((m) => [m.id, m.tris]); o.serv = s.servicios.length;
    const txt = JSON.stringify(s); o.kb = Math.round(txt.length / 1024); // simula guardar/cargar en otra sesión: se olvida el modelo y se recarga desde la partida
    V3.Imp.modelos.clear(); const S = V3.Servicios, i = S.DEFS.findIndex((d) => d.id === window.__mid); if (i >= 0) S.DEFS.splice(i, 1);
    const d = JSON.parse(txt); d.nueva = false; await j.cargarCiudad(d); o.tras = j.servicios.items.map((i) => [i.id, i.x | 0]); o.avisos = document.getElementById('aviso') && document.getElementById('aviso').textContent; return o; });
  console.log(JSON.stringify(r2));
  await shot('/tmp/imp/b.jpg', { x: (await p.evaluate(() => window.__pos[0])), z: (await p.evaluate(() => window.__pos[1])), d: 55, p: 0.7, y: 0.4 });
  const r3 = await p.evaluate(() => { const j = window.vallesol, it = j.servicios.items[0]; if (!it) return 'sin item'; j._inspeccionar(it.x, it.z); const ok = j.servicios.demoler(it); return ['demolido', ok, j.servicios.items.length]; });
  console.log(JSON.stringify(r3));
});
