/* Vallesol v3 — tipos de puente y pasos elevados.
   Cada tramo de vía que cruza agua o va elevado lleva un estilo (seg.pu). Aquí se dibuja la estructura de cada estilo
   (pilares, arcos, cables, cerchas) a partir de la cinta de la vía. Todo es geometría propia: nada de mallas externas. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, { WL } = V3.CFG;
  /* f = multiplicador de costo del tramo, max = largo máximo sobre agua (m), min = largo mínimo para que se vea el estilo completo */
  V3.PUENTES = {
    viga: { nombre: 'Viga de concreto', icon: '🌉', f: 1, max: 360, min: 0, desc: 'Losa sobre pilares cada 24 m. Barato y sirve para casi todo.' },
    cajon: { nombre: 'Cajón de concreto', icon: '🟫', f: 1.4, max: 480, min: 20, desc: 'Viga hueca de canto grueso con pilares espaciados. Vanos largos y limpios.' },
    arco_concreto: { nombre: 'Arco de concreto', icon: '🌈', f: 1.8, max: 300, min: 36, desc: 'Arcos de concreto bajo la calzada con columnas cortas hasta el tablero.' },
    arcos_piedra: { nombre: 'Arcos de piedra', icon: '🏛️', f: 2.2, max: 280, min: 30, desc: 'Viaducto de mampostería con arcos de medio punto. Aspecto antiguo.' },
    caballete: { nombre: 'Caballete de madera', icon: '🪵', f: 0.7, max: 150, min: 12, desc: 'Marcos de postes de madera con tirantes en X. Barato y corto.' },
    celosia: { nombre: 'Celosía de acero', icon: '🔩', f: 1.9, max: 420, min: 36, desc: 'Cerchas laterales de acero con diagonales. Resistente y de largo alcance.' },
    atirantado: { nombre: 'Atirantado', icon: '🗼', f: 3, max: 700, min: 70, desc: 'Pilones altos con cables en abanico hasta el tablero.' },
    colgante: { nombre: 'Colgante', icon: '🌁', f: 3.6, max: 950, min: 110, desc: 'Dos torres, cables principales y péndolas. Los vanos más largos.' },
    arco_acero: { nombre: 'Arco de acero', icon: '⭕', f: 2.6, max: 500, min: 48, desc: 'Arcos de acero sobre la calzada con péndolas verticales.' },
    flotante: { nombre: 'Puente flotante', icon: '⛴️', f: 1.2, max: 260, min: 24, desc: 'Tablero bajo sobre pontones de acero que flotan, como el Puente Flotante del Ozama. Se tolera en ríos anchos y tranquilos.' },
    peatonal: { nombre: 'Pasarela peatonal', icon: '🚶', f: 0.8, max: 260, min: 0, desc: 'Tablero delgado con barandilla de vidrio. Se usa solo con paseos peatonales.' },
  };
  V3.PUENTES_ORDEN = ['viga', 'cajon', 'arco_concreto', 'arcos_piedra', 'caballete', 'celosia', 'atirantado', 'colgante', 'arco_acero', 'flotante', 'peatonal'];
  /* estilo automático de los puentes de la región (autopistas y carreteras): según el largo sobre agua y la posición */
  V3.puenteAuto = function (largoAgua, x, z) {
    const h = (Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1);
    if (largoAgua < 70) return h < 0.6 ? 'viga' : 'cajon';
    if (largoAgua < 150) return h < 0.4 ? 'arco_concreto' : h < 0.75 ? 'celosia' : 'cajon';
    if (largoAgua < 300) return h < 0.5 ? 'arco_acero' : 'atirantado';
    return h < 0.5 ? 'colgante' : 'atirantado';
  };

  const P = V3.Puentes = {};
  const hex = (n) => V3.col(n);
  const COL = { talud: hex(V3.PAL.c_6c7a42), piedra: hex(V3.PAL.c_b9b2a0), piedraOsc: hex(V3.PAL.c_8d8778), madera: hex(V3.PAL.c_6f4f37), maderaOsc: hex(V3.PAL.c_57402e), acero: hex(V3.PAL.c_5b7280), azul: hex(V3.PAL.c_4d6d8c), naranja: hex(V3.PAL.c_b8472c), cable: hex(V3.PAL.c_e1ded3), vidrio: hex(V3.PAL.vidrioAzul), metal: hex(V3.PAL.c_9aa3ab) };
  /* estilo del tablero por tipo: canto (m), forma, color, si lleva parapeto */
  const TABLERO = {
    viga: { d: 1.1 }, cajon: { d: 2.4, taper: true }, arco_concreto: { d: 0.9 }, arcos_piedra: { d: 1.0, sinCostado: true, col: COL.piedra, parCol: COL.piedra },
    caballete: { d: 0.8, col: COL.madera, parCol: COL.madera }, celosia: { d: 1.0, col: COL.acero, parap: false }, atirantado: { d: 1.8, taper: true },
    colgante: { d: 2.0, col: COL.naranja, parap: false }, arco_acero: { d: 1.3, col: COL.azul, parap: false }, peatonal: { d: 0.45, parap: false }, flotante: { d: 0.7, col: COL.acero },
  };

  P.dibujar = function (ch, c) {
    const p = ch.pts, n = p.length, { mb, P3, lf, hw, mundo, conc, oscuro, SP } = c, rail = ch.cls === 'rail';
    const H = (x, z) => mundo.heightAt(x, z), mojado = (q) => H(q.x, q.z) < WL + 0.4;
    let pu = V3.PUENTES[ch.pu] ? ch.pu : 'viga';
    if (!rail && ch.tp.carriles === 0 && pu === 'viga') pu = 'peatonal';
    if (pu === 'peatonal' && ch.tp.carriles > 0) pu = 'viga';
    const info = V3.PUENTES[pu];
    /* zonas donde cabe la estructura completa: sobre agua o con luz libre de 3,2 m o más */
    const zona = p.map((q) => !!q.bridge && (mojado(q) || q.y - H(q.x, q.z) >= 3.2));
    const runs = [], segRun = new Array(n).fill(null);
    if (pu !== 'viga') for (let i = 0; i < n; i++) { if (!zona[i]) continue; let j = i; while (j + 1 < n && zona[j + 1]) j++; const L = p[j].s - p[i].s; if (L >= info.min && j > i) { const r = { a: i, b: j, s0: p[i].s, s1: p[j].s, L }; runs.push(r); for (let k = i; k < j; k++) segRun[k] = r; } i = j; }
    /* ---------- utilidades ---------- */
    const at = (s) => {
      let i = Math.min(n - 2, Math.max(0, Math.floor(s / SP))); while (i > 0 && p[i].s > s) i--; while (i < n - 2 && p[i + 1].s < s) i++;
      const A = p[i], B = p[i + 1], t = V3.clamp((s - A.s) / ((B.s - A.s) || 1), 0, 1); let tx = A.tx + (B.tx - A.tx) * t, tz = A.tz + (B.tz - A.tz) * t; const l = Math.hypot(tx, tz) || 1;
      return { x: A.x + (B.x - A.x) * t, z: A.z + (B.z - A.z) * t, y: A.y + (B.y - A.y) * t, tx: tx / l, tz: tz / l, s };
    };
    const pos = (q, off, dy) => [q.x - q.tz * off, q.y + lf + (dy || 0), q.z + q.tx * off]; /* dy medido desde la superficie del tablero */
    const sue = (q, off) => H(q.x - q.tz * off, q.z + q.tx * off) - 0.4;
    /* barra de sección cuadrada entre dos puntos */
    const barra = (A, B, w, col) => {
      let dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2]; const l = Math.hypot(dx, dy, dz); if (l < 1e-4) return; dx /= l; dy /= l; dz /= l;
      let rx = 0, ry = 1, rz = 0; if (Math.abs(dy) > 0.95) { rx = 1; ry = 0; }
      let ux = dy * rz - dz * ry, uy = dz * rx - dx * rz, uz = dx * ry - dy * rx; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
      let vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux; const h = w / 2;
      const C = (O, a, b) => [O[0] + ux * h * a + vx * h * b, O[1] + uy * h * a + vy * h * b, O[2] + uz * h * a + vz * h * b];
      const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4]; mb.quad(C(A, a[0], a[1]), C(A, b[0], b[1]), C(B, b[0], b[1]), C(B, a[0], a[1]), col, 1, 1); }
    };
    /* pilar orientado con la vía: ancho transversal wa, largo wl */
    let pilar = (q, off, wa, wl, y0, y1, col) => {
      const cx = q.x - q.tz * off, cz = q.z + q.tx * off, ux = q.tx, uz = q.tz, vx = -q.tz, vz = q.tx, a = wl / 2, b = wa / 2;
      const K = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [cx + ux * a * i + vx * b * j, cz + uz * a * i + vz * b * j]);
      for (let k = 0; k < 4; k++) { const A = K[k], B = K[(k + 1) % 4]; mb.quad([A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], col, 1, 1); }
    };
    /* zapata: base de concreto más ancha y baja en el pie de cada pilar alto (se ve asentado al suelo, no clavado) */
    const pilar0 = pilar;
    pilar = (q, off, wa, wl, y0, y1, col) => {
      { const Es = V3.Estructura; if (Es && Es.j) { const cx = q.x - q.tz * off, cz = q.z + q.tx * off, d = Es.desplazar(cx, cz, q.tx, q.tz, Math.max(wa, wl) / 2 + 0.3, ch, 7); if (d === null) return; if (d) { q = Object.assign({}, q, { x: q.x + q.tx * d, z: q.z + q.tz * d }); y0 += H(q.x - q.tz * off, q.z + q.tx * off) - H(cx, cz); } } } /* regla única de apoyos (estructura.js): sin lote, edificio, servicio ni calzada debajo; si no cabe se corre a lo largo de la vía y si no hay sitio se quita */
      pilar0(q, off, wa, wl, y0, y1, col);
      if (y1 - y0 > 3) { const cx = q.x - q.tz * off, cz = q.z + q.tx * off, g = H(cx, cz); pilar0(q, off, wa + 1.2, wl + 1.2, Math.min(y0, g - 0.6), g + 0.45, V3.tint(V3.PAL.c_8f8c84, 0)); }
    };
    const fondo = (q, off) => Math.min(sue(q, off), q.y + lf - 1);
    /* ---------- tablero (todas las vías con puente) ---------- */
    let antRampa = false;
    for (let i = 0; i < n - 1; i++) {
      const q0 = p[i], q1 = p[i + 1]; if (!q0.bridge && !q1.bridge) continue;
      const run = segRun[i], st = run ? TABLERO[pu] : { d: 1.1 };
      const d = st.d, col = st.col || conc, parCol = st.parCol || conc;
      const rampa = !run && !mojado(q0) && (q0.y - H(q0.x, q0.z) < 3.2 || q1.y - H(q1.x, q1.z) < 3.2); /* el relleno llega hasta donde el tablero ya da luz libre: antes el último tramo de la rampa quedaba flotando */
      for (const sd of [-1, 1]) {
        const o = sd * hw, a = P3(q0, o, lf), b = P3(q1, o, lf);
        if (!st.sinCostado) {
          let a2, b2;
          if (rampa) { /* terraplén en talud 1,6:1 con hierba, no muro vertical */
            const ya = Math.min(H(a[0], a[2]) - 0.3, a[1] - 0.25), yb = Math.min(H(b[0], b[2]) - 0.3, b[1] - 0.25), ea = (a[1] - ya) * 1.6, eb = (b[1] - yb) * 1.6;
            if (hw < 8.5) a2 = P3(q0, o + sd * 0.35, 0), a2[1] = ya, b2 = P3(q1, o + sd * 0.35, 0), b2[1] = yb; /* calle local: muro de contención casi vertical, ocupa menos suelo que el talud */
            else { a2 = P3(q0, o + sd * ea, 0); a2[1] = ya; b2 = P3(q1, o + sd * eb, 0); b2[1] = yb; }
          }
          else if (st.taper) { a2 = P3(q0, sd * hw * 0.72, lf - d); b2 = P3(q1, sd * hw * 0.72, lf - d); }
          else { a2 = P3(q0, o, lf - d); b2 = P3(q1, o, lf - d); }
          const cc = rampa ? (hw < 8.5 ? conc : COL.talud) : col;
          if (sd > 0) mb.quad(a, b, b2, a2, cc, 1, 1); else mb.quad(b, a, a2, b2, cc, 1, 1);
        }
        if (!rail && st.parap !== false) {
          const a3 = P3(q0, o, lf + 0.9), b3 = P3(q1, o, lf + 0.9); if (sd > 0) mb.quad(a3, b3, b, a, parCol, 1, 1); else mb.quad(b3, a3, a, b, parCol, 1, 1);
          /* barrera tipo New Jersey: cara interior, tapa y zócalo claro */
          const oi = sd * (hw - 0.5), a4 = P3(q0, oi, lf + 0.9), b4 = P3(q1, oi, lf + 0.9), a5 = P3(q0, oi, lf), b5 = P3(q1, oi, lf);
          if (sd > 0) { mb.quad(a4, a3, b3, b4, V3.tint(V3.PAL.c_b9b6ac, 0), 1, 1); mb.quad(b5, b4, a4, a5, parCol, 1, 1); } else { mb.quad(a3, a4, b4, b3, V3.tint(V3.PAL.c_b9b6ac, 0), 1, 1); mb.quad(a5, a4, b4, b5, parCol, 1, 1); }
        }
      }
      if (!rampa && !st.sinCostado) { const w = st.taper ? hw * 0.72 : hw; mb.quad(P3(q0, -w, lf - d), P3(q1, -w, lf - d), P3(q1, w, lf - d), P3(q0, w, lf - d), st.col ? V3.tint(st.col.getHex(), -0.3) : oscuro, 1, 1); }
      /* suelo bajo el viaducto: losa de grava/concreto oscura con la sombra del tablero, en vez de tierra suelta */
      if (!rail && zona[i] && zona[i + 1] && !mojado(q0) && !mojado(q1)) {
        const w = hw + 2.2, y = (q, o) => H(q.x - q.tz * o, q.z + q.tx * o) + 0.14, g = (q, o) => [q.x - q.tz * o, y(q, o), q.z + q.tx * o], sc = V3.tint(V3.PAL.c_5d5a53, 0);
        mb.quad(g(q0, -w), g(q1, -w), g(q1, w), g(q0, w), sc, 1, 1); mb.quad(g(q0, w), g(q1, w), g(q1, -w), g(q0, -w), sc, 1, 1);
      }
      if (!run && !rampa && q0.bridge && q0.y - H(q0.x, q0.z) >= 3 && (antRampa || Math.round(q0.s / SP) % 8 === 0)) { /* también un pilar donde acaba el relleno: el primer vano no queda colgando */ /* pilares de la viga sencilla */
        for (const sd of [-1, 1]) pilar(q0, sd * hw * 0.55, 1.4, 1.4, sue(q0, sd * hw * 0.55), q0.y + lf - 1.1, conc);
      }
      antRampa = rampa;
    }
    /* ---------- estructura de cada estilo ---------- */
    for (const r of runs) {
      const { s0, s1, L } = r, bot = (q) => q.y + lf - TABLERO[pu].d;
      if (pu === 'cajon') {
        const k = Math.ceil(L / 34); for (let j = 1; j < k; j++) { const q = at(s0 + L * j / k); pilar(q, 0, 2.2, 1.8, fondo(q, 0), bot(q), conc); }
      } else if (pu === 'arco_concreto') {
        const k = Math.ceil(L / 34), S = L / k, off = hw * 0.62;
        for (let j = 0; j < k; j++) for (const sd of [-1, 1]) {
          const sa = s0 + S * j, qa = at(sa), qb = at(sa + S), ys = Math.min(fondo(qa, sd * off), fondo(qb, sd * off)), pts = [];
          for (let u = 0; u <= 10; u++) { const q = at(sa + S * u / 10), cr = bot(q) - 0.5, t = u / 10, y = ys + (cr - ys) * (1 - (2 * t - 1) * (2 * t - 1)); pts.push([q.x - q.tz * sd * off, Math.min(y, cr), q.z + q.tx * sd * off, q]); }
          for (let u = 0; u < 10; u++) barra(pts[u], pts[u + 1], 1.1, conc);
          for (let u = 2; u <= 8; u += 2) { const a = pts[u]; barra([a[0], a[1], a[2]], [a[0], bot(a[3]), a[2]], 0.55, conc); }
        }
        for (let j = 0; j <= k; j++) { const q = at(s0 + S * j); for (const sd of [-1, 1]) pilar(q, sd * hw * 0.62, 1.2, 1.2, fondo(q, sd * hw * 0.62), bot(q), conc); }
      } else if (pu === 'arcos_piedra') {
        const k = Math.ceil(L / 17), S = L / k, pw = 2.6, hh = (S - pw) / 2, ds = 0.8, nS = Math.ceil(L / ds);
        for (let j = 0; j < nS; j++) {
          const sa = s0 + j * L / nS, sb = s0 + (j + 1) * L / nS, sm = (sa + sb) / 2, qa = at(sa), qb = at(sb), qm = at(sm), kk = Math.min(k - 1, Math.floor((sm - s0) / S)), loc = sm - (s0 + S * kk) - S / 2;
          const bedC = Math.min(sue(qm, 0), bot(qm) - 1), ys = Math.max(bedC, bot(qm) - hh - 0.9), abierto = Math.abs(loc) < hh;
          const ya = abierto ? ys + Math.sqrt(Math.max(0, hh * hh - (loc - (sa - sm)) * (loc - (sa - sm)))) : bedC;
          const yb = abierto ? ys + Math.sqrt(Math.max(0, hh * hh - (loc + (sb - sm)) * (loc + (sb - sm)))) : bedC;
          const top = 0.9;
          for (const sd of [-1, 1]) {
            const A = pos(qa, sd * hw, 0), B = pos(qb, sd * hw, 0), a0 = [A[0], Math.min(ya, A[1] - 0.5), A[2]], b0 = [B[0], Math.min(yb, B[1] - 0.5), B[2]], aT = [A[0], A[1] + top, A[2]], bT = [B[0], B[1] + top, B[2]];
            if (sd > 0) mb.quad(a0, b0, bT, aT, COL.piedra, 1, 1); else mb.quad(b0, a0, aT, bT, COL.piedra, 1, 1);
            const o1 = sd * (hw - 0.5), o2 = sd * (hw + 0.05); mb.quad(pos(qa, o1, top), pos(qb, o1, top), pos(qb, o2, top), pos(qa, o2, top), COL.piedraOsc, 1, 1);
          }
          if (abierto) mb.quad([pos(qa, -hw, 0)[0], Math.min(ya, qa.y + lf - 0.5), pos(qa, -hw, 0)[2]], [pos(qb, -hw, 0)[0], Math.min(yb, qb.y + lf - 0.5), pos(qb, -hw, 0)[2]], [pos(qb, hw, 0)[0], Math.min(yb, qb.y + lf - 0.5), pos(qb, hw, 0)[2]], [pos(qa, hw, 0)[0], Math.min(ya, qa.y + lf - 0.5), pos(qa, hw, 0)[2]], COL.piedraOsc, 1, 1);
        }
      } else if (pu === 'flotante') {
        /* pontones de acero flotando: uno cada 13 m, con franja naranja de señal y cabos de amarre a la orilla */
        const k = Math.max(1, Math.round(L / 13));
        for (let j = 0; j <= k; j++) { const q = at(s0 + L * j / k), yt = bot(q) + 0.05, y0 = Math.min(WL - 0.9, yt - 1.5); pilar(q, 0, hw * 2 - 0.3, 6.5, y0, yt, COL.acero); pilar(q, 0, hw * 2 - 0.2, 6.6, Math.max(WL + 0.15, y0 + 0.2), Math.max(WL + 0.3, y0 + 0.5), COL.naranja); }
      } else if (pu === 'caballete') {
        const k = Math.max(1, Math.round(L / 6)), offs = hw < 5 ? [-0.72 * hw, 0.72 * hw] : [-0.78 * hw, 0, 0.78 * hw];
        for (let j = 0; j <= k; j++) {
          const q = at(s0 + L * j / k), yt = bot(q) - 0.1, bs = offs.map((o) => [q.x - q.tz * o * 1.12, fondo(q, o * 1.12), q.z + q.tx * o * 1.12]), ts = offs.map((o) => pos(q, o, -TABLERO[pu].d - 0.1));
          offs.forEach((o, m) => { barra(bs[m], ts[m], 0.42, COL.madera); });
          barra(pos(q, -hw * 0.94, -TABLERO[pu].d - 0.25), pos(q, hw * 0.94, -TABLERO[pu].d - 0.25), 0.5, COL.maderaOsc);
          for (let m = 0; m < offs.length - 1; m++) { const lo0 = [bs[m][0], bs[m][1] + 0.6, bs[m][2]], lo1 = [bs[m + 1][0], bs[m + 1][1] + 0.6, bs[m + 1][2]], hi0 = [ts[m][0], ts[m][1] - 0.8, ts[m][2]], hi1 = [ts[m + 1][0], ts[m + 1][1] - 0.8, ts[m + 1][2]]; barra(lo0, hi1, 0.2, COL.maderaOsc); barra(lo1, hi0, 0.2, COL.maderaOsc); }
          if (j < k) { const q2 = at(s0 + L * (j + 1) / k); for (const o of [offs[0], offs[offs.length - 1]]) { const a = [q.x - q.tz * o * 1.12, fondo(q, o * 1.12) + 0.7, q.z + q.tx * o * 1.12], b = pos(q2, o, -TABLERO[pu].d - 0.9), a2 = pos(q, o, -TABLERO[pu].d - 0.9), b2 = [q2.x - q2.tz * o * 1.12, fondo(q2, o * 1.12) + 0.7, q2.z + q2.tx * o * 1.12]; if (yt - a[1] > 2.5) { barra(a, b, 0.16, COL.maderaOsc); barra(b2, a2, 0.16, COL.maderaOsc); } } }
        }
      } else if (pu === 'celosia') {
        const k = Math.max(2, Math.round(L / 6)), Ht = 6, oo = hw + 0.35;
        for (const sd of [-1, 1]) for (let j = 0; j <= k; j++) {
          const q = at(s0 + L * j / k), hj = (j === 0 || j === k) ? Ht * 0.6 : Ht, bo = pos(q, sd * oo, 0.35), to = pos(q, sd * oo, hj);
          barra(bo, to, 0.4, COL.acero);
          if (j < k) {
            const q2 = at(s0 + L * (j + 1) / k), h2 = (j + 1 === k) ? Ht * 0.6 : Ht, bo2 = pos(q2, sd * oo, 0.35), to2 = pos(q2, sd * oo, h2);
            barra(bo, bo2, 0.55, COL.acero); barra(to, to2, 0.55, COL.acero);
            if (j % 2 === 0) barra(bo, to2, 0.3, COL.acero); else barra(to, bo2, 0.3, COL.acero);
          }
        }
        for (let j = 0; j <= k; j += 2) { const q = at(s0 + L * j / k), hj = (j === 0 || j === k) ? Ht * 0.6 : Ht; barra(pos(q, -oo, hj), pos(q, oo, hj), 0.35, COL.acero); }
        const m = Math.ceil(L / 60); for (let j = 1; j < m; j++) { const q = at(s0 + L * j / m); for (const sd of [-1, 1]) pilar(q, sd * hw * 0.6, 1.6, 1.6, fondo(q, sd * hw * 0.6), bot(q), conc); }
      } else if (pu === 'atirantado') {
        const m = L < 220 ? 1 : Math.round(L / 200), Sp = L / m, Ht = V3.clamp(Sp * 0.28, 16, 34), oo = hw + 1.1;
        for (let j = 0; j < m; j++) {
          const sp = s0 + Sp * (j + 0.5), q = at(sp), yTop = q.y + lf + Ht;
          for (const sd of [-1, 1]) { barra([q.x - q.tz * sd * oo, fondo(q, sd * oo), q.z + q.tx * sd * oo], [q.x - q.tz * sd * oo, yTop, q.z + q.tx * sd * oo], 1.9, conc); }
          barra([q.x - q.tz * oo, yTop - 1, q.z + q.tx * oo], [q.x + q.tz * oo, yTop - 1, q.z - q.tx * oo], 1.4, conc);
          barra([q.x - q.tz * oo, q.y + lf + 4.8, q.z + q.tx * oo], [q.x + q.tz * oo, q.y + lf + 4.8, q.z - q.tx * oo], 1.2, conc);
          pilar(q, 0, 3.4, 2.6, fondo(q, 0), bot(q), conc);
          for (const dir of [-1, 1]) for (let kk = 0; kk < 8; kk++) {
            const ds = 7 + 6.5 * kk, sa = sp + dir * ds; if (sa < s0 + 1 || sa > s1 - 1 || ds > Sp / 2 - 2) continue;
            const qd = at(sa), ya = yTop - 1.6 - kk * 1.15;
            for (const sd of [-1, 1]) barra([q.x - q.tz * sd * oo, ya, q.z + q.tx * sd * oo], [qd.x - qd.tz * sd * (hw - 0.3), qd.y + lf + 0.3, qd.z + qd.tx * sd * (hw - 0.3)], 0.17, COL.cable);
          }
        }
      } else if (pu === 'colgante') {
        const ta = s0 + L * 0.12, tb = s0 + L * 0.88, Ht = V3.clamp(L * 0.17, 18, 34), oo = hw + 0.5, qa = at(ta), qb = at(tb);
        const yA = qa.y + lf + Ht, yB = qb.y + lf + Ht, yMed = (at((ta + tb) / 2).y + lf + 2.8), sag = (yA + yB) / 2 - yMed;
        for (const q of [qa, qb]) {
          const yT = q.y + lf + Ht;
          for (const sd of [-1, 1]) barra([q.x - q.tz * sd * oo, fondo(q, sd * oo), q.z + q.tx * sd * oo], [q.x - q.tz * sd * oo, yT + 0.6, q.z + q.tx * sd * oo], 1.7, COL.naranja);
          barra([q.x - q.tz * oo, yT - 1.5, q.z + q.tx * oo], [q.x + q.tz * oo, yT - 1.5, q.z - q.tx * oo], 1.2, COL.naranja);
          if (Ht > 22) barra([q.x - q.tz * oo, yT - 11, q.z + q.tx * oo], [q.x + q.tz * oo, yT - 11, q.z - q.tx * oo], 1.0, COL.naranja);
        }
        const cab = (s) => { const q = at(s); let y; if (s <= ta) { const u = (s - s0) / (ta - s0), y0 = at(s0).y + lf + 2.4; y = y0 + (yA - y0) * u - 1.4 * 4 * u * (1 - u); } else if (s >= tb) { const u = (s - tb) / (s1 - tb), y1 = at(s1).y + lf + 2.4; y = yB + (y1 - yB) * u - 1.4 * 4 * u * (1 - u); } else { const u = (s - ta) / (tb - ta); y = yA + (yB - yA) * u - sag * 4 * u * (1 - u); } return y; };
        const stp = 3, nn = Math.ceil(L / stp);
        for (const sd of [-1, 1]) {
          let prev = null;
          for (let j = 0; j <= nn; j++) { const s = s0 + L * j / nn, q = at(s), cur = [q.x - q.tz * sd * oo, cab(s), q.z + q.tx * sd * oo]; if (prev) barra(prev, cur, 0.55, COL.naranja); prev = cur; }
          for (let s = s0 + 5; s < s1 - 3; s += 6) { if (Math.abs(s - ta) < 3 || Math.abs(s - tb) < 3) continue; const q = at(s); barra([q.x - q.tz * sd * oo, cab(s), q.z + q.tx * sd * oo], [q.x - q.tz * sd * oo, q.y + lf + 0.4, q.z + q.tx * sd * oo], 0.14, COL.naranja); }
        }
        for (const s of [ta, tb]) { const q = at(s); pilar(q, 0, 3.0, 2.4, fondo(q, 0), bot(q), conc); }
      } else if (pu === 'arco_acero') {
        const k = Math.ceil(L / 120), S = L / k, Ra = V3.clamp(S * 0.2, 6, 26), oo = hw + 0.4;
        for (let j = 0; j < k; j++) {
          const sa = s0 + S * j, nA = 14;
          for (const sd of [-1, 1]) {
            let prev = null;
            for (let u = 0; u <= nA; u++) { const t = u / nA, q = at(sa + S * t), y = q.y + lf + 0.4 + Ra * (1 - (2 * t - 1) * (2 * t - 1)), cur = [q.x - q.tz * sd * oo, y, q.z + q.tx * sd * oo]; if (prev) barra(prev, cur, 0.95, COL.azul); prev = cur; if (u > 0 && u < nA && u % 1 === 0 && S > 30) { barra(cur, [cur[0], q.y + lf + 0.4, cur[2]], 0.14, COL.cable); } }
          }
          for (const t of [0.3, 0.4, 0.5, 0.6, 0.7]) { const q = at(sa + S * t), y = q.y + lf + 0.4 + Ra * (1 - (2 * t - 1) * (2 * t - 1)); barra([q.x - q.tz * oo, y, q.z + q.tx * oo], [q.x + q.tz * oo, y, q.z - q.tx * oo], 0.5, COL.azul); }
        }
        for (let j = 1; j < k; j++) { const q = at(s0 + S * j); pilar(q, 0, hw * 1.3, 2.4, fondo(q, 0), bot(q), conc); }
      } else if (pu === 'peatonal') {
        for (let i = r.a; i < r.b; i++) {
          const q0 = p[i], q1 = p[i + 1];
          for (const sd of [-1, 1]) {
            const o = sd * (hw - 0.12), A = pos(q0, o, 0.25), B = pos(q1, o, 0.25), A2 = pos(q0, o, 1.15), B2 = pos(q1, o, 1.15);
            mb.quad(A, B, B2, A2, COL.vidrio, 1, 1); barra(A2, B2, 0.12, COL.metal);
            if (i % 2 === 0) barra(pos(q0, o, 0), pos(q0, o, 1.2), 0.09, COL.metal);
          }
        }
        const k = Math.ceil(L / 26); for (let j = 1; j < k; j++) { const q = at(s0 + L * j / k); pilar(q, 0, 1.2, 1.0, fondo(q, 0), bot(q), conc); }
      }
    }
  };
})();
