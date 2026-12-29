/* Vallesol v3 — gente: figuras humanas articuladas (cabeza, pelo, torso, dos piernas y dos brazos que se mueven) con varios tipos de peatón,
   y las escenas con bicicleta, perro, cochecito, bolsas, mochila y casco. Todo va en InstancedMesh (una malla por pieza), así que cuesta casi nada.
   La usan el tráfico (peatones y ciclistas, autos.js) y las obras (obreros, obras.js). También entra y sale de los edificios por sus puertas.
   API: V3.Gente.nuevo(rnd) -> campos para el peatón · avanza(p, dt, v) · ini() / fig(f) / fin() · vida(tráfico, p, dt) · dentro(tráfico, dt). */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, rnd = Math.random;
  const C = (h) => new T.Color(h);
  const PIEL = [0xf1c9a5, 0xe0ac86, 0xc68a62, 0xb07a52, 0x9a6440, 0x8a5636].map(C);
  const PELO = [0x15110e, 0x2a1c12, 0x4a2e1a, 0x8a5a2b, 0xc9a060, 0xa8421f, 0x8a8a88, 0xe8e6e0].map(C);
  const CAMISA = [0xc9302c, 0x2c5fa8, 0xe8e8e8, 0x3d7a4a, 0xd9b13b, 0x7a4a8a, 0x2a2d31, 0xe07a30, 0x4fa3b8, 0xd96a8a, 0x8fb04a, 0x5a6a7a].map(C);
  const PANT = [0x2f4a78, 0x1f2226, 0x8a7a5a, 0x6a6a6e, 0x4a3a2c, 0x3a4a3a, 0x7a8aa8].map(C);
  const TRAJE = [0x23262c, 0x2e3a52, 0x4a4a4e, 0x3a2e2a].map(C);
  const BICI = [0xc9302c, 0x2c5fa8, 0x2a2d31, 0x3d7a4a, 0xe07a30, 0xe8e8e8].map(C);
  const PERRO = [0x6e4a2a, 0x1c1a18, 0xe6dccb, 0xb88a4a, 0x8a8480, 0x9a5a2a].map(C);
  const ZAPATO = [0x1c1a18, 0x2a2420, 0x4a3a2c, 0xe8e8e8, 0x2c3a5a, 0x7a2a2a, 0x3a3a3e].map(C);
  const AMARILLO = C(0xf2c230), NARANJA = C(0xf07a1a), BLANCO = C(0xf2f2ee), GRIS = C(0x8a8a8a), NEGRO = C(0x202226), CARRO = [0x4a6aa8, 0xc0505a, 0x4a9a6a].map(C);
  const pick = (a) => a[(rnd() * a.length) | 0];

  /* ---------- geometría: cajas con color por vértice (blanco = el color de instancia manda) ---------- */
  function cajas(parts) {
    const P = [], N = [], Cc = [], I = []; let n = 0;
    for (const [x0, x1, y0, y1, z0, z1, c] of parts) {
      const col = c || [1, 1, 1];
      const F = [[[1, 0, 0], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [[-1, 0, 0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0]], [[0, 1, 0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]],
        [[0, -1, 0], [x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1]], [[0, 0, 1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, z1]], [[0, 0, -1], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]]];
      for (const f of F) { for (let k = 1; k < 5; k++) { P.push(...f[k]); N.push(...f[0]); Cc.push(col[0], col[1], col[2]); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3)); g.setIndex(I);
    return g;
  }
  /* rueda: anillo plano en el plano XY (eje lateral = Z) con grosor */
  function anillo(re, ri, hz, n) {
    const P = [], N = [], Cc = [], I = []; let k = 0; const v = (x, y, z, nx, ny, nz) => { P.push(x, y, z); N.push(nx, ny, nz); Cc.push(0.15, 0.15, 0.15); return k++; };
    for (let i = 0; i < n; i++) { const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      let q = [v(re * c0, re * s0, -hz, c0, s0, 0), v(re * c1, re * s1, -hz, c1, s1, 0), v(re * c1, re * s1, hz, c1, s1, 0), v(re * c0, re * s0, hz, c0, s0, 0)]; I.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      q = [v(re * c0, re * s0, hz, 0, 0, 1), v(re * c1, re * s1, hz, 0, 0, 1), v(ri * c1, ri * s1, hz, 0, 0, 1), v(ri * c0, ri * s0, hz, 0, 0, 1)]; I.push(q[0], q[3], q[2], q[0], q[2], q[1]);
      q = [v(re * c0, re * s0, -hz, 0, 0, -1), v(re * c1, re * s1, -hz, 0, 0, -1), v(ri * c1, ri * s1, -hz, 0, 0, -1), v(ri * c0, ri * s0, -hz, 0, 0, -1)]; I.push(q[0], q[2], q[3], q[0], q[1], q[2]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3)); g.setIndex(I); return g;
  }
  const ZAP = [0.22, 0.22, 0.24];
  const GEO = {
    cab: cajas([[-0.1, 0.1, 0, 0.23, -0.09, 0.09]]),
    pel: cajas([[-0.105, 0.105, 0.17, 0.27, -0.095, 0.095], [-0.115, -0.05, 0.02, 0.2, -0.095, 0.095]]),
    pelL: cajas([[-0.125, -0.05, -0.26, 0.2, -0.105, 0.105]]),
    tor: cajas([[-0.12, 0.12, 0, 0.6, -0.2, 0.2]]),
    pie: cajas([[-0.09, 0.09, -0.74, 0, -0.085, 0.085], [-0.09, 0.17, -0.85, -0.74, -0.085, 0.085, ZAP]]),
    bra: cajas([[-0.06, 0.06, -0.58, 0.03, -0.06, 0.06]]),
    muslo: cajas([[-0.095, 0.095, -0.42, 0.02, -0.09, 0.09]]), pant: cajas([[-0.075, 0.075, -0.36, 0, -0.075, 0.075]]), zap: cajas([[-0.07, 0.2, -0.075, 0, -0.08, 0.08]]),
    brazoA: cajas([[-0.055, 0.055, -0.3, 0.035, -0.055, 0.055]]), ante: cajas([[-0.048, 0.048, -0.27, 0, -0.048, 0.048]]), mano: cajas([[-0.04, 0.04, -0.1, 0, -0.04, 0.04]]), cuello: cajas([[-0.04, 0.04, 0, 0.08, -0.04, 0.04]]),
    fal: cajas([[-0.15, 0.15, -0.34, 0, -0.22, 0.22]]),
    casco: cajas([[-0.12, 0.12, 0.19, 0.3, -0.11, 0.11], [0, 0.17, 0.19, 0.215, -0.11, 0.11]]),
    moch: cajas([[-0.2, -0.12, 0.04, 0.5, -0.14, 0.14]]),
    mochG: cajas([[-0.26, -0.12, 0.0, 0.62, -0.19, 0.19]]),
    malet: cajas([[-0.1, 0.1, -0.3, -0.02, -0.03, 0.03]]),
    bolsa: cajas([[-0.07, 0.07, -0.3, -0.04, -0.07, 0.07]]),
    cuadro: cajas([[-0.45, 0.45, 0.36, 0.4, -0.02, 0.02], [-0.24, -0.2, 0.36, 0.86, -0.02, 0.02], [0.36, 0.4, 0.36, 0.96, -0.02, 0.02], [0.33, 0.45, 0.94, 0.98, -0.21, 0.21, [0.2, 0.2, 0.2]], [-0.32, -0.1, 0.86, 0.9, -0.05, 0.05, [0.2, 0.2, 0.2]], [-0.08, 0.08, 0.3, 0.34, -0.12, 0.12, [0.25, 0.25, 0.25]]]),
    rueda: anillo(0.34, 0.3, 0.03, 16),
    rad: cajas([[-0.33, 0.33, -0.008, 0.008, -0.004, 0.004]]),
    pcuerpo: cajas([[-0.3, 0.28, 0.28, 0.52, -0.1, 0.1], [0.26, 0.42, 0.4, 0.64, -0.08, 0.08], [0.4, 0.52, 0.42, 0.52, -0.04, 0.04, [0.2, 0.2, 0.2]], [0.3, 0.36, 0.62, 0.72, -0.08, -0.03], [0.3, 0.36, 0.62, 0.72, 0.03, 0.08], [-0.4, -0.3, 0.44, 0.56, -0.02, 0.02]]),
    ppata: cajas([[-0.035, 0.035, -0.3, 0, -0.035, 0.035]]),
    corr: cajas([[0, 1, -0.006, 0.006, -0.006, 0.006]]),
    coche: cajas([[-0.3, 0.35, 0.3, 0.42, -0.2, 0.2], [-0.3, -0.26, 0.42, 0.82, -0.2, 0.2], [-0.3, 0.2, 0.7, 0.82, -0.2, 0.2], [-0.35, -0.3, 0.42, 0.95, -0.17, 0.17, [0.2, 0.2, 0.2]], [-0.28, -0.2, 0.08, 0.32, -0.23, -0.2, [0.15, 0.15, 0.15]], [-0.28, -0.2, 0.08, 0.32, 0.2, 0.23, [0.15, 0.15, 0.15]], [0.27, 0.34, 0.08, 0.3, -0.23, -0.2, [0.15, 0.15, 0.15]], [0.27, 0.34, 0.08, 0.3, 0.2, 0.23, [0.15, 0.15, 0.15]]]),
  };
  const CAP = { cab: 1, pel: 1, pelL: 1, tor: 1, pie: 2, bra: 2, muslo: 2, pant: 2, zap: 2, brazoA: 2, ante: 2, mano: 2, cuello: 1, fal: 1, casco: 1, moch: 1, mochG: 1, malet: 1, bolsa: 2, cuadro: 1, rueda: 2, rad: 4, pcuerpo: 1, ppata: 4, corr: 1, coche: 1 };
  const MAXF = V3.Perfil.ligero ? 300 : 800; /* APK: menos gente a la vez */

  /* ---------- tipos de persona ----------
     s = escala, vel = factor de velocidad, cad = pasos por metro (cadencia), w = frecuencia al aparecer */
  const PERF = {
    adulto: { w: 24, s: 1, vel: 1, cad: 4.4 }, ofi: { w: 11, s: 1, vel: 1.1, cad: 4.4 }, estu: { w: 9, s: 0.94, vel: 1.05, cad: 4.6 }, nino: { w: 7, s: 0.6, vel: 0.9, cad: 6.4 },
    anc: { w: 8, s: 0.95, vel: 0.62, cad: 5.0 }, dep: { w: 6, s: 1, vel: 2.1, cad: 2.7 }, obr: { w: 4, s: 1.02, vel: 1, cad: 4.4 }, tur: { w: 4, s: 1, vel: 0.8, cad: 4.6 },
    perro: { w: 8, s: 1, vel: 0.9, cad: 4.6 }, coche: { w: 4, s: 1, vel: 0.85, cad: 4.6 }, bolsas: { w: 4, s: 1, vel: 0.9, cad: 4.6 }, bici: { w: 0, s: 1, vel: 3.1, cad: 2.4 },
  };
  const LISTA = Object.keys(PERF).filter((k) => PERF[k].w), TOT = LISTA.reduce((a, k) => a + PERF[k].w, 0);
  const NOMBRE = { adulto: 'Peatón', ofi: 'Oficinista', estu: 'Estudiante', nino: 'Niño', anc: 'Persona mayor', dep: 'Corredor', obr: 'Obrero', tur: 'Turista', perro: 'Paseando al perro', coche: 'Con cochecito', bolsas: 'De compras', bici: 'Ciclista' };

  function nuevo(esBici, forz) {
    let t = 'adulto'; if (forz) t = forz; else if (esBici) t = 'bici'; else { const W = LISTA.map((k) => PERF[k].w * (V3.Etapas ? V3.Etapas.peso(k) : 1)); let r = rnd() * W.reduce((a, b) => a + b, 0); for (let q = 0; q < LISTA.length; q++) { const k = LISTA[q]; r -= W[q]; if (r <= 0) { t = k; break; } } }
    const P = PERF[t], gen = rnd() < 0.5 ? 1 : 0, an = t === 'anc';
    const look = { gen, piel: pick(PIEL), pelo: an ? (rnd() < 0.7 ? PELO[6 + (rnd() * 2 | 0)] : pick(PELO)) : pick(PELO), cam: pick(CAMISA), pan: pick(PANT), fal: gen && rnd() < 0.4 && t !== 'dep', mang: rnd() < 0.55, largo: gen && rnd() < 0.55, tel: rnd() < 0.32, zap: pick(ZAPATO), corto: rnd() < 0.18, sd: rnd() * 100, paso: 0.9 + rnd() * 0.2, k: 0.94 + rnd() * 0.12, acc: pick(CAMISA), bici: pick(BICI), perro: pick(PERRO), coche: pick(CARRO) };
    if (t === 'ofi') { look.cam = pick(TRAJE); look.pan = look.cam; look.mang = true; }
    if (t === 'dep') { look.cam = pick(CAMISA); look.pan = pick([NEGRO, PANT[0], PANT[3]]); look.mang = false; look.fal = false; }
    if (t === 'obr') { look.cam = NARANJA; look.pan = pick([PANT[0], PANT[3], PANT[1]]); look.mang = true; look.gen = 0; look.largo = false; look.fal = false; }
    if (t === 'nino') { look.largo = rnd() < 0.4 && gen; look.fal = gen && rnd() < 0.5; }
    if (t === 'bici') { look.cam = pick(CAMISA); look.mang = rnd() < 0.5; look.fal = false; }
    return { tipo: t, look, v: (1.15 + rnd() * 0.45) * P.vel, esc: 0.95 + rnd() * 0.2, mv: 0, ph: rnd() * 6, bici: t === 'bici', col: look.cam, chk: rnd() };
  }
  /* avanza la fase del paso según lo que se recorre: pasos sincronizados con la velocidad */
  function avanza(p, dt, v) {
    const P = PERF[p.tipo] || PERF.adulto, mueve = p.st === 'w' || p.st === 'c' || p.st === 'x' || p.st === 'i' || p.st === 'o';
    p.mv += ((mueve ? 1 : 0) - p.mv) * Math.min(1, dt * 7); if (mueve) p.ph += dt * v * P.cad;
  }

  /* ---------- dibujo: una InstancedMesh por pieza ---------- */
  const lam = new T.MeshLambertMaterial({ vertexColors: true });
  let S = null;
  function crear(scene) {
    S = {}; for (const k in GEO) { const m = new T.InstancedMesh(GEO[k], lam, CAP[k] * MAXF); m.frustumCulled = false; m.count = 0; m.castShadow = k !== 'corr' && k !== 'rad'; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.setColorAt(0, BLANCO); m.userData.gente = 1; m.renderOrder = 4; scene.add(m); S[k] = { m, n: 0, cap: CAP[k] * MAXF, a: m.instanceMatrix.array }; }
  }
  let fx = 1, fz = 0, bx = 0, by = 0, bz = 0, bk = 1;
  /* escribe una pieza: desplazamiento local (ox adelante, oy arriba, oz derecha), giro a sobre el eje lateral, escalas, color */
  function put(k, ox, oy, oz, a, col, sx, sy, sz) {
    const s = S[k]; if (!s || s.n >= s.cap) return; const i = s.n++, c = Math.cos(a), si = Math.sin(a), A = s.a, o = i * 16; sx = (sx || 1) * bk; sy = (sy || 1) * bk; sz = (sz || 1) * bk;
    A[o] = c * fx * sx; A[o + 1] = si * sx; A[o + 2] = c * fz * sx; A[o + 3] = 0; A[o + 4] = -si * fx * sy; A[o + 5] = c * sy; A[o + 6] = -si * fz * sy; A[o + 7] = 0; A[o + 8] = -fz * sz; A[o + 9] = 0; A[o + 10] = fx * sz; A[o + 11] = 0;
    A[o + 12] = bx + bk * (ox * fx - oz * fz); A[o + 13] = by + bk * oy; A[o + 14] = bz + bk * (ox * fz + oz * fx); A[o + 15] = 1; if (col) s.m.setColorAt(i, col);
  }
  const rx = (x, y, a) => x * Math.cos(a) - y * Math.sin(a), ry = (x, y, a) => x * Math.sin(a) + y * Math.cos(a);
  function ini(scene) { if (!S || !S.cab.m.parent) { if (S) for (const k in S) S[k].m.removeFromParent(); crear(scene); } for (const k in S) S[k].n = 0; }
  function fin() { for (const k in S) { const s = S[k]; V3.sube(s.m, s.n); } }

  /* f = { x, y, z, hx, hz, ph, mv, tipo, look, pose } ; pose: undefined | 'martillar' | 'cargar' | 'pintar' | 'mirar' */
  /* sistema de ejes: giro del cuerpo alrededor de la vertical (torsión de cadera y hombros, cabeza que mira) */
  let f0x = 1, f0z = 0; const yaw = (a) => { const c = Math.cos(a), s2 = Math.sin(a); fx = f0x * c - f0z * s2; fz = f0x * s2 + f0z * c; };
  const MUSLO = 0.42, LPANT = 0.36, ZPIE = 0.07, BRA = 0.3, ANTE = 0.27;
  function fig(f, lejos) {
    const P = PERF[f.tipo] || PERF.adulto, L = f.look, hl = Math.hypot(f.hx, f.hz) || 1; f0x = f.hx / hl; f0z = f.hz / hl; fx = f0x; fz = f0z; bx = f.x; by = f.y; bz = f.z; bk = P.s * L.k;
    const mv = f.mv, run = f.tipo === 'dep', nino = f.tipo === 'nino', anc = f.tipo === 'anc', ph = f.ph, hs = nino ? 1.3 : 1, ancho = L.gen ? 0.9 : 1.04, ps = f.pose;
    if (f.tipo === 'bici') return bici(f, L, ph, mv, ancho);
    if (lejos) { /* de lejos bastan cinco piezas: dos piernas que andan, torso, cabeza y pelo */
      const g2 = Math.sin(ph) * (run ? 0.8 : 0.45) * mv; put('pie', 0, 0.85, -0.1, g2, L.pan); put('pie', 0, 0.85, 0.1, -g2, L.pan); put('tor', 0, 0.85, 0, 0, f.tipo === 'obr' ? NARANJA : L.cam, 1, 1, ancho * 1.25); put('cab', 0, 1.5, 0, 0, L.piel, hs, hs, hs); put(f.tipo === 'obr' ? 'casco' : 'pel', 0, 1.5, 0, 0, f.tipo === 'obr' ? AMARILLO : L.pelo, hs, hs, hs); return; }
    /* marcha: muslo que oscila, rodilla que se dobla al avanzar la pierna, pie que se levanta; el cuerpo sube y baja según la pierna más estirada */
    const amp = (run ? 0.95 : nino ? 0.5 : anc ? 0.3 : 0.44) * mv * L.paso, flx = (run ? 1.3 : anc ? 0.45 : 0.8) * mv, quieto = Math.sin(f.ph * 0.2 + L.sd) * 0.025 * (1 - mv);
    const pierna = (q) => { const a1 = Math.sin(q) * amp + quieto * (q > ph + 1 ? 1 : -1), a2 = -((0.1 * mv) + flx * Math.max(0, Math.cos(q))) ; return [a1, a2, MUSLO * Math.cos(a1) + LPANT * Math.cos(a1 + a2) + ZPIE]; };
    const LI = pierna(ph), LD = pierna(ph + Math.PI), y = Math.max(LI[2], LD[2]);
    let lean = anc ? -0.14 : run ? -0.2 * mv : -0.03 * mv, tw = Math.sin(ph) * (run ? 0.22 : 0.12) * mv; /* torsión del torso opuesta a la cadera */
    const tc = f.tipo === 'obr' ? NARANJA : L.cam, corto = L.corto && f.tipo !== 'obr' && f.tipo !== 'ofi', pc = L.pan;
    /* piernas con la cadera girada al contrario del torso */
    yaw(-tw * 0.6);
    for (const [pl, z] of [[LI, -0.1 * ancho], [LD, 0.1 * ancho]]) {
      const [a1, a2] = pl, kx = rx(0, -MUSLO, a1), ky = ry(0, -MUSLO, a1), t2 = a1 + a2, axx = kx + rx(0, -LPANT, t2), ayy = ky + ry(0, -LPANT, t2);
      put('muslo', 0, y, z, a1, pc); put('pant', kx, y + ky, z, t2, corto ? L.piel : pc); put('zap', axx, y + ayy, z, -t2 * 0.55 + 0.05, L.zap);
    }
    if (L.fal && f.tipo !== 'obr') put('fal', 0, y + 0.03, 0, 0, L.cam);
    yaw(tw);
    /* brazos: oscilan al contrario de la pierna del mismo lado; el codo se dobla al ir hacia adelante */
    let bD = -LD[0] * 1.15, bI = -LI[0] * 1.15, eD = 0.12 * mv + Math.max(0, bD) * 0.9, eI = 0.12 * mv + Math.max(0, bI) * 0.9;
    if (ps === 'martillar') { const g = Math.sin(ph * 1.6); bD = -1.0 + g * 0.8; eD = 1.1 - g * 0.5 + 0.2; bI = 0.5; eI = 0.7; lean = -0.14 + g * 0.05; }
    else if (ps === 'cargar') { bD = bI = 0.55; eD = eI = 1.1; lean = 0.06; }
    else if (ps === 'pintar') { const g = Math.sin(ph * 0.9); bD = 1.3 + g * 0.35; eD = 0.4; bI = 0.1; eI = 0.3; lean = -0.06; }
    else if (ps === 'mirar') { bI = 0.15; eI = 0.2; bD = 0.4; eD = 1.5; }
    else if (mv < 0.3 && L.tel) { const k = 1 - mv / 0.3; bD = 0.45 * k + bD * (1 - k); eD = 1.55 * k + eD * (1 - k); lean = Math.max(lean, -0.06) + 0.05 * k; }
    else if (mv < 0.3) { bD = bI = Math.sin(ph * 0.3 + L.sd) * 0.04; eD = eI = 0.12; }
    if (f.tipo === 'coche') { bD = bI = 0.5; eD = eI = 0.55; }
    const cx = rx(0, 0.58, lean), cy = y + ry(0, 0.58, lean), mang = (L.mang || f.tipo === 'obr') ? tc : L.piel, hand = [];
    put('tor', 0, y, 0, lean, tc, 1, 1, ancho);
    for (const [b, e, z] of [[bI, eI, -0.26 * ancho], [bD, eD, 0.26 * ancho]]) {
      const a1 = b + lean, a2 = a1 + e, ex = cx + rx(0, -BRA, a1), ey = cy + ry(0, -BRA, a1), wx = ex + rx(0, -ANTE, a2), wy = ey + ry(0, -ANTE, a2);
      put('brazoA', cx, cy, z, a1, f.tipo === 'obr' || L.mang || true ? tc : L.piel); put('ante', ex, ey, z, a2, mang); put('mano', wx, wy, z, a2, L.piel); hand.push([wx, wy - 0.05, z]);
    }
    const hx2 = rx(0, 0.6, lean), hy2 = y + ry(0, 0.6, lean); put('cuello', hx2 - 0.01, hy2, 0, lean * 0.5, L.piel);
    /* cabeza: acompaña el giro del torso y mira alrededor cuando está quieto */
    const mira = Math.sin(ph * 0.17 + L.sd) * 0.6 * (1 - mv) + Math.sin(ph * 0.4 + L.sd) * 0.08; yaw(tw + mira);
    const hy = hy2 + 0.07, hxx = hx2 + 0.01; put('cab', hxx, hy, 0, lean * 0.4, L.piel, hs, hs, hs); put('pel', hxx, hy, 0, lean * 0.4, L.pelo, hs, hs, hs); if (L.largo) put('pelL', hxx, hy, 0, lean * 0.4, L.pelo, hs, hs, hs);
    if (f.tipo === 'obr') put('casco', hxx, hy, 0, lean * 0.4, AMARILLO);
    yaw(tw);
    if (f.tipo === 'estu' || f.tipo === 'tur' || (nino && L.tel)) put(f.tipo === 'tur' ? 'mochG' : 'moch', 0, y + 0.04, 0, lean, L.acc);
    const hD = hand[1], hI = hand[0];
    if (f.tipo === 'ofi') put('malet', hD[0], hD[1] - 0.05, hD[2] + 0.04, bD + lean, NEGRO);
    if (f.tipo === 'bolsas') { put('bolsa', hD[0], hD[1] - 0.02, hD[2] + 0.05, bD + lean, L.acc); put('bolsa', hI[0], hI[1] - 0.02, hI[2] - 0.05, bI + lean, CAMISA[(CAMISA.indexOf(L.acc) + 3) % CAMISA.length]); }
    yaw(0);
    if (f.tipo === 'coche') { const rb = Math.abs(Math.sin(ph)) * 0.012 * mv; put('coche', 0.78, 0.02 + rb, 0, 0, L.coche); }
    if (f.tipo === 'perro') {
      /* el perro va al lado, un poco adelante; patas en oposición y cola que se mueve */
      const px = 0.55, pz = 0.78, ps2 = Math.sin(ph * 1.05) * 0.7 * mv, dz = Math.sin(ph * 0.5 + 1) * 0.04 * mv;
      put('pcuerpo', px, 0 + Math.abs(Math.sin(ph * 2.1)) * 0.015 * mv, pz + dz, 0, L.perro);
      for (const [dx, dzz, sg] of [[0.22, 0.07, 1], [0.22, -0.07, -1], [-0.22, 0.07, -1], [-0.22, -0.07, 1]]) put('ppata', px + dx, 0.3, pz + dzz + dz, ps2 * sg, L.perro);
      /* correa: de la mano al cuello del perro */
      const hx0 = hD[0], hy0 = hD[1], hz0 = hD[2], tx = px + 0.3, ty = 0.5, tz = pz + dz, dxl = tx - hx0, dyl = ty - hy0, dzl = tz - hz0;
      const len = Math.hypot(dxl, dyl, dzl), cs = S.corr; if (cs.n < cs.cap) { const i = cs.n++, A = cs.a, o = i * 16, ux = dxl / len, uy = dyl / len, uz = dzl / len;
        const wx = ux * fx - uz * fz, wz = ux * fz + uz * fx, wy = uy, lx = Math.hypot(wx, wz) || 1, sxl = len * bk; A[o] = wx * sxl; A[o + 1] = wy * sxl; A[o + 2] = wz * sxl; A[o + 3] = 0; A[o + 4] = -wy * wx / lx * bk; A[o + 5] = lx * bk; A[o + 6] = -wy * wz / lx * bk; A[o + 7] = 0; A[o + 8] = -wz / lx * bk; A[o + 9] = 0; A[o + 10] = wx / lx * bk; A[o + 11] = 0;
        A[o + 12] = bx + bk * (hx0 * fx - hz0 * fz); A[o + 13] = by + bk * hy0; A[o + 14] = bz + bk * (hx0 * fz + hz0 * fx); A[o + 15] = 1; cs.m.setColorAt(i, NEGRO); }
    }
  }
  const pick1 = (c) => c;
  /* ciclista: bici, ruedas y radios que giran, pedaleo con las dos piernas, torso inclinado y manos en el manubrio */
  function bici(f, L, ph, mv, ancho) {
    const cad = ph * 1, rodar = ph * 2.3; /* la rueda gira más rápido que los pedales */
    put('cuadro', 0, 0, 0, 0, L.bici);
    for (const wx of [0.5, -0.5]) { put('rueda', wx, 0.34, 0, rodar * (wx > 0 ? 1 : 1) * 0, NEGRO); put('rad', wx, 0.34, 0, -rodar, GRIS); put('rad', wx, 0.34, 0, -rodar + Math.PI / 2, GRIS); }
    const cx = -0.17, cy = 0.9, lean = -0.4, p1 = 0.85 + Math.sin(cad) * 0.45, p2 = 0.85 + Math.sin(cad + Math.PI) * 0.45;
    put('pie', cx, cy, -0.1 * ancho, p1, L.pan); put('pie', cx, cy, 0.1 * ancho, p2, L.pan);
    put('tor', cx, cy, 0, lean, L.cam, 1, 1, ancho);
    const sx = cx + rx(0, 0.58, lean), sy = cy + ry(0, 0.58, lean), hx = cx + rx(0, 0.62, lean), hy = cy + ry(0, 0.62, lean);
    const man = L.mang ? L.cam : L.piel; put('bra', sx, sy, -0.26 * ancho, 1.15, man); put('bra', sx, sy, 0.26 * ancho, 1.15, man);
    put('cab', hx + 0.04, hy - 0.01, 0, lean * 0.4, L.piel); put('pel', hx + 0.04, hy - 0.01, 0, lean * 0.4, L.pelo); if (L.largo) put('pelL', hx + 0.04, hy - 0.01, 0, lean * 0.4, L.pelo);
    put('casco', hx + 0.04, hy - 0.01, 0, lean * 0.4, L.acc);
  }

  /* ---------- entrar y salir de los edificios por sus puertas ---------- */
  const R = 12; let idx = null;
  function indice(t) {
    const ed = t.j.edificios; if (!ed) return null; const n = ed.lotes.size, ahora = performance.now();
    if (idx && idx.n === n && idx.ref === ed && ahora - idx.t < 8000) return idx; const g = new Map();
    for (const l of ed.lotes.values()) { if (l.estado !== 'listo' || !l.E || !l.E.puertas) continue; for (const d of l.E.puertas) { if (d.garaje) continue; const k = ((d.x / R) | 0) * 4096 + ((d.z / R) | 0); let a = g.get(k); if (!a) g.set(k, (a = [])); a.push({ x: d.x, z: d.z, nx: d.nx, nz: d.nz, y: (l.y0 || 0) + 0.05, l }); } }
    return (idx = { n, ref: ed, t: ahora, g });
  }
  function puertaCerca(t, p) {
    const I = indice(t); if (!I) return null; const cx = (p.x / R) | 0, cz = (p.z / R) | 0; let best = null, bd = 6.5 * 6.5;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = I.g.get((cx + i) * 4096 + (cz + j)); if (!a) continue; for (const d of a) { const dx = p.x - d.x, dz = p.z - d.z, q = dx * dx + dz * dz; if (q < bd && dx * d.nx + dz * d.nz > 0.3) { bd = q; best = d; } } }
    return best;
  }
  /* devuelve true si el peatón lo gobierna este módulo en este paso (entrando o saliendo) */
  function vida(t, p, dt) {
    if (p.st === 'i' || p.st === 'o') {
      const g = p.st === 'i' ? p.puerta : { x: p.tx, z: p.tz, y: p.ty }, tx = p.st === 'i' ? g.x + g.nx * 0.12 : g.x, tz = p.st === 'i' ? g.z + g.nz * 0.12 : g.z, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), v = p.v * p.esc * 0.9, st = Math.min(d, v * dt);
      if (d > 0.01) { p.hx = dx / d; p.hz = dz / d; p.x += p.hx * st; p.z += p.hz * st; p.y += ((p.st === 'i' ? g.y : g.y) - p.y) * Math.min(1, st / Math.max(0.3, d)); }
      if (d < 0.3) {
        if (p.st === 'i') { p.dead = 1; if (t.dentro.length < 220) t.dentro.push({ p, t: 6 + rnd() * 28, ref: t.ref, puerta: p.puerta, vuelta: p.vuelta }); } else { const v2 = p.vuelta; t._pEnCadena(p, v2.ch, v2.dir, v2.c, v2.d); t._pPos(p); p.chk = 6 + rnd() * 10; }
      }
      return true;
    }
    if (p.st === 'w' && !p.bici && p.tipo !== 'obr') {
      p.chk -= dt; if (p.chk > 0) return false; p.chk = 0.8 + rnd() * 0.6;
      const d = puertaCerca(t, p); if (d && rnd() < 0.2 && t.dentro.length < 200) { p.puerta = d; p.vuelta = { ch: p.ch, dir: p.dir, c: p.c, d: p.d }; p.st = 'i'; }
    }
    return false;
  }
  /* los que están dentro salen al cabo de un rato y siguen caminando por donde entraron */
  function dentro(t, dt) {
    const D = t.dentro; for (let i = D.length - 1; i >= 0; i--) {
      const r = D[i]; r.t -= dt; if (r.t > 0) continue; D.splice(i, 1); if (r.ref !== t.ref || t.peds.length > 330) continue;
      const p = r.p, v = r.vuelta; p.dead = 0; t._pEnCadena(p, v.ch, v.dir, v.c, v.d); t._pPos(p); const d = r.puerta; p.tx = p.x; p.tz = p.z; p.ty = p.y; p.vuelta = v;
      p.x = d.x + d.nx * 0.12; p.z = d.z + d.nz * 0.12; p.y = d.y; p.st = 'o'; p.hx = d.nx; p.hz = d.nz; t.peds.push(p);
    }
  }

  /* vista subterránea: las figuras se dibujan por encima del terreno */
  function xray(on) { if (lam.depthTest === !on) return; lam.depthTest = !on; lam.transparent = on; lam.needsUpdate = true; if (S) for (const k in S) S[k].m.renderOrder = on ? 11 : 4; }
  V3.Gente = { xray, nuevo, avanza, ini, fin, fig, vida, dentro, PERF, NOMBRE, put: () => 0, olvidar() { idx = null; } }; /* olvidar: suelta la ciudad anterior al cambiar de mapa */
})();
