// juega un rato (calles, terreno, servicios, simulación, deshacer), guarda y reabre dos veces: vías, puentes, terreno y edificios deben quedar a la misma altura
// node revision-alturas.js <html> <ciudad.json | semilla>
const fs = require('fs'); require('./h.js')(process.argv[2], async ({ p }) => {
  await p.exposeFunction('leer', (f) => fs.readFileSync(f, 'utf8'));
  console.log(process.argv[3], await p.evaluate(async (f) => {
    const j = vallesol, out = [], num = /^\d+$/.test(f); document.getElementById('hud').classList.remove('oculto');
    await j.cargarCiudad(num ? { reg: { seed: +f, agua: 1, mundo: 'costa', estilo: 'europa', dinero: 'inf' }, sx: 3, sy: 3, nombre: 'F', nueva: true } : JSON.parse(await leer(f))); j.vel = 0; j.sim.ilimitado = true;
    let sd = 4321; const rnd = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296, SZ = V3.CFG.SZ, err = new Set();
    const pr = (et, g) => { try { g(); } catch (e) { err.add(et + ': ' + e.message.slice(0, 100)); } };
    const c0 = j.calles.chains.length; for (let i = 0; i < (num ? 26 : 8); i++) pr('via', () => { j.setTool({ k: 'via', tipo: ['calle', 'avenida', 'calle-estac'][i % 3] }); const x = 150 + rnd() * (SZ - 300), z = 150 + rnd() * (SZ - 300), a = rnd() * 6.28, l = 80 + rnd() * 260; j._trazarMulti([{ x, z }, { x: x + Math.cos(a) * l, z: z + Math.sin(a) * l }]); if (i % 7 === 6) j.deshacer(); });
    for (const m of ['up', 'down', 'smooth', 'level']) for (let i = 0; i < 3; i++) pr('terreno ' + m, () => { const c = j.calles.chains[(rnd() * j.calles.chains.length) | 0], q = c.pts[c.pts.length >> 1], a = { x: q.x + 40, z: q.z + 30 }; j.setTool({ k: 'terreno', m }); j._pincelIni && j._pincelIni(); j._toolApply(a, true); for (let k = 0; k < 6; k++) j._toolApply({ x: a.x + k * 6, z: a.z }, false); j._pincelFin && j._pincelFin(); });
    j.setTool(null); if (j._terrenoSucio) { j._terrenoSucio = false; j.alCambiarTerreno(); }
    let sv = 0; for (const id of ['consultorio', 'comisaria', 'escuela', 'museo']) for (let t = 0; t < 40; t++) { const c = j.calles.chains[(rnd() * j.calles.chains.length) | 0], q = c.pts[c.pts.length >> 1], n = j.servicios.items.length; pr('servicio', () => j.servicios.colocar(q.x + 30, q.z + 20, id)); if (j.servicios.items.length > n) { sv++; break; } }
    for (let i = 0; i < 120; i++) j.sim.update(1);
    const foto = () => ({ v: new Map(j.calles.chains.flatMap((c) => c.pts.map((q) => [c.tipo + c.nivel + '|' + q.x.toFixed(0) + ',' + q.z.toFixed(0), [q.y, q.bridge ? 1 : 0, q.tunel ? 1 : 0]]))), H: j.mundo.H.slice(), e: new Map([...j.edificios.lotes.values()].map((l) => [l.cx.toFixed(0) + ',' + l.cz.toFixed(0), l.y0])) });
    const cmp = (A, B, et) => { const r = { vias: A.v.size, viasMal: 0, viaMax: 0, puentes: 0, sin: 0, terrMal: 0, terrMax: 0, edif: [A.e.size, B.e.size], edifMax: 0 }, ej = []; for (const [k, a] of A.v) { const b = B.v.get(k); if (!b) { r.sin++; continue; } const u = Math.abs(a[0] - b[0]); if (u > 0.03) { r.viasMal++; if (ej.length < 4) ej.push(k + ' ' + a[0].toFixed(2) + '→' + b[0].toFixed(2)); } r.viaMax = Math.max(r.viaMax, u); if (a[1] !== b[1] || a[2] !== b[2]) r.puentes++; } for (let i = 0; i < A.H.length; i++) { const u = Math.abs(A.H[i] - B.H[i]); if (u > 0.02) r.terrMal++; r.terrMax = Math.max(r.terrMax, u); } for (const [k, y] of A.e) if (B.e.has(k)) r.edifMax = Math.max(r.edifMax, Math.abs(B.e.get(k) - y)); for (const k of ['viaMax', 'terrMax', 'edifMax']) r[k] = +r[k].toFixed(3); out.push(et + ' ' + JSON.stringify(r) + (ej.length ? ' ' + ej.join(' ; ') : '')); };
    out.push('vías ' + c0 + '→' + j.calles.chains.length + ' · servicios +' + sv);
    let A = foto(); for (let i = 1; i < 3; i++) { await j.cargarCiudad(JSON.parse(JSON.stringify(j.serializar()))); j.vel = 0; const B = foto(); cmp(A, B, 'reapertura ' + i); A = B; }
    if (err.size) out.push('fallos: ' + [...err].join(' | ')); return out.join('\n');
  }, process.argv[3]));
}, { w: 300, h: 200 });
