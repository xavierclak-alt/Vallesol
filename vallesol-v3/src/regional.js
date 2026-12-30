/* Vallesol v3 — arquitectura regional de los servicios: escuelas, ayuntamientos, policía, salud, cultura y gobierno toman la forma,
   los techos, los materiales y la planta de la región de la ciudad. Cada región trae varias versiones; el jugador puede cambiarlas en la ficha.
   Un servicio guarda es = región elegida (sin es: la de la ciudad) y va = número de versión. */
(function () {
  const T = window.THREE, V3 = window.V3, S = V3.Servicios, C = (h) => new T.Color(h), PI = Math.PI;
  const NOMBRE = {}; /* lo llena tradiciones.js */
  const PLANTA = { u: 'en U', patio: 'con patio', barra: 'en bloque', pabellones: 'en pabellones', l: 'en L' };
  /* mov = relieve de V3.MOV · techo: teja, pizarra, zinc, plano · frente: qué hay delante de la fachada · torre: remate principal */
  const REG = {
    caribe: [
      { n: 'Madera con galería', mov: 'victorianoCaribe', fac: 'madera', tint: [V3.PAL.c_f7dc7a, V3.PAL.c_8fd6cc, V3.PAL.c_f6b8c4, V3.PAL.c_92c0ee], techo: 'zinc', teja: V3.PAL.c_a8453a, colu: V3.PAL.c_ffffff, frente: 'galeria', torre: 'linterna', plantas: ['u', 'pabellones', 'l'] },
      { n: 'Art déco tropical', mov: 'decoTropical', fac: 'cinta', tint: [V3.PAL.c_f8f2ea, V3.PAL.c_bfe6df, V3.PAL.c_f9cfd6], techo: 'plano', teja: V3.PAL.c_3aa6a0, colu: V3.PAL.c_ffffff, frente: 'volado', torre: 'reloj', plantas: ['barra', 'l'] },
      { n: 'Tropical de bloques calados', mov: null, fac: 'estuco', tint: [V3.PAL.c_f4ecd8, V3.PAL.c_cfe6d8, V3.PAL.c_f6e0b0], techo: 'zinc', teja: V3.PAL.c_7f8a8e, colu: V3.PAL.c_f4f0e6, frente: 'calado', torre: 'mural', plantas: ['pabellones', 'patio'] },
    ],
    europa: [
      { n: 'Ladrillo con gabletes', mov: 'gabletes', fac: 'ladrillo', tint: [V3.PAL.c_ffffff, V3.PAL.c_d8b2a0], techo: 'pizarra', teja: V3.PAL.c_464a52, colu: V3.PAL.c_f4efe2, frente: 'nada', torre: 'gablete', plantas: ['u', 'l'] },
      { n: 'Neoclásica de piedra', mov: 'neoclasico', fac: 'piedra', tint: [V3.PAL.c_ffffff, V3.PAL.c_f6eedf], techo: 'pizarra', teja: V3.PAL.c_5c5f66, colu: V3.PAL.c_faf6ec, frente: 'portico', torre: 'linterna', plantas: ['patio', 'barra'] },
      { n: 'Entramado de madera', mov: 'entramado', fac: 'entramado', tint: [V3.PAL.c_ffffff, V3.PAL.c_f6e8cc], techo: 'pizarra', teja: V3.PAL.c_8e4a3a, colu: V3.PAL.c_4a3426, frente: 'nada', torre: 'campanario', plantas: ['l', 'u'] },
      { n: 'Contemporánea', mov: 'contemporaneo', fac: 'panel', tint: [V3.PAL.c_ffffff, V3.PAL.c_e6d8c4], techo: 'plano', teja: V3.PAL.c_5c5f66, colu: V3.PAL.c_3a3f45, frente: 'volado', torre: 'nada', plantas: ['barra', 'pabellones'] },
    ],
    mediterraneo: [
      { n: 'Encalada con arcos', mov: 'mediterraneo', fac: 'estuco', tint: [V3.PAL.c_ffffff, V3.PAL.c_f8efdd], techo: 'teja', teja: V3.PAL.c_c07048, colu: V3.PAL.c_ffffff, frente: 'arcada', torre: 'campanario', plantas: ['patio', 'u'] },
      { n: 'Piedra dorada', mov: 'neoclasico', fac: 'arco', tint: [V3.PAL.c_f2d8b4, V3.PAL.c_ecc8a4], techo: 'teja', teja: V3.PAL.c_b0603c, colu: V3.PAL.c_f4e6cc, frente: 'arcada', torre: 'cupula', cupula: V3.PAL.c_4a86a8, plantas: ['patio', 'l'] },
      { n: 'Blanca moderna', mov: 'moderno', fac: 'cinta', tint: [V3.PAL.c_ffffff], techo: 'plano', teja: V3.PAL.c_c07048, colu: V3.PAL.c_ffffff, frente: 'volado', torre: 'nada', plantas: ['barra', 'pabellones'] },
    ],
    norte: [
      { n: 'Ladrillo georgiano', mov: null, fac: 'ladrillo', tint: [V3.PAL.c_ffffff, V3.PAL.c_e3cbbd], techo: 'pizarra', teja: V3.PAL.c_4f5a5c, colu: V3.PAL.c_faf8f2, frente: 'portico', torre: 'linterna', plantas: ['u', 'barra'] },
      { n: 'Art déco', mov: 'deco', fac: 'deco', tint: [V3.PAL.c_f3e6c8, V3.PAL.c_e6d9cc], techo: 'plano', teja: V3.PAL.c_4f5a5c, colu: V3.PAL.c_f4f0e6, frente: 'nada', torre: 'reloj', plantas: ['barra', 'u'] },
      { n: 'De medio siglo', mov: 'moderno', fac: 'cinta', tint: [V3.PAL.c_f4f1ea, V3.PAL.c_e9ddc8], techo: 'plano', teja: V3.PAL.c_4f5a5c, colu: V3.PAL.c_c8503a, frente: 'volado', torre: 'nada', plantas: ['l', 'pabellones'] },
      { n: 'Contemporánea', mov: 'contemporaneo', fac: 'panel', tint: [V3.PAL.c_f0ece4, V3.PAL.c_c9ccce], techo: 'plano', teja: V3.PAL.c_4f5a5c, colu: V3.PAL.c_3a3f45, frente: 'volado', torre: 'mural', plantas: ['barra', 'patio'] },
    ],
  };
  const TEJADO = { teja: 1, pizarra: 1, zinc: 1 }, SUST = { ladrillo: 1, piedra: 1, estuco: 1, concreto: 1, madera: 1 };
  const CON_PLANTA = (def) => def.m === 'ayuntamiento' || (def.c && def.c.tipo === 'escuela');
  const vale = (def) => !!def && !def.neg && !def.ind && !def.imp && !def.libre && !['uasd', 'plazaCultura', 'puerto', 'aeropuerto', 'aerodromo', 'embarcadero', 'estadio', 'torreV', 'monumento'].includes(def.id) && (['civico', 'ayuntamiento', 'correo', 'crematorio'].includes(def.m) || def.m === 'cultural');
  /* versiones que admite un servicio en una región */
  const lista = (def, r) => { const L = []; (REG[r] || REG.norte).forEach((v) => (CON_PLANTA(def) ? v.plantas : ['']).forEach((p) => L.push({ v, p, n: v.n + (p ? ', ' + PLANTA[p] : '') }))); return L; };
  const hash = (x, z) => { let h = Math.imul(Math.round(x * 2), 374761393) ^ Math.imul(Math.round(z * 2), 668265263); h = Math.imul(h ^ (h >>> 13), 1103515245); return (h ^ (h >>> 16)) >>> 0; };
  const azar = (def, x, z) => (x || z ? hash(x, z) % 60 : 0);
  function estilo(it) {
    if (!it || !vale(it.def)) return null; const r = REG[it.es] ? it.es : REG[V3.estiloKey] ? V3.estiloKey : 'norte', L = lista(it.def, r), va = Number.isFinite(it.va) ? it.va : azar(it.def, it.x, it.z), q = L[va % L.length];
    return { ...q.v, r, p: q.p, i: va % L.length, tinte: C(q.v.tint[Math.floor(va / L.length) % q.v.tint.length]), tejaC: C(q.v.teja), coluC: C(q.v.colu), nombre: q.n };
  }

  /* ---------- tejado de cuatro faldones: con cumbrera o como falda alrededor de una azotea (fondo). alza = esquinas levantadas, pot = curva del faldón ---------- */
  function tejado(E, rc, y, o) {
    const mb = E.mb('plain'), L = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]); let c = rc.slice(0, 4); if (L(c[0], c[1]) < L(c[1], c[2])) c = [c[1], c[2], c[3], c[0]];
    const W = L(c[0], c[1]), D = L(c[1], c[2]), t = [(c[1][0] - c[0][0]) / W, (c[1][1] - c[0][1]) / W], n = [(c[3][0] - c[0][0]) / D, (c[3][1] - c[0][1]) / D], P = (u, v, h) => [c[0][0] + t[0] * u + n[0] * v, y + h, c[0][1] + t[1] * u + n[1] * v];
    const vu = o.vuelo == null ? 1 : o.vuelo, lleno = !o.fondo || o.fondo >= D / 2 - 0.3, f = lleno ? D / 2 - 0.12 : o.fondo, h = o.alto || Math.max(1.6, (f + vu) * 0.55), al = o.alza || 0, pot = o.pot || 1, N = al ? Math.max(4, Math.min(8, Math.round(W / 5))) : 1, M = pot === 1 ? 1 : 3;
    const osc = o.col.clone().multiplyScalar(0.62), cl = o.col.clone().multiplyScalar(1.12), A = [[-vu, -vu], [W + vu, -vu], [W + vu, D + vu], [-vu, D + vu]], B = lleno ? [[f, D / 2 - 0.1], [W - f, D / 2 - 0.1], [W - f, D / 2 + 0.1], [f, D / 2 + 0.1]] : [[f, f], [W - f, f], [W - f, D - f], [f, D - f]];
    const dos = (a, b, d, e, k) => { const ny = (d[2] - a[2]) * (b[0] - a[0]) - (d[0] - a[0]) * (b[2] - a[2]); /* > 0: hacia abajo */ if (-ny < 0) { mb.quad(a, b, d, e, k, 1, 1); mb.quad(e, d, b, a, osc, 1, 1); } else { mb.quad(e, d, b, a, k, 1, 1); mb.quad(a, b, d, e, osc, 1, 1); } };
    for (let s = 0; s < 4; s++) { const a0 = A[s], a1 = A[(s + 1) % 4], b0 = B[s], b1 = B[(s + 1) % 4], q = (i, j) => { const k = i / N, m = j / M, e = Math.pow(Math.abs(2 * k - 1), 3), u = (a0[0] + (a1[0] - a0[0]) * k) * (1 - m) + (b0[0] + (b1[0] - b0[0]) * k) * m, v = (a0[1] + (a1[1] - a0[1]) * k) * (1 - m) + (b0[1] + (b1[1] - b0[1]) * k) * m; return P(u, v, h * Math.pow(m, pot) + al * e * (1 - m) * (1 - m)); };
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) dos(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), o.col);
      for (let i = 0; i < N; i++) { const a = q(i, 0), b = q(i + 1, 0), k = (p) => [p[0], p[1] - 0.22, p[2]]; mb.quad(a, b, k(b), k(a), osc, 1, 1); mb.quad(k(a), k(b), b, a, osc, 1, 1); } }
    if (lleno) { E.box([P(f - 0.3, D / 2 - 0.22, 0), P(W - f + 0.3, D / 2 - 0.22, 0), P(W - f + 0.3, D / 2 + 0.22, 0), P(f - 0.3, D / 2 + 0.22, 0)].map((p) => [p[0], p[2]]), y + h - 0.15, y + h + 0.3, al ? cl : osc); if (al) for (const u of [f - 0.3, W - f + 0.3]) E.box([P(u - 0.25, D / 2 - 0.3, 0), P(u + 0.25, D / 2 - 0.3, 0), P(u + 0.25, D / 2 + 0.3, 0), P(u - 0.25, D / 2 + 0.3, 0)].map((p) => [p[0], p[2]]), y + h, y + h + 0.95, cl); }
    return h;
  }
  const forma = (V, ancho) => (V.techo === 'teja' ? { vuelo: 0.8, alto: Math.max(1.5, ancho * 0.2) } : V.techo === 'zinc' ? { vuelo: 1, alto: Math.max(1.6, ancho * 0.24) } : { vuelo: 0.45, alto: Math.max(2.4, ancho * 0.42) });
  const lado = (rc) => Math.min(Math.hypot(rc[1][0] - rc[0][0], rc[1][1] - rc[0][1]), Math.hypot(rc[2][0] - rc[1][0], rc[2][1] - rc[1][1]));

  /* ---------- la piel: mientras se dibuja el servicio, sus muros, tejados, columnas y cúpulas usan los de la región ---------- */
  function vestir(E, V) {
    const o = { facade: E.facade, block: E.block, hip: E.hip, gable: E.gable, dome: E.dome, cyl: E.cyl };
    E.facade = (p, y0, y1, fac, tint, fh, ok) => o.facade(p, y0, y1, SUST[fac] || fac === V.fac ? V.fac : fac, SUST[fac] || fac === V.fac ? V.tinte : tint, fh, ok);
    E.block = (p, y0, y1, q) => { const s = (SUST[q.fac] || q.fac === V.fac) && q.roof !== false && p.length === 4, l = s ? lado(p) : 0, t = s && TEJADO[V.techo] && l > 7; o.block(p, y0, y1, t ? { ...q, parapeto: false } : q); if (t) tejado(E, p, y1, { ...forma(V, 6), col: V.tejaC, fondo: Math.min(3.2, l * 0.2), alto: V.techo === 'pizarra' ? 2.4 : 1.7 }); };
    E.hip = (p, y, rise, k, al) => (V.techo === 'plano' ? (E.flat(p, y, V3.tint('concreto', 0.05)), E.plainWalls(p, y, y + 0.8, V.tinte), 0.8) : tejado(E, p, y, { ...forma(V, lado(p)), col: V.tejaC }));
    E.gable = (p, y, rise, k, w) => o.gable(p, y, rise, TEJADO[V.techo] ? V.tejaC : k, V.tinte);
    E.dome = (x, y, z, r, k) => o.dome(x, y, z, r, V.cupula ? C(V.cupula) : V.techo === 'teja' ? V.tejaC : k);
    E.cyl = (x, y, z, r, h, k, rt) => o.cyl(x, y, z, r, h, r < 1 && r > 0.4 && h > 5 && k.r > 0.6 && k.g > 0.6 ? V.coluC : k, rt);
  }

  /* ---------- piezas: coordenadas del servicio (u a lo largo de la calle, v hacia adentro; el frente mira a -v) ---------- */
  function piezas(E, H, V) {
    const { P, R, y0 } = H, mb = E.mb('plain'), osc = C(V3.PAL.c_2a333b), bl = C(V3.PAL.c_f7f4ec), oro = C(V3.PAL.c_c8a24a), K = {};
    const cara = (a, b, c, d, k) => { mb.quad(a, b, c, d, k, 1, 1); mb.quad(d, c, b, a, k, 1, 1); }, X = (u, v, y) => { const p = P(u, v); return [p[0], y0 + y, p[1]]; };
    const caja = (a, b, c, d, y, y2, k) => E.box(R(a, b, c, d), y0 + y, y0 + y2, k), cil = (u, v, r, h, k, y, rt) => { const p = P(u, v); V3.addGeo(mb, new T.CylinderGeometry(rt == null ? r : rt, r, h, 8), new T.Matrix4().makeTranslation(p[0], y0 + (y || 0) + h / 2, p[1]), k); };
    const disco = (u, v, y, r, k) => { for (let i = 0; i < 12; i++) { const a = i / 6 * PI, b = (i + 1) / 6 * PI, p = X(u, v, y), q = X(u + Math.cos(a) * r, v, y + Math.sin(a) * r), s = X(u + Math.cos(b) * r, v, y + Math.sin(b) * r); mb.tri(p, q, s, k); mb.tri(p, s, q, k); } };
    /* muro calado de arcos entre (a, b) y (c, d): n vanos */
    K.arcos = (a, b, c, d, h, y) => {
      const l = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(l / 3.6)), w = l / n, r = w / 2 - 0.32, ar = Math.min(r, h * 0.45), y1 = y || 0, s = h - 0.45 - ar, Q = (u, yy) => X(a + (c - a) * u / l, b + (d - b) * u / l, y1 + yy), k = V.coluC;
      for (let i = 0; i <= n; i++) { const u = a + (c - a) * i / n, v = b + (d - b) * i / n; caja(u - 0.3, u + 0.3, v - 0.3, v + 0.3, y1, y1 + s, k); }
      for (let i = 0; i < n; i++) { const m = w * (i + 0.5), alt = (t) => s + ar * Math.sqrt(1 - t * t); cara(Q(m - w / 2, s), Q(m - r, s), Q(m - r, h), Q(m - w / 2, h), k); cara(Q(m + r, s), Q(m + w / 2, s), Q(m + w / 2, h), Q(m + r, h), k); for (let j = 0; j < 8; j++) { const p = j / 4 - 1, q = (j + 1) / 4 - 1; cara(Q(m + p * r, alt(p)), Q(m + q * r, alt(q)), Q(m + q * r, h), Q(m + p * r, h), k); } }
    };
    /* cobertizo pegado a un muro en v (o en u con lat): baja hacia fuera */
    K.cobertizo = (u0, u1, v, y, f, k, lat, sg) => { const a = lat ? [X(v, u0, y), X(v, u1, y), X(v + sg * f, u1, y - f * 0.32), X(v + sg * f, u0, y - f * 0.32)] : [X(u0, v, y), X(u1, v, y), X(u1, v - f * (sg || 1), y - f * 0.32), X(u0, v - f * (sg || 1), y - f * 0.32)]; cara(a[0], a[1], a[2], a[3], k); const g = (p) => [p[0], p[1] - 0.25, p[2]]; cara(a[3], a[2], g(a[2]), g(a[3]), k.clone().multiplyScalar(0.7)); };
    const losa = (u0, u1, v0, v1) => E.flat(R(u0, u1, Math.min(v0, v1), Math.max(v0, v1)), y0 + 0.13, V3.tint('concreto', 0.22));
    /* galería de arcos a lo largo de la fachada v, hacia -v (sg = 1) o +v (sg = -1) */
    K.arcada = (u0, u1, v, h, sg) => { const f = 2.5, g = sg || 1; losa(u0, u1, v - g * f, v); K.arcos(u0 + 0.3, v - g * (f - 0.3), u1 - 0.3, v - g * (f - 0.3), h); if (TEJADO[V.techo]) K.cobertizo(u0 - 0.2, u1 + 0.2, v, h + 0.8, f + 0.4, V.tejaC, 0, g); else caja(u0, u1, Math.min(v, v - g * f), Math.max(v, v - g * f), h, h + 0.35, V.coluC); };
    K.arcadaLat = (v0, v1, u, h, sg) => { const f = 2.5; losa(Math.min(u, u + sg * f), Math.max(u, u + sg * f), v0, v1); K.arcos(u + sg * (f - 0.3), v0 + 0.3, u + sg * (f - 0.3), v1 - 0.3, h); if (TEJADO[V.techo]) K.cobertizo(v0 - 0.2, v1 + 0.2, u, h + 0.8, f + 0.4, V.tejaC, 1, sg); else caja(Math.min(u, u + sg * f), Math.max(u, u + sg * f), v0, v1, h, h + 0.35, V.coluC); };
    K.frente = (u0, u1, v, h, pisos) => { /* h = altura del piso */
      if (u1 - u0 < 5) return; const f = 2.5, m = (u0 + u1) / 2, w = u1 - u0, n = Math.max(2, Math.round(w / 3.6)), k = V.coluC;
      switch (V.frente) {
        case 'arcada': K.arcada(u0, u1, v, h); break;
        case 'columnas': losa(u0, u1, v - f, v); for (let i = 0; i <= n; i++) { cil(u0 + 0.4 + (w - 0.8) * i / n, v - f + 0.4, 0.24, h - 0.35, k); cil(u0 + 0.4 + (w - 0.8) * i / n, v - f + 0.4, 0.38, 0.3, V3.tint('piedra', 0)); } caja(u0, u1, v - f + 0.2, v - f + 0.55, h - 0.7, h - 0.3, k); K.cobertizo(u0 - 0.8, u1 + 0.8, v, h + 0.75, f + 0.9, V.tejaC); break;
        case 'galeria': { const N = Math.min(2, pisos); losa(u0, u1, v - f, v); for (let p = 0; p < N; p++) { const y = p * h; if (p) caja(u0, u1, v - f, v, y - 0.2, y + 0.02, bl); for (let i = 0; i <= n; i++) { const u = u0 + 0.15 + (w - 0.3) * i / n; caja(u - 0.1, u + 0.1, v - f, v - f + 0.2, y, y + h - 0.2, bl); } if (p) { for (const e of [0.45, 0.95]) caja(u0, u1, v - f, v - f + 0.08, y + e, y + e + 0.09, bl); } else for (const [a, b] of [[u0, m - 1.6], [m + 1.6, u1]]) caja(a, b, v - f, v - f + 0.08, 0.85, 0.95, bl); caja(u0, u1, v - f, v - f + 0.06, y + h - 0.75, y + h - 0.3, bl); } K.cobertizo(u0 - 0.3, u1 + 0.3, v, N * h + 0.7, f + 0.5, V.tejaC); break; }
        case 'portico': { const a = Math.min(w / 2, 8), H = Math.min(2, pisos) * h; losa(m - a, m + a, v - 3, v); for (let i = 0; i < 6; i++) cil(m - a + 0.7 + (2 * a - 1.4) * i / 5, v - 2.4, 0.46, H, k, 0, 0.38); caja(m - a, m + a, v - 3, v + 0.1, H, H + 0.8, k); const p = [X(m - a - 0.3, v - 3.1, H + 0.8), X(m + a + 0.3, v - 3.1, H + 0.8), X(m, v - 3.1, H + 3)], q = [X(m - a - 0.3, v + 0.4, H + 0.8), X(m + a + 0.3, v + 0.4, H + 0.8), X(m, v + 0.4, H + 3)]; mb.tri(p[0], p[1], p[2], k); mb.tri(p[2], p[1], p[0], k); cara(p[0], p[2], q[2], q[0], V.tejaC); cara(p[2], p[1], q[1], q[2], V.tejaC); disco(m, v - 3.2, H + 1.6, 0.5, oro); break; }
        /* láminas verticales de sombra bajo una losa volada */
        case 'parasol': { const H = Math.min(3, pisos) * h, q = Math.min(46, Math.round(w / 1.3)), pal = (V.pal || [V.colu]).map(C); losa(u0, u1, v - 1.8, v); caja(u0 - 0.3, u1 + 0.3, v - 1.7, v, H - 0.05, H + 0.2, k); for (let i = 0; i <= q; i++) { const u = u0 + 0.1 + (w - 0.2) * i / q; if (Math.abs(u - m) < 2.6) continue; caja(u - 0.08, u + 0.08, v - 1.5, v - 0.7, 0.13, H - 0.05, pal[((i * 5) % 7) % pal.length]); } break; }
        /* pórtico de losa sobre pilares rectos, con toldos de tela entre ellos */
        case 'toldos': { const pal = (V.pal || [V.colu]).map(C); losa(u0, u1, v - f, v); caja(u0, u1, v - f, v, h - 0.2, h + 0.1, k); for (let i = 0; i <= n; i++) { const u = u0 + 0.2 + (w - 0.4) * i / n; caja(u - 0.17, u + 0.17, v - f, v - f + 0.34, 0.13, h - 0.2, k); if (i < n && i % 2 === 0) { const a = u + 0.2, b = u + (w - 0.4) / n - 0.2; cara(X(a, v - f, h - 0.2), X(b, v - f, h - 0.2), X(b, v - f - 1.1, h - 1.05), X(a, v - f - 1.1, h - 1.05), pal[(i / 2) % pal.length]); } } break; }
        case 'volado': { const a = Math.min(w / 2, 9); losa(m - a, m + a, v - 3, v); caja(m - a, m + a, v - 3, v, h - 0.25, h + 0.1, bl); for (const u of [m - a + 0.6, m - a / 3, m + a / 3, m + a - 0.6]) cil(u, v - 2.6, 0.13, h - 0.25, k); break; }
        case 'calado': { const pal = (V.pal || [V3.PAL.c_c8503a, V3.PAL.c_e0b23a, V3.PAL.c_2f8a8a, V3.PAL.c_f4ecd8]).map(C); losa(u0, u1, v - 1.6, v); for (const [a, b] of [[u0, m - 3], [m + 3, u1]]) { if (b - a < 2) continue; const H = Math.min(pisos, 3) * h - 0.6, nu = Math.max(2, Math.round((b - a) / 1.1)), nv = Math.round(H / 1.1); for (let i = 0; i <= nu; i++) { const u = a + (b - a) * i / nu; caja(u - 0.07, u + 0.07, v - 1.1, v - 0.8, 0.4, H, k); } for (let j = 0; j <= nv; j++) { const y = 0.4 + (H - 0.4) * j / nv; caja(a, b, v - 1.1, v - 0.8, y - 0.07, y + 0.07, k); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) if ((i * 5 + j * 3) % 7 < 2) { const x = a + (b - a) * i / nu, y = 0.4 + (H - 0.4) * j / nv; cara(X(x, v - 0.95, y), X(x + (b - a) / nu, v - 0.95, y), X(x + (b - a) / nu, v - 0.95, y + (H - 0.4) / nv), X(x, v - 0.95, y + (H - 0.4) / nv), pal[(i + j) % 4]); } } caja(m - 3.4, m + 3.4, v - 2.6, v, h - 0.2, h + 0.15, pal[(H.y0 * 10 | 0) & 1]); break; }
        default: break;
      } };
    /* remate: (u, v) = centro, h = altura del techo donde se apoya; f = v de la fachada */
    K.torre = (u, v, h, f, a) => {
      const w = (a || 4.6) / 2, tapa = (r, y, e) => (TEJADO[V.techo] ? tejado(E, r, y0 + y, { ...forma(V, e), col: V.tejaC, vuelo: 0.4 }) : caja(...e2(r), y, y + 0.4, bl)), e2 = () => [u - w - 0.2, u + w + 0.2, v - w - 0.2, v + w + 0.2];
      const reloj = (y) => { for (const g of [-1, 1]) { disco(u, v + g * (w + 0.05), y, 1.25, V.colu === V3.PAL.c_c8503a ? C(V3.PAL.c_c8503a) : osc); disco(u, v + g * (w + 0.09), y, 1.08, bl); } caja(u - 0.05, u + 0.05, v - w - 0.14, v - w - 0.1, y, y + 0.85, osc); caja(u, u + 0.6, v - w - 0.14, v - w - 0.1, y - 0.05, y + 0.05, osc); };
      switch (V.torre) {
        /* caja de escalera de color, más alta que el edificio */
        case 'franja': { const vf = f == null ? v : f, c = C((V.pal || [V.colu])[0]); caja(u + 5, u + 8.4, vf - 0.7, vf + 3.4, 0.13, h + 3.2, c); caja(u + 4.8, u + 8.6, vf - 0.9, vf + 3.6, h + 3.2, h + 3.45, bl); for (let y = 2.4; y < h + 2; y += 2.2) caja(u + 6, u + 7.4, vf - 0.76, vf - 0.7, y, y + 1.2, osc); break; }
        /* escalera tras una celosía de bloque calado */
        case 'calada': { const vf = f == null ? v : f, H = h + 2.4, c = C((V.pal || [V.colu])[0]); caja(u + 5, u + 9, vf - 0.5, vf + 3.2, 0.13, H, osc); for (const e of [u + 5, u + 8.75]) caja(e, e + 0.25, vf - 0.8, vf + 3.3, 0.13, H, V.tinte); caja(u + 4.9, u + 9.1, vf - 0.9, vf + 3.4, H, H + 0.25, V.coluC); for (let x = 5.6; x < 8.7; x += 0.62) caja(u + x, u + x + 0.16, vf - 0.7, vf - 0.55, 0.13, H, c); for (let y = 0.6; y < H; y += 0.62) caja(u + 5.2, u + 8.8, vf - 0.7, vf - 0.55, y, y + 0.16, c); break; }
        case 'reloj': caja(u - w, u + w, v - w, v + w, h, h + 5.6, V.tinte); caja(u - w - 0.2, u + w + 0.2, v - w - 0.2, v + w + 0.2, h + 5.6, h + 6, bl); reloj(h + 3.4); break;
        case 'espadana': { const vf = f == null ? v : f, b = 3.6; caja(u - b, u + b, vf - 0.1, vf + 0.8, h - 0.4, h + 3.2, V.tinte); caja(u - b * 0.55, u + b * 0.55, vf - 0.1, vf + 0.8, h + 3.2, h + 5.4, V.tinte); for (const [x, y, r] of [[u - 1.7, h + 0.9, 0.75], [u + 1.7, h + 0.9, 0.75], [u, h + 3.6, 0.65]]) { for (const e of [vf - 0.14, vf + 0.84]) { cara(X(x - r, e, y), X(x + r, e, y), X(x + r, e, y + 0.8), X(x - r, e, y + 0.8), osc); disco(x, e, y + 0.8, r, osc); } cil(x, vf - 0.3, 0.34, 0.6, oro, y + 0.35, 0.16); } for (const [p, y] of [[b, 3.2], [b * 0.55, 5.4]]) caja(u - p - 0.2, u + p + 0.2, vf - 0.3, vf + 1, h + y, h + y + 0.25, bl); const t = [X(u - b * 0.55, vf + 0.3, h + 5.6), X(u + b * 0.55, vf + 0.3, h + 5.6), X(u, vf + 0.3, h + 6.9)]; mb.tri(t[0], t[1], t[2], V.tinte); mb.tri(t[2], t[1], t[0], V.tinte); break; }
        case 'campanario': { const H = h + 6.5; caja(u - w, u + w, v - w, v + w, h - 1, H, V.tinte); for (const g of [-1, 1]) { const e = v + g * (w + 0.04); cara(X(u - 0.8, e, H - 3.6), X(u + 0.8, e, H - 3.6), X(u + 0.8, e, H - 1.6), X(u - 0.8, e, H - 1.6), osc); disco(u, e, H - 1.6, 0.8, osc); const s = u + g * (w + 0.04); cara(X(s, v - 0.8, H - 3.6), X(s, v + 0.8, H - 3.6), X(s, v + 0.8, H - 1.3), X(s, v - 0.8, H - 1.3), osc); } caja(u - w - 0.2, u + w + 0.2, v - w - 0.2, v + w + 0.2, H - 4.4, H - 4.1, bl); tapa(R(u - w, u + w, v - w, v + w), H, w * 2); break; }
        case 'linterna': { const e = V.techo === 'pizarra' ? 2.6 : 1.2; caja(u - 1.8, u + 1.8, v - 1.8, v + 1.8, h + e - 2.5, h + e + 2, bl); caja(u - 2.1, u + 2.1, v - 2.1, v + 2.1, h + e + 2, h + e + 2.25, bl); for (let i = 0; i < 8; i++) cil(u + Math.cos(i * PI / 4) * 1.25, v + Math.sin(i * PI / 4) * 1.25, 0.14, 1.9, bl, h + e + 2.2); cil(u, v, 1.5, 0.25, bl, h + e + 4.1); const p = P(u, v); E.cone(p[0], y0 + h + e + 4.35, p[1], 1.5, 1.9, V.r === 'europa' || V.r === 'norte' ? C(V3.PAL.c_4f8a7a) : V.tejaC); cil(u, v, 0.07, 1.6, oro, h + e + 6); break; }
        case 'gablete': { const vf = f == null ? v : f; for (let i = 0; i < 5; i++) { const b = 5 * (1 - i / 5.2); caja(u - b, u + b, vf - 0.35, vf + 0.6, h - 0.4 + i * 1.15, h + 0.75 + i * 1.15, C(V3.PAL.c_b9674d).multiply(V.tinte)); caja(u - b - 0.12, u + b + 0.12, vf - 0.45, vf + 0.7, h + 0.75 + i * 1.15 - 0.16, h + 0.75 + i * 1.15, bl); } disco(u, vf - 0.4, h + 2.2, 1, bl); caja(u - 0.05, u + 0.05, vf - 0.46, vf - 0.42, h + 2.2, h + 2.9, osc); caja(u, u + 0.5, vf - 0.46, vf - 0.42, h + 2.15, h + 2.25, osc); break; }
        case 'cupula': { const r = w * 1.35, p = P(u, v); cil(u, v, r, 2.4, V.coluC, h); for (let i = 0; i < 8; i++) cil(u + Math.cos(i * PI / 4) * (r + 0.12), v + Math.sin(i * PI / 4) * (r + 0.12), 0.2, 2.2, bl, h); cil(u, v, r + 0.3, 0.3, bl, h + 2.4); E.dome(p[0], y0 + h + 2.7, p[1], r, C(V.cupula || V3.PAL.c_5a9a8a)); cil(u, v, 0.4, 1.1, bl, h + 2.6 + r); cil(u, v, 0.07, 1.6, oro, h + 3.7 + r); break; }
        case 'mural': { const vf = (f == null ? v : f) - 0.14, pal = [V3.PAL.c_d8482e, V3.PAL.c_e0a83a, V3.PAL.c_2f8a8a, V3.PAL.c_2f5a86, V3.PAL.c_f4ecd8, V3.PAL.c_6a8a3a].map(C), b = 5; caja(u - b, u + b, vf, vf + 1.2, h - 0.2, h + 3, V.tinte); for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) { const x = u - b + 0.3 + i * 0.94, y = h + (j - 0.1) * 0.72, k = pal[(i * 7 + j * 11 + (i * j)) % 6]; if ((i + j) % 3) cara(X(x, vf - 0.03, y), X(x + 0.94, vf - 0.03, y), X(x + 0.94, vf - 0.03, y + 0.72), X(x, vf - 0.03, y + 0.72), k); else { const p = X(x, vf - 0.03, y), q = X(x + 0.94, vf - 0.03, y), s = X(x + 0.94, vf - 0.03, y + 0.72); mb.tri(p, q, s, k); mb.tri(s, q, p, k); } } break; }
        default: break;
      } };
    K.portal = (v) => { if (V.portal === 2) { for (const g of [-1, 1]) caja(g * 2.4 - 0.5, g * 2.4 + 0.5, v - 0.45, v + 0.45, 0, 3.2, V.tinte); caja(-2.9, 2.9, v - 0.45, v + 0.45, 3.2, 3.9, V.tinte); caja(-3.1, 3.1, v - 0.6, v + 0.6, 3.9, 4.1, bl); } };
    K.disco = disco; K.caja = caja; K.cil = cil; K.cara = cara; K.X = X; return K;
  }

  /* ---------- plantas de escuela. Devuelve false si no cabe (el edificio de siempre, con la piel de la región) ---------- */
  function planta(E, def, SV, H) {
    const V = SV.reg; if (!V) return false; if (def.m === 'ayuntamiento') return municipio(E, V, H); const { P, R, y0, hw, hd, fy, puerta } = H, K = piezas(E, H, V), u0 = -hw + 2.5, u1 = hw - 2.5, v0 = -hd + fy + 2.2, v1 = hd - 2.5, W = u1 - u0, D = v1 - v0; if (W < 24 || D < 14) return false;
    const n = def.c.pisos, fh = 3.6, h = n * fh, ces = V3.tint('hojaClara', -0.02), pav = V3.tint('concreto', 0.2), tr = (u, v, s) => { const p = P(u, v); E.tree(p[0], p[1], s || 0.8); };
    const cuerpo = (a, b, c, d, pis) => { const p = R(a, b, c, d), q = (pis || n) * fh; E.base(p, y0); if (TEJADO[V.techo]) { E.facade(p, y0, y0 + q, V.fac, V.tinte, fh); E.hip(p, y0 + q, 2, V.tejaC); } else E.block(p, y0, y0 + q, { fac: V.fac, tint: V.tinte, floorH: fh }); return p; };
    const cancha = (a, b, c, d) => { if (b - a < 9 || d - c < 9) return; E.flat(R(a, b, c, d), y0 + 0.09, C(V3.PAL.c_c9744c)); const bl = V3.col('lineaBlanca'); for (const q of [[a + 0.5, b - 0.5, c + 0.5, c + 0.62], [a + 0.5, b - 0.5, d - 0.62, d - 0.5], [a + 0.5, a + 0.62, c + 0.5, d - 0.5], [b - 0.62, b - 0.5, c + 0.5, d - 0.5], [(a + b) / 2 - 0.06, (a + b) / 2 + 0.06, c + 0.5, d - 0.5]]) E.flat(R(...q), y0 + 0.12, bl); };
    const arcos = V.frente === 'arcada'; let pl = V.p; if (pl === 'patio' && (W < 30 || D < 27)) pl = W > 40 ? 'barra' : 'l'; const ft = V3.clamp(D * 0.3, 7, 11), m = 0;
    let techoF = v0 + ft / 2; const pasaje = (a, b, c, d) => { /* corredor cubierto entre cuerpos */ E.flat(R(a, b, c, d), y0 + 0.12, pav); const lat = d - c > b - a, L = lat ? d - c : b - a, k = Math.max(1, Math.round(L / 3.5)); for (let i = 0; i <= k; i++) for (const s of [0, 1]) { const u = lat ? (s ? b - 0.15 : a + 0.15) : a + (b - a) * i / k, v = lat ? c + (d - c) * i / k : (s ? d - 0.15 : c + 0.15); K.cil(u, v, 0.12, 2.8, V.coluC); } if (TEJADO[V.techo]) tejado(E, R(a, b, c, d), y0 + 2.8, { col: V.tejaC, vuelo: 0.4, alto: 0.8 }); else K.caja(a - 0.2, b + 0.2, c - 0.2, d + 0.2, 2.8, 3, V.coluC); };
    if (pl === 'patio') {
      const e = V3.clamp(Math.min(W, D) * 0.25, 7, 10), f = cuerpo(u0, u1, v0, v0 + e); puerta(f); cuerpo(u0, u0 + e, v0 + e, v1 - e, Math.max(1, n - 1)); cuerpo(u1 - e, u1, v0 + e, v1 - e, Math.max(1, n - 1)); cuerpo(u0, u1, v1 - e, v1, Math.max(1, n - 1)); techoF = v0 + e / 2;
      const a = u0 + e, b = u1 - e, c = v0 + e, d = v1 - e; E.flat(R(a, b, c, d), y0 + 0.08, ces);
      if (d - c > 9) { if (arcos) { K.arcada(a + 2.5, b - 2.5, c, 3.4, -1); K.arcada(a + 2.5, b - 2.5, d, 3.4, 1); K.arcadaLat(c, d, a, 3.4, 1); K.arcadaLat(c, d, b, 3.4, -1); } else for (const [x, s] of [[c, -1], [d, 1]]) { K.cobertizo(a, b, x, 3.6, 2.2, V.tejaC, 0, s); for (let u = a + 0.6; u < b; u += 3.6) K.cil(u, x - s * 2, 0.16, 2.9, V.coluC); } }
      const cv = (c + d) / 2, cu = (a + b) / 2, r = Math.min(2.2, (d - c) * 0.16); E.flat(R(cu - 1, cu + 1, c, d), y0 + 0.11, pav); E.flat(R(a, b, cv - 1, cv + 1), y0 + 0.11, pav);
      { K.cil(cu, cv, r, 0.6, V.coluC); K.cil(cu, cv, r - 0.25, 0.08, C(V3.PAL.c_4aa8c8), 0.58); K.cil(cu, cv, 0.3, 1.5, V.coluC); K.cil(cu, cv, 0.9, 0.15, V.coluC, 1.4); for (const [p, q] of [[-0.3, -0.28], [0.3, 0.28], [-0.3, 0.28], [0.3, -0.28]]) if (d - c > 14) tr(cu + (b - a) * p, cv + (d - c) * q, 0.65); }
    } else if (pl === 'barra') {
      const f = cuerpo(u0, u1, v0, v0 + ft + 1); puerta(f); techoF = v0 + (ft + 1) / 2; const c = v0 + ft + 1; if (v1 - c > 13) { const g = u0 + W * 0.34; cuerpo(u0, g, c + 3.5, v1, 2); pasaje(u0 + 3, u0 + 6.2, c, c + 3.5); cancha(g + 2, u1, c + 2, v1); } else if (v1 - c > 4) E.flat(R(u0, u1, c, v1), y0 + 0.08, ces);
    } else if (pl === 'pabellones') {
      const e = Math.min(8.5, W * 0.2), c = v0 + ft + 3.4, f = cuerpo(u0, u1, v0, v0 + ft, Math.max(1, n - 1)); puerta(f); const k = v1 - c > 9 ? (W > 50 ? 3 : 2) : 0; E.flat(R(u0, u1, v0 + ft, v1), y0 + 0.07, ces);
      for (let i = 0; i < k; i++) { const a = u0 + (W - e) * i / Math.max(1, k - 1); cuerpo(a, a + e, c, v1); pasaje(a + e / 2 - 1.5, a + e / 2 + 1.5, v0 + ft, c); if (i) { const b = a - ((W - e) / (k - 1) - e) / 2; tr(b, (c + v1) / 2, 0.8); if (k === 2) cancha(b - 7, b + 7, c + 1, v1 - 1); } }
    } else { /* U o L */
      const e = Math.min(11, W * 0.22), f = cuerpo(u0, u1, v0, v0 + ft); puerta(f); cuerpo(u0, u0 + e, v0 + ft, v1); if (pl === 'u') cuerpo(u1 - e, u1, v0 + ft, v1); const a = u0 + e + 1, b = pl === 'u' ? u1 - e - 1 : u1; cancha(a, b, v0 + ft + 1, v1);
      if (arcos && b - a > 12) K.arcada(a, b, v0 + ft, 3.3, -1);
    }
    const nf = pl === 'pabellones' ? Math.max(1, n - 1) : n; K.frente(u0, u1, v0, fh - 0.1, nf); K.torre(m, V.torre === 'campanario' ? techoF + 1 : techoF, nf * fh + (TEJADO[V.techo] ? 1 : 0.9) * (V.torre === 'espadana' || V.torre === 'gablete' || V.torre === 'mural' ? 0.2 : 1), v0, 4.6); K.portal(-hd + 1.1);
    return true;
  }
  /* ayuntamiento: cuerpo central más alto con el remate del lugar (o torre con reloj), dos alas iguales, balcón y una plaza con jardines hasta la calle */
  function municipio(E, V, H) {
    const { P, R, y0, hw, hd, fy, puerta } = H, K = piezas(E, H, V), u1 = hw - 3, v0 = -hd + fy + 3.5, v1 = hd - 3; if (u1 < 17 || v1 - v0 < 14) return false;
    const fh = 4.5, c = V3.clamp(hw * 0.3, 7, 9.5), ft = Math.min(14, (v1 - v0) * 0.55), vf = v0 - 2, cu = TEJADO[V.techo], bl = V.coluC, pav = V3.tint('concreto', 0.32), ces = V3.tint('hojaClara', -0.02), seto = V3.tint('hojaClara', -0.2);
    const cuerpo = (a, b, d, e, n) => { const p = R(a, b, d, e), q = n * fh; E.base(p, y0); if (cu) { E.facade(p, y0, y0 + q, V.fac, V.tinte, fh); E.hip(p, y0 + q, 2, V.tejaC); } else E.block(p, y0, y0 + q, { fac: V.fac, tint: V.tinte, floorH: fh }); return p; };
    /* detrás, según la planta de la versión: patio cerrado, dos alas o una; el resto es jardín */
    const z = v0 + ft, e = Math.min(10, hw * 0.34); E.flat(R(-u1, u1, z, v1), y0 + 0.08, ces);
    if (v1 - z > 7) { const pl = V.p === 'barra' || V.p === 'pabellones' ? '' : V.p; if (pl) cuerpo(-u1, -u1 + e, z, v1, 2); if (pl === 'u' || pl === 'patio') cuerpo(u1 - e, u1, z, v1, 2); E.flat(R(-1.2, 1.2, z, v1), y0 + 0.11, pav); for (const g of [-1, 1]) { const p = P(g * (pl ? (u1 - e) * 0.5 : u1 * 0.55), (z + v1) / 2); E.tree(p[0], p[1], 0.8); } }
    for (const g of [-1, 1]) cuerpo(Math.min(g * c, g * u1), Math.max(g * c, g * u1), v0, z - 1.5, 2);
    const f = cuerpo(-c, c, vf, z, 3); puerta(f); const largo = V.frente === 'arcada' || V.frente === 'galeria';
    if (largo) for (const g of [-1, 1]) K.frente(Math.min(g * c, g * u1) + (g > 0 ? 0.3 : 0), Math.max(g * c, g * u1) - (g < 0 ? 0.3 : 0), v0, fh - 0.1, 1); K.frente(-c, c, vf, fh - 0.1, largo ? 1 : 3);
    /* balcón de los discursos, sobre la puerta */
    if (V.frente === 'nada' || V.frente === 'volado') { const b = Math.min(4.2, c - 1), y = fh; K.caja(-b, b, vf - 1.7, vf, y - 0.15, y + 0.12, bl); K.caja(-b, b, vf - 1.7, vf - 1.55, y + 1, y + 1.12, bl); for (let i = 0; i <= 14; i++) K.caja(-b + (2 * b - 0.1) * i / 14, -b + (2 * b - 0.1) * i / 14 + 0.1, vf - 1.68, vf - 1.58, y + 0.12, y + 1, bl); for (const g of [-1, 1]) K.caja(g * b - 0.08, g * b + 0.08, vf - 1.7, vf, y + 0.12, y + 1.12, bl); }
    const h = 3 * fh, baja = ['espadana', 'gablete'].includes(V.torre);
    if (['campanario', 'linterna', 'cupula', 'reloj'].includes(V.torre) || baja || !['nada', 'mural', 'franja', 'calada'].includes(V.torre)) K.torre(0, vf + ft * 0.42, h + (cu ? 1 : 0.9) * (baja ? 0.2 : 1), vf, 6.4);
    else { /* torre esbelta con reloj en las cuatro caras */
      const t = vf + 4.2, w = 2.7, q = h + 9, osc = C(V3.PAL.c_2a333b); K.caja(-w, w, t - w, t + w, h - 0.5, q, V.tinte); K.caja(-w - 0.25, w + 0.25, t - w - 0.25, t + w + 0.25, q, q + 0.45, bl); K.caja(-w - 0.12, w + 0.12, t - w - 0.12, t + w + 0.12, q - 5.2, q - 4.95, bl); if (cu) tejado(E, R(-w, w, t - w, t + w), y0 + q + 0.45, { ...forma(V, 2 * w), col: V.tejaC, vuelo: 0.4 }); K.cil(0, t, 0.08, 4.5, C(V3.PAL.metal), q + (cu ? 1.5 : 0.4));
      const m = q - 2.5; for (const g of [-1, 1]) { K.disco(0, t + g * (w + 0.05), m, 1.7, osc); K.disco(0, t + g * (w + 0.09), m, 1.5, C(V3.PAL.c_faf8f0)); const s = g * (w + 0.06), a = Math.min(s, s + g * 0.05), b = Math.max(s, s + g * 0.05); K.caja(a, b, t - 1.4, t + 1.4, m - 1.4, m + 1.4, C(V3.PAL.c_faf8f0)); K.caja(Math.min(s, s + g * 0.1), Math.max(s, s + g * 0.1), t - 0.07, t + 0.07, m, m + 1.2, osc); K.caja(Math.min(s, s + g * 0.1), Math.max(s, s + g * 0.1), t, t + 0.85, m - 0.07, m + 0.07, osc); K.caja(-0.07, 0.07, t + g * (w + 0.16) - 0.03, t + g * (w + 0.16) + 0.03, m, m + 1.2, osc); K.caja(0, 0.85, t + g * (w + 0.16) - 0.03, t + g * (w + 0.16) + 0.03, m - 0.07, m + 0.07, osc); }
    }
    /* plaza: piso claro, dos jardines con seto y fuente, y bancas mirando al paseo */
    const a = -hd + 1.5, b = vf - (largo || V.frente === 'portico' ? 4.6 : 3.2); E.flat(R(-u1, u1, -hd, v0), y0 + 0.07, pav);
    if (b - a > 4) for (const g of [-1, 1]) { const i = 4.2, o = u1 - 3.5, rr = (p, q, m, n) => R(Math.min(g * p, g * q), Math.max(g * p, g * q), m, n), cx = g * (i + o) / 2, cv = (a + b) / 2, rf = Math.min(2, (b - a) * 0.26);
      E.flat(rr(i, o, a, b), y0 + 0.1, ces); for (const k of [rr(i, o, a, a + 0.5), rr(i, o, b - 0.5, b), rr(o - 0.5, o, a, b)]) E.box(k, y0, y0 + 0.75, seto);
      K.cil(cx, cv, rf, 0.6, bl); K.cil(cx, cv, rf - 0.25, 0.08, C(V3.PAL.c_4aa8c8), 0.58); K.cil(cx, cv, 0.25, 1.4, bl); K.cil(cx, cv, rf * 0.42, 0.14, bl, 1.3);
      for (const u of [i + 2.6, o - 2.6]) { const p = P(g * u, cv); E.tree(p[0], p[1], 0.7); } for (const v of [cv - 2.2, cv + 1]) { E.box(rr(2.7, 3.2, v, v + 1.7), y0 + 0.4, y0 + 0.52, C(V3.PAL.c_8a6a4a)); for (const w of [v + 0.15, v + 1.35]) E.box(rr(2.75, 3.15, w, w + 0.2), y0, y0 + 0.4, C(V3.PAL.c_5a626a)); } }
    K.portal(-hd + 1.1); return true;
  }
  /* policía, bomberos y salud conservan su distribución y reciben el frente y la torre de la región */
  function adorno(E, def, SV, H) {
    const V = SV.reg; if (!V) return; const { hw, hd, fy } = H, c = def.c, K = piezas(E, H, V), h = c.pisos * 3.6, v = -hd + fy, u0 = -hw + 2, u1 = hw - 2;
    if (c.tipo === 'policia') { K.frente(u0, u1, v - 0.05, 3.5, 1); if (hw > 16 && !['mural', 'nada', 'espadana', 'gablete', 'franja', 'calada'].includes(V.torre)) K.torre(hw - 6, v + 4, h + 0.9, v, 4.2); else if (hw > 16) K.torre(0, v + 3, h + (TEJADO[V.techo] ? 0.5 : 0.2), v); }
    else if (c.tipo === 'bomberos') { const t = V.torre; if (hw > 12) { K.caja(hw - 7.2, hw - 2.6, -2.3, 2.3, h - 0.5, h + 7.4, V.tinte); if (['campanario', 'reloj', 'linterna'].includes(t)) K.torre(hw - 4.9, 0, h + (t === 'campanario' ? 1.5 : 7.4), null, 4.7); else { /* torre de prácticas: ventanas abiertas y remate liso */ for (let y = 1.6; y < h + 6; y += 3) K.caja(hw - 5.7, hw - 4.1, -2.36, -2.3, y, y + 1.5, C(V3.PAL.c_2a333b)); K.caja(hw - 7.5, hw - 2.3, -2.6, 2.6, h + 7.4, h + 7.75, V.coluC); } } }
    else if (c.tipo === 'salud') { if (hw > 14) for (const [a, b] of [[u0, -10], [10, u1]]) if (V.frente !== 'portico') K.frente(a, b, v - 0.05, 3.4, Math.min(c.pisos, 2)); }
  }

  /* ---------- unión de los módulos con el edificio ---------- */
  const CON_EDIFICIO = { aulas: 1, biblioteca: 1, gimnasio: 1, laboratorio: 1, detectives: 1, cuartel: 1, urgencias: 1, ala: 1, carcel: 1 };
  /* cuerpos construidos, como rectángulos en el marco del servicio */
  function cuerpos(E, it) { const c = Math.cos(it.rot), s = Math.sin(it.rot), L = []; for (const p of E.pies || []) { let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (const q of p.p) { const x = q[0] - it.x, z = q[1] - it.z, u = c * x + s * z, v = -s * x + c * z; a = Math.min(a, u); b = Math.max(b, u); d = Math.min(d, v); e = Math.max(e, v); } if (b - a > 6 && e - d > 5) { const o = L.find((k) => Math.abs(k[0] - a) + Math.abs(k[1] - b) + Math.abs(k[2] - d) + Math.abs(k[3] - e) < 0.5); if (o) o[4] = Math.max(o[4], p.h); else L.push([a, b, d, e, p.h || 0]); } } return L.filter((k) => k[4] > 2.4); }
  /* tramo recto o en L que une el módulo con el cuerpo más cercano: [[u0,u1,v0,v1], …] */
  function tramo(M, L) {
    let mejor = null; const an = 1.7; for (const m of M) for (const k of L) {
      const du = Math.max(k[0] - m[1], m[0] - k[1]), dv = Math.max(k[2] - m[3], m[2] - k[3]); let g, T1; if (du < -3.6 && dv < -1) continue;
      if (du < -3.6) { const a = Math.max(m[0], k[0]), b = Math.min(m[1], k[1]), c = (a + b) / 2, ab = m[2] > k[3]; g = dv; T1 = { r: [[c - an, c + an, ab ? k[3] : m[3], ab ? m[2] : k[2]]], w: b - a, lat: 1 }; }
      else if (dv < -3.6) { const a = Math.max(m[2], k[2]), b = Math.min(m[3], k[3]), c = (a + b) / 2, de = m[0] > k[1]; g = du; T1 = { r: [[de ? k[1] : m[1], de ? m[0] : k[0], c - an, c + an]], w: b - a }; }
      else { const cu = m[0] > k[1] ? k[1] - an - 0.5 : m[1] < k[0] ? k[0] + an + 0.5 : (Math.max(m[0], k[0]) + Math.min(m[1], k[1])) / 2, cv = (m[2] + m[3]) / 2, ab = cv > k[3]; const mu = Math.abs(m[0] - cu) < Math.abs(m[1] - cu) ? m[0] : m[1]; g = 8 + Math.max(0, du) + Math.max(0, dv); T1 = { r: [[Math.min(cu - an, mu), Math.max(cu + an, mu), cv - an, cv + an], [cu - an, cu + an, ab ? k[3] : cv, ab ? cv : k[2]]], w: 0 }; }
      if (!mejor || g < mejor.g) mejor = { ...T1, g, m, k }; }
    return mejor;
  }
  function enlazar(E, mo) {
    mo.paso = null; const it = mo.padre; if (!it.cu || !CON_EDIFICIO[mo.id]) return; const c = Math.cos(it.rot), s = Math.sin(it.rot), P = (u, v) => [it.x + c * u - s * v, it.z + s * u + c * v], R = (a, b, d, e) => [P(a, d), P(b, d), P(b, e), P(a, e)], y0 = E.y0, V = estilo(it);
    mo.cu = cuerpos(E, { x: it.x, z: it.z, rot: it.rot }); const L = it.cu.slice(); for (const m of it.mods) if (m !== mo && m.uid < mo.uid && m.cu) L.push(...m.cu); const t = tramo(mo.cu, L); if (!t || t.g > 46) return; mo.paso = t.r.map((q) => { const p = P((q[0] + q[1]) / 2, (q[2] + q[3]) / 2); return { x: p[0], z: p[1], rot: it.rot, w: q[1] - q[0], d: q[3] - q[2] }; });
    const col = V ? V.coluC : C(V3.PAL.blanco), cu = V && TEJADO[V.techo];
    if (t.r.length === 1 && t.g < 9 && t.w > 3.4) { /* cerca: cuerpo cerrado con el mismo muro y techo, a la altura del más bajo */
      const h = Math.max(3.4, Math.min(t.m[4], t.k[4], 7.2)), e = Math.min(t.w, 7) / 2, q = t.r[0], r = t.lat ? [(q[0] + q[1]) / 2 - e, (q[0] + q[1]) / 2 + e, q[2] - 0.4, q[3] + 0.4] : [q[0] - 0.4, q[1] + 0.4, (q[2] + q[3]) / 2 - e, (q[2] + q[3]) / 2 + e], p = R(...r), f = V ? V.fac : (it.def.c && it.def.c.fac) || 'concreto', ti = V ? V.tinte : C((it.def.c && it.def.c.tint) || V3.PAL.c_ffffff);
      E.base(p, y0); E.facade(p, y0, y0 + h, f, ti, 3.6, t.lat ? (i) => i % 2 === 1 : (i) => i % 2 === 0); if (cu) tejado(E, p, y0 + h, { ...forma(V, 5), col: V.tejaC, vuelo: 0.3 }); else { E.flat(p, y0 + h, V3.tint('concreto', -0.05)); E.plainWalls(p, y0 + h, y0 + h + 0.5, ti); } return;
    }
    for (const q of t.r) { /* más lejos: corredor cubierto que cruza el patio o el parqueo */
      E.flat(R(...q), y0 + 0.14, V3.tint('concreto', 0.24)); const lat = q[3] - q[2] > q[1] - q[0], l = lat ? q[3] - q[2] : q[1] - q[0], n = Math.max(1, Math.round(l / 3.6)); for (let i = 0; i <= n; i++) for (const g of [0, 1]) { const u = lat ? (g ? q[1] - 0.2 : q[0] + 0.2) : q[0] + (q[1] - q[0]) * i / n, v = lat ? q[2] + (q[3] - q[2]) * i / n : (g ? q[3] - 0.2 : q[2] + 0.2), p = P(u, v); E.box([[p[0] - 0.12, p[1] - 0.12], [p[0] + 0.12, p[1] - 0.12], [p[0] + 0.12, p[1] + 0.12], [p[0] - 0.12, p[1] + 0.12]], y0, y0 + 3, col); }
      if (cu) tejado(E, R(...q), y0 + 3, { col: V.tejaC, vuelo: 0.4, alto: 0.9 }); else E.box(R(q[0] - 0.25, q[1] + 0.25, q[2] - 0.25, q[3] + 0.25), y0 + 3, y0 + 3.22, col);
    }
  }
  /* el paso libra de árboles y de autos aparcados su franja */
  function despejar(it, J) { const F = []; for (const m of it.mods) if (m.paso) F.push(...m.paso); if (F.length && J.arboles) { J.arboles.removeIf((x, z, o) => (o === 0 || o === it.ownerId || it.mods.some((m) => m.ownerId === o)) && F.some((f) => V3.inObb(f, x, z, 2.6))); J.arboles.dirty = true; } if (it.plazas0 || it.plazas) { it.plazas0 = it.plazas0 || it.plazas; it.plazas = it.plazas0.filter((p) => !F.some((f) => V3.inObb(f, p.x, p.z, 2.4))); } }

  /* dibuja fn con el relieve y la piel de la región */
  function dibujar(E, it, fn) {
    const V = it.reg = estilo(it); if (!V) { fn(); E.cerrar(); return; } const l = E.lote, c = Math.cos(it.rot), s = Math.sin(it.rot); l.semilla = hash(it.x, it.z) | 0; l.nM = [-s, c]; l.tM = [c, s]; l.cx = it.x; l.cz = it.z;
    V3.Edif.conEstilo(V.mov, () => { vestir(E, V); fn(); E.cerrar(); });
  }
  /* cambia región o versión de un servicio ya construido, con sus módulos */
  function cambiar(j, it, es, va) { const sp = V3.Mover._quitarServicio(j, it); if (es === '') delete sp.es; else if (es) sp.es = es; if (Number.isFinite(va)) sp.va = va; const n = V3.Mover._ponerServicio(j, sp); j.manz.recalc(); j.edificios.dirtyOverlay = true; return n; }
  function panel(it) { if (!vale(it.def)) return ''; const V = estilo(it), L = lista(it.def, V.r); return '<div class="mods regArq"><h5>Arquitectura</h5><label>Región<select data-reg="es"><option value="">La de la ciudad (' + NOMBRE[REG[V3.estiloKey] ? V3.estiloKey : 'norte'] + ')</option>' + Object.keys(REG).map((k) => `<option value="${k}"${it.es === k ? ' selected' : ''}>${NOMBRE[k]}</option>`).join('') + '</select></label><label>Versión<select data-reg="va">' + L.map((q, i) => `<option value="${i}"${i === V.i ? ' selected' : ''}>${q.n}</option>`).join('') + '</select></label></div>'; }
  function ligar(el, j, it) { el.querySelectorAll('select[data-reg]').forEach((s) => { s.onchange = () => { const y = el.scrollTop, n = s.dataset.reg === 'es' ? cambiar(j, it, s.value, 0) : cambiar(j, it, null, +s.value); if (n) { j._inspeccionar(n.x, n.z); el.scrollTop = y; } }; }); }
  V3.Regional = { REG, NOMBRE, estilo, lista, vale, dibujar, planta, adorno, enlazar, cuerpos, despejar, cambiar, panel, ligar, tejado, azar };
})();
