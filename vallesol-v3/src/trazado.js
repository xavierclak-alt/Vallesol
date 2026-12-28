/* Vallesol v3 — trazado de la red regional: una autopista y un ferrocarril de borde a borde, y carreteras que unen los pueblos.
   1) cada vía busca su ruta por la rejilla gruesa y paga por ir pegada a otra, por la orilla y por el centro de los pueblos;
   2) la ruta se alisa (curvas amplias, sin el zigzag de la rejilla);
   3) los cruces se enderezan y se resuelven: carretera × tren = paso a nivel; autopista × tren y carretera × autopista = puente (nivel 1);
   4) cerca de los pueblos grandes la carretera que pasa sobre la autopista recibe cuatro rampas.
   Devuelve arterias { tipo, pts densos, d: 1 (no se vuelven a suavizar), nivel, alt, une }. */
(function () {
  'use strict';
  const V3 = window.V3, PASO = 36, HW = { autopista: 13, rail: 5.4, carretera: 5.6 }, D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  const hyp = Math.hypot, P2 = (x, z, f) => ({ x, z, f: f ? 1 : 0 });
  /* ---------- polilíneas ---------- */
  const largo = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += hyp(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z); return s; };
  const arco = (p) => { const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + hyp(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z)); return s; };
  /* puntos cada ~paso metros; los fijos se conservan */
  function remuestrea(p, paso) {
    const o = [p[0]]; let i = 0;
    while (i < p.length - 1) {
      let j = i + 1; while (j < p.length - 1 && !p[j].f) j++; const q = p.slice(i, j + 1), s = arco(q), L = s[s.length - 1], n = Math.max(1, Math.round(L / paso)); let k = 0;
      for (let m = 1; m < n; m++) { const t = L * m / n; while (k < q.length - 2 && s[k + 1] < t) k++; const u = (t - s[k]) / (s[k + 1] - s[k] || 1); o.push(P2(q[k].x + (q[k + 1].x - q[k].x) * u, q[k].z + (q[k + 1].z - q[k].z) * u)); }
      o.push(q[q.length - 1]); i = j;
    }
    return o;
  }
  /* alisado: cada punto tiende al medio de sus vecinos sin alejarse más de «max» de donde estaba ni meterse al agua desde tierra */
  function alisa(p, veces, max, agua, a, b) {
    a = Math.max(1, a || 1); b = Math.min(p.length - 2, b == null ? p.length - 2 : b); const x0 = p.map((q) => q.x), z0 = p.map((q) => q.z), w0 = agua ? p.map((q) => agua(q.x, q.z)) : null;
    for (let it = 0; it < veces; it++) for (const par of [1, 0]) for (let i = a + ((a & 1) === par ? 0 : 1); i <= b; i += 2) {
      const q = p[i]; if (q.f) continue; let x = q.x + ((p[i - 1].x + p[i + 1].x) / 2 - q.x) * 0.6, z = q.z + ((p[i - 1].z + p[i + 1].z) / 2 - q.z) * 0.6; const d = hyp(x - x0[i], z - z0[i]); if (d > max) { x = x0[i] + (x - x0[i]) * max / d; z = z0[i] + (z - z0[i]) * max / d; }
      if (w0 && !w0[i] && agua(x, z)) continue; q.x = x; q.z = z;
    }
    return p;
  }
  const dir = (p, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = hyp(b.x - a.x, b.z - a.z) || 1; return [(b.x - a.x) / l, (b.z - a.z) / l]; };
  /* punto más cercano de una polilínea: {d, i, t, x, z, tx, tz, lado, s} */
  function pie(p, x, z) {
    let m = null; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; if (Math.min(a.x, b.x) - 400 > x || Math.max(a.x, b.x) + 400 < x || Math.min(a.z, b.z) - 400 > z || Math.max(a.z, b.z) + 400 < z) continue; const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l2)), px = a.x + dx * t, pz = a.z + dz * t, d = hyp(x - px, z - pz); if (!m || d < m.d) { const l = Math.sqrt(l2); m = { d, i, t, x: px, z: pz, tx: dx / l, tz: dz / l, lado: Math.sign((x - px) * -dz + (z - pz) * dx) || 1 }; } }
    return m;
  }
  /* cruces de A con B en orden de A: {i, t, j, u, x, z, sin, cos, s (en A), r (en B)} */
  function cruces(A, B) {
    const o = [], sa = arco(A), sb = arco(B);
    for (let i = 0; i < A.length - 1; i++) { const a = A[i], b = A[i + 1], x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), z0 = Math.min(a.z, b.z), z1 = Math.max(a.z, b.z), dx = b.x - a.x, dz = b.z - a.z, la = hyp(dx, dz);
      for (let j = 0; j < B.length - 1; j++) { const c = B[j], e = B[j + 1]; if (Math.max(c.x, e.x) < x0 || Math.min(c.x, e.x) > x1 || Math.max(c.z, e.z) < z0 || Math.min(c.z, e.z) > z1) continue; const ex = e.x - c.x, ez = e.z - c.z, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-6) continue; const t = ((c.x - a.x) * ez - (c.z - a.z) * ex) / den, u = ((c.x - a.x) * dz - (c.z - a.z) * dx) / den; if (t < 0 || t >= 1 || u < 0 || u >= 1) continue;
        const lb = hyp(ex, ez); o.push({ i, t, j, u, x: a.x + dx * t, z: a.z + dz * t, sin: den / la / lb, cos: (dx * ex + dz * ez) / la / lb, s: sa[i] + la * t, r: sb[j] + lb * u, tx: ex / lb, tz: ez / lb }); } }
    return o.sort((p, q) => p.s - q.s);
  }
  const enS = (p, s) => { const S = arco(p), L = S[S.length - 1]; s = Math.max(0, Math.min(L, s)); let i = 0; while (i < p.length - 2 && S[i + 1] < s) i++; const t = (s - S[i]) / (S[i + 1] - S[i] || 1), a = p[i], b = p[i + 1], l = hyp(b.x - a.x, b.z - a.z) || 1; return { i, t, x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, tx: (b.x - a.x) / l, tz: (b.z - a.z) / l }; };
  /* mete un vértice exacto en s (o usa el que esté a menos de 5 m) y devuelve su índice */
  function vertice(p, s) { const q = enS(p, s); for (const i of [q.i, q.i + 1]) if (hyp(p[i].x - q.x, p[i].z - q.z) < 5) return i; p.splice(q.i + 1, 0, P2(q.x, q.z)); return q.i + 1; }
  /* endereza A donde cruza a B: el ángulo queda en 65° o más y los puntos junto al cruce quedan fijos */
  function endereza(A, B, D, zona, veces, agua, min) {
    for (let vuelta = 0; vuelta < 3; vuelta++) {
      const X = cruces(A, B).filter((c) => Math.abs(c.sin) < (min || 0.88)); if (!X.length) return; const c = X[vuelta % X.length], S = arco(A), L = S[S.length - 1]; if (c.s < D + 5 || c.s > L - D - 5) return;
      const sg = Math.sign(c.sin) || 1, g = c.cos >= 0 ? 1 : -1, an = 1.13, tx = c.tx * Math.cos(an) * g + c.tz * Math.sin(an) * sg, tz = c.tz * Math.cos(an) * g - c.tx * Math.sin(an) * sg; /* rumbo de A: 65° con B, conservando hacia dónde iba */
      const i0 = S.findIndex((s) => s > c.s - D * 1.4), i1 = S.findIndex((s) => s > c.s + D * 1.4); if (A.slice(i0, i1 < 0 ? undefined : i1).some((q) => q.f)) return;
      A.splice(i0, (i1 < 0 ? A.length - 1 : i1) - i0, P2(c.x - tx * D, c.z - tz * D, 1), P2(c.x, c.z, 1), P2(c.x + tx * D, c.z + tz * D, 1)); const n = Math.ceil(zona / PASO); alisa(A, veces, 160, agua, i0 - n, i0 + n); A[i0].f = A[i0 + 2].f = 0;
    }
  }
  const giro = (p, i) => { const a = p[i - 1], b = p[i], c = p[i + 1], ux = b.x - a.x, uz = b.z - a.z, vx = c.x - b.x, vz = c.z - b.z; return Math.abs(Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz)); };
  /* última pasada: ninguna curva más cerrada que «lim» (radianes por cada 36 m); aquí sí puede pisar un poco de orilla: sale un puente */
  function pule(p, lim) {
    for (let v = 0; v < 90; v++) {
      let n = 0; for (let i = 1; i < p.length - 1; i++) { const d = Math.min(PASO, (hyp(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z) + hyp(p[i + 1].x - p[i].x, p[i + 1].z - p[i].z)) / 2); if (giro(p, i) * PASO / Math.max(12, d) <= lim) continue; n++; for (let w = 0; w < 2; w++) for (let k = Math.max(1, i - 4 - (v >> 3)); k <= Math.min(p.length - 2, i + 4 + (v >> 3)); k++) if (!p[k].f) { p[k].x += ((p[k - 1].x + p[k + 1].x) / 2 - p[k].x) * 0.55; p[k].z += ((p[k - 1].z + p[k + 1].z) / 2 - p[k].z) * 0.55; } }
      if (!n) return p; if (v % 15 === 14) { const q = remuestrea(p, PASO); p.length = 0; p.push(...q); }
    }
    return p;
  }
  /* si A cruza a B dos veces en poco trecho (la va siguiendo), se queda de un solo lado */
  function desenreda(A, B, sep, trecho) {
    for (let v = 0; v < 6; v++) {
      const X = cruces(A, B); let k = -1; for (let q = 0; q < X.length - 1; q++) if (X[q + 1].s - X[q].s < trecho) { k = q; break; } if (k < 0) return; const a = X[k], b = X[k + 1], ref = A[Math.max(0, a.i)], lado = pie(B, ref.x, ref.z).lado; let toca = 0;
      for (let i = Math.max(1, a.i - 1); i <= Math.min(A.length - 2, b.i + 2); i++) { const q = A[i], f = pie(B, q.x, q.z); if (q.f || !f || (f.lado === lado && f.d > sep)) continue; q.x = f.x - f.tz * lado * sep; q.z = f.z + f.tx * lado * sep; toca++; }
      if (!toca) return;
    }
  }
  /* tramos de A demasiado pegados a B, sin cruzarla: se apartan */
  function aparta(A, B, sep, agua) {
    for (let v = 0; v < 4; v++) {
      const X = cruces(A, B), S = arco(A); let n = 0; for (let i = 1; i < A.length - 1; i++) { const q = A[i]; if (q.f || X.some((c) => Math.abs(c.s - S[i]) < sep * 2.4)) continue; const f = pie(B, q.x, q.z); if (!f || f.d >= sep) continue; const nx = f.x - f.tz * f.lado * sep, nz = f.z + f.tx * f.lado * sep; q.x = nx; q.z = nz; n++; }
      if (!n) return; alisa(A, 4, 30, agua);
    }
  }

  /* arranque con rumbo dado: gira en arco (radio ~95 m) hasta encarar la ruta y sigue por ella */
  function arranca(q, tx, tz, ruta) {
    const o = [q]; let x = q.x, z = q.z, a = Math.atan2(tz, tx); for (let n = 0; n < 24; n++) {
      x += Math.cos(a) * 30; z += Math.sin(a) * 30; o.push(P2(x, z, 1)); let k = ruta.findIndex((r) => hyp(r.x - x, r.z - z) > 190); if (k < 0) k = ruta.length - 1; for (let i = ruta.length - 1; i > k; i--) if (hyp(ruta[i].x - x, ruta[i].z - z) < 190) { k = i; break; }
      const da = Math.atan2(Math.sin(Math.atan2(ruta[k].z - z, ruta[k].x - x) - a), Math.cos(Math.atan2(ruta[k].z - z, ruta[k].x - x) - a)); if (n && Math.abs(da) < 0.12) return o.concat(ruta.slice(k)); a += Math.max(-0.32, Math.min(0.32, da)) * (n ? 1 : 0);
    }
    return o.concat(ruta.slice(-1));
  }

  /* ---------- rutas ---------- */
  function vias(h, H, rio, R, WL, RS, Heap) {
    const { GC, CC } = h, N = GC * GC, T = h.pueblos; if (T.length < 2) return [];
    const agua = (x, z) => { const i = Math.max(0, Math.min(GC - 1, (x / CC) | 0)), j = Math.max(0, Math.min(GC - 1, (z / CC) | 0)), c = j * GC + i; return !!rio[c] || H[c] < WL + 0.3; };
    const moja = new Uint8Array(N), orilla = new Uint8Array(N); for (let c = 0; c < N; c++) moja[c] = rio[c] || H[c] < WL + 0.3 ? 1 : 0;
    for (let j = 1; j < GC - 1; j++) for (let i = 1; i < GC - 1; i++) { const c = j * GC + i; if (moja[c]) continue; for (const [a, b] of D8) if (moja[c + a + b * GC]) { orilla[c] = 1; break; } }
    const orilla2 = new Uint8Array(N); for (let j = 2; j < GC - 2; j++) for (let i = 2; i < GC - 2; i++) { const c = j * GC + i; if (!moja[c] && !orilla[c]) for (const [a, b] of D8) if (orilla[c + a + b * GC]) { orilla2[c] = 1; break; } }
    const cen = new Float32Array(N).fill(99); for (const t of T) for (let b = -10; b <= 10; b++) for (let a = -10; a <= 10; a++) { const i = t.i + a, j = t.j + b; if (i >= 0 && j >= 0 && i < GC && j < GC) cen[j * GC + i] = Math.min(cen[j * GC + i], hyp(a, b)); }
    const junto = new Float32Array(N), propia = new Uint8Array(N); /* cercanía a vías de otra clase; celdas con carretera */
    const marca = (p, r) => { for (const q of remuestrea(p.map((v) => P2(v.x, v.z)), 40)) { const ci = q.x / CC - 0.5, cj = q.z / CC - 0.5; for (let j = Math.max(0, Math.floor(cj - r)); j <= Math.min(GC - 1, cj + r); j++) for (let i = Math.max(0, Math.floor(ci - r)); i <= Math.min(GC - 1, ci + r); i++) { const d = hyp(i - ci, j - cj); if (d < r) junto[j * GC + i] = Math.max(junto[j * GC + i], 1 - d / r); } } };
    const pisa = (p) => { for (const q of remuestrea(p.map((v) => P2(v.x, v.z)), 25)) propia[Math.min(GC - 1, (q.z / CC) | 0) * GC + Math.min(GC - 1, (q.x / CC) | 0)] = 1; };
    /* o = { kp pendiente, kw agua, kj pegada a otra, nc radio del centro que evita, kc cuánto, reusa } ; E = -1: todas las celdas */
    const busca = (S, E, o) => {
      const g = new Float32Array(N).fill(1e9), de = new Int32Array(N).fill(-1), cer = new Uint8Array(N), hp = new Heap(), ei = E % GC, ej = (E / GC) | 0; g[S] = 0; hp.push(0, S);
      while (hp.n) {
        const c = hp.pop(); if (cer[c]) continue; cer[c] = 1; if (c === E) break; const ci = c % GC, cj = (c / GC) | 0;
        for (const [dx, dz, ds] of D8) { const x = ci + dx, z = cj + dz; if (x < 0 || z < 0 || x >= GC || z >= GC) continue; const m = z * GC + x; if (cer[m] || (H[m] < WL - 0.5 && !rio[m])) continue;
          const pd = Math.abs(H[m] - H[c]) / (ds * CC); let k = ds * (1 + o.kp * 60 * pd) * (o.mx && pd > o.mx ? 1 + 14 * (pd / o.mx - 1) : 1) + /* pendiente de la norma: pasar del tope sale carísimo */ (moja[m] ? o.kw : 0) + (orilla[m] ? 2.6 * ds : orilla2[m] ? 0.9 * ds : 0) + o.kj * junto[m] * ds + (cen[m] < o.nc ? o.kc * ds : 0); if (x === 0 || z === 0 || x === GC - 1 || z === GC - 1) k += 3 * ds; if (o.reusa && propia[m]) k *= 0.22;
          const ng = g[c] + k; if (ng < g[m]) { g[m] = ng; de[m] = c; hp.push(ng + (E >= 0 ? hyp(x - ei, z - ej) * (o.reusa ? 0.22 : 0.95) : 0), m); } }
      }
      return { g, ruta: (F) => { if (g[F] >= 1e9) return null; const r = []; for (let c = F; c >= 0; c = de[c]) { r.push(c); if (c === S) break; } return r.reverse(); } };
    };
    const xz = (c) => P2((c % GC + 0.5) * CC, (((c / GC) | 0) + 0.5) * CC), cel = (t) => t.j * GC + t.i;
    /* sale por el borde de la región más conveniente en el rumbo (ux, uz) */
    const alBorde = (S, ux, uz, o, evita) => {
      const b = busca(S, -1, o), s = xz(S); let mj = -1, mv = 1e9; for (let k = 6; k < GC - 6; k += 2) for (const c of [k, (GC - 1) * GC + k, k * GC, k * GC + GC - 1]) { if (b.g[c] >= 1e9 || moja[c]) continue; const q = xz(c), l = hyp(q.x - s.x, q.z - s.z) || 1, cs = ((q.x - s.x) * ux + (q.z - s.z) * uz) / l; if (cs < 0.25 || l < 1500 || (evita && evita.some((e) => hyp(e.x - q.x, e.z - q.z) < 1300))) continue; const v = b.g[c] * (1.9 - 0.9 * cs); if (v < mv) { mv = v; mj = c; } }
      if (mj < 0) return null; const r = b.ruta(mj); return r;
    };
    const alBordeXZ = (p) => { for (const e of [0, p.length - 1]) { const q = p[e], n = p[e ? e - 1 : 1], m = CC * 0.75; if (q.x < m) q.x = 0; else if (q.x > RS - m) q.x = RS; else if (q.z < m) q.z = 0; else if (q.z > RS - m) q.z = RS; else continue; if (q.x === 0 || q.x === RS) q.z = q.z * 0.5 + n.z * 0.5; else q.x = q.x * 0.5 + n.x * 0.5; q.borde = 1; } return p; };
    const orden = T.map((_, i) => i).sort((a, b) => T[b].s - T[a].s), D = (a, b) => hyp(T[a].x - T[b].x, T[a].z - T[b].z);
    /* recorrido de borde a borde pasando al lado (no por el centro) de los pueblos dados */
    const troncal = (tipo, L, ux, uz, off, o, lado, evita) => {
      L = L.slice().sort((a, b) => T[a].x * ux + T[a].z * uz - T[b].x * ux - T[b].z * uz); const W = []; const usa = [];
      const rodeo = (c, k, L) => { const q = xz(c), a = k ? (W.length ? xz(W[W.length - 1]) : T[L[k - 1]]) : null, b = k < L.length - 1 ? T[L[k + 1]] : null; return ((a ? hyp(q.x - a.x, q.z - a.z) : 0) + (b ? hyp(q.x - b.x, q.z - b.z) : 0) - (a && b ? hyp(a.x - b.x, a.z - b.z) : 0)) / CC * (a && b ? 0.8 : 0.35); }; /* que pasar por ahí no obligue a dar un rodeo */
      L.forEach((t, k) => { const A = T[L[Math.max(0, k - 1)]], B = T[L[Math.min(L.length - 1, k + 1)]]; let vx = B.x - A.x, vz = B.z - A.z; const l = hyp(vx, vz); if (l < 1) { vx = ux; vz = uz; } else { vx /= l; vz /= l; } let mj = null;
        for (const sd of [1, -1]) for (let a = -4; a <= 4; a++) for (let r = off - 1; r <= off + 2; r++) { const i = Math.round(T[t].i - vz * sd * r + vx * a), j = Math.round(T[t].j + vx * sd * r + vz * a); if (i < 3 || j < 3 || i > GC - 4 || j > GC - 4) continue; const c = j * GC + i; if (moja[c] || H[c] < WL) continue; let p = 0; for (const [dx, dz] of D8) p += Math.abs(H[c + dx + dz * GC] - H[c]); const v = p * 0.25 + Math.abs(a) * 0.4 + orilla[c] * 2 + junto[c] * 14 + Math.abs(r - off) * 0.3 + (lado && lado[t] === sd ? 8 : 0) + rodeo(c, k, L); if (!mj || v < mj.v) mj = { v, c, sd }; }
        if (mj) { W.push(mj.c); usa.push([t, mj.sd]); } });
      if (!W.length) return null; let r = [], fin = [0, 0];
      const a = alBorde(W[0], -ux, -uz, o, evita); if (a) { r = a.reverse(); fin[0] = 1; } else r = [W[0]];
      for (let k = 1; k < W.length; k++) { const q = busca(W[k - 1], W[k], o).ruta(W[k]); if (!q) break; r.push(...q.slice(1)); }
      const b = alBorde(r[r.length - 1], ux, uz, o, evita); if (b) { r.push(...b.slice(1)); fin[1] = 1; }
      /* ida y vuelta por el mismo sitio (el pueblo quedaba a trasmano): se corta por lo sano */
      for (let i = 0; i < r.length - 9; i++) { const a = xz(r[i]); for (let j = Math.min(r.length - 1, i + 60); j > i + 8; j--) { const b = xz(r[j]), d = hyp(a.x - b.x, a.z - b.z) / CC; if (d > 0.4 * (j - i)) continue; const n = Math.max(1, Math.round(d)), m = []; for (let k = 1; k < n; k++) m.push(((a.z + (b.z - a.z) * k / n) / CC | 0) * GC + ((a.x + (b.x - a.x) * k / n) / CC | 0)); if (m.some((c) => moja[c])) continue; r.splice(i + 1, j - i - 1, ...m); break; } }
      if (r.length < 12) return null; let p = r.map(xz); if (fin[0] || fin[1]) alBordeXZ(p); p = remuestrea(p, 60); const au = tipo === 'autopista'; alisa(p, au ? 170 : 130, au ? 230 : 190, agua); p = remuestrea(p, PASO); alisa(p, 25, 60, agua); pule(p, 0.12); const lados = {}; for (const [t, s] of usa) lados[t] = s; return { p, lados, fin };
    };
    const gr = orden.slice(0, Math.min(4, orden.length)); let ej = [gr[0], gr[1]]; for (const a of gr) for (const b of gr) if (D(a, b) > D(ej[0], ej[1])) ej = [a, b];
    let ux = T[ej[1]].x - T[ej[0]].x, uz = T[ej[1]].z - T[ej[0]].z; { const l = hyp(ux, uz) || 1; ux /= l; uz /= l; }
    const eje = (t) => T[t].x * ux + T[t].z * uz, trv = (t) => -T[t].x * uz + T[t].z * ux;
    /* autopista: a lo largo del eje de los pueblos grandes (los que quedan muy a trasmano se dejan a las carreteras) */
    const Lh = gr.filter((t) => { if (ej.includes(t)) return true; const f = (eje(t) - eje(ej[0])) / (eje(ej[1]) - eje(ej[0]) || 1); return f > 0.15 && f < 0.85 && Math.abs(trv(t) - (trv(ej[0]) + (trv(ej[1]) - trv(ej[0])) * f)) < 2000; });
    const hw = troncal('autopista', Lh, ux, uz, 9, { kp: 3, kw: 9, kj: 0, nc: 7, kc: 5, mx: 0.05 }); if (hw) marca(hw.p, 5);
    /* ferrocarril: atraviesa la región en el otro sentido, por el pueblo principal y los más alejados del eje */
    const pr = gr[0], ex = orden.filter((t) => t !== pr).sort((a, b) => Math.abs(trv(b) - trv(pr)) - Math.abs(trv(a) - trv(pr))), Lr = [pr]; { const m = ex.find((t) => trv(t) > trv(pr) + 1500), n = ex.find((t) => trv(t) < trv(pr) - 1500); if (m != null) Lr.push(m); if (n != null) Lr.push(n); if (Lr.length < 2) Lr.push(ex[0]); }
    const ev = hw ? [hw.p[0], hw.p[hw.p.length - 1]] : null, rl = troncal('rail', Lr, -uz, ux, 6, { kp: 5, kw: 11, kj: 2.6, nc: 4, kc: 3, mx: 0.03 }, hw && hw.lados, ev);
    if (hw && rl) { desenreda(rl.p, hw.p, 60, 1500); aparta(rl.p, hw.p, 52, agua); alisa(rl.p, 20, 60, agua); endereza(rl.p, hw.p, 110, 700, 120, agua, 0.8); for (const q of rl.p) q.f = 0; pule(rl.p, 0.14); } if (rl) marca(rl.p, 4);
    /* carreteras: árbol mínimo entre pueblos más dos enlaces; donde ya hay carretera se aprovecha y solo se traza el ramal */
    const car = [], enl = [], den = [0], ab = (a, b) => (a < b ? a + '-' + b : b + '-' + a);
    while (den.length < T.length) { let m = null; for (const a of den) for (let b = 0; b < T.length; b++) if (!den.includes(b)) { const d = D(a, b); if (!m || d < m.d) m = { a, b, d }; } enl.push(m); den.push(m.b); }
    { const x = []; for (let a = 0; a < T.length; a++) for (let b = a + 1; b < T.length; b++) if (!enl.some((e) => ab(e.a, e.b) === ab(a, b))) x.push({ a, b, d: D(a, b) }); x.sort((p, q) => p.d - q.d); enl.push(...x.slice(0, 2)); }
    enl.sort((p, q) => q.d - p.d); const ok = { kp: 1.7, kw: 7, kj: 2.2, nc: 0, kc: 0, reusa: 1, mx: 0.08 }, troncos = [hw, rl].filter(Boolean), uniones = [];
    const toca = (q, R0) => { let m = null; for (const c of car) { const f = pie(c, q.x, q.z); if (f && f.d < R0 && (!m || f.d < m.f.d)) m = { c, f }; } return m; };
    /* engancha la punta e del ramal a la carretera que ya existe: vértice compartido y llegada de frente */
    const engancha = (p, e) => {
      const q = e ? p[p.length - 1] : p[0], m = toca(q, 95); if (!m) return; const c = m.c, S = arco(c); let s = S[m.f.i] + m.f.t * (S[m.f.i + 1] - S[m.f.i]); const L = S[S.length - 1]; if (s < 70) s = c[0].une ? 170 : 0; else if (s > L - 70) s = L; for (const u of uniones) if (hyp(u.x - m.f.x, u.z - m.f.z) < 110) { const k = c.indexOf(u.v); if (k >= 0) { s = S[k]; break; } }
      const k = vertice(c, s), v = c[k]; v.f = 1; uniones.push({ x: v.x, z: v.z, v }); if (e) p.reverse(); p[0] = v; while (p.length > 3 && hyp(p[1].x - v.x, p[1].z - v.z) < 70) p.splice(1, 1);
      if (k > 0 && k < c.length - 1) { const [tx, tz] = dir(c, k), r = p[Math.min(p.length - 1, 3)], sd = Math.sign((r.x - v.x) * -tz + (r.z - v.z) * tx) || 1, al = ((r.x - v.x) * tx + (r.z - v.z) * tz) / (hyp(r.x - v.x, r.z - v.z) || 1), g = Math.max(-0.42, Math.min(0.42, al * 0.6)), n = Math.sqrt(1 - g * g); p.splice(1, 0, P2(v.x + (-tz * sd * n + tx * g) * 52, v.z + (tx * sd * n + tz * g) * 52, 1)); p[1].aux = 1; }
      if (e) p.reverse();
    };
    const traza = (r) => { /* r: celdas; se queda con los tramos que no van por carretera ya hecha */
      let k = 0; while (k < r.length) { while (k < r.length && propia[r[k]]) k++; if (k >= r.length) break; let q = k; while (q < r.length && !propia[r[q]]) q++;
        const a = Math.max(0, k - 1), b = Math.min(r.length - 1, q), t = r.slice(a, b + 1); k = q; if (t.length < 4) continue; let p = t.map(xz); if (car.length) { if (a > 0 || propia[t[0]]) engancha(p, 0); if (b < r.length - 1 || propia[t[t.length - 1]]) engancha(p, 1); } for (const o of troncos) for (const q of p) if (q.aux) { const f = pie(o.p, q.x, q.z); if (f && f.d < 60) q.f = 0; } if (largo(p) < 160) continue;
        alBordeXZ(p); p = remuestrea(p, 60); alisa(p, 45, 120, agua); for (const o of troncos) { desenreda(p, o.p, 46, 900); aparta(p, o.p, 44, agua); } alisa(p, 12, 50, agua); p = remuestrea(p, PASO); alisa(p, 14, 40, agua);
        for (const o of troncos) { desenreda(p, o.p, 46, 500); endereza(p, o.p, 55, 330, 60, agua); } remata(p); car.push(p); pisa(p); }
    };
    const remata = (p) => { for (const q of p) if (q.aux) q.f = 0; pule(p, 0.42); };
    /* la autopista que termina en el mapa (el mar no la deja seguir) continúa como carretera hasta el pueblo más cercano */
    if (hw) for (const e of [0, 1]) if (!hw.fin[e]) for (let v = 0; v < 6; v++) { /* si no hay sitio para la curva, la autopista termina un poco antes y se prueba de nuevo */
      const n = hw.p.length, q = hw.p[e ? n - 1 : 0], [tx, tz] = dir(hw.p, e ? n - 1 : 0), g = e ? 1 : -1, c = ((q.z / CC) | 0) * GC + ((q.x / CC) | 0), t = orden.slice().sort((a, b) => hyp(T[a].x - q.x, T[a].z - q.z) - hyp(T[b].x - q.x, T[b].z - q.z))[0], r = busca(c, cel(T[t]), ok).ruta(cel(T[t])); let p = null;
      if (r && r.length > 5) { p = remuestrea(arranca(P2(q.x, q.z, 1), tx * g, tz * g, r.map(xz).slice(1)), PASO); alisa(p, 60, 110, agua); p[0].une = 1; if (rl) { desenreda(p, rl.p, 46, 900); endereza(p, rl.p, 55, 330, 60, agua); } remata(p); }
      if (p && (v === 5 || !p.some((_, i) => i && i < p.length - 1 && giro(p, i) > 0.6))) { car.push(p); pisa(p); break; } if (n < 60) break; if (e) hw.p.splice(n - 7, 7); else hw.p.splice(0, 7);
    }
    for (const e of enl) { const r = busca(cel(T[e.a]), cel(T[e.b]), ok).ruta(cel(T[e.b])); if (r) traza(r); }
    /* una o dos carreteras siguen hacia la región vecina */
    { const L = orden.slice().reverse(); let n = 0; const ya = troncos.flatMap((t) => [t.p[0], t.p[t.p.length - 1]]); for (const t of L) { if (n >= 2) break; const dx = T[t].x - RS / 2, dz = T[t].z - RS / 2, l = hyp(dx, dz) || 1; if (l < RS * 0.2) continue; const r = alBorde(cel(T[t]), dx / l, dz / l, ok, ya); if (r && r.length < 60) { traza(r); ya.push(xz(r[r.length - 1])); n++; } } }
    /* cada pueblo grande que ve pasar la autopista sin tocarla recibe una carretera que la cruza de frente (ahí van las rampas) */
    if (hw) for (const t of gr) {
      const q = T[t], S = arco(hw.p), Lh = S[S.length - 1]; if (car.some((p) => cruces(p, hw.p).some((c) => hyp(c.x - q.x, c.z - q.z) < 2300 && c.r > 300 && c.r < Lh - 300))) continue; const Cn = [], XR = rl ? cruces(hw.p, rl.p) : [];
      for (let s = 420; s < Lh - 420; s += 60) { const c = enS(hw.p, s), d = hyp(c.x - q.x, c.z - q.z); if (d > 2000 || XR.some((x) => Math.abs(x.s - s) < 460)) continue; const a = enS(hw.p, s - 260), b = enS(hw.p, s + 260), re = a.tx * b.tx + a.tz * b.tz; if (re < 0.93) continue; const sd = Math.sign((q.x - c.x) * -c.tz + (q.z - c.z) * c.tx) || 1; let ok2 = true; for (const u of [-260, -130, 0, 130, 260]) for (const w of [-200, -100, 0, 100, 200]) { const x = c.x + c.tx * u - c.tz * w, z = c.z + c.tz * u + c.tx * w; if (Math.abs(u) + Math.abs(w) < 420 && (agua(x, z) || x < 60 || z < 60 || x > RS - 60 || z > RS - 60)) ok2 = false; } if (!ok2) continue; if (rl) { const f = pie(rl.p, c.x, c.z); if (f && f.d < 260) continue; } Cn.push({ v: d + (1 - re) * 4000, c, sd, s }); }
      Cn.sort((a, b) => a.v - b.v); const pr2 = []; for (const q2 of Cn) if (pr2.length < 7 && pr2.every((o) => Math.abs(o.s - q2.s) > 200)) pr2.push(q2);
      for (const { c, sd } of pr2) { const en = (w) => P2(c.x - c.tz * sd * w, c.z + c.tx * sd * w, 1), n = en(230), cc = ((n.z / CC) | 0) * GC + ((n.x / CC) | 0), r = busca(cc, cel(q), ok).ruta(cel(q)); if (!r) continue; let k = r.findIndex((m) => propia[m]); if (k < 0) k = r.length - 1; if (k < 1) continue; /* la salida ya cae sobre una carretera: no hay ruta que trazar */ const nx = -c.tz * sd, nz = c.tx * sd; let p = [en(-200), en(-110), en(0), en(110), ...arranca(n, nx, nz, r.slice(1, k + 1).map(xz))]; engancha(p, 1); p = remuestrea(p, PASO); alisa(p, 50, 120, agua); if (rl) { desenreda(p, rl.p, 46, 500); endereza(p, rl.p, 55, 330, 60, agua); } remata(p); if (cruces(p, hw.p).length !== 1 || p.some((_, i) => i && i < p.length - 1 && giro(p, i) > 0.7)) continue; car.push(p); pisa(p); break; }
    }
    return acabar(hw && hw.p, rl ? [rl.p] : [], car, agua, T, orden);
  }

  /* ---------- niveles, rampas y salida ---------- */
  function acabar(hw, rails, car, agua, T, orden) {
    const out = [], ALTO = 7, RAMPA = 66, une = (L) => { L.sort((a, b) => a[0] - b[0]); const o = []; for (const r of L) { const u = o[o.length - 1]; if (u && r[0] < u[1] + 70) u[1] = Math.max(u[1], r[1]); else o.push(r.slice()); } return o; };
    const medio = (c, hwo, hwm) => RAMPA + (hwo + hwm * Math.abs(c.cos)) / Math.max(0.4, Math.abs(c.sin)) + 8;
    const sale = (p, tipo, rangos) => { /* parte la polilínea en tramos a nivel y elevados */
      const L = largo(p), M = une(rangos.map((r) => [Math.max(0, r[0]), Math.min(L, r[1])]).filter((r) => r[1] - r[0] > 40)); for (const r of M) { if (r[0] < 60) r[0] = 0; if (r[1] > L - 60) r[1] = L; } const I = M.map((r) => [p[vertice(p, r[0])], null, r]); for (const q of I) q[1] = p[vertice(p, q[2][1])];
      let k = 0; const mete = (a, b, nv) => { if (b > a) out.push({ tipo, d: 1, pts: p.slice(a, b + 1).map((q) => [q.x, q.z]), ...(nv ? { nivel: 1, alt: ALTO } : {}), ...(p[a].une ? { une: 1 } : {}) }); }; for (const q of I) { const a = p.indexOf(q[0]), b = p.indexOf(q[1]); mete(k, a, 0); mete(a, b, 1); k = b; } mete(k, p.length - 1, 0); };
    const alta = []; if (hw) for (const r of rails) for (const c of cruces(hw, r)) alta.push([c.s - medio(c, HW.rail, HW.autopista), c.s + medio(c, HW.rail, HW.autopista)]);
    let AH = une(alta); const rampas = [], subeC = car.map(() => []), usados = [];
    if (hw) {
      const Lh = largo(hw), X = []; car.forEach((p, k) => { const L = largo(p), S = arco(p); for (const c of cruces(p, hw)) { const m = medio(c, HW.autopista, HW.carretera), nudo = p.some((q, i) => q.f && i > 0 && i < p.length - 1 && Math.abs(S[i] - c.s) < m + 20 && uneOtra(q, p, car)) || c.s < m + 25 || c.s > L - m - 25; X.push({ c, k, m, nudo }); } });
      for (const x of X) if (x.nudo || AH.some((r) => x.c.r > r[0] - 60 && x.c.r < r[1] + 60)) { const m = medio(x.c, HW.carretera, HW.autopista); AH.push([x.c.r - m, x.c.r + m]); x.baja = 1; } AH = une(AH);
      for (const x of X) if (!x.baja) { if (AH.some((r) => x.c.r > r[0] - 40 && x.c.r < r[1] + 40)) { const m = medio(x.c, HW.carretera, HW.autopista); AH = une(AH.concat([[x.c.r - m, x.c.r + m]])); x.baja = 1; } }
      for (const x of X) if (!x.baja) { let a = x.c.s - x.m, b = x.c.s + x.m; for (const r of rails) for (const q of cruces(car[x.k], r)) if (q.s > a - 45 && q.s < b + 45) { a = Math.min(a, q.s - 85); b = Math.max(b, q.s + 85); x.mas = 1; } subeC[x.k].push([a, b]); x.a = a; x.b = b; }
      /* rampas: una salida por pueblo grande, donde la autopista va recta y a ras de suelo */
      const libre = X.filter((x) => !x.baja && !x.mas && x.c.r > 300 && x.c.r < Lh - 300 && !AH.some((r) => r[1] > x.c.r - 330 && r[0] < x.c.r + 330));
      for (const t of orden) {
        if (rampas.length >= 16) break; const L = libre.filter((x) => !x.ya && hyp(x.c.x - T[t].x, x.c.z - T[t].z) < 2600 && !usados.some((r) => Math.abs(r - x.c.r) < 900)).sort((p, q) => hyp(p.c.x - T[t].x, p.c.z - T[t].z) - hyp(q.c.x - T[t].x, q.c.z - T[t].z));
        for (const x of L) { const R = diamante(hw, car[x.k], x, agua, [...rails, ...car.filter((_, i) => i !== x.k)]); if (!R) continue; x.ya = 1; usados.push(x.c.r); rampas.push(...R); break; }
      }
    }
    if (hw) sale(hw, 'autopista', AH); for (const r of rails) sale(r, 'rail', []); car.forEach((p, k) => sale(p, 'carretera', subeC[k])); for (const r of rampas) out.push({ tipo: 'rampa', d: 1, pts: r.map((q) => [q.x, q.z]) });
    return out;
  }
  const uneOtra = (q, p, car) => car.some((o) => o !== p && o.includes(q));
  function diamante(hw, p, x, agua, otras) {
    const DD = 235 * V3.mano, c0 = enS(hw, x.c.r), a0 = enS(hw, x.c.r - DD), b0 = enS(hw, x.c.r + DD); if (a0.tx * b0.tx + a0.tz * b0.tz < 0.9) return null; /* autopista en curva: no caben */
    const VA = p[vertice(p, x.a)], VB = p[vertice(p, x.b)]; let TP = VA, TM = VB; if ((VA.x - c0.x) * -c0.tz + (VA.z - c0.z) * c0.tx < 0) [TP, TM] = [VB, VA];
    const A = hw[vertice(hw, x.c.r - DD)], B = hw[vertice(hw, x.c.r + DD)], c = Math.cos(0.384), s = Math.sin(0.384), v = (q, t, a0, b) => { const a = a0 * V3.mano; return P2(q.x + t.tx * a - t.tz * b, q.z + t.tz * a + t.tx * b); }, bz = (p0, c1, c2, p3) => { const o = [p0], n = 7; for (let k = 1; k < n; k++) { const t = k / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t; o.push(P2(a * p0.x + b * c1.x + d * c2.x + e * p3.x, a * p0.z + b * c1.z + d * c2.z + e * p3.z)); } o.push(p3); return o; };
    const R = [bz(A, v(A, a0, 80 * c, 80 * s), v(TP, c0, -95, 0), TP), bz(TP, v(TP, c0, 95, 0), v(B, b0, -90 * c, 90 * s), B), bz(B, v(B, b0, -80 * c, -80 * s), v(TM, c0, 95, 0), TM), bz(TM, v(TM, c0, -95, 0), v(A, a0, 90 * c, -90 * s), A)];
    for (const r of R) { if (r.some((q) => agua(q.x, q.z))) return null; if (otras.some((o) => cruces(r, o).length)) return null; if (cruces(r.slice(0, -1), p).some((k) => k.s > 8) || cruces(r.slice(1, -1), hw).length) return null; }
    return R;
  }
  /* red simple de respaldo (rectas que cruzan la región): mismas reglas de cruce */
  function deLineas(arts, sample) {
    const de = (t) => arts.filter((a) => a.tipo === t).map((a) => pule(remuestrea(sample(a).map((q) => P2(q[0], q[1])), PASO), 0.14)), hw = de('autopista').slice(0, 1)[0], rails = de('rail').slice(0, 1), car = de('carretera'); if (hw && rails[0]) endereza(rails[0], hw, 110, 700, 120, null, 0.8);
    for (const p of car) for (const o of [hw, rails[0]]) if (o) { desenreda(p, o, 46, 500); endereza(p, o, 55, 330, 60, null); } return acabar(hw, rails, car, () => false, [], []);
  }
  V3.Trazado = { vias, deLineas, cruces: (A, B) => cruces(A.map((q) => P2(q[0], q[1])), B.map((q) => P2(q[0], q[1]))) };
})();
