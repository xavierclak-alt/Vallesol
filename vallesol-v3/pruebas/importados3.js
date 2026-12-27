// node importados3.js <html> <malla.json> : limpieza, peso, materiales, parqueo y suelo
const fs0 = require('fs');
require('./h.js')(process.argv[2], async ({ p, shot }) => {
  const b64 = fs0.readFileSync(process.argv[3]).toString('base64');
  const r = await p.evaluate(async (b64) => { const j = window.vallesol; await j.cargarCiudad({ reg: { seed: 12345, agua: 0, mundo: 'llanura', estilo: 'caribe', dinero: 900000 }, sx: 4, sy: 4, nombre: 'L', nueva: true }); j.vel = 0;
    j.tool = { k: 'via', tipo: 'calle' }; j._trazarMulti([{ x: 300, z: 520 }, { x: 1000, z: 520 }]);
    const l = await V3.Imp.leer([new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], 'm.json')]); const o = {}; const pal = V3.Imp.paleta(l); o.pal = pal.map((e) => e.k + ':' + Math.round(e.f * 100));
    const kb = (m) => Math.round((m.v.length + m.i.length + m.c.length) / 1024);
    const a = V3.Imp.construir(l, { escala: l.unidad, giro: 0, nombre: 'completo', costo: 1 }); o.completo = [a.w, a.d, a.tris, kb(a)];
    const lim = V3.Imp.limpiar(l, l.unidad); o.limpio = [lim.col.length / 3, l.col.length / 3];
    const b = V3.Imp.construir(l, { escala: l.unidad, esLimp: l.unidad, limpiar: true, calidad: 2, giro: 0, nombre: 'limpio ligero', costo: 5, park: 2, suelo: 'cesped', mats: { [pal[0].k]: 'vidrio', [(pal[1] || pal[0]).k]: 'ladrillo' }, fn: 'n_mall' }); o.final = [b.w, b.d, b.strip, b.tris, kb(b), Object.keys(b.pm || {}).length];
    V3.Imp.registrar(b); o.ok = false; for (const zz of [620, 400]) for (let xx = 400; xx <= 900 && !o.ok; xx += 50) o.ok = j.servicios.colocar(xx, zz, b.id); o.av = document.getElementById('aviso').textContent;
    const it = j.servicios.items.find((i) => i.id === b.id); if (it) { window.__p = [it.x, it.z]; o.plazas = (it.plazas || []).length; } return o; }, b64);
  console.log(JSON.stringify(r));
  const [x, z] = await p.evaluate(() => window.__p || [650, 600]);
  await shot('/tmp/imp/ag3.jpg', { x, z, d: 170, p: 0.7, y: Math.PI + 0.3 });
});
