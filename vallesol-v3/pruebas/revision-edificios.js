// mapa sintético (sin .json): 3 densidades × 3 niveles de ingresos; comprueba base en rasante y solapes entre edificios
// node revision-edificios.js <html>
require('./h.js')(process.argv[2], async ({ p }) => {
  console.log(await p.evaluate(async () => {
    const j = vallesol; await j.cargarCiudad({ reg: { seed: 12345, agua: 0, mundo: 'llanura', estilo: 'caribe', dinero: 'inf' }, sx: 4, sy: 4, nombre: 'M', nueva: true }); j.vel = 0; j.sim.ilimitado = true;
    const Z = [400, 560, 720]; for (const z of Z) { j.setTool({ k: 'via', tipo: 'calle' }); j._trazarMulti([{ x: 380, z }, { x: 1020, z }]); }
    const H = (x, z) => ({ x, z, y: j.mundo.heightAt(x, z) });
    Z.forEach((z, d) => [0, 1, 2].forEach((e) => { j.setTool({ k: 'lote', m: 'hilera', zona: 1 }); document.getElementById('rzDens').value = d + 1; const so = document.getElementById('rzSocio'); if (so) so.value = e + 1; const x0 = 400 + e * 210; for (const q of [[x0, z + 12], [x0 + 190, z + 12], [x0 + 190, z + 50]]) j._loteClick(H(...q)); }));
    for (const q of j.manz.parcelas) { if (!q.zona || q.estado !== 'vacio') continue; try { const l = V3.loteDe([q], V3.Manzanas, j.manz); if (l) j.edificios.construir(l); } catch (e) {} }
    let k = 0; while (j.edificios.obras.size && k++ < 600) j.edificios.avanzar(3);
    const L = [...j.edificios.lotes.values()].filter((l) => l.poly && l.poly.length > 2), out = { edificios: L.length, flotan: 0, enterrados: 0, solapes: 0, m2: 0, ej: [] };
    for (const l of L) { let mn = 1e9, mx = -1e9; for (const q of l.poly) { const h = j.mundo.heightAt(q[0], q[1]); mn = Math.min(mn, h); mx = Math.max(mx, h); }
      if (l.y0 > mx + 0.6) { out.flotan++; if (out.ej.length < 4) out.ej.push('flota ' + l.id); } else if (l.y0 < mn - 1.2) { out.enterrados++; if (out.ej.length < 4) out.ej.push('enterrado ' + l.id); } }
    const clip = (A, B) => { let s = A.slice(); const ar = V3.polyArea(B) > 0 ? 1 : -1; for (let i = 0; i < B.length && s.length; i++) { const a = B[i], b = B[(i + 1) % B.length], d = (q) => ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) * ar, r = []; for (let m = 0; m < s.length; m++) { const u = s[m], v = s[(m + 1) % s.length], du = d(u), dv = d(v); if (du >= 0) r.push(u); if (du * dv < 0) { const t = du / (du - dv); r.push([u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]); } } s = r; } return s.length > 2 ? Math.abs(V3.polyArea(s)) : 0; };
    for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { if (Math.abs(L[a].cx - L[b].cx) > 60 || Math.abs(L[a].cz - L[b].cz) > 60) continue; const s = clip(L[a].poly, L[b].poly); if (s > 4) { out.solapes++; out.m2 += s; } }
    out.m2 = Math.round(out.m2); return JSON.stringify(out);
  }));
}, { w: 300, h: 200 });
