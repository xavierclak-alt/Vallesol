/* Vallesol v3 — ferry, monorriel y teleférico: dónde se pueden poner sus estaciones, por dónde va cada línea, sus estaciones con pasajeros y sus vehículos.
   transporte.js lleva las líneas, el dinero y el movimiento; aquí está lo propio de cada tipo.
   Ferry: muelles en la orilla y ruta por agua profunda. Monorriel: viga doble a 8 m sobre las calles. Teleférico: cable recto entre estaciones, con torres que salvan edificios y lomas. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, cl = V3.clamp, WL = V3.CFG.WL, Pieza = V3.Pieza, BLA = V3.PAL.c_f1f2ee, GRI = V3.PAL.c_8f979d, OSC = V3.PAL.c_24303a, VID = V3.PAL.c_33506a, CON = V3.PAL.c_b9b6ad;
  const ALTO = 8.2, LAT = 2.1, LATC = 2.6, ATRAQUE = 27; /* altura de la viga sobre la calzada · separación de cada sentido al eje · distancia del muelle al centro del barco */
  const X = { ferry: { hon: 1.1, v: 8, espera: 9 }, mono: { v: 15, espera: 6 }, tele: { v: 5.5, espera: 1.2 } };
  const es = (t) => X[t] || null;
  /* camino ancho rectangular que gira con la línea: P = puntos con x, z, y */
  const tang = (P, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
  const largos = (P) => { const s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z)); return s; };
  const remuestra = (P, paso) => { const s = largos(P), L = s[s.length - 1], n = Math.max(1, Math.round(L / paso)), O = []; let i = 1; for (let k = 0; k <= n; k++) { const d = L * k / n; while (i < P.length - 1 && s[i] < d) i++; const t = (d - s[i - 1]) / Math.max(0.001, s[i] - s[i - 1]); O.push({ x: P[i - 1].x + (P[i].x - P[i - 1].x) * t, z: P[i - 1].z + (P[i].z - P[i - 1].z) * t }); } return O; };
  /* redondea las esquinas sin mover los extremos */
  const redondea = (P, n) => { for (; n > 0; n--) { if (P.length < 3) return P; const O = [P[0]]; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1]; if (i) O.push({ x: a.x * 0.75 + b.x * 0.25, z: a.z * 0.75 + b.z * 0.25 }); if (i + 2 < P.length) O.push({ x: a.x * 0.25 + b.x * 0.75, z: a.z * 0.25 + b.z * 0.75 }); } O.push(P[P.length - 1]); P = O; } return P; };

  /* ---------- dónde va cada estación: devuelve { x, z, nx, nz } o el motivo ---------- */
  const agua = (m, x, z, h) => m.inside(x, z, 8) && m.heightAt(x, z) < WL - h;
  function sitioFerry(j, x, z) {
    const m = j.mundo, enAgua = m.heightAt(x, z) < WL; let b = null, bd = 1e9; for (let r = 4; r <= 110 && !b; r += 4) { const n = Math.max(12, Math.round(r * 0.9)); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (!m.inside(px, pz, 6) || (m.heightAt(px, pz) < WL) === enAgua) continue; if (r < bd) { bd = r; b = [px, pz]; } } }
    if (!b) return enAgua ? 'Acércate más a la orilla' : 'No hay agua cerca: el muelle va en la orilla'; let t = enAgua ? { x: b[0], z: b[1] } : { x, z }, w = enAgua ? { x, z } : { x: b[0], z: b[1] }; for (let i = 0; i < 14; i++) { const q = { x: (t.x + w.x) / 2, z: (t.z + w.z) / 2 }; if (m.heightAt(q.x, q.z) < WL + 0.15) w = q; else t = q; }
    /* hacia el agua más honda, no hacia donde cayó el clic */
    let mej = null, mp = 1e9; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); let h = 0, ok = true; for (const d of [8, 16, 24, 32]) { const y = m.inside(w.x + c * d, w.z + s * d, 4) ? m.heightAt(w.x + c * d, w.z + s * d) : 99; if (y > WL - (d > 12 ? 0.8 : 0.1)) ok = false; h += y; } if (ok && h < mp) { mp = h; mej = [c, s]; } }
    if (!mej) return 'El agua es poco profunda aquí para un ferry'; if (!m.propia(w.x, w.z)) return 'Pon el muelle en tu terreno'; if (j.calles.holgura(w.x + mej[0] * 14, w.z + mej[1] * 14) < 9) return 'Un puente estorba al muelle'; return { x: w.x, z: w.z, nx: mej[0], nz: mej[1] };
  }
  function sitioMono(j, x, z) {
    const S = j.servicios, c0 = j.calles.cercano(x, z, 45, (ch) => ch.cls === 'via' && ch.tp.carriles >= 2 && !ch.rot && !(ch.nivel | 0)); if (!c0) return 'La estación va sobre una calle de dos carriles o más'; const c = j.transporte._fueraCruce(c0), ix = S.G.ids.get(c.ch.id); if (!ix || c.p.tunel) return 'La estación va sobre una calle de dos carriles o más'; if (!(c.ch.tp.franjas || []).some((f) => f.t === 'acera' || f.t === 'paseo')) return 'La estación necesita aceras para sus escaleras: ponla en una calle de la ciudad'; if (c.ch.len < 40) return 'Esta calle es muy corta para la estación';
    /* el andén y sus escaleras miden 57 m: se corre por la calle hasta un tramo recto */
    const C = j.calles, via = (ch) => ch.cls === 'via' && ch.tp.carriles >= 2, recta = (p) => Math.max(...[-28, -15, 15, 28].map((t) => { const x = p.x + p.tx * t, z = p.z + p.tz * t, q = C.cercano(x, z, 20, via); return q ? Math.abs((q.p.x - x) * -p.tz + (q.p.z - z) * p.tx) + (q.d > 9 ? 9 : 0) : 99; }));
    let m = null; const P = c.ch.pts, i0 = (c.ch.cutA || 0) + 12, i1 = c.ch.len - (c.ch.cutB || 0) - 12; if (recta(c.p) < 1.2) m = { p: c.p, i: c.i }; else { let s = 0, bd = 70; P.forEach((p, i) => { if (i) s += Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z); if (s < i0 || s > i1) return; const d = Math.hypot(p.x - c.p.x, p.z - c.p.z); if (d >= bd) return; const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, q = { x: p.x, z: p.z, tx: (b.x - a.x) / L, tz: (b.z - a.z) / L }; if (recta(q) < 1.2) { bd = d; m = { p: q, i }; } }); }
    if (!m) return 'La estación necesita unos 60 m de calle recta'; const p = m.p; return { x: p.x, z: p.z, nx: -p.tz, nz: p.tx, node: ix[m.i], ch: c.ch.id };
  }
  function sitioTele(j, x, z) {
    const m = j.mundo; if (!m.inside(x, z, 14) || !m.propia(x, z)) return 'Pon la estación en tu terreno'; if (m.heightAt(x, z) < WL + 0.6) return 'La estación va en tierra firme'; if (j.calles.holgura(x, z) < 9) return 'Deja sitio: la estación mide 16 × 16 m y no va sobre la calle';
    if (j.servicios.en(x, z, 9)) return 'Choca con un edificio de servicio'; for (const l of j.edificios.lotes.values()) { if (Math.abs(l.cx - x) > 90 || Math.abs(l.cz - z) > 90 || !l.poly) continue; if (V3.insidePoly(l.poly, x, z) || l.poly.some((p) => Math.abs(p[0] - x) < 8.5 && Math.abs(p[1] - z) < 8.5) || l.poly.some((p, i) => { const q = l.poly[(i + 1) % l.poly.length], dx = q[0] - p[0], dz = q[1] - p[1], t = cl(((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(p[0] + dx * t - x, p[1] + dz * t - z) < 9; })) return 'Hay un edificio aquí: busca un terreno libre'; }
    let a = 1e9, b = -1e9; for (const [u, v] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) { const h = m.heightAt(x + u, z + v); a = Math.min(a, h); b = Math.max(b, h); } if (b - a > 7) return 'Demasiada pendiente para la estación'; return { x, z, nx: 0, nz: 1 };
  }

  /* ---------- rutas ---------- */
  /* busca paso por agua honda en una rejilla y después quita los quiebros que sobran */
  function rutaFerry(j, l) {
    const m = j.mundo, SZ = V3.CFG.SZ, G = 14, N = Math.floor(SZ / G), k = m.ver + ':' + N; let H = j._hondo; if (!H || H.k !== k) { const a = new Uint8Array(N * N); for (let b = 1; b < N - 1; b++) for (let i = 1; i < N - 1; i++) { const x = (i + 0.5) * G, z = (b + 0.5) * G; a[b * N + i] = agua(m, x, z, 0.8) ? (agua(m, x + G, z, 0.8) && agua(m, x - G, z, 0.8) && agua(m, x, z + G, 0.8) && agua(m, x, z - G, 0.8) ? 2 : 1) : 0; } H = j._hondo = { k, a }; }
    const A = H.a, cel = (q) => { let b = -1, bd = 1e9; const ci = Math.floor(q.x / G), cj = Math.floor(q.z / G); for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const i = ci + u, w = cj + v; if (i < 0 || w < 0 || i >= N || w >= N || !A[w * N + i]) continue; const d = Math.hypot((i + 0.5) * G - q.x, (w + 0.5) * G - q.z); if (d < bd) { bd = d; b = w * N + i; } } return b; };
    const libre = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 6); for (let i = 0; i <= n; i++) { const c = Math.floor((a.z + (b.z - a.z) * i / n) / G) * N + Math.floor((a.x + (b.x - a.x) * i / n) / G); if (!A[c]) return false; } return true; };
    const at = l.paradas.map((q) => ({ x: q.x + q.nx * ATRAQUE, z: q.z + q.nz * ATRAQUE })), out = [];
    for (let k2 = 0; k2 + 1 < at.length; k2++) {
      const s = cel(at[k2]), t = cel(at[k2 + 1]); if (s < 0 || t < 0) return null; const D = new Float32Array(N * N).fill(1e9), P = new Int32Array(N * N).fill(-1), h = [[0, s]]; D[s] = 0; const tx = t % N, tz = (t / N) | 0;
      const push = (x) => { h.push(x); let i = h.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; } }, pop = () => { const r = h[0], u = h.pop(); if (h.length) { h[0] = u; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let n = i; if (a < h.length && h[a][0] < h[n][0]) n = a; if (b < h.length && h[b][0] < h[n][0]) n = b; if (n === i) break; [h[n], h[i]] = [h[i], h[n]]; i = n; } } return r; };
      const cer = new Uint8Array(N * N); while (h.length) { const [, c] = pop(); if (c === t) break; if (cer[c]) continue; cer[c] = 1; const cx = c % N, cz = (c / N) | 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { if (!u && !v) continue; const n = c + v * N + u; if (!A[n] || (u && v && (!A[c + u] || !A[c + v * N]))) continue; const d = D[c] + Math.hypot(u, v) * (A[n] === 2 ? 1 : 2.2); if (d < D[n]) { D[n] = d; P[n] = c; push([d + Math.hypot(cx + u - tx, cz + v - tz), n]); } } }
      if (P[t] < 0 && s !== t) return null; const C = []; for (let c = t; c >= 0; c = P[c]) C.push({ x: (c % N + 0.5) * G, z: (((c / N) | 0) + 0.5) * G }); C.reverse(); const cam = [C[0]]; let i = 0; while (i < C.length - 1) { let q = Math.min(C.length - 1, i + 60); while (q > i + 1 && !libre(C[i], C[q])) q--; cam.push(C[q]); i = q; }
      const R = redondea([at[k2], ...(cam.length > 2 ? cam.slice(1, -1) : []), at[k2 + 1]], 3); out.push(...(k2 ? R.slice(1) : R));
    }
    return remuestra(out, 9).map((p) => ({ ...p, y: WL, ce: 0.01 }));
  }
  function rutaMono(j, l) {
    const S = j.servicios, G = S._grafo(), tr = j.transporte; let P = []; for (const q of l.paradas) { const c = j.calles.cercano(q.x, q.z, 30, (ch) => ch.cls === 'via' && ch.tp.carriles >= 2), ix = c && G.ids.get(c.ch.id); if (!ix) return null; q.node = ix[c.i]; }
    let ant = null; for (let i = 0; i + 1 < l.paradas.length; i++) { const cam = tr._camino(G, l.paradas[i].node, l.paradas[i + 1].node, null, false, ant); if (cam && cam.length > 1) ant = cam[cam.length - 2]; if (!cam) return null; const Q = cam.map((n) => ({ x: G.pt[n].x, z: G.pt[n].z })); P.push(...(i ? Q.slice(1) : Q)); }
    if (P.length < 2) return null; /* puntos cada 12 m y esquinas redondeadas: el tren no gira en ángulo recto */ P = remuestra(P, 3); { /* curvas de unos 13 m de radio: se promedia el camino, menos junto a las estaciones para que el andén quede recto */
      const n = P.length, h0 = 8, est = l.paradas.map((q) => { let b = 0, bd = 1e9; P.forEach((p, i) => { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < bd) { bd = d; b = i; } }); return b; }), Q = P.map((p, i) => { let h = Math.min(h0, i, n - 1 - i); for (const e of est) h = Math.min(h, Math.max(0, Math.abs(i - e) - 4)); let x = 0, z = 0, w = 0; for (let k = -h; k <= h; k++) { const u = h + 1 - Math.abs(k); x += P[i + k].x * u; z += P[i + k].z * u; w += u; } return { x: x / w, z: z / w }; });
      /* la viga sigue recta detrás de las estaciones finales, donde cabe el tren entero */
      const cola = (a, b) => { const L = Math.hypot(a.x - b.x, a.z - b.z) || 1, O = []; for (let k = 1; k <= 6; k++) O.push({ x: a.x + (a.x - b.x) / L * k * 3, z: a.z + (a.z - b.z) / L * k * 3 }); return O; }; P = [...cola(Q[0], Q[Math.min(3, n - 1)]).reverse(), ...Q, ...cola(Q[n - 1], Q[Math.max(0, n - 4)])]; }
    const y = P.map((p) => { const c = j.calles.cercano(p.x, p.z, 25, (ch) => ch.cls === 'via'); let b = Math.max(c ? c.p.y : -99, j.mundo.heightAt(p.x, p.z), WL) + ALTO; for (const ch of cruzan(j, p.x, p.z)) if (ch.y > b - ALTO + 2.5 && ch.y < b + 5) b = ch.y + 6.2; return b; });
    const n = y.length, suave = (r) => { const o = y.slice(); for (let i = 0; i < n; i++) { let a = 0, w = 0; for (let k = -r; k <= r; k++) { const q = cl(i + k, 0, n - 1); a += o[q]; w++; } y[i] = a / w; } }; { const o = y.slice(); for (let i = 0; i < n; i++) { let v = -1e9; for (let k = -10; k <= 10; k++) v = Math.max(v, o[cl(i + k, 0, n - 1)] - Math.abs(k) * 0.175); y[i] = v; } } suave(10); suave(6);
    return P.map((p, i) => ({ x: p.x, z: p.z, y: y[i], ce: LAT }));
  }
  /* puentes y autopistas elevadas que pasan por ese punto */
  function cruzan(j, x, z) {
    const C = j.calles; let H = C._alt; if (!H || H.v !== C.version) { H = C._alt = { v: C.version, m: new Map() }; for (const ch of C.chains) for (const p of ch.pts) if (p.bridge || (ch.nivel | 0) > 0) { const k = (p.x >> 5) + ',' + (p.z >> 5); if (!H.m.has(k)) H.m.set(k, []); H.m.get(k).push([p, ch.hw + 3]); } }
    const O = [], a = x >> 5, b = z >> 5; if (!H.m.size) return O; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) for (const [p, r] of H.m.get((a + u) + ',' + (b + v)) || []) if (Math.hypot(p.x - x, p.z - z) < r) O.push({ y: p.y }); return O;
  }
  function techo(j, x, z, r) { let y = Math.max(j.mundo.heightAt(x, z), WL); for (const l of j.edificios.lotes.values()) { if (!l.poly || !l.info || Math.abs(l.cx - x) > 70 || Math.abs(l.cz - z) > 70) continue; if (V3.insidePoly(l.poly, x, z) || l.poly.some((p) => Math.hypot(p[0] - x, p[1] - z) < r)) y = Math.max(y, (l.y0 != null ? l.y0 : j.mundo.heightAt(l.cx, l.cz)) + (l.info.h || 6) + 2); } for (const s of j.servicios.items) if (V3.inObb(s, x, z, r)) y = Math.max(y, s.y0 + 14); return y; }
  function rutaTele(j, l) {
    const P = [], TW = []; for (let k = 0; k + 1 < l.paradas.length; k++) {
      const a = l.paradas[k], b = l.paradas[k + 1], L = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / L, dz = (b.z - a.z) / L, n = Math.max(4, Math.round(L / 7)), ya = a.est ? a.est.yc : j.mundo.heightAt(a.x, a.z) + 7.6, yb = b.est ? b.est.yc : j.mundo.heightAt(b.x, b.z) + 7.6, nec = []; for (let i = 0; i <= n; i++) { const s = L * i / n; nec.push(s < 14 || s > L - 14 ? -1e9 : techo(j, a.x + dx * s, a.z + dz * s, 5) + 8); }
      /* torres cada ~110 m, corridas a un punto sin edificio ni calle */
      const nt = Math.max(0, Math.round(L / 110) - (L < 170 ? 0 : 1)), pt = []; for (let i = 1; i <= nt; i++) { const s0 = L * i / (nt + 1); let best = null; for (let o = 0; o <= 40 && best == null; o += 4) for (const g of o ? [1, -1] : [1]) { const s = s0 + o * g, x = a.x + dx * s, z = a.z + dz * s; if (s < 24 || s > L - 24 || j.calles.holgura(x, z) < 1.4 || j.servicios.en(x, z, 2) || (V3.Estructura && V3.Estructura.lote(x, z)) || [...j.edificios.lotes.values()].some((q) => q.poly && Math.abs(q.cx - x) < 70 && Math.abs(q.cz - z) < 70 && V3.insidePoly(q.poly, x, z))) continue; best = s; break; } if (best != null && (!pt.length || best - pt[pt.length - 1] > 40)) pt.push(best); }
      const S = [0, ...pt, L], Y = S.map((s, i) => (i === 0 ? ya : i === S.length - 1 ? yb : Math.max(j.mundo.heightAt(a.x + dx * s, a.z + dz * s), WL) + 15)), flecha = (len) => Math.min(7, len * len / 4200), en = (s) => { let i = 1; while (i < S.length - 1 && S[i] < s) i++; const t = (s - S[i - 1]) / (S[i] - S[i - 1]), g = flecha(S[i] - S[i - 1]); return [Y[i - 1] + (Y[i] - Y[i - 1]) * t - 4 * g * t * (1 - t), i, t]; };
      for (let v = 0; v < 40; v++) { let mal = 0; for (let i = 0; i <= n; i++) { const [y, q, t] = en(L * i / n), f = nec[i] - y; if (f <= 0.05) continue; mal = 1; if (q > 1) Y[q - 1] += f * (1 - t) + 0.1; if (q < S.length - 1) Y[q] += f * t + 0.1; } if (!mal) break; }
      for (let i = k ? 1 : 0; i <= n; i++) { const s = L * i / n; P.push({ x: a.x + dx * s, z: a.z + dz * s, y: en(s)[0], ce: LATC }); } for (let i = 1; i < S.length - 1; i++) TW.push({ x: a.x + dx * S[i], z: a.z + dz * S[i], y: Y[i], tx: dx, tz: dz });
    }
    l._torres = TW; return P;
  }
  const RUTA = { ferry: rutaFerry, mono: rutaMono, tele: rutaTele };

  /* ---------- estaciones ---------- */
  /* parte local como las de estaciones.js: +z = (nx, nz), +x = a lo largo de la línea */
  function parte(j, tipo, q, y, dibuja, extra) { const L = Math.hypot(q.nx, q.nz) || 1, nx = q.nx / L, nz = q.nz / L, p = new Pieza(), lu = new Pieza(), g = new T.Group(); dibuja(p, lu); g.add(p.malla()); if (lu.p.length) g.add(lu.malla(1)); g.position.set(q.x, y, q.z); g.rotation.y = Math.atan2(nx, nz); return Object.assign({ tipo, g, ox: q.x, oy: y, oz: q.z, tx: nz, tz: -nx, nx, nz, slots: [], n: 0, acc: Math.random(), w: [], bo: 0, al: 0, ent: [0, 0], puerta: 0 }, extra); }
  const mundoA = (p, lx, lz) => [p.ox + p.tx * lx + p.nx * lz, p.oz + p.tz * lx + p.nz * lz];
  function esperan(P, L, fz) { for (const [lx, lz] of L) { const w = mundoA(P, lx, lz), h = Object.assign(V3.Gente.nuevo(false), { x: w[0], y: P.oy, z: w[1], hx: P.nx * fz, hz: P.nz * fz, mv: 0 }); P.slots.push({ lx, lz, p: h }); } }
  const fila = (a, b, n, z) => Array.from({ length: n }, (_, i) => [a + (b - a) * (i + 0.5) / n, z + ((i * 7) % 3 - 1) * 0.35]);
  function estFerry(j, q, col) {
    const y = WL + 1.15, est = { partes: [] }, P = parte(j, 'and', q, y, (p, lu) => {
      p.caja(-3, 3, -0.35, 0, -9, 21, V3.PAL.c_9a7a58); for (let z = -8.6; z < 20.8; z += 0.9) p.caja(-3, 3, 0, 0.03, z, z + 0.07, V3.PAL.c_6f563c); for (const z of [-2, 5, 12, 19.6]) for (const x of [-2.7, 2.7]) { p.cil(x, z, -5, 0.5, 0.26, V3.PAL.c_5e4a36, null, 8); p.cil(x, z, 0.5, 0.62, 0.32, BLA, null, 8); }
      p.caja(-11, 11, -0.55, 0, 16, 21.5, CON); p.caja(-11, 11, -0.9, -0.55, 16.4, 21.1, V3.PAL.c_4a5056); for (let x = -10; x <= 10; x += 4) p.cil(x, 21.6, -0.8, -0.1, 0.42, V3.PAL.c_1d1f22, null, 8); for (const x of [-10.4, 10.4]) { p.cil(x, 20.8, -5, 2.6, 0.32, V3.PAL.c_6a7076, null, 8); p.cil(x, 20.8, 2.6, 2.9, 0.4, V3.PAL.c_e0a020, null, 8); }
      for (const [x, z] of [[-8, 17], [8, 17], [-8, 19.8], [8, 19.8]]) p.cil(x, z, 0, 3, 0.09, OSC, null, 6); p.caja(-9, 9, 3, 3.18, 16.3, 20.6, BLA); p.caja(-9.05, 9.05, 2.86, 3.2, 20.5, 20.72, col); p.caja(-7.6, 7.6, 0.45, 0.52, 16.7, 17.2, V3.PAL.c_8a6240);
      p.caja(-6.4, -3.2, 0, 3, -7.5, -2.5, V3.PAL.c_e9e2d2); p.caja(-6.8, -2.8, 3, 3.25, -8, -2, col); p.caja(-3.24, -3.16, 1, 2.2, -6.6, -4.2, VID); p.caja(-6.44, -3.2, -2, 0, -7.5, -2.5, CON); p.caja(-2.9, 2.9, 0, 0.02, -9, -2, V3.PAL.c_cfc7b4); for (const x of [-2.9, 2.9]) { p.caja(x - 0.04, x + 0.04, 1, 1.07, -1.6, 15.8, BLA); for (let z = -1.6; z < 16; z += 2.9) p.caja(x - 0.04, x + 0.04, 0, 1.03, z - 0.04, z + 0.04, BLA); }
      p.cil(3.6, -4, 0, 5.4, 0.08, OSC, null, 6); p.caja(2.6, 4.6, 4.2, 5.4, -4.06, -3.94, col); lu.caja(2.9, 4.3, 4.6, 5, -4.1, -3.9, V3.PAL.c_ffffff); for (const z of [2, 13]) { p.cil(-2.75, z, 0, 3.4, 0.06, OSC, null, 6); lu.cil(-2.75, z, 3.4, 3.75, 0.18, V3.PAL.c_fff0c0, null, 8); }
    }, { puerta: 21.2, ent: [0, -8] }); esperan(P, [...fila(-7, 7, 8, 18.6), ...fila(-2, 2, 3, 11)], 1); est.partes.push(P); est.sx = q.x + q.nx * ATRAQUE; est.sz = q.z + q.nz * ATRAQUE; return est;
  }
  function estMono(j, q, col) {
    const c = j.calles.cercano(q.x, q.z, 25, (ch) => ch.cls === 'via' && ch.tp.carriles >= 2), ch = c && c.ch, hw = ch ? ch.hw : 7, cz = ch ? ch.tp.hwCalz || hw : 5, yr = c ? c.p.y : j.mundo.heightAt(q.x, q.z), y = yr + ALTO - 0.15, est = { partes: [], ym: yr + ALTO }, z0 = LAT + 1.62, z1 = Math.max(z0 + 2.4, Math.min(hw + 0.4, z0 + 3.4)), HL = 15, acera = Math.min(hw - 0.8, Math.max(cz + 0.7, z1 - 0.8));
    for (const s of [1, -1]) {
      const Q = { x: q.x, z: q.z, nx: q.nx * s, nz: q.nz * s }, P = parte(j, 'and', Q, y, (p, lu) => {
        p.caja(-HL, HL, -0.45, 0, z0, z1, CON); p.caja(-HL, HL, 0, 0.025, z0, z0 + 0.35, V3.PAL.c_e0c040); p.caja(-HL, HL, 0, 1.15, z1 - 0.08, z1, V3.PAL.c_9fc0cc); p.caja(-HL, HL, 1.15, 1.22, z1 - 0.1, z1 + 0.02, OSC); p.caja(-HL, HL, 3.5, 3.72, z0 - 0.7, z1 + 0.3, BLA); p.caja(-HL, HL, 3.3, 3.75, z0 - 0.8, z0 - 0.68, col); lu.caja(-HL + 1, HL - 1, 3.42, 3.49, z0 + 0.5, z0 + 0.75, V3.PAL.c_fff4d6);
        for (let x = -HL + 2; x <= HL - 2 + 0.1; x += 6.5) p.cil(x, z1 - 0.3, 0, 3.5, 0.09, OSC, null, 6); for (const x of [-5.5, 5.5]) { p.caja(x - 1.4, x + 1.4, 0.42, 0.5, z1 - 0.75, z1 - 0.3, V3.PAL.c_8a6240); lu.caja(x - 1.2, x + 1.2, 1.4, 2.3, z1 - 0.13, z1 - 0.1, V3.PAL.c_dff0f6); }
        for (const x of [-HL + 1.5, HL - 1.5]) { p.caja(x - 0.4, x + 0.4, -ALTO - 0.3, -0.45, acera - 0.35, acera + 0.35, CON); p.caja(x - 0.35, x + 0.35, -1.1, -0.45, 0, Math.max(z1, acera + 0.3), CON); }
        /* escalera que baja a la acera a lo largo de la calle, y ascensor */
        const n = 20, x0 = HL, lx = 13.5; for (let i = 0; i < n; i++) { const t = i / n, yy = -(ALTO - 0.2) * (i + 1) / n; p.caja(x0 + lx * t, x0 + lx * (t + 1 / n), yy - 0.22, yy, acera - 0.75, acera + 0.75, V3.PAL.c_a8a59c); } for (const e of [-0.78, 0.78]) p.barra([x0, 1, acera + e], [x0 + lx, 1 - ALTO + 0.2, acera + e], 0.05, col); p.caja(HL - 2, HL, -0.45, 0, z1 - 0.6, Math.max(z1, acera + 0.8), CON); p.caja(x0 + 6.3, x0 + 6.7, -ALTO - 0.2, -4.2, acera - 0.2, acera + 0.2, CON);
        p.caja(-HL - 2, -HL, -ALTO - 0.1, 3.2, acera - 1, acera + 1, V3.PAL.c_9fc0cc); for (const [a, b] of [[-HL - 2, acera - 1], [-HL, acera - 1], [-HL - 2, acera + 1], [-HL, acera + 1]]) p.caja(a - 0.07, a + 0.07, -ALTO - 0.1, 3.3, b - 0.07, b + 0.07, OSC); p.caja(-HL - 2.1, -HL + 0.1, 3.2, 3.4, acera - 1.1, acera + 1.1, col); p.caja(-HL, -HL + 2, -0.45, 0, z1 - 0.6, Math.max(z1, acera + 0.8), CON);
      }, { puerta: z0 - 0.1, ent: [HL - 0.6, z1 - 0.6] }); esperan(P, fila(-HL + 2, HL - 4, 9, (z0 + z1) / 2 + 0.2), -1); est.partes.push(P);
    }
    est.sx = q.x; est.sz = q.z; return est;
  }
  function estTele(j, q, col) {
    const m = j.mundo; let y = -1e9, lo = 1e9; for (const [u, v] of [[-7, -7], [7, -7], [-7, 7], [7, 7], [0, 0]]) { const h = m.heightAt(q.x + u, q.z + v); y = Math.max(y, h); lo = Math.min(lo, h); } y += 0.25; const pi = 3.2, est = { partes: [], yc: y + pi + 5.05 }, P = parte(j, 'and', q, y + pi, (p, lu) => {
      p.caja(-7, 7, lo - y - pi - 1, -pi, -7, 7, CON); p.caja(-5.6, 5.6, -pi, -0.3, -4.6, 4.6, V3.PAL.c_d8d2c4); p.caja(-5.65, 5.65, -pi + 0.9, -pi + 2.2, -3.2, 3.2, VID); p.caja(-6.6, 6.6, -0.3, 0, -6.4, 6.4, CON); for (const z of [-1.1, 1.1]) p.caja(-6.6, 6.6, 0, 0.03, z - 0.12, z + 0.12, V3.PAL.c_e0c040);
      for (const x of [-5.4, 5.4]) for (const z of [-5.6, 5.6]) p.barra([x, 0, z], [x * 0.8, 6.2, z * 0.9], 0.16, OSC); /* cubierta curva */ for (let i = 0; i < 8; i++) { const a = (i / 8 - 0.5) * 2.2, b = ((i + 1) / 8 - 0.5) * 2.2, f = (t) => [Math.sin(t) * 7.4, 6.9 + Math.cos(t) * 2.4 - 1.6]; const [z0, y0] = f(a), [z1, y1] = f(b), k = new T.Color(i === 0 || i === 7 ? col : BLA); p.cara([-7.4, y0, z0], [7.4, y0, z0], [7.4, y1, z1], [-7.4, y1, z1], k); p.cara([-7.4, y0 - 0.2, z0], [-7.4, y1 - 0.2, z1], [7.4, y1 - 0.2, z1], [7.4, y0 - 0.2, z0], new T.Color(V3.PAL.c_c4c8c8)); for (const x of [-7.4, 7.4]) p.cara([x, y0 - 0.2, z0], [x, y0, z0], [x, y1, z1], [x, y1 - 0.2, z1], new T.Color(col)); }
      for (const x of [-4.4, 4.4]) { p.cil(x, 0, 5.3, 5.6, 2.55, V3.PAL.c_3a4148, null, 20); p.cil(x, 0, 5.6, 6.2, 0.4, GRI, null, 8); } p.caja(-5, 5, 6, 6.5, -0.4, 0.4, OSC); lu.caja(-5, 5, 5.9, 5.96, 3, 3.3, V3.PAL.c_fff4d6); lu.caja(-5, 5, 5.9, 5.96, -3.3, -3, V3.PAL.c_fff4d6);
      for (let i = 0; i < 9; i++) p.caja(-6.6 + i * 0.55, -6.05 + i * 0.55, -pi, -pi + (i + 1) * pi / 9 - 0.05, 5.0, 6.3, V3.PAL.c_a8a59c); p.barra([-6.6, -pi + 1, 6.3], [-1.7, 1, 6.3], 0.05, col); for (const x of [-6.5, 6.5]) p.caja(x - 0.05, x + 0.05, 0, 1.1, -6.3, -3.9, V3.PAL.c_9fc0cc); p.caja(-6.5, 6.5, 0, 1.1, -6.35, -6.25, V3.PAL.c_9fc0cc);
    }, { puerta: 2.4, doorZ: (z) => Math.sign(z || 1) * 2.4, ent: [-1, 5.6] }); esperan(P, [...fila(-5, 5, 6, 4.4), ...fila(-5, 5, 6, -4.6)], 1); est.partes.push(P); est.sx = q.x; est.sz = q.z; return est;
  }
  const EST = { ferry: estFerry, mono: estMono, tele: estTele };
  /* el teleférico mira hacia la siguiente estación */
  function orientar(l) { l.paradas.forEach((q, i) => { const a = l.paradas[Math.max(0, i - 1)], b = l.paradas[Math.min(l.paradas.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1; q.nx = -dz / L; q.nz = dx / L; const P = q.est && q.est.partes[0]; if (!P) return; P.nx = q.nx; P.nz = q.nz; P.tx = q.nz; P.tz = -q.nx; P.g.rotation.y = Math.atan2(q.nx, q.nz); for (const s of P.slots) { const w = mundoA(P, s.lx, s.lz); s.p.x = w[0]; s.p.z = w[1]; const f = s.lz > 0 ? -1 : 1; s.p.hx = P.nx * f; s.p.hz = P.nz * f; } }); }

  /* ---------- vigas, torres y cables ---------- */
  function obra(j, l, pts) {
    const p = new Pieza(), G = new T.Group();
    if (l.tipo === 'mono') {
      const n = pts.length, k = new T.Color(V3.PAL.c_c9c6bd), k2 = new T.Color(V3.PAL.c_a9a69d), sec = (i, lat, w, y0, y1) => { const [tx, tz] = tang(pts, i), q = pts[i], o = (u, y) => [q.x - tz * (lat + u), q.y + y, q.z + tx * (lat + u)]; return [o(-w, y0), o(w, y0), o(w, y1), o(-w, y1)]; };
      for (const lat of [-LAT, LAT]) for (let i = 0; i + 1 < n; i++) { const a = sec(i, lat, 0.42, -1.3, -0.1), b = sec(i + 1, lat, 0.42, -1.3, -0.1); for (let e = 0; e < 4; e++) p.cara(a[e], a[(e + 1) % 4], b[(e + 1) % 4], b[e], e === 0 ? k2 : k); }
      for (const lat of [-LAT, LAT]) for (const i of [0, n - 1]) { const a = sec(i, lat, 0.42, -1.3, -0.1), c = i ? [3, 2, 1, 0] : [0, 1, 2, 3]; p.cara(a[c[0]], a[c[1]], a[c[2]], a[c[3]], k2); p.cara(a[c[3]], a[c[2]], a[c[1]], a[c[0]], k2); }
      /* cambio de viga detrás de cada estación final: por aquí pasa el tren al otro sentido */
      const S0 = largos(pts), kd = (v) => { let b = 0, bd = 1e9; pts.forEach((q, i) => { const d = Math.hypot(q.x - v.x, q.z - v.z); if (d < bd) { bd = d; b = i; } }); return S0[b]; }, li = { a: kd(l.paradas[0]), b: kd(l.paradas[l.paradas.length - 1]) };
      for (const dir of [1, -1]) for (let i = 0; i + 1 < n; i++) { const f = (q) => lado(li, S0[q], dir), g = (q) => Math.abs(Math.abs(f(q)) - LAT) < 0.01; if (g(i) && g(i + 1)) continue; const a = sec(i, f(i), 0.42, -1.29, -0.11), b = sec(i + 1, f(i + 1), 0.42, -1.29, -0.11); for (let e = 0; e < 4; e++) p.cara(a[e], a[(e + 1) % 4], b[(e + 1) % 4], b[e], e === 0 ? k2 : k); }
      let ult = -99; const S = largos(pts); for (let i = 1; i < n - 1; i++) {
        if (S[i] - ult < 22) continue; const q = pts[i], c = j.calles.cercano(q.x, q.z, 25, (ch) => ch.cls === 'via'), ch = c && c.ch, y = Math.min(j.mundo.heightAt(q.x, q.z), c ? c.p.y : 1e9) - 0.6, [tx, tz] = tang(pts, i); if (l.paradas.some((e) => Math.hypot(e.x - q.x, e.z - q.z) < 12)) continue; if (ch) { const s = c.p.s; if ((s < (ch.cutA || 0) + 2 || s > ch.len - (ch.cutB || 0) - 2) && S[i] - ult < 60) continue; } if (cruzan(j, q.x, q.z).some((e) => e.y > y + 2 && e.y < q.y)) continue; if (V3.Estructura && V3.Estructura.j && !V3.Estructura.libre(q.x, q.z, 1.2, null)) continue; /* mismo criterio de apoyos que los puentes: el siguiente punto prueba otro sitio */ ult = S[i];
        const lad = (u, v) => [q.x - tz * u + tx * v, q.z + tx * u + tz * v], pil = (u, r, y1) => { const w = lad(u, 0); p.cil(w[0], w[1], y, y1, r, CON, null, 10); }, centro = ch && ch.tp.franjas && ch.tp.franjas.some((f) => f.t === 'carril' && Math.min(f.o1, f.o2) < -0.35 && Math.max(f.o1, f.o2) > 0.35) || (ch && ch.tp.tranvia), W = centro ? (ch.tp.hwCalz || 5) + 0.7 : 0; if (centro) { pil(W, 0.45, q.y - 1.5); pil(-W, 0.45, q.y - 1.5); } else pil(0, 0.5, q.y - 1.9);
        const w = Math.max(LAT + 0.8, W + 0.5); p.prisma([lad(-w, -0.55), lad(-w, 0.55), lad(w, 0.55), lad(w, -0.55)], q.y - 2.1, q.y - 1.3, CON);
      }
    } else if (l.tipo === 'tele') {
      const cab = []; for (const s of [-LATC, LATC]) for (let i = 0; i + 1 < pts.length; i++) for (const q of [i, i + 1]) { const [tx, tz] = tang(pts, q); cab.push(pts[q].x - tz * s, pts[q].y, pts[q].z + tx * s); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(cab, 3)); const c = new T.LineSegments(g, mCab); c.frustumCulled = false; G.add(c);
      for (let q = 6; q < cab.length; q += 6) { const a = [cab[q], cab[q + 1], cab[q + 2]], b = [cab[q + 3], cab[q + 4], cab[q + 5]]; if (Math.hypot(a[0] - b[0], a[2] - b[2]) < 40) p.barra(a, b, 0.035, V3.PAL.c_2b3036); }
      for (const t of l._torres || []) { const y = j.mundo.heightAt(t.x, t.z) - 0.8, en = (u, v) => [t.x - t.tz * u + t.tx * v, t.z + t.tx * u + t.tz * v]; const h = t.y - 0.5, bs = cl((h - y) / 16, 1, 2.6), B = bs + 0.5; p.prisma([en(-B, -B), en(-B, B), en(B, B), en(B, -B)], y, y + 1.4, CON); for (const [a, b] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) { const q0 = en(a * bs, b * bs), q1 = en(a * 0.35, b * 0.35); p.barra([q0[0], y + 1.2, q0[1]], [q1[0], h, q1[1]], 0.14 + 0.05 * bs, V3.PAL.c_dfe3e2); } for (let v = 0, m = Math.max(2, Math.round((h - y) / 4)); v < m; v++) { const f = (e) => bs + (0.35 - bs) * e / m, ya = y + 1.2 + (h - y - 1.2) * v / m, yb = y + 1.2 + (h - y - 1.2) * (v + 1) / m; for (const [a, b, c2, d] of [[-1, -1, 1, -1], [-1, 1, 1, 1], [-1, -1, -1, 1], [1, -1, 1, 1]]) { const q0 = en(a * f(v), b * f(v)), q1 = en(c2 * f(v + 1), d * f(v + 1)); p.barra([q0[0], ya, q0[1]], [q1[0], yb, q1[1]], 0.07, V3.PAL.c_c4cac9); } } const q0 = en(-LATC - 0.5, 0), q1 = en(LATC + 0.5, 0); p.barra([q0[0], h + 0.2, q0[1]], [q1[0], h + 0.2, q1[1]], 0.28, l.c); for (const s of [-LATC, LATC]) { const a = en(s, -1.3), b = en(s, 1.3); p.barra([a[0], h + 0.42, a[1]], [b[0], h + 0.42, b[1]], 0.13, V3.PAL.c_2b3036); } }
    } else return null;
    G.add(p.malla()); G.userData.dispose = () => G.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); return G;
  }
  /* de qué lado va el tren: sale del final por la viga en que llegó y cruza a la suya por el cambio */
  const lado = (L, s, dir) => { const u = dir > 0 ? s - L.a : L.b - s, W = cl((L.b - L.a) / 2 - 20, 8, 30), k = cl((u - 19) / W, 0, 1); return dir * LAT * (2 * k * k * (3 - 2 * k) - 1); };
  const mCab = new T.LineBasicMaterial({ color: V3.PAL.c_23282d });

  /* ---------- vehículos (miran hacia +z) ---------- */
  const _g = {};
  const COCHE = 8.6, GIRO = 8.8 + Math.PI * LATC;
  /* parte1: 0 coche central, 1 delantero y -1 trasero (monorriel) */
  function modelo(tipo, col, parte1) {
    parte1 = parte1 || 0; const k = tipo + col + ':' + parte1; let q = _g[k]; if (!q) {
      const p = new Pieza(), lu = new Pieza();
      if (tipo === 'ferry') { /* casco con proa y popa iguales: va y viene sin dar la vuelta */
        const cas = (w, L, pr) => [[-w, -L + pr], [-w, L - pr], [-w * 0.45, L - pr * 0.25], [0, L], [w * 0.45, L - pr * 0.25], [w, L - pr], [w, -L + pr], [w * 0.45, -L + pr * 0.25], [0, -L], [-w * 0.45, -L + pr * 0.25]]; p.prisma(cas(3.3, 11.6, 4), -1, 0.5, V3.PAL.c_23384e, 1.12); p.prisma(cas(3.7, 13, 4.5), 0.5, 1.25, BLA, 1); p.prisma(cas(3.74, 13.05, 4.5), 0.95, 1.12, col, 1); p.prisma(cas(3.4, 12.4, 4.3), 1.25, 1.3, V3.PAL.c_9c8a6a, 1);
        p.caja(-2.9, 2.9, 1.3, 3.6, -7.2, 7.2, BLA); p.caja(-2.95, 2.95, 1.95, 3.0, -6.7, 6.7, VID); for (let z = -6; z <= 6; z += 1.5) p.caja(-2.98, 2.98, 1.9, 3.05, z - 0.08, z + 0.08, BLA); p.caja(-3.2, 3.2, 3.6, 3.75, -7.8, 7.8, V3.PAL.c_dadedc); p.caja(-3.2, 3.2, 4.65, 4.72, -7.7, -7.62, OSC); p.caja(-3.2, 3.2, 4.65, 4.72, 7.62, 7.7, OSC); for (const x of [-3.15, 3.15]) { p.caja(x - 0.04, x + 0.04, 4.65, 4.72, -7.7, 7.7, OSC); for (let z = -7.6; z <= 7.7; z += 1.9) p.caja(x - 0.04, x + 0.04, 3.75, 4.7, z - 0.04, z + 0.04, OSC); }
        p.prisma([[-1.7, -2], [-1.7, 2], [1.7, 2], [1.7, -2]], 3.75, 5.9, BLA, 0.92); p.caja(-1.72, 1.72, 4.7, 5.5, -1.95, 1.95, VID); p.caja(-1.9, 1.9, 5.9, 6.05, -2.2, 2.2, col); p.cil(0, -4.2, 3.75, 6.1, 0.55, col, 0.45, 12); p.cil(0, -4.2, 6.1, 6.4, 0.47, OSC, 0.42, 12); p.cil(0, 0, 6.05, 8, 0.06, GRI, null, 6); for (const z of [-5.6, 3.6, 5.4]) for (const x of [-1.8, 1.8]) p.caja(x - 0.8, x + 0.8, 4.05, 4.15, z - 0.25, z + 0.25, V3.PAL.c_8a6240); for (const x of [-3.5, 3.5]) for (const z of [-4, 0, 4]) p.cil(x * 1.03, z, 1.5, 1.7, 0.3, V3.PAL.c_e8641e, null, 10); lu.caja(-0.15, 0.15, 7.9, 8.15, -0.15, 0.15, V3.PAL.c_ffffff);
      } else if (tipo === 'mono') { /* tres coches que abrazan la viga */
        const L = COCHE, k2 = 0; { const z0 = -L / 2 + 0.2, z1 = L / 2 - 0.2, sec = (w, y0, y1, z, zz, c) => p.caja(-w, w, y0, y1, z, zz, c); sec(1.3, 0.1, 2.9, z0, z1, BLA); sec(1.33, 1.25, 2.35, z0 + 0.35, z1 - 0.35, VID); sec(1.32, 0.55, 0.95, z0, z1, col); sec(1.15, 2.9, 3.1, z0 + 0.2, z1 - 0.2, V3.PAL.c_d4d8d6); for (const s of [-1, 1]) { p.caja(s * 1.2 - 0.06, s * 1.2 + 0.06, -0.75, 0.1, z0 + 0.3, z1 - 0.3, V3.PAL.c_c4c9c8); for (const z of [-2.9, 2.9]) p.caja(s * 0.86 - 0.3, s * 0.86 + 0.3, -1.05, 0.1, z - 0.9, z + 0.9, V3.PAL.c_8b9296); } for (const z of [-2.1, 2.1]) for (const s of [-1, 1]) p.caja(s * 1.34 - 0.02, s * 1.34 + 0.02, 0.35, 2.55, k2 * L + z - 0.7, k2 * L + z + 0.7, V3.PAL.c_aab4ba); for (const [s, a] of [[1, z1], [-1, z0]]) if (s !== parte1) p.caja(-1.0, 1.0, 0.3, 2.7, Math.min(a, a + s * 0.75) , Math.max(a, a + s * 0.75), V3.PAL.c_2b3036); }
        for (const s of [1, -1]) { if (s !== parte1) continue; const zb = s * (0.5 * L - 0.2), zf = s * (0.5 * L + 1.7), A = [[-1.3, 0.1], [1.3, 0.1], [1.3, 2.9], [-1.3, 2.9]], B = [[-0.95, 0.35], [0.95, 0.35], [0.85, 1.7], [-0.85, 1.7]]; for (let e = 0; e < 4; e++) { const f = (e + 1) % 4; p.cara([A[e][0], A[e][1], zb], [A[f][0], A[f][1], zb], [B[f][0], B[f][1], zf], [B[e][0], B[e][1], zf], new T.Color(e === 2 ? VID : BLA)); } p.cara([B[0][0], B[0][1], zf], [B[1][0], B[1][1], zf], [B[2][0], B[2][1], zf], [B[3][0], B[3][1], zf], new T.Color(OSC)); for (const x of [-0.6, 0.6]) lu.caja(x - 0.18, x + 0.18, 0.6, 0.8, zf - 0.02, zf + 0.03, s > 0 ? V3.PAL.c_fff7d0 : V3.PAL.c_ff4030); }
      } else { /* cabina colgada: el origen es la mordaza del cable */
        const oct = (a, b) => [[-a, -b * 0.6], [-a, b * 0.6], [-a * 0.65, b], [a * 0.65, b], [a, b * 0.6], [a, -b * 0.6], [a * 0.65, -b], [-a * 0.65, -b]]; p.barra([0, 0, 0], [0, -1.9, 0], 0.06, V3.PAL.c_2b3036); p.caja(-0.12, 0.12, -0.12, 0.12, -0.5, 0.5, V3.PAL.c_2b3036); p.prisma(oct(0.92, 1.12), -4.5, -3.75, col, 1.08); p.prisma(oct(0.99, 1.2), -3.75, -2.45, V3.PAL.c_4a6b84, 1); p.prisma(oct(1.03, 1.24), -2.45, -2.1, BLA, 0.8); p.prisma(oct(0.8, 0.98), -4.62, -4.5, OSC, 1); for (const [x, z] of oct(1.0, 1.21)) p.caja(x - 0.05, x + 0.05, -3.75, -2.45, z - 0.05, z + 0.05, BLA);
      }
      q = _g[k] = { a: p.geo(), b: lu.p.length ? lu.geo() : null };
    }
    const g = new T.Group(); g.rotation.order = 'YXZ'; const m = new T.Mesh(q.a, V3.PiezaMat[0]); m.castShadow = true; m.userData.comp = 1; g.add(m); if (q.b) { const n = new T.Mesh(q.b, V3.PiezaMat[1]); n.userData.comp = 1; g.add(n); } return g;
  }

  V3.Elev = {
    X, es,
    sitio(j, t, x, z) { return t === 'ferry' ? sitioFerry(j, x, z) : t === 'mono' ? sitioMono(j, x, z) : sitioTele(j, x, z); },
    /* deja la ruta en pts; false si no se puede unir */
    ruta(j, l, pts) { if (l.tipo === 'tele') orientar(l); const P = l.paradas.length > 1 ? RUTA[l.tipo](j, l) : null; if (P) pts.push(...P); return !!P; },
    porque: { ferry: 'No hay paso por agua profunda entre los muelles', mono: 'Las estaciones no están unidas por calles, o el tren tendría que volver por donde vino: ponlas en orden, una detrás de otra', tele: 'No se pudo tender el cable' },
    construir(j, l, q) { const e = EST[l.tipo](j, q, V3.Estaciones.hexOf(l.c)); if (l.tipo === 'tele') { const o = e.ob = { x: q.x, z: q.z, w: 16, d: 16, rot: 0, tele: 1 }; V3.Sitio.ocupar(j, o); V3.Sitio.talar(j, o, 1, 5); } return e; },
    quitar(j, e) { if (e.ob) { V3.Sitio.liberar(j, e.ob); } },
    obra, modelo, techo, COCHE, GIRO,
    /* punto de la viga (igual que la dibuja obra) */
    punto(l, s, dir) {
      const P = l.pts, sp = l.sp, n = P.length; let a = 1, b = n - 1; while (a < b) { const m = (a + b) >> 1; if (sp[m] < s) a = m + 1; else b = m; } const t = cl((s - sp[a - 1]) / Math.max(0.01, sp[a] - sp[a - 1]), 0, 1), L = l._lad && l._lad.p === P ? l._lad : (l._lad = { p: P, a: l.sParadas[0], b: l.sParadas[l.sParadas.length - 1] });
      const en = (i) => { const [tx, tz] = tang(P, i), u = lado(L, sp[i], dir), q = P[i]; return [q.x - tz * u, q.y, q.z + tx * u]; }, A = en(a - 1), B = en(a); return { x: A[0] + (B[0] - A[0]) * t, y: A[1] + (B[1] - A[1]) * t, z: A[2] + (B[2] - A[2]) * t, dx: 0, dz: 1 };
    },
    /* cabina en el cable o dando la vuelta a la polea de la estación final */
    cabina(l, b, tr) {
      const sg = b.dir, g = b.gi; let p, ry; if (!(g > 0)) { p = tr._carril(l, b.s, sg); ry = Math.atan2(p.dx * sg, p.dz * sg); }
      else { const e = tr._carril(l, b.s, null), dx = e.dx * sg, dz = e.dz * sg, r = 4.4, A = Math.PI * LATC; let f, u, a = 0; if (g < r) { f = g; u = LATC; } else if (g < r + A) { a = (g - r) / LATC; f = r + Math.sin(a) * LATC; u = Math.cos(a) * LATC; } else { a = Math.PI; f = r - (g - r - A); u = -LATC; } p = { x: e.x + dx * f - dz * u, y: e.y, z: e.z + dz * f + dx * u }; ry = Math.atan2(dx, dz) + a; }
      if (b.ry == null) b.ry = ry; let d = ry - b.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); b.ry += g > 0 ? d : d * 0.15; return { x: p.x, y: p.y, z: p.z, ry: b.ry };
    },
    nVeh(t, len) { return t === 'tele' ? cl(Math.round(2 * len / 62), 4, 40) : t === 'ferry' ? cl(Math.round(len / 900), 1, 3) : cl(Math.round(len / 700), 1, 4); },
    tope(t) { return t === 'tele' ? 40 : 8; },
    /* las cabinas salen repartidas por las dos cuerdas del cable */
    reparte(t, i, n, len) { const u = 2 * len * i / n; return u < len ? { s: u, dir: 1, wait: 0 } : { s: 2 * len - u, dir: -1, wait: 0 }; },
    /* si creció un edificio bajo el cable, se levantan las torres */
    revisar(j, l) { if (l.tipo !== 'tele' || !l.pts) return false; for (let i = 3; i < l.pts.length - 3; i += 2) { const p = l.pts[i]; if (l.paradas.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 18)) continue; if (techo(j, p.x, p.z, 4) + 6 > p.y) return true; } return false; },
  };
})();
