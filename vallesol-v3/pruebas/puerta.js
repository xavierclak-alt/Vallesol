// Puerta de calidad: node puerta.js salida.html  (sale con código 1 si algo falla)
// Revisa: sin errores de consola, números finitos (dinero, población, empleos), sin cruces duplicados,
// sin lotes con referencias nulas y que la partida guarde y vuelva a abrir igual.
require('./h.js')(process.argv[2], async ({ p, errs }) => {
  const R = await p.evaluate(async () => {
    const j = vallesol, fallos = [];
    await j.cargarCiudad({ reg: { seed: 777, agua: 0, mundo: 'costa', estilo: 'europa', dinero: 'inf' }, sx: 3, sy: 3, nombre: 'P', nueva: true });
    document.getElementById('hud').classList.remove('oculto'); j.vel = 1; j.sim.ilimitado = true;
    let s = 4242; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    const tools = []; for (const m of ['alcalde', 'dios']) { V3.UI.modo = m; V3.UI.construir(); for (const t of V3.UI.menu) for (const u of (t.subs || [])) for (const it of (u.items || [])) if (it.tool) tools.push(it.tool); }
    for (let i = 0; i < 150; i++) { const t = tools[(rnd() * tools.length) | 0]; try { j.setTool(t); const a = { x: 200 + rnd() * 1500, z: 200 + rnd() * 1500 }, b = { x: a.x + (rnd() - .5) * 300, z: a.z + (rnd() - .5) * 300 }; if (t.k === 'via') j._trazarMulti([a, b]); else { j._toolApply && j._toolApply(a, true); j._toolApply && j._toolApply(b, false); } if (rnd() < .1) j.deshacer(); if (rnd() > .9) for (let k = 0; k < 20; k++) j.sim.update(1); } catch (e) { fallos.push('herramienta: ' + e.message.slice(0, 100)); } }
    j.setTool(null); for (let k = 0; k < 100; k++) j.sim.update(1);
    const S = j.sim; for (const k of ['dinero', 'pop', 'empleos']) if (!Number.isFinite(S[k])) fallos.push('no finito: sim.' + k + '=' + S[k]);
    const vistos = new Map(); for (const [id, n] of j.calles.nodes) { const x = n.x ?? n[0], z = n.z ?? n[1]; if (x == null) { fallos.push('nodo sin posición ' + id); continue; } const q = Math.round(x * 10) + ',' + Math.round(z * 10); if (vistos.has(q)) fallos.push('cruce duplicado en ' + q); vistos.set(q, id); }
    for (const [id, sg] of j.calles.segs) for (const k of ['a', 'b']) if (sg[k] != null && typeof sg[k] !== 'object' && !j.calles.nodes.has(sg[k])) fallos.push('tramo ' + id + ' apunta a un nodo que no existe');
    for (const [id, l] of j.edificios.lotes) if (!l || !Array.isArray(l.poly) || !l.poly.length) fallos.push('lote sin forma ' + id);
    const d = JSON.parse(JSON.stringify(j.serializar())); const lotes = j.edificios.lotes.size, ch = j.calles.chains.length;
    try { await j.cargarCiudad(d); if (j.edificios.lotes.size !== lotes) fallos.push('al recargar cambian los lotes ' + lotes + '→' + j.edificios.lotes.size); } catch (e) { fallos.push('recarga: ' + e.message.slice(0, 100)); }
    return { fallos: [...new Set(fallos)].slice(0, 20), lotes, ch };
  });
  console.log('PUERTA', JSON.stringify(R));
  if (R.fallos.length || errs.length) { console.log('PUERTA FALLA'); process.exitCode = 1; } else console.log('PUERTA OK');
});
