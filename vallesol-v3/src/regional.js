/* Vallesol v3 — arquitectura regional de los servicios: escuelas, ayuntamientos, policía, salud, cultura y gobierno toman la forma,
   los techos, los materiales y la planta de la región de la ciudad. Cada región trae varias versiones; el jugador puede cambiarlas en la ficha.
   Un servicio guarda es = región elegida (sin es: la de la ciudad) y va = número de versión. */
(function () {
  const T = window.THREE, V3 = window.V3, S = V3.Servicios, C = (h) => new T.Color(h), PI = Math.PI;
  const NOMBRE = { norte: 'Norteamericana', caribe: 'Caribeña', europa: 'Europea', asia: 'Asiática', mediterraneo: 'Mediterránea', latino: 'Latinoamericana', desierto: 'Medio Oriente' };
  const PLANTA = { u: 'en U', patio: 'con patio', barra: 'en bloque', pabellones: 'en pabellones', l: 'en L' };
  /* mov = relieve de V3.MOV · techo: curvo, teja, pizarra, zinc, plano, almena · frente: qué hay delante de la fachada · torre: remate principal */
  const REG = {
    asia: [
      { n: 'Madera y teja negra', mov: 'tejasNegras', fac: 'celosia', tint: [0xffffff, 0xf0e2cc], techo: 'curvo', teja: 0x56636c, colu: 0x6a3a26, frente: 'columnas', torre: 'pagoda', portal: 1, plantas: ['pabellones', 'patio', 'u'] },
      { n: 'Pabellón de teja vidriada', mov: 'tejasNegras', fac: 'estuco', tint: [0xf6efe0, 0xf3e2cf], techo: 'curvo', teja: 0x2f6f5c, colu: 0xa8321f, frente: 'columnas', torre: 'pagoda', portal: 1, plantas: ['patio', 'u', 'barra'] },
      { n: 'Bloque moderno con reloj', mov: 'moderno', fac: 'cinta', tint: [0xf7f4ec, 0xf0e6d6], techo: 'plano', teja: 0x56636c, colu: 0xe9e6de, frente: 'volado', torre: 'reloj', portal: 1, plantas: ['barra', 'l'] },
    ],
    latino: [
      { n: 'Colonial', mov: 'colonial', fac: 'estuco', tint: [0xf0c46a, 0xe9a583, 0xf4ecd8, 0xd98f74], techo: 'teja', teja: 0xb0583a, colu: 0xf4efe2, frente: 'arcada', torre: 'espadana', portal: 2, plantas: ['patio', 'u'] },
      { n: 'Republicana', mov: 'neoclasico', fac: 'arco', tint: [0xf3d9a4, 0xa9c8d6, 0xf0dcc4], techo: 'plano', teja: 0xa04e34, colu: 0xfaf6ec, frente: 'portico', torre: 'cupula', cupula: 0x9a4a34, plantas: ['patio', 'barra'] },
      { n: 'Moderna con celosía y mural', mov: null, fac: 'bruto', tint: [0xe6dccb, 0xdad4c8], techo: 'plano', teja: 0xa04e34, colu: 0xd8d2c6, frente: 'calado', torre: 'mural', plantas: ['barra', 'pabellones', 'l'] },
    ],
    caribe: [
      { n: 'Madera con galería', mov: 'victorianoCaribe', fac: 'madera', tint: [0xf7dc7a, 0x8fd6cc, 0xf6b8c4, 0x92c0ee], techo: 'zinc', teja: 0xa8453a, colu: 0xffffff, frente: 'galeria', torre: 'linterna', plantas: ['u', 'pabellones', 'l'] },
      { n: 'Art déco tropical', mov: 'decoTropical', fac: 'cinta', tint: [0xf8f2ea, 0xbfe6df, 0xf9cfd6], techo: 'plano', teja: 0x3aa6a0, colu: 0xffffff, frente: 'volado', torre: 'reloj', plantas: ['barra', 'l'] },
      { n: 'Tropical de bloques calados', mov: null, fac: 'estuco', tint: [0xf4ecd8, 0xcfe6d8, 0xf6e0b0], techo: 'zinc', teja: 0x7f8a8e, colu: 0xf4f0e6, frente: 'calado', torre: 'mural', plantas: ['pabellones', 'patio'] },
    ],
    europa: [
      { n: 'Ladrillo con gabletes', mov: 'gabletes', fac: 'ladrillo', tint: [0xffffff, 0xd8b2a0], techo: 'pizarra', teja: 0x464a52, colu: 0xf4efe2, frente: 'nada', torre: 'gablete', plantas: ['u', 'l'] },
      { n: 'Neoclásica de piedra', mov: 'neoclasico', fac: 'piedra', tint: [0xffffff, 0xf6eedf], techo: 'pizarra', teja: 0x5c5f66, colu: 0xfaf6ec, frente: 'portico', torre: 'linterna', plantas: ['patio', 'barra'] },
      { n: 'Entramado de madera', mov: 'entramado', fac: 'entramado', tint: [0xffffff, 0xf6e8cc], techo: 'pizarra', teja: 0x8e4a3a, colu: 0x4a3426, frente: 'nada', torre: 'campanario', plantas: ['l', 'u'] },
      { n: 'Contemporánea', mov: 'contemporaneo', fac: 'panel', tint: [0xffffff, 0xe6d8c4], techo: 'plano', teja: 0x5c5f66, colu: 0x3a3f45, frente: 'volado', torre: 'nada', plantas: ['barra', 'pabellones'] },
    ],
    mediterraneo: [
      { n: 'Encalada con arcos', mov: 'mediterraneo', fac: 'estuco', tint: [0xffffff, 0xf8efdd], techo: 'teja', teja: 0xc07048, colu: 0xffffff, frente: 'arcada', torre: 'campanario', plantas: ['patio', 'u'] },
      { n: 'Piedra dorada', mov: 'neoclasico', fac: 'arco', tint: [0xf2d8b4, 0xecc8a4], techo: 'teja', teja: 0xb0603c, colu: 0xf4e6cc, frente: 'arcada', torre: 'cupula', cupula: 0x4a86a8, plantas: ['patio', 'l'] },
      { n: 'Blanca moderna', mov: 'moderno', fac: 'cinta', tint: [0xffffff], techo: 'plano', teja: 0xc07048, colu: 0xffffff, frente: 'volado', torre: 'nada', plantas: ['barra', 'pabellones'] },
    ],
    norte: [
      { n: 'Ladrillo georgiano', mov: null, fac: 'ladrillo', tint: [0xffffff, 0xe3cbbd], techo: 'pizarra', teja: 0x4f5a5c, colu: 0xfaf8f2, frente: 'portico', torre: 'linterna', plantas: ['u', 'barra'] },
      { n: 'Art déco', mov: 'deco', fac: 'deco', tint: [0xf3e6c8, 0xe6d9cc], techo: 'plano', teja: 0x4f5a5c, colu: 0xf4f0e6, frente: 'nada', torre: 'reloj', plantas: ['barra', 'u'] },
      { n: 'De medio siglo', mov: 'moderno', fac: 'cinta', tint: [0xf4f1ea, 0xe9ddc8], techo: 'plano', teja: 0x4f5a5c, colu: 0xc8503a, frente: 'volado', torre: 'nada', plantas: ['l', 'pabellones'] },
      { n: 'Contemporánea', mov: 'contemporaneo', fac: 'panel', tint: [0xf0ece4, 0xc9ccce], techo: 'plano', teja: 0x4f5a5c, colu: 0x3a3f45, frente: 'volado', torre: 'mural', plantas: ['barra', 'patio'] },
    ],
    desierto: [
      { n: 'Patio con torre de viento', mov: 'islamico', fac: 'arco', tint: [0xf0dcb4, 0xe6c898], techo: 'almena', teja: 0xb98a5a, colu: 0xf6ead0, frente: 'ojivas', torre: 'viento', cupula: 0x2f7f86, plantas: ['patio'] },
      { n: 'Portal monumental', mov: 'islamico', fac: 'estuco', tint: [0xf6ead0, 0xf0dcb4], techo: 'almena', teja: 0xb98a5a, colu: 0xf6ead0, frente: 'iwan', torre: 'cupula', cupula: 0x3f9aa0, plantas: ['patio', 'u'] },
      { n: 'Contemporánea con celosías', mov: 'contemporaneo', fac: 'panel', tint: [0xf6ead0, 0xe9dcc4], techo: 'plano', teja: 0xb98a5a, colu: 0x8a6a4a, frente: 'calado', torre: 'nada', plantas: ['barra', 'l'] },
    ],
  };
  const TEJADO = { curvo: 1, teja: 1, pizarra: 1, zinc: 1 }, SUST = { ladrillo: 1, piedra: 1, estuco: 1, concreto: 1, madera: 1 };
  const CON_PLANTA = (def) => def.m === 'ayuntamiento' || (def.c && def.c.tipo === 'escuela');
  const vale = (def) => !!def && !def.neg && !def.ind && !def.imp && !def.libre && !['uasd', 'plazaCultura', 'puerto', 'aeropuerto', 'estadio', 'torreV', 'monumento'].includes(def.id) && (['civico', 'ayuntamiento', 'correo', 'crematorio'].includes(def.m) || def.m === 'cultural');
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
  const forma = (V, ancho) => (V.techo === 'curvo' ? { vuelo: 1.5, alza: 0.9, pot: 1.7 } : V.techo === 'teja' ? { vuelo: 0.8, alto: Math.max(1.5, ancho * 0.2) } : V.techo === 'zinc' ? { vuelo: 1, alto: Math.max(1.6, ancho * 0.24) } : { vuelo: 0.45, alto: Math.max(2.4, ancho * 0.42) });
  const lado = (rc) => Math.min(Math.hypot(rc[1][0] - rc[0][0], rc[1][1] - rc[0][1]), Math.hypot(rc[2][0] - rc[1][0], rc[2][1] - rc[1][1]));

  /* ---------- la piel: mientras se dibuja el servicio, sus muros, tejados, columnas y cúpulas usan los de la región ---------- */
  function vestir(E, V) {
    const o = { facade: E.facade, block: E.block, hip: E.hip, gable: E.gable, dome: E.dome, cyl: E.cyl };
    E.facade = (p, y0, y1, fac, tint, fh, ok) => o.facade(p, y0, y1, SUST[fac] || fac === V.fac ? V.fac : fac, SUST[fac] || fac === V.fac ? V.tinte : tint, fh, ok);
    E.block = (p, y0, y1, q) => { const s = (SUST[q.fac] || q.fac === V.fac) && q.roof !== false && p.length === 4, l = s ? lado(p) : 0, t = s && TEJADO[V.techo] && l > 7; o.block(p, y0, y1, t ? { ...q, parapeto: false } : q); if (t) tejado(E, p, y1, { ...forma(V, 6), col: V.tejaC, fondo: Math.min(3.2, l * 0.2), alto: V.techo === 'pizarra' ? 2.4 : 1.7 }); else if (s && V.techo === 'almena' && l > 7) almenas(E, p, y1 + 0.9, V.tinte); };
    E.hip = (p, y, rise, k, al) => (V.techo === 'plano' || V.techo === 'almena' ? (E.flat(p, y, V3.tint('concreto', 0.05)), E.plainWalls(p, y, y + 0.8, V.tinte), V.techo === 'almena' && almenas(E, p, y + 0.8, V.tinte), 0.8) : tejado(E, p, y, { ...forma(V, lado(p)), col: V.tejaC }));
    E.gable = (p, y, rise, k, w) => (V.techo === 'curvo' ? tejado(E, p, y, { ...forma(V, lado(p)), col: V.tejaC, vuelo: 0.9 }) : o.gable(p, y, rise, TEJADO[V.techo] ? V.tejaC : k, V.tinte));
    E.dome = (x, y, z, r, k) => { if (V.techo === 'curvo' && r > 1.5) { const c = (q) => [[x - q, z - q], [x + q, z - q], [x + q, z + q], [x - q, z + q]], q = r * 0.86; const h = tejado(E, c(q), y, { col: V.tejaC, vuelo: r * 0.4, alza: r * 0.16, pot: 1.7, alto: r * 0.75 }); o.cyl(x, y + h, z, r * 0.07, r * 0.4, C(0xc8a24a)); } else { o.dome(x, y, z, r, V.cupula ? C(V.cupula) : V.techo === 'teja' ? V.tejaC : k); if (V.r === 'desierto') E.cone(x, y + r * 0.96, z, r * 0.2, r * 0.6, C(0xc8a24a)); } };
    E.cyl = (x, y, z, r, h, k, rt) => o.cyl(x, y, z, r, h, r < 1 && r > 0.4 && h > 5 && k.r > 0.6 && k.g > 0.6 ? V.coluC : k, rt);
  }
  function almenas(E, p, y, k) { for (let i = 0; i < 4; i++) { const a = p[i], b = p[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.min(26, Math.round(l / 1.7)), tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l; for (let j = 0; j < n; j++) { const u = (j + 0.5) * l / n, x = a[0] + tx * u, z = a[1] + tz * u, e = 0.42, w = 0.14; E.plainWalls([[x - tx * e + tz * w, z - tz * e - tx * w], [x + tx * e + tz * w, z + tz * e - tx * w], [x + tx * e - tz * w, z + tz * e + tx * w], [x - tx * e - tz * w, z - tz * e + tx * w]], y, y + 0.75, k); } } }

  /* ---------- piezas: coordenadas del servicio (u a lo largo de la calle, v hacia adentro; el frente mira a -v) ---------- */
  function piezas(E, H, V) {
    const { P, R, y0 } = H, mb = E.mb('plain'), osc = C(0x2a333b), bl = C(0xf7f4ec), oro = C(0xc8a24a), K = {};
    const cara = (a, b, c, d, k) => { mb.quad(a, b, c, d, k, 1, 1); mb.quad(d, c, b, a, k, 1, 1); }, X = (u, v, y) => { const p = P(u, v); return [p[0], y0 + y, p[1]]; };
    const caja = (a, b, c, d, y, y2, k) => E.box(R(a, b, c, d), y0 + y, y0 + y2, k), cil = (u, v, r, h, k, y, rt) => { const p = P(u, v); V3.addGeo(mb, new T.CylinderGeometry(rt == null ? r : rt, r, h, 8), new T.Matrix4().makeTranslation(p[0], y0 + (y || 0) + h / 2, p[1]), k); };
    const disco = (u, v, y, r, k) => { for (let i = 0; i < 12; i++) { const a = i / 6 * PI, b = (i + 1) / 6 * PI, p = X(u, v, y), q = X(u + Math.cos(a) * r, v, y + Math.sin(a) * r), s = X(u + Math.cos(b) * r, v, y + Math.sin(b) * r); mb.tri(p, q, s, k); mb.tri(p, s, q, k); } };
    /* muro calado de arcos entre (a, b) y (c, d): n vanos; ojiva = arco apuntado */
    K.arcos = (a, b, c, d, h, ojiva, y) => {
      const l = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(l / 3.6)), w = l / n, r = w / 2 - 0.32, ar = Math.min(r * (ojiva ? 1.35 : 1), h * 0.45), y1 = y || 0, s = h - 0.45 - ar, Q = (u, yy) => X(a + (c - a) * u / l, b + (d - b) * u / l, y1 + yy), k = V.coluC;
      for (let i = 0; i <= n; i++) { const u = a + (c - a) * i / n, v = b + (d - b) * i / n; caja(u - 0.3, u + 0.3, v - 0.3, v + 0.3, y1, y1 + s, k); }
      for (let i = 0; i < n; i++) { const m = w * (i + 0.5), alt = (t) => (ojiva ? s + ar * Math.pow(1 - Math.abs(t), 0.62) : s + ar * Math.sqrt(1 - t * t)); cara(Q(m - w / 2, s), Q(m - r, s), Q(m - r, h), Q(m - w / 2, h), k); cara(Q(m + r, s), Q(m + w / 2, s), Q(m + w / 2, h), Q(m + r, h), k); for (let j = 0; j < 8; j++) { const p = j / 4 - 1, q = (j + 1) / 4 - 1; cara(Q(m + p * r, alt(p)), Q(m + q * r, alt(q)), Q(m + q * r, h), Q(m + p * r, h), k); } }
    };
    /* cobertizo pegado a un muro en v (o en u con lat): baja hacia fuera */
    K.cobertizo = (u0, u1, v, y, f, k, lat, sg) => { const a = lat ? [X(v, u0, y), X(v, u1, y), X(v + sg * f, u1, y - f * 0.32), X(v + sg * f, u0, y - f * 0.32)] : [X(u0, v, y), X(u1, v, y), X(u1, v - f * (sg || 1), y - f * 0.32), X(u0, v - f * (sg || 1), y - f * 0.32)]; cara(a[0], a[1], a[2], a[3], k); const g = (p) => [p[0], p[1] - 0.25, p[2]]; cara(a[3], a[2], g(a[2]), g(a[3]), k.clone().multiplyScalar(0.7)); };
    const losa = (u0, u1, v0, v1) => E.flat(R(u0, u1, Math.min(v0, v1), Math.max(v0, v1)), y0 + 0.13, V3.tint('concreto', 0.22));
    /* galería de arcos a lo largo de la fachada v, hacia -v (sg = 1) o +v (sg = -1) */
    K.arcada = (u0, u1, v, h, ojiva, sg) => { const f = 2.5, g = sg || 1; losa(u0, u1, v - g * f, v); K.arcos(u0 + 0.3, v - g * (f - 0.3), u1 - 0.3, v - g * (f - 0.3), h, ojiva); if (TEJADO[V.techo]) K.cobertizo(u0 - 0.2, u1 + 0.2, v, h + 0.8, f + 0.4, V.tejaC, 0, g); else caja(u0, u1, Math.min(v, v - g * f), Math.max(v, v - g * f), h, h + 0.35, V.coluC); };
    K.arcadaLat = (v0, v1, u, h, ojiva, sg) => { const f = 2.5; losa(Math.min(u, u + sg * f), Math.max(u, u + sg * f), v0, v1); K.arcos(u + sg * (f - 0.3), v0 + 0.3, u + sg * (f - 0.3), v1 - 0.3, h, ojiva); if (TEJADO[V.techo]) K.cobertizo(v0 - 0.2, v1 + 0.2, u, h + 0.8, f + 0.4, V.tejaC, 1, sg); else caja(Math.min(u, u + sg * f), Math.max(u, u + sg * f), v0, v1, h, h + 0.35, V.coluC); };
    K.frente = (u0, u1, v, h, pisos) => { /* h = altura del piso */
      if (u1 - u0 < 5) return; const f = 2.5, m = (u0 + u1) / 2, w = u1 - u0, n = Math.max(2, Math.round(w / 3.6)), k = V.coluC;
      switch (V.frente) {
        case 'arcada': K.arcada(u0, u1, v, h, 0); break;
        case 'ojivas': K.arcada(u0, u1, v, h + 0.3, 1); break;
        case 'columnas': losa(u0, u1, v - f, v); for (let i = 0; i <= n; i++) { cil(u0 + 0.4 + (w - 0.8) * i / n, v - f + 0.4, 0.24, h - 0.35, k); cil(u0 + 0.4 + (w - 0.8) * i / n, v - f + 0.4, 0.38, 0.3, V3.tint('piedra', 0)); } caja(u0, u1, v - f + 0.2, v - f + 0.55, h - 0.7, h - 0.3, k); K.cobertizo(u0 - 0.8, u1 + 0.8, v, h + 0.75, f + 0.9, V.tejaC); for (const u of [u0 + 1.4, u1 - 1.4]) cil(u, v - f - 0.1, 0.32, 0.75, C(0xd8482e), h - 1.55); break;
        case 'galeria': { const N = Math.min(2, pisos); losa(u0, u1, v - f, v); for (let p = 0; p < N; p++) { const y = p * h; if (p) caja(u0, u1, v - f, v, y - 0.2, y + 0.02, bl); for (let i = 0; i <= n; i++) { const u = u0 + 0.15 + (w - 0.3) * i / n; caja(u - 0.1, u + 0.1, v - f, v - f + 0.2, y, y + h - 0.2, bl); } if (p) { for (const e of [0.45, 0.95]) caja(u0, u1, v - f, v - f + 0.08, y + e, y + e + 0.09, bl); } else for (const [a, b] of [[u0, m - 1.6], [m + 1.6, u1]]) caja(a, b, v - f, v - f + 0.08, 0.85, 0.95, bl); caja(u0, u1, v - f, v - f + 0.06, y + h - 0.75, y + h - 0.3, bl); } K.cobertizo(u0 - 0.3, u1 + 0.3, v, N * h + 0.7, f + 0.5, V.tejaC); break; }
        case 'portico': { const a = Math.min(w / 2, 8), H = Math.min(2, pisos) * h; losa(m - a, m + a, v - 3, v); for (let i = 0; i < 6; i++) cil(m - a + 0.7 + (2 * a - 1.4) * i / 5, v - 2.4, 0.46, H, k, 0, 0.38); caja(m - a, m + a, v - 3, v + 0.1, H, H + 0.8, k); const p = [X(m - a - 0.3, v - 3.1, H + 0.8), X(m + a + 0.3, v - 3.1, H + 0.8), X(m, v - 3.1, H + 3)], q = [X(m - a - 0.3, v + 0.4, H + 0.8), X(m + a + 0.3, v + 0.4, H + 0.8), X(m, v + 0.4, H + 3)]; mb.tri(p[0], p[1], p[2], k); mb.tri(p[2], p[1], p[0], k); cara(p[0], p[2], q[2], q[0], V.tejaC); cara(p[2], p[1], q[1], q[2], V.tejaC); disco(m, v - 3.2, H + 1.6, 0.5, oro); break; }
        case 'volado': { const a = Math.min(w / 2, 9); losa(m - a, m + a, v - 3, v); caja(m - a, m + a, v - 3, v, h - 0.25, h + 0.1, bl); for (const u of [m - a + 0.6, m - a / 3, m + a / 3, m + a - 0.6]) cil(u, v - 2.6, 0.13, h - 0.25, k); break; }
        case 'calado': { const pal = [0xc8503a, 0xe0b23a, 0x2f8a8a, 0xf4ecd8].map(C); losa(u0, u1, v - 1.6, v); for (const [a, b] of [[u0, m - 3], [m + 3, u1]]) { if (b - a < 2) continue; const H = Math.min(pisos, 3) * h - 0.6, nu = Math.max(2, Math.round((b - a) / 1.1)), nv = Math.round(H / 1.1); for (let i = 0; i <= nu; i++) { const u = a + (b - a) * i / nu; caja(u - 0.07, u + 0.07, v - 1.1, v - 0.8, 0.4, H, k); } for (let j = 0; j <= nv; j++) { const y = 0.4 + (H - 0.4) * j / nv; caja(a, b, v - 1.1, v - 0.8, y - 0.07, y + 0.07, k); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) if ((i * 5 + j * 3) % 7 < 2) { const x = a + (b - a) * i / nu, y = 0.4 + (H - 0.4) * j / nv; cara(X(x, v - 0.95, y), X(x + (b - a) / nu, v - 0.95, y), X(x + (b - a) / nu, v - 0.95, y + (H - 0.4) / nv), X(x, v - 0.95, y + (H - 0.4) / nv), pal[(i + j) % 4]); } } caja(m - 3.4, m + 3.4, v - 2.6, v, h - 0.2, h + 0.15, pal[(H.y0 * 10 | 0) & 1]); break; }
        case 'iwan': { const a = 4.6, H = pisos * h + 2.6; caja(m - a, m - a + 1.3, v - 2, v, 0, H, V.tinte); caja(m + a - 1.3, m + a, v - 2, v, 0, H, V.tinte); caja(m - a, m + a, v - 2, v, H - 1.2, H, V.tinte); const s = a - 1.3, y2 = H - 1.2, y1 = y2 * 0.5; for (let j = 0; j < 10; j++) { const p = j / 5 - 1, q = (j + 1) / 5 - 1, g = (t) => y1 + (y2 - 0.3 - y1) * Math.pow(1 - Math.abs(t), 0.6); cara(X(m + p * s, v - 1.9, g(p)), X(m + q * s, v - 1.9, g(q)), X(m + q * s, v - 1.9, y2), X(m + p * s, v - 1.9, y2), C(V.cupula || 0x2f7f86)); } for (const [e, g] of [[0.25, 0.5], [H - 0.9, H - 0.4]]) cara(X(m - a, v - 2.03, e), X(m + a, v - 2.03, e), X(m + a, v - 2.03, g), X(m - a, v - 2.03, g), C(0x2f7f86)); losa(m - a, m + a, v - 3, v); break; }
        default: break;
      } };
    /* remate: (u, v) = centro, h = altura del techo donde se apoya; f = v de la fachada */
    K.torre = (u, v, h, f, a) => {
      const w = (a || 4.6) / 2, tapa = (r, y, e) => (TEJADO[V.techo] ? tejado(E, r, y0 + y, { ...forma(V, e), col: V.tejaC, vuelo: V.techo === 'curvo' ? 1.2 : 0.4 }) : caja(...e2(r), y, y + 0.4, bl)), e2 = () => [u - w - 0.2, u + w + 0.2, v - w - 0.2, v + w + 0.2];
      const reloj = (y) => { for (const g of [-1, 1]) { disco(u, v + g * (w + 0.05), y, 1.25, V.colu === 0xc8503a ? C(0xc8503a) : osc); disco(u, v + g * (w + 0.09), y, 1.08, bl); } caja(u - 0.05, u + 0.05, v - w - 0.14, v - w - 0.1, y, y + 0.85, osc); caja(u, u + 0.6, v - w - 0.14, v - w - 0.1, y - 0.05, y + 0.05, osc); };
      switch (V.torre) {
        case 'pagoda': { let y = h, b = w * 1.25; for (let i = 0; i < 2; i++) { const r = R(u - b, u + b, v - b, v + b); E.facade(r, y0 + y, y0 + y + 3.4, V.fac, V.tinte, 3.4); tejado(E, r, y0 + y + 3.4, { col: V.tejaC, vuelo: 1.5, alza: 0.9, pot: 1.7, fondo: i ? 0 : b * 0.35, alto: i ? b * 0.95 : 0.9 }); y += i ? 3.4 + b * 0.95 : 4.1; b *= 0.7; } cil(u, v, 0.12, 1.8, oro, y); break; }
        case 'reloj': caja(u - w, u + w, v - w, v + w, h, h + 5.6, V.tinte); caja(u - w - 0.2, u + w + 0.2, v - w - 0.2, v + w + 0.2, h + 5.6, h + 6, bl); reloj(h + 3.4); break;
        case 'espadana': { const vf = f == null ? v : f, b = 3.6; caja(u - b, u + b, vf - 0.1, vf + 0.8, h - 0.4, h + 3.2, V.tinte); caja(u - b * 0.55, u + b * 0.55, vf - 0.1, vf + 0.8, h + 3.2, h + 5.4, V.tinte); for (const [x, y, r] of [[u - 1.7, h + 0.9, 0.75], [u + 1.7, h + 0.9, 0.75], [u, h + 3.6, 0.65]]) { for (const e of [vf - 0.14, vf + 0.84]) { cara(X(x - r, e, y), X(x + r, e, y), X(x + r, e, y + 0.8), X(x - r, e, y + 0.8), osc); disco(x, e, y + 0.8, r, osc); } cil(x, vf - 0.3, 0.34, 0.6, oro, y + 0.35, 0.16); } for (const [p, y] of [[b, 3.2], [b * 0.55, 5.4]]) caja(u - p - 0.2, u + p + 0.2, vf - 0.3, vf + 1, h + y, h + y + 0.25, bl); const t = [X(u - b * 0.55, vf + 0.3, h + 5.6), X(u + b * 0.55, vf + 0.3, h + 5.6), X(u, vf + 0.3, h + 6.9)]; mb.tri(t[0], t[1], t[2], V.tinte); mb.tri(t[2], t[1], t[0], V.tinte); break; }
        case 'campanario': { const H = h + 6.5; caja(u - w, u + w, v - w, v + w, h - 1, H, V.tinte); for (const g of [-1, 1]) { const e = v + g * (w + 0.04); cara(X(u - 0.8, e, H - 3.6), X(u + 0.8, e, H - 3.6), X(u + 0.8, e, H - 1.6), X(u - 0.8, e, H - 1.6), osc); disco(u, e, H - 1.6, 0.8, osc); const s = u + g * (w + 0.04); cara(X(s, v - 0.8, H - 3.6), X(s, v + 0.8, H - 3.6), X(s, v + 0.8, H - 1.3), X(s, v - 0.8, H - 1.3), osc); } caja(u - w - 0.2, u + w + 0.2, v - w - 0.2, v + w + 0.2, H - 4.4, H - 4.1, bl); tapa(R(u - w, u + w, v - w, v + w), H, w * 2); break; }
        case 'linterna': { const e = V.techo === 'pizarra' ? 2.6 : 1.2; caja(u - 1.8, u + 1.8, v - 1.8, v + 1.8, h + e - 2.5, h + e + 2, bl); caja(u - 2.1, u + 2.1, v - 2.1, v + 2.1, h + e + 2, h + e + 2.25, bl); for (let i = 0; i < 8; i++) cil(u + Math.cos(i * PI / 4) * 1.25, v + Math.sin(i * PI / 4) * 1.25, 0.14, 1.9, bl, h + e + 2.2); cil(u, v, 1.5, 0.25, bl, h + e + 4.1); const p = P(u, v); E.cone(p[0], y0 + h + e + 4.35, p[1], 1.5, 1.9, V.r === 'europa' || V.r === 'norte' ? C(0x4f8a7a) : V.tejaC); cil(u, v, 0.07, 1.6, oro, h + e + 6); break; }
        case 'gablete': { const vf = f == null ? v : f; for (let i = 0; i < 5; i++) { const b = 5 * (1 - i / 5.2); caja(u - b, u + b, vf - 0.35, vf + 0.6, h - 0.4 + i * 1.15, h + 0.75 + i * 1.15, C(0xb9674d).multiply(V.tinte)); caja(u - b - 0.12, u + b + 0.12, vf - 0.45, vf + 0.7, h + 0.75 + i * 1.15 - 0.16, h + 0.75 + i * 1.15, bl); } disco(u, vf - 0.4, h + 2.2, 1, bl); caja(u - 0.05, u + 0.05, vf - 0.46, vf - 0.42, h + 2.2, h + 2.9, osc); caja(u, u + 0.5, vf - 0.46, vf - 0.42, h + 2.15, h + 2.25, osc); break; }
        case 'cupula': { const r = w * 1.35, p = P(u, v); cil(u, v, r, 2.4, V.coluC, h); for (let i = 0; i < 8; i++) cil(u + Math.cos(i * PI / 4) * (r + 0.12), v + Math.sin(i * PI / 4) * (r + 0.12), 0.2, 2.2, bl, h); cil(u, v, r + 0.3, 0.3, bl, h + 2.4); E.dome(p[0], y0 + h + 2.7, p[1], r, C(V.cupula || 0x5a9a8a)); cil(u, v, 0.4, 1.1, bl, h + 2.6 + r); cil(u, v, 0.07, 1.6, oro, h + 3.7 + r); break; }
        case 'viento': { const H = h + 7; caja(u - w, u + w, v - w, v + w, h - 1, H, V.tinte); for (const g of [-1, 1]) for (const x of [-1.2, 0, 1.2]) { const e = v + g * (w + 0.04), s = u + g * (w + 0.04); cara(X(u + x - 0.35, e, H - 4.2), X(u + x + 0.35, e, H - 4.2), X(u + x + 0.35, e, H - 0.8), X(u + x - 0.35, e, H - 0.8), osc); cara(X(s, v + x - 0.35, H - 4.2), X(s, v + x + 0.35, H - 4.2), X(s, v + x + 0.35, H - 0.8), X(s, v + x - 0.35, H - 0.8), osc); } for (const y of [H - 5.4, H - 4.8]) for (const x of [-1.6, 0, 1.6]) caja(u + x - 0.07, u + x + 0.07, v - w - 0.7, v + w + 0.7, y, y + 0.14, C(0x6a4a30)); almenas(E, R(u - w, u + w, v - w, v + w), y0 + H, V.tinte); break; }
        case 'mural': { const vf = (f == null ? v : f) - 0.14, pal = [0xd8482e, 0xe0a83a, 0x2f8a8a, 0x2f5a86, 0xf4ecd8, 0x6a8a3a].map(C), b = 5; caja(u - b, u + b, vf, vf + 1.2, h - 0.2, h + 3, V.tinte); for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) { const x = u - b + 0.3 + i * 0.94, y = h + (j - 0.1) * 0.72, k = pal[(i * 7 + j * 11 + (i * j)) % 6]; if ((i + j) % 3) cara(X(x, vf - 0.03, y), X(x + 0.94, vf - 0.03, y), X(x + 0.94, vf - 0.03, y + 0.72), X(x, vf - 0.03, y + 0.72), k); else { const p = X(x, vf - 0.03, y), q = X(x + 0.94, vf - 0.03, y), s = X(x + 0.94, vf - 0.03, y + 0.72); mb.tri(p, q, s, k); mb.tri(s, q, p, k); } } break; }
        default: break;
      } };
    K.portal = (v) => { if (V.portal === 1) { for (const g of [-1, 1]) { cil(g * 2.3, v, 0.24, 3.5, V.coluC); caja(g * 2.3 - 0.4, g * 2.3 + 0.4, v - 0.4, v + 0.4, 0, 0.35, V3.tint('piedra', 0)); } caja(-2.9, 2.9, v - 0.16, v + 0.16, 2.7, 3, V.coluC); tejado(E, R(-2.9, 2.9, v - 0.5, v + 0.5), y0 + 3.5, { col: V.tejaC, vuelo: 0.7, alza: 0.45, pot: 1.5, alto: 0.95 }); } else if (V.portal === 2) { for (const g of [-1, 1]) caja(g * 2.4 - 0.5, g * 2.4 + 0.5, v - 0.45, v + 0.45, 0, 3.2, V.tinte); caja(-2.9, 2.9, v - 0.45, v + 0.45, 3.2, 3.9, V.tinte); caja(-3.1, 3.1, v - 0.6, v + 0.6, 3.9, 4.1, bl); } };
    K.disco = disco; K.caja = caja; K.cil = cil; K.cara = cara; K.X = X; return K;
  }

  /* ---------- plantas de escuela y ayuntamiento. Devuelve false si no cabe (el edificio de siempre, con la piel de la región) ---------- */
  function planta(E, def, SV, H) {
    const V = SV.reg, esc = def.m !== 'ayuntamiento'; if (!V) return false; const { P, R, y0, hw, hd, fy, puerta } = H, K = piezas(E, H, V), u0 = -hw + 2.5, u1 = hw - 2.5, v0 = -hd + fy + 2.2, v1 = hd - 2.5, W = u1 - u0, D = v1 - v0; if (W < 24 || D < 14) return false;
    const n = esc ? def.c.pisos : 3, fh = esc ? 3.6 : 4.5, h = n * fh, ces = V3.tint('hojaClara', -0.02), pav = V3.tint('concreto', 0.2), tr = (u, v, s) => { const p = P(u, v); E.tree(p[0], p[1], s || 0.8); };
    const cuerpo = (a, b, c, d, pis) => { const p = R(a, b, c, d), q = (pis || n) * fh; E.base(p, y0); if (TEJADO[V.techo]) { E.facade(p, y0, y0 + q, V.fac, V.tinte, fh); E.hip(p, y0 + q, 2, V.tejaC); } else E.block(p, y0, y0 + q, { fac: V.fac, tint: V.tinte, floorH: fh }); return p; };
    const cancha = (a, b, c, d) => { if (b - a < 9 || d - c < 9) return; E.flat(R(a, b, c, d), y0 + 0.09, C(0xc9744c)); const bl = V3.col('lineaBlanca'); for (const q of [[a + 0.5, b - 0.5, c + 0.5, c + 0.62], [a + 0.5, b - 0.5, d - 0.62, d - 0.5], [a + 0.5, a + 0.62, c + 0.5, d - 0.5], [b - 0.62, b - 0.5, c + 0.5, d - 0.5], [(a + b) / 2 - 0.06, (a + b) / 2 + 0.06, c + 0.5, d - 0.5]]) E.flat(R(...q), y0 + 0.12, bl); };
    const oj = V.frente === 'ojivas' || V.frente === 'iwan', arcos = ['arcada', 'ojivas', 'iwan'].includes(V.frente); let pl = V.p; if (pl === 'patio' && (W < 30 || D < 27)) pl = W > 40 ? 'barra' : 'l'; const ft = V3.clamp(D * 0.3, 7, 11), m = 0;
    let techoF = v0 + ft / 2; const pasaje = (a, b, c, d) => { /* corredor cubierto entre cuerpos */ E.flat(R(a, b, c, d), y0 + 0.12, pav); const lat = d - c > b - a, L = lat ? d - c : b - a, k = Math.max(1, Math.round(L / 3.5)); for (let i = 0; i <= k; i++) for (const s of [0, 1]) { const u = lat ? (s ? b - 0.15 : a + 0.15) : a + (b - a) * i / k, v = lat ? c + (d - c) * i / k : (s ? d - 0.15 : c + 0.15); K.cil(u, v, 0.12, 2.8, V.coluC); } if (TEJADO[V.techo]) tejado(E, R(a, b, c, d), y0 + 2.8, { col: V.tejaC, vuelo: 0.4, alto: 0.8 }); else K.caja(a - 0.2, b + 0.2, c - 0.2, d + 0.2, 2.8, 3, V.coluC); };
    if (pl === 'patio') {
      const e = V3.clamp(Math.min(W, D) * 0.25, 7, 10), f = cuerpo(u0, u1, v0, v0 + e); puerta(f); cuerpo(u0, u0 + e, v0 + e, v1 - e, Math.max(1, n - 1)); cuerpo(u1 - e, u1, v0 + e, v1 - e, Math.max(1, n - 1)); cuerpo(u0, u1, v1 - e, v1, Math.max(1, n - 1)); techoF = v0 + e / 2;
      const a = u0 + e, b = u1 - e, c = v0 + e, d = v1 - e, g = V.techo === 'curvo'; E.flat(R(a, b, c, d), y0 + 0.08, g ? C(0xd9d3c2) : oj ? C(0xe0cfa8) : ces);
      if (d - c > 9) { if (arcos) { K.arcada(a + 2.5, b - 2.5, c, 3.4, oj, -1); K.arcada(a + 2.5, b - 2.5, d, 3.4, oj, 1); K.arcadaLat(c, d, a, 3.4, oj, 1); K.arcadaLat(c, d, b, 3.4, oj, -1); } else for (const [x, s] of [[c, -1], [d, 1]]) { K.cobertizo(a, b, x, 3.6, 2.2, V.tejaC, 0, s); for (let u = a + 0.6; u < b; u += 3.6) K.cil(u, x - s * 2, 0.16, 2.9, V.coluC); } }
      const cv = (c + d) / 2, cu = (a + b) / 2, r = Math.min(2.2, (d - c) * 0.16); E.flat(R(cu - 1, cu + 1, c, d), y0 + 0.11, pav); E.flat(R(a, b, cv - 1, cv + 1), y0 + 0.11, pav);
      if (g) { for (const [q, s] of [[-0.3, 1], [0.32, 0.8]]) { const u = cu + (b - a) * q; E.flat(R(u - 2.4, u + 2.4, cv + 1.6, cv + 3.6), y0 + 0.12, ces); tr(u, cv + 2.6, s); K.caja(u + 1.2, u + 2.2, cv + 1.8, cv + 2.6, 0, 0.7, C(0x7a7a74)); } K.caja(cu - 0.35, cu + 0.35, cv - 0.35, cv + 0.35, 0, 1.3, C(0x9a9a92)); tejado(E, R(cu - 0.45, cu + 0.45, cv - 0.45, cv + 0.45), y0 + 1.9, { col: C(0x8a8a84), vuelo: 0.3, alza: 0.15, pot: 1.4, alto: 0.4 }); K.caja(cu - 0.28, cu + 0.28, cv - 0.28, cv + 0.28, 1.3, 1.9, C(0xf0d890)); }
      else { K.cil(cu, cv, r, 0.6, V.coluC); K.cil(cu, cv, r - 0.25, 0.08, C(0x4aa8c8), 0.58); K.cil(cu, cv, 0.3, 1.5, V.coluC); K.cil(cu, cv, 0.9, 0.15, V.coluC, 1.4); for (const [p, q] of [[-0.3, -0.28], [0.3, 0.28], [-0.3, 0.28], [0.3, -0.28]]) if (d - c > 14) tr(cu + (b - a) * p, cv + (d - c) * q, 0.65); }
    } else if (pl === 'barra') {
      const f = cuerpo(u0, u1, v0, v0 + ft + 1); puerta(f); techoF = v0 + (ft + 1) / 2; const c = v0 + ft + 1; if (v1 - c > 13) { const g = u0 + W * 0.34; cuerpo(u0, g, c + 3.5, v1, esc ? 2 : n - 1); pasaje(u0 + 3, u0 + 6.2, c, c + 3.5); cancha(g + 2, u1, c + 2, v1); } else if (v1 - c > 4) E.flat(R(u0, u1, c, v1), y0 + 0.08, ces);
    } else if (pl === 'pabellones') {
      const e = Math.min(8.5, W * 0.2), c = v0 + ft + 3.4, f = cuerpo(u0, u1, v0, v0 + ft, Math.max(1, n - (esc ? 1 : 0))); puerta(f); const k = v1 - c > 9 ? (W > 50 ? 3 : 2) : 0; E.flat(R(u0, u1, v0 + ft, v1), y0 + 0.07, ces);
      for (let i = 0; i < k; i++) { const a = u0 + (W - e) * i / Math.max(1, k - 1); cuerpo(a, a + e, c, v1); pasaje(a + e / 2 - 1.5, a + e / 2 + 1.5, v0 + ft, c); if (i) { const b = a - ((W - e) / (k - 1) - e) / 2; tr(b, (c + v1) / 2, 0.8); if (k === 2) cancha(b - 7, b + 7, c + 1, v1 - 1); } }
    } else { /* U o L */
      const e = Math.min(11, W * 0.22), f = cuerpo(u0, u1, v0, v0 + ft); puerta(f); cuerpo(u0, u0 + e, v0 + ft, v1); if (pl === 'u') cuerpo(u1 - e, u1, v0 + ft, v1); const a = u0 + e + 1, b = pl === 'u' ? u1 - e - 1 : u1; if (esc) cancha(a, b, v0 + ft + 1, v1); else E.flat(R(a, b, v0 + ft + 1, v1), y0 + 0.08, pav);
      if (arcos && b - a > 12) K.arcada(a, b, v0 + ft, 3.3, oj, -1);
    }
    const nf = pl === 'pabellones' && esc ? Math.max(1, n - 1) : n; K.frente(u0, u1, v0, fh - 0.1, nf); K.torre(m, V.torre === 'campanario' || V.torre === 'viento' ? techoF + 1 : techoF, nf * fh + (TEJADO[V.techo] ? (V.techo === 'curvo' ? 1.6 : 1) : 0.9) * (V.torre === 'espadana' || V.torre === 'gablete' || V.torre === 'mural' ? 0.2 : 1), v0, esc ? 4.6 : 6.4); K.portal(-hd + 1.1);
    if (V.portal !== 1 || V.techo !== 'curvo') { /* letrero sobre la entrada */ }
    return true;
  }
  /* policía, bomberos y salud conservan su distribución y reciben el frente y la torre de la región */
  function adorno(E, def, SV, H) {
    const V = SV.reg; if (!V) return; const { hw, hd, fy } = H, c = def.c, K = piezas(E, H, V), h = c.pisos * 3.6, v = -hd + fy, u0 = -hw + 2, u1 = hw - 2;
    if (c.tipo === 'policia') { K.frente(u0, u1, v - 0.05, 3.5, 1); if (hw > 16 && !['mural', 'nada', 'espadana', 'gablete'].includes(V.torre)) K.torre(hw - 6, v + 4, h + 0.9, v, 4.2); else if (hw > 16) K.torre(0, v + 3, h + (TEJADO[V.techo] ? 0.5 : 0.2), v); }
    else if (c.tipo === 'bomberos') { const t = V.torre; if (hw > 12) { K.caja(hw - 7.2, hw - 2.6, -2.3, 2.3, h - 0.5, h + 7.4, V.tinte); const q = { ...V, torre: ['pagoda', 'campanario', 'viento', 'reloj', 'linterna'].includes(t) ? t : 'campanario' }; piezas(E, H, q).torre(hw - 4.9, 0, h + (q.torre === 'campanario' || q.torre === 'viento' ? 1.5 : 7.4), null, 4.7); } }
    else if (c.tipo === 'salud') { if (hw > 14) for (const [a, b] of [[u0, -10], [10, u1]]) if (V.frente !== 'portico' && V.frente !== 'iwan') K.frente(a, b, v - 0.05, 3.4, Math.min(c.pisos, 2)); }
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
    const col = V ? V.coluC : C(0xf2f2ee), cu = V && TEJADO[V.techo];
    if (t.r.length === 1 && t.g < 9 && t.w > 3.4) { /* cerca: cuerpo cerrado con el mismo muro y techo, a la altura del más bajo */
      const h = Math.max(3.4, Math.min(t.m[4], t.k[4], 7.2)), e = Math.min(t.w, 7) / 2, q = t.r[0], r = t.lat ? [(q[0] + q[1]) / 2 - e, (q[0] + q[1]) / 2 + e, q[2] - 0.4, q[3] + 0.4] : [q[0] - 0.4, q[1] + 0.4, (q[2] + q[3]) / 2 - e, (q[2] + q[3]) / 2 + e], p = R(...r), f = V ? V.fac : (it.def.c && it.def.c.fac) || 'concreto', ti = V ? V.tinte : C((it.def.c && it.def.c.tint) || 0xffffff);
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
