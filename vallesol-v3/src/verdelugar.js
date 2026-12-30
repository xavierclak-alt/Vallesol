/* Vallesol v3 — el verde de cada lugar: qué árboles crecen en el monte, en los jardines y en los parques, y cómo se traza una plaza o un parque.
   Especies (arboles.js): 0 sombra · 1 abeto · 2 palma · 3 otoño · 4 ceiba · 5 arbusto · 6 pino · 10 ciprés · 11 acacia · 12 cerezo · 13 jacarandá · 14 bambú · 15 olivo */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, C = (h) => new T.Color(h);
  /* monte, jardin: [especie, peso]… · ladera: pendiente fuerte · orilla: junto al agua · ralo: cuántos árboles quedan en el monte (1 = todos) */
  const F = {
    norte: { monte: [0, 52, 3, 10, 1, 14, 6, 8, 5, 16], jardin: [0, 58, 3, 14, 1, 8, 5, 20], ladera: [6, 1], orilla: 0 },
    mexico: { monte: [0, 44, 6, 16, 13, 4, 5, 28, 10, 3], jardin: [0, 36, 13, 18, 10, 8, 2, 8, 5, 30], ladera: [6, 0], orilla: 2, ralo: 0.8 },
    caribe: { monte: [0, 46, 4, 18, 2, 14, 5, 22], jardin: [0, 38, 2, 24, 4, 10, 5, 28], ladera: [6, 0], orilla: 2 },
    andes: { monte: [0, 46, 6, 24, 5, 30], jardin: [0, 48, 6, 10, 2, 6, 5, 36], ladera: [6, 5], orilla: 0 },
    plata: { monte: [0, 62, 3, 6, 5, 32], jardin: [0, 46, 13, 18, 3, 6, 5, 30], ladera: [0, 5], orilla: 0, ralo: 0.7 },
    europa: { monte: [0, 64, 3, 10, 1, 10, 5, 16], jardin: [0, 58, 3, 8, 12, 5, 1, 5, 5, 24], ladera: [1, 0], orilla: 0 },
    mediterraneo: { monte: [6, 26, 15, 26, 10, 10, 5, 28, 0, 10], jardin: [15, 20, 10, 16, 2, 14, 0, 20, 5, 30], ladera: [6, 5], orilla: 6, ralo: 0.75 },
    marruecos: { monte: [15, 30, 11, 16, 5, 34, 2, 8, 0, 12], jardin: [2, 26, 15, 26, 10, 10, 0, 10, 5, 28], ladera: [5, 6], orilla: 2, ralo: 0.5 },
    ghana: { monte: [0, 42, 4, 22, 11, 8, 2, 8, 5, 20], jardin: [0, 38, 2, 20, 4, 14, 5, 28], ladera: [0, 5], orilla: 2 },
    levante: { monte: [15, 28, 6, 20, 10, 14, 5, 30, 0, 8], jardin: [15, 26, 10, 20, 6, 10, 0, 14, 5, 30], ladera: [6, 5], orilla: 6, ralo: 0.55 },
    golfo: { monte: [11, 34, 2, 16, 5, 50], jardin: [2, 50, 11, 18, 5, 32], ladera: [5, 11], orilla: 2, ralo: 0.22 },
    india: { monte: [0, 46, 4, 18, 14, 8, 2, 10, 5, 18], jardin: [0, 42, 2, 16, 4, 12, 5, 30], ladera: [0, 14], orilla: 2 },
    china: { monte: [0, 48, 14, 14, 6, 14, 3, 6, 5, 18], jardin: [0, 48, 14, 10, 12, 8, 3, 6, 5, 28], ladera: [6, 14], orilla: 0 },
    japon: { monte: [1, 34, 0, 32, 3, 8, 14, 10, 12, 3, 5, 13], jardin: [0, 24, 12, 14, 6, 14, 3, 8, 5, 40], ladera: [1, 0], orilla: 6 },
    singapur: { monte: [0, 46, 4, 26, 2, 10, 14, 4, 5, 14], jardin: [0, 38, 2, 22, 4, 16, 5, 24], ladera: [0, 4], orilla: 2 },
  };
  const flora = () => F[V3.estiloKey] || F.norte;
  const elige = (L, q) => { let t = 0; for (let i = 1; i < L.length; i += 2) t += L[i]; q *= t; for (let i = 0; i < L.length; i += 2) if ((q -= L[i + 1]) < 0) return L[i]; return L[0]; };
  V3.Flora = {
    de: flora, ralo: () => flora().ralo || 1,
    jardin: (q) => elige(flora().jardin, q),
    monte: (q, q2, pend, agua) => { const f = flora(); return pend > 0.3 ? f.ladera[q < 0.65 ? 0 : 1] : agua && q < 0.55 ? f.orilla : elige(f.monte, q2); },
    /* árboles altos de un parque, sin arbustos */
    copa: (q) => { const L = flora().jardin, o = []; for (let i = 0; i < L.length; i += 2) if (L[i] !== 5) o.push(L[i], L[i + 1]); return elige(o, q); },
  };

  /* ---------- plazas, parques y jardines ----------
     traza: diagonal (cruz y diagonales hacia un centro) · anillo (paseo curvo alrededor de un prado) · cuarteles (cuadros con setos) · canales (cuatro cuadros con agua) · barrio (explanada de juegos y paseo)
     cen: lo que hay en medio · pav, sen, bor: pavimento de la plaza, senderos y bordes · hil: especie de las hileras · lago: estanque del parque */
  const P = {
    norte: { traza: 'anillo', cen: 'pabellon', pav: V3.PAL.c_b9a596, sen: V3.PAL.c_c4c0b6, bor: V3.PAL.c_8d8a82, hil: 0, lago: 1, juegos: 1, techo: V3.PAL.c_5a6258 },
    mexico: { traza: 'diagonal', cen: 'quiosco', pav: V3.PAL.c_c29a88, sen: V3.PAL.c_c8a898, bor: V3.PAL.c_a07a6c, hil: 0, extra: 13, techo: V3.PAL.c_3f5a50, banca: V3.PAL.c_2f4a40 },
    caribe: { traza: 'diagonal', cen: 'quiosco', pav: V3.PAL.c_d8cbb0, sen: V3.PAL.c_d0c6b2, bor: V3.PAL.c_b8ae9a, hil: 2, extra: 4, techo: V3.PAL.c_a8584a, banca: V3.PAL.c_e8e6de },
    andes: { traza: 'diagonal', cen: 'monumento', pav: V3.PAL.c_b4765c, sen: V3.PAL.c_bc8268, bor: V3.PAL.c_c8c2b6, hil: 0, extra: 6, juegos: 1, banca: V3.PAL.c_9a968e },
    plata: { traza: 'diagonal', cen: 'monumento', pav: V3.PAL.c_c4bca8, sen: V3.PAL.c_b8745a, bor: V3.PAL.c_d0c8b8, hil: 0, extra: 13, juegos: 1, banca: V3.PAL.c_3a5a48 },
    europa: { traza: 'cuarteles', cen: 'fuente', pav: V3.PAL.c_a8a49a, sen: V3.PAL.c_d2c6ae, bor: V3.PAL.c_b8b4aa, hil: 0, extra: 12, flor: [V3.PAL.c_c8586a, V3.PAL.c_e8d48a, V3.PAL.c_f0ece2], banca: V3.PAL.c_3f5a48 },
    mediterraneo: { traza: 'cuarteles', cen: 'fuente', pav: V3.PAL.c_d6c09a, sen: V3.PAL.c_d8b67c, bor: V3.PAL.c_e0d6c4, hil: 10, extra: 2, flor: [V3.PAL.c_c8486a, V3.PAL.c_e08a3a], banca: V3.PAL.c_6a4a36 },
    marruecos: { traza: 'canales', cen: 'alberca', pav: V3.PAL.c_c88e70, sen: V3.PAL.c_d2a084, bor: V3.PAL.c_e8dcc8, hil: 2, extra: 15, flor: [V3.PAL.c_c84a5a, V3.PAL.c_e0a83a], azul: V3.PAL.c_2f7a8a, banca: V3.PAL.c_d8c8b0 },
    ghana: { traza: 'anillo', cen: 'ramada', pav: V3.PAL.c_c4b094, sen: V3.PAL.c_c49a78, bor: V3.PAL.c_e4ddd0, hil: 0, extra: 4, juegos: 1, techo: V3.PAL.c_8a5a44 },
    levante: { traza: 'cuarteles', cen: 'fuente', pav: V3.PAL.c_dcd0b8, sen: V3.PAL.c_d8ccb4, bor: V3.PAL.c_e6dcc8, hil: 10, extra: 15, flor: [V3.PAL.c_b8485a, V3.PAL.c_e8e0d0], muro: 1, banca: V3.PAL.c_cabca2 },
    golfo: { traza: 'anillo', cen: 'velas', pav: V3.PAL.c_d8c8a8, sen: V3.PAL.c_d0c0a2, bor: V3.PAL.c_e8e0d0, hil: 2, extra: 11, juegos: 1, techo: V3.PAL.c_f0e8d8 },
    india: { traza: 'anillo', cen: 'ramada', pav: V3.PAL.c_b89a84, sen: V3.PAL.c_b47860, bor: V3.PAL.c_d8cfc0, hil: 0, extra: 4, flor: [V3.PAL.c_e0902a, V3.PAL.c_c8485a], techo: V3.PAL.c_a86a4c },
    china: { traza: 'anillo', cen: 'pabellon', pav: V3.PAL.c_a8a8a4, sen: V3.PAL.c_b4b0a8, bor: V3.PAL.c_8a8a86, hil: 0, extra: 14, lago: 2, techo: V3.PAL.c_4a5054, juegos: 1 },
    japon: { traza: 'barrio', cen: 'juegos', pav: V3.PAL.c_bcb8ae, sen: V3.PAL.c_c8b898, bor: V3.PAL.c_9a9a94, hil: 12, extra: 6, lago: 2, techo: V3.PAL.c_565a5c },
    singapur: { traza: 'anillo', cen: 'pabellon', pav: V3.PAL.c_b8b4a8, sen: V3.PAL.c_a8785e, bor: V3.PAL.c_d0ccc0, hil: 4, extra: 2, lago: 1, juegos: 1, techo: V3.PAL.c_8a5a44 },
  };
  V3.PARQUE_LUGAR = P;

  V3.parqueLugar = (E, def, o) => {
    const q = P[V3.estiloKey] || P.norte, tp = def.p.tipo, { P: W, R, y0, hw, hd, w, d } = o, plaza = tp === 'plaza', gde = tp === 'jardin', sen = C(q.sen), pav = C(q.pav), bor = C(q.bor), ver = V3.tint('hojaClara', -0.1), setoC = V3.tint('hoja', -0.12), agua = C(V3.PAL.c_3f8ba6), met = C(V3.PAL.c_4a5056), ban = C(q.banca || V3.PAL.c_7a5a3a), flor = (q.flor || [V3.PAL.c_c8586a, V3.PAL.c_e8c85a, V3.PAL.c_a878b8]).map(C);
    const box = (a, b, c, e, h0, h1, k) => E.box(R(a, b, c, e), y0 + h0, y0 + h1, k), flat = (a, b, c, e, h, k) => E.flat(R(a, b, c, e), y0 + h, k), cil = (u, v, r, h, k, rt, h0) => { const p = W(u, v); E.cyl(p[0], y0 + (h0 || 0), p[1], r, h, k, rt); };
    const disco = (u, v, ru, rv, h, k, n) => { const L = []; n = n || 24; for (let i = 0; i < n; i++) { const a = i / n * 6.2832; L.push(W(u + Math.cos(a) * ru, v + Math.sin(a) * rv)); } E.flat(L, y0 + h, k); };
    const zonas = [], ocupa = (f) => zonas.push(f), libre = (u, v, m) => Math.abs(u) < hw - 1.6 && Math.abs(v) < hd - 1.6 && !zonas.some((f) => f(u, v, m));
    const arbol = (u, v, k, s, m) => { if (!libre(u, v, m == null ? 1 : m)) return false; const p = W(u, v); E.tree(p[0], p[1], s, k); ocupa((a, b, r) => Math.hypot(a - u, b - v) < 2.4 + r); return true; };
    const tramo = (a, b, an, k, h) => { const du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv) || 1, x = -dv / L * an / 2, y = du / L * an / 2; E.flat([W(a[0] - x, a[1] - y), W(b[0] - x, b[1] - y), W(b[0] + x, b[1] + y), W(a[0] + x, a[1] + y)], y0 + h, k); };
    const camino = (a, b, an) => { tramo(a, b, an, sen, 0.1); const du = b[0] - a[0], dv = b[1] - a[1], L2 = du * du + dv * dv || 1; ocupa((u, v, m) => { const t = Math.max(0, Math.min(1, ((u - a[0]) * du + (v - a[1]) * dv) / L2)); return Math.hypot(u - a[0] - du * t, v - a[1] - dv * t) < an / 2 + m; }); };
    const banca = (u, v, gir) => { const [a, b] = gir ? [0.28, 0.95] : [0.95, 0.28]; box(u - a, u + a, v - b, v + b, 0.36, 0.48, ban); box(u - a * 0.75, u + a * 0.75, v - b * 0.75, v + b * 0.75, 0, 0.36, met); };
    const farol = (u, v) => { cil(u, v, 0.08, 3.6, met); box(u - 0.2, u + 0.2, v - 0.2, v + 0.2, 3.6, 4, C(V3.PAL.c_f4e8c0)); };
    const tejado = (u, v, r, n, h, alto) => { const po = q.cen === 'quiosco' ? C(V3.PAL.c_e8e4d8) : C(V3.PAL.c_6a4e3a); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 6.2832; cil(u + Math.cos(a) * r * 0.86, v + Math.sin(a) * r * 0.86, 0.12, h, po, 0.12, 0.3); } cil(u, v, r * 1.12, alto, C(q.techo || V3.PAL.c_6a5a4a), 0.12, h + 0.3); cil(u, v, r * 1.14, 0.18, po, r * 1.14, h + 0.16); };
    const juegos = (u, v) => { const g = C(V3.estiloKey === 'japon' ? V3.PAL.c_d0bc94 : V3.PAL.c_b8745e), az = C(V3.PAL.c_3f7a9a), am = C(V3.PAL.c_d8a83a); disco(u, v, 5.6, 5.6, 0.12, g); for (const s of [-1.6, 1.6]) for (const t of [-0.8, 0.8]) cil(u - 2.2 + s, v + 2 + t * 0.6, 0.07, 2.4, az); box(u - 3.9, u - 0.5, v + 1.94, v + 2.06, 2.34, 2.46, az); for (const s of [-0.7, 0.7]) box(u - 2.2 + s - 0.25, u - 2.2 + s + 0.25, v + 1.85, v + 2.15, 0.5, 0.58, met);
      box(u + 1, u + 2.4, v + 1.2, v + 2.6, 1.5, 1.62, am); for (const a of [1.1, 2.3]) for (const b of [1.3, 2.5]) cil(u + a, v + b, 0.07, 2.4, az); for (let i = 0; i < 6; i++) box(u + 1.35, u + 2.05, v + 1.2 - (i + 1) * 0.42, v + 1.2 - i * 0.42, Math.max(0.1, 1.36 - i * 0.25), Math.max(0.2, 1.5 - i * 0.25), am); box(u - 2.6, u - 0.4, v - 2.4, v - 2.1, 0.45, 0.56, am); cil(u - 1.5, v - 2.25, 0.16, 0.45, met); ocupa((a, b, m) => Math.hypot(a - u, b - v) < 5.6 + m); };
    const centro = (u, v, r) => {
      disco(u, v, r + 2.6, r + 2.6, 0.12, pav); ocupa((a, b, m) => Math.hypot(a - u, b - v) < r + 2.6 + m);
      switch (q.cen) {
        case 'quiosco': cil(u, v, r * 0.9, 0.9, bor); cil(u, v, r * 0.9, 0.12, pav, r * 0.9, 0.9); { const po = C(V3.PAL.c_e8e4d8); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 6.2832; cil(u + Math.cos(a) * r * 0.8, v + Math.sin(a) * r * 0.8, 0.09, 3, po, 0.09, 1); } cil(u, v, r * 1.02, 0.2, po, r * 1.02, 3.9); cil(u, v, r, 1.1, C(q.techo), r * 0.35, 4.1); cil(u, v, r * 0.35, 0.9, C(q.techo), 0.06, 5.2); } for (let i = 0; i < 3; i++) box(u - 1, u + 1, v - r * 0.9 - 0.9 + i * 0.3, v - r * 0.8, 0, 0.3 + i * 0.3, bor); break;
        case 'pabellon': cil(u, v, r, 0.3, bor); tejado(u, v, r * 0.92, V3.estiloKey === 'china' ? 6 : 8, 2.9, V3.estiloKey === 'china' ? 2.4 : 1.7); for (const s of [-1, 1]) banca(u + s * r * 0.5, v, 1); break;
        case 'ramada': cil(u, v, r, 0.25, bor); { const m = r * 0.8, po = C(V3.PAL.c_7a5a42); for (const a of [-m, m]) for (const b of [-m * 0.7, m * 0.7]) cil(u + a, v + b, 0.13, 3, po, 0.13, 0.2); for (let i = 0; i < 5; i++) { const t = m * 0.2 * i; box(u - m - 0.6 + t, u + m + 0.6 - t, v - (m * 0.7 + 0.6) * (1 - i / 5), v + (m * 0.7 + 0.6) * (1 - i / 5), 3.1 + i * 0.3, 3.42 + i * 0.3, C(q.techo)); } } for (const s of [-1, 1]) banca(u, v + s * r * 0.35); break;
        case 'velas': for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, L = [0, 1, 2].map((k) => [u + Math.cos(a) * r * 0.65 + Math.cos(a + k * 2.094) * r * 0.75, v + Math.sin(a) * r * 0.65 + Math.sin(a + k * 2.094) * r * 0.75]); for (const p of L) cil(p[0], p[1], 0.09, 3.9 + i * 0.35, met); E.flat(L.map((p) => W(p[0], p[1])), y0 + 3.8 + i * 0.35, C(q.techo)); E.flat(L.slice().reverse().map((p) => W(p[0], p[1])), y0 + 3.78 + i * 0.35, C(q.techo)); } banca(u, v); banca(u + 2.4, v, 1); banca(u - 2.4, v, 1); break;
        case 'monumento': cil(u, v, r * 0.8, 0.3, bor); cil(u, v, r * 0.6, 0.3, bor, r * 0.6, 0.3); box(u - 0.9, u + 0.9, v - 0.9, v + 0.9, 0.6, 3.2, C(V3.PAL.c_d8d2c4)); box(u - 1.1, u + 1.1, v - 1.1, v + 1.1, 3.2, 3.45, C(V3.PAL.c_e4dfd2)); { const br = C(V3.PAL.c_4a5a50); cil(u, v, 0.34, 1.1, br, 0.42, 3.45); cil(u, v, 0.44, 0.75, br, 0.3, 4.55); cil(u, v, 0.2, 0.4, br, 0.16, 5.35); } break;
        case 'alberca': { const m = r * 0.9; box(u - m, u + m, v - m, v + m, 0, 0.35, bor); box(u - m + 0.35, u + m - 0.35, v - m + 0.35, v + m - 0.35, 0.35, 0.37, C(q.azul)); flat(u - m + 0.8, u + m - 0.8, v - m + 0.8, v + m - 0.8, 0.41, agua); cil(u, v, 0.22, 1, bor, 0.18, 0.35); cil(u, v, 0.3, 0.3, bor, 0.95, 1.3); cil(u, v, 0.85, 0.02, agua, 0.85, 1.58); break; }
        case 'juegos': juegos(u, v); break;
        default: cil(u, v, r * 0.9, 0.6, bor); cil(u, v, r * 0.8, 0.04, agua, r * 0.8, 0.6); cil(u, v, 0.35, 1.3, bor, 0.25, 0.6); cil(u, v, 0.4, 0.35, bor, 1.3, 1.9); cil(u, v, 1.18, 0.02, agua, 1.18, 2.23); }
    };
    const lago = (u, v, ru, rv) => { disco(u, v, ru + 0.7, rv + 0.7, 0.09, bor, 28); disco(u, v, ru, rv, 0.13, agua, 28); if (q.lago === 2) { const m = C(V3.estiloKey === 'china' ? V3.PAL.c_9a9488 : V3.PAL.c_7a5a42); let a = [u - ru - 0.8, v - 1.2]; for (let i = 1; i <= 4; i++) { const b = [u - ru - 0.8 + (2 * ru + 1.6) * i / 4, v + (i === 4 ? -1.2 : i % 2 ? 1.4 : -1.4)], du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv), x = -dv / L * 0.75, y = du / L * 0.75; E.box([W(a[0] - x, a[1] - y), W(b[0] - x, b[1] - y), W(b[0] + x, b[1] + y), W(a[0] + x, a[1] + y)], y0 + 0.45, y0 + 0.6, m); cil(b[0], b[1], 0.95, 0.14, m, 0.95, 0.46); a = b; } } ocupa((a, b, m) => ((a - u) / (ru + 0.7 + m)) ** 2 + ((b - v) / (rv + 0.7 + m)) ** 2 < 1); };
    const hilera = (a, b, sep, k, s) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / sep)); for (let i = 0; i <= n; i++) arbol(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, k, s, 0.4); };
    const parterre = (a, b, c, e, i) => { box(a, b, c, e, 0, 0.55, setoC); flat(a + 0.5, b - 0.5, c + 0.5, e - 0.5, 0.58, flor[i % flor.length]); ocupa((u, v, m) => u > a - m && u < b + m && v > c - m && v < e + m); };

    E.flat(R(-hw + 0.8, hw - 0.8, -hd + 0.8, hd - 0.8), y0 + 0.06, plaza ? pav : ver);
    const an = plaza ? 2.4 : gde ? 3.6 : 3, Rc = plaza ? 3 : gde ? 5.2 : 4, sep = 7.5;
    if (plaza) { /* plaza: pavimento, un centro y canteros con árboles */
      centro(0, 0, Rc); const m = Math.max(3.2, hd - 4.4), n = Math.max(1, Math.round((hw - 5) / 9)); for (const s of [-1, 1]) for (let i = 0; i <= n; i++) for (const t of [-1, 1]) { const u = t * (hw - 3.6 - i * 9), v = s * m; if (t * u < 4.5 || !libre(u, v, 1.6)) continue; box(u - 1.5, u + 1.5, v - 1.5, v + 1.5, 0, 0.42, bor); flat(u - 1.2, u + 1.2, v - 1.2, v + 1.2, 0.45, ver); arbol(u, v, i % 2 && q.extra ? q.extra : q.hil, 0.72, 0); ocupa((a, b, r) => Math.abs(a - u) < 1.5 + r && Math.abs(b - v) < 1.5 + r); }
      for (const s of [-1, 1]) { banca(s * (Rc + 3.6), 0, 1); if (hw > 20) { banca(s * (Rc + 9), 0, 1); farol(s * (Rc + 6.4), 2.5); } }
      return;
    }
    if (q.traza === 'diagonal') {
      camino([-hw + 0.8, 0], [hw - 0.8, 0], an); camino([0, -hd + 0.8], [0, hd - 0.8], an); for (const s of [-1, 1]) for (const t of [-1, 1]) camino([0, 0], [s * (hw - 1.4), t * (hd - 1.4)], an * 0.8); centro(0, 0, Rc * 1.2); if (gde) for (const s of [-1, 1]) { const u = s * hw * 0.62; if (q.juegos) juegos(u, hd * 0.3 * s + 9 * s); }
    } else if (q.traza === 'cuarteles' || q.traza === 'canales') {
      const nu = Math.max(2, Math.round(w / 34)), nv = Math.max(2, Math.round(d / 34)), U = (i) => -hw + 0.8 + (w - 1.6) * i / nu, Vv = (i) => -hd + 0.8 + (d - 1.6) * i / nv, ca = q.traza === 'canales';
      for (let i = 1; i < nu; i++) camino([U(i), -hd + 0.8], [U(i), hd - 0.8], an); for (let i = 1; i < nv; i++) camino([-hw + 0.8, Vv(i)], [hw - 0.8, Vv(i)], an); const cu = U(nu >> 1), cv = Vv(nv >> 1); 
      if (ca) { for (const [a, b, c, e] of [[-hw + 3, hw - 3, cv - 0.55, cv + 0.55], [cu - 0.55, cu + 0.55, -hd + 3, hd - 3]]) { flat(a, b, c, e, 0.12, C(q.azul)); flat(a + 0.15, b - 0.15, c + 0.2, e - 0.2, 0.14, agua); } }
      centro(cu, cv, Rc); let k = 0; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = U(i) + an / 2 + 1, b = U(i + 1) - an / 2 - 1, c = Vv(j) + an / 2 + 1, e = Vv(j + 1) - an / 2 - 1, mu = (a + b) / 2, mv = (c + e) / 2; if (q.muro) for (const t of [c - 0.5, e + 0.1]) box(a, b, t, t + 0.4, 0, 0.5, bor); if ((i + j) % 2 === 0) for (const s of [-1, 1]) if (libre(mu + s * (b - a) * 0.22, mv, 2.4)) parterre(mu + s * (b - a) * 0.22 - 2.2, mu + s * (b - a) * 0.22 + 2.2, mv - 3.2, mv + 3.2, k++); }
      for (let i = 0; i <= nu; i++) for (const s of [-1, 1]) hilera([U(i) + s * (an / 2 + 1.9), -hd + 3], [U(i) + s * (an / 2 + 1.9), hd - 3], sep, q.hil, 0.8);
    } else {
      /* paseo cerrado: óvalo con entradas por los cuatro lados */
      const ru = hw * 0.7, rv = hd * 0.66, N = 28, O = (i) => [Math.cos(i / N * 6.2832) * ru, Math.sin(i / N * 6.2832) * rv]; for (let i = 0; i < N; i++) camino(O(i), O(i + 1), an * 0.85); for (const [a, b] of [[[ru, 0], [hw - 0.8, 0]], [[-ru, 0], [-hw + 0.8, 0]], [[0, rv], [0, hd - 0.8]], [[0, -rv], [0, -hd + 0.8]]]) camino(a, b, an * 0.85);
      const cu = q.lago ? -ru * 0.42 : 0; camino([cu, -rv * Math.sqrt(1 - (cu / ru) ** 2)], [cu, rv * Math.sqrt(1 - (cu / ru) ** 2)], an * 0.7);
      if (q.traza === 'barrio') { disco(cu, 0, Math.min(ru * 0.42, 14), rv * 0.62, 0.115, sen, 28); ocupa((a, b, m) => ((a - cu) / (Math.min(ru * 0.42, 14) + m)) ** 2 + (b / (rv * 0.62 + m)) ** 2 < 1); juegos(cu, 0); } else centro(cu, 0, Rc);
      if (q.lago) lago(ru * 0.42, 0, ru * 0.33, rv * 0.5); if (q.juegos) { const v = gde ? rv * 0.52 : hd - 7.5, u = gde ? cu - ru * 0.3 : -hw + 7.5; juegos(u, v); }
      for (let i = 0; i < N; i += 2) { const p = O(i + 0.5), k = 1 + (an / 2 + 2.6) / Math.min(ru, rv); arbol(p[0] * k, p[1] * k, q.hil, 0.85, 0.3); }
    }
    if (q.traza === 'diagonal') { for (const s of [-1, 1]) { hilera([-hw + 4, s * (hd - 3.4)], [hw - 4, s * (hd - 3.4)], sep, q.hil, 0.9); hilera([s * (hw - 3.4), -hd + 6], [s * (hw - 3.4), hd - 6], sep, q.hil, 0.9); } }
    for (const s of [-1, 1]) for (const t of [0.42, 0.78]) { banca(s * hw * t, q.traza === 'anillo' || q.traza === 'barrio' ? hd * 0.9 * s : an / 2 + 0.7); farol(s * hw * (t - 0.12), q.traza === 'anillo' || q.traza === 'barrio' ? hd * 0.93 * s : -an / 2 - 0.6); }
    /* arboleda suelta en lo que queda de césped */
    const n = Math.round(w * d / (gde ? 260 : 190) * (V3.Flora.ralo() < 0.4 ? 0.6 : 1)); let k = 0; for (let i = 0; i < n * 4 && k < n; i++) { const u = (V3.azar2(i * 3.7 + o.x, o.z) * 2 - 1) * (hw - 3), v = (V3.azar2(o.x, i * 5.3 + o.z) * 2 - 1) * (hd - 3), z = V3.azar2(u * 7, v * 7); if (arbol(u, v, z < 0.3 && q.extra ? q.extra : V3.Flora.copa(z * 1.4 % 1), 0.85 + z * 0.35, 1.6)) k++; }
  };
})();
