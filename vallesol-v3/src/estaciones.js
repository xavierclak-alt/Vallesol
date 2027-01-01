/* Vallesol v3 — estaciones y paradas de transporte público: marquesinas con banco y señal (bus), andenes con refugio (tranvía), entradas de metro en la acera
   con estación y túnel bajo tierra, estaciones de tren con andén, marquesina y edificio. Los pasajeros esperan, suben y bajan usando las figuras de V3.Gente.
   Cada parada se arma con cajas de color por vértice (una malla por parte) en un marco local: x = a lo largo de la vía, z = hacia afuera de la calzada, y = arriba. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, rnd = Math.random;
  const hex = (h) => new T.Color(h);
  /* ---------- constructor de cajas ---------- */
  class Cajas {
    constructor() { this.s = []; this.v = []; this.l = []; }
    add(x0, x1, y0, y1, z0, z1, c, t) { (t === 'v' ? this.v : t === 'l' ? this.l : this.s).push([x0, x1, y0, y1, z0, z1, c]); return this; }
    /* pilar cuadrado de lado 2r centrado en (x,z) */
    pil(x, z, y0, y1, r, c, t) { return this.add(x - r, x + r, y0, y1, z - r, z + r, c, t); }
  }
  const FACE = [[[1, 0, 0], 1, 2, 3, 4], [[-1, 0, 0], 5, 6, 7, 8], [[0, 1, 0], 9, 10, 11, 12], [[0, -1, 0], 13, 14, 15, 16], [[0, 0, 1], 17, 18, 19, 20], [[0, 0, -1], 21, 22, 23, 24]];
  function geo(lst) {
    const P = [], N = [], C = [], I = []; let n = 0;
    for (const [x0, x1, y0, y1, z0, z1, c, ax, dy] of lst) { /* ax, dy: la caja sube dy a lo largo de ese eje (rampas y faldones) */
      const col = hex(c), F = [[[1, 0, 0], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [[-1, 0, 0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0]], [[0, 1, 0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]], [[0, -1, 0], [x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1]], [[0, 0, 1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, z1]], [[0, 0, -1], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]]];
      const sl = dy ? dy / (ax === 'x' ? (x1 - x0) : (z1 - z0)) : 0; for (const f of F) { let nn = f[0]; if (sl && f[0][1]) { const q = ax === 'x' ? [-sl, 1, 0] : [0, 1, -sl], m = Math.hypot(q[0], q[1], q[2]) * f[0][1]; nn = [q[0] / m, q[1] / m, q[2] / m]; } /* caras superior e inferior de una caja inclinada: normal inclinada */ for (let k = 1; k < 5; k++) { P.push(f[k][0], f[k][1] + (dy ? dy * (ax === 'x' ? (f[k][0] - x0) / (x1 - x0) : (f[k][2] - z0) / (z1 - z0)) : 0), f[k][2]); N.push(...nn); C.push(col.r, col.g, col.b); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
  }
  const mS = new T.MeshLambertMaterial({ vertexColors: true }), mV = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.34, depthWrite: false }), mL = new T.MeshBasicMaterial({ vertexColors: true });
  const mX = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.93, depthTest: false, depthWrite: false }), mXL = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false }), mXV = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.22, depthTest: false, depthWrite: false, side: T.DoubleSide });
  /* grupo con hasta tres mallas: sólido (con sombra), vidrio y luces */
  function armar(C, xray) {
    const g = new T.Group();
    if (C.s.length) { const m = new T.Mesh(geo(C.s), xray ? mX : mS); m.castShadow = !xray; m.receiveShadow = !xray; if (xray) m.renderOrder = 9; g.add(m); }
    if (C.v.length) { const m = new T.Mesh(geo(C.v), xray ? mXV : mV); m.renderOrder = xray ? 8 : 3; g.add(m); }
    if (C.l.length) { const m = new T.Mesh(geo(C.l), xray ? mXL : mL); if (xray) m.renderOrder = 10; g.add(m); }
    if (C.p && C.p.length) { /* objetos del catálogo común (props.js) */ const q = V3.Props.geoAnotados(C.p); if (q.s) { const m = new T.Mesh(q.s, xray ? mX : mS); m.castShadow = !xray; m.receiveShadow = !xray; if (xray) m.renderOrder = 9; g.add(m); } if (q.l) { const m = new T.Mesh(q.l, xray ? mXL : mL); if (xray) m.renderOrder = 10; g.add(m); } }
    return g;
  }
  const hexOf = (c) => (c instanceof T.Color ? c.getHex() : c);
  /* ---------- marco local de una parte ---------- */
  /* hojas corredizas de las puertas del ascensor: la cabina visita el andén y la pasarela por turnos */
  function puertasAscensor(g, a) {
    const mt = new T.MeshLambertMaterial({ color: V3.PAL.c_aeb6bc }), Wl = a.w / 2;
    a.ys.forEach((y0, k) => { const gr = new T.Group(), hs = []; for (const sd of [-1, 1]) { const m = new T.Mesh(new T.BoxGeometry(0.04, 2.0, Wl), mt); m.position.set(a.x + a.s * 0.05, y0 + 1.0, a.z + sd * Wl / 2); m.userData.sd = sd; gr.add(m); hs.push(m); } g.add(gr);
      const ph = a.x * 3.1 + a.z * 1.7 + k * 8;
      V3.Sentir.anim(gr, (t) => { const c = ((t + ph) % 16 + 16) % 16, e0 = c < 1 ? c : c < 4 ? 1 : c < 5 ? 5 - c : 0, e = e0 * e0 * (3 - 2 * e0); for (const m of hs) { const sc = 1 - 0.7 * e; m.scale.z = sc; m.position.z = a.z + m.userData.sd * (a.w / 2 - Wl * sc / 2); } });
    });
  }
  function parte(tipo, ox, oy, oz, nx, nz, C, extra) {
    const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L;
    const g = armar(C); g.position.set(ox, oy, oz); g.rotation.y = Math.atan2(nx, nz);
    if (C.asc && V3.Sentir && V3.Sentir.anim) for (const a of C.asc) puertasAscensor(g, a);
    return Object.assign({ k: 1, tipo, g, ox, oy, oz, tx: nz, tz: -nx, nx, nz, slots: [], n: 0, acc: rnd(), w: [], bo: 0, al: 0, ent: [0, 0], puerta: -0.4 }, extra);
  }
  const mundoA = (p, lx, lz) => { const k = p.k || 1; return [p.ox + p.tx * lx * k + p.nx * lz * k, p.oz + p.tz * lx * k + p.nz * lz * k]; };
  function slot(p, lx, lz, fx, fz) { const w = mundoA(p, lx, lz), q = Object.assign(V3.Gente.nuevo(false), { x: w[0], y: p.oy, z: w[1], hx: 1, hz: 0, mv: 0 }); const hx = p.tx * fx + p.nx * fz, hz = p.tz * fx + p.nz * fz; q.hx = hx; q.hz = hz; p.slots.push({ lx, lz, p: q }); }
  /* ---------- paradas de autobús ---------- */
  function parteBus(j, q, c, s, off, col) {
    const p = c.p, n0 = [-p.tz, p.tx], tp = c.ch.tp, fr = tp.franjas || [];
    let ac = fr.filter((f) => (f.t === 'acera' || f.t === 'paseo') && Math.sign(f.c) === s).sort((a, b) => Math.abs(b.c) - Math.abs(a.c))[0], inner, sw;
    if (ac) { inner = Math.min(Math.abs(ac.o1), Math.abs(ac.o2)); sw = ac.w; } else { if (off) return null; inner = Math.max(1.5, tp.hw - 1.5); sw = 2.4; }
    const car = fr.filter((f) => f.t === 'carril' && Math.sign(f.c) === s).sort((a, b) => Math.abs(b.c) - Math.abs(a.c))[0], bw = car ? Math.max(0, inner - Math.min(Math.abs(car.o1), Math.abs(car.o2))) : 0.5;
    const d = Math.max(1.1, Math.min(1.7, sw - 1.35)), zb = sw - 0.2, zf = zb - d, lc = hexOf(col), bay = Math.min(bw, 3) + 1.3, C = new Cajas();
    /* bahía pintada en la calzada junto al bordillo, líneas y franja podotáctil amarilla */
    const ep = fr.some((f) => f.t === 'estac' && Math.sign(f.c) === s); /* con parqueo en esa acera: bahía roja (se quitan los autos aparcados) */ C.add(-8.5, 8.5, -0.172, -0.158, -bay, 0, ep ? V3.PAL.c_a8403a : V3.PAL.c_5e4845); C.add(-8.5, 8.5, -0.17, -0.155, -bay - 0.1, -bay + 0.05, V3.PAL.c_eeeeea); C.add(-8.5, -8.38, -0.17, -0.155, -bay, 0, V3.PAL.c_eeeeea); C.add(8.38, 8.5, -0.17, -0.155, -bay, 0, V3.PAL.c_eeeeea);
    C.add(-1.2, 1.2, 0, 0.012, 0.55, Math.min(2.05, zf - 0.05), V3.PAL.c_5aa0d8); C.add(-0.1, 0.1, 0.012, 0.02, 0.9, 1.4, V3.PAL.c_ffffff); C.add(-0.4, 0.4, 0.012, 0.02, 1.0, 1.1, V3.PAL.c_ffffff); /* zona de espera de silla de ruedas 2,4 × 1,5 m junto a la puerta delantera, con símbolo */
    C.add(-3.2, 3.2, 0, 0.014, 0.02, 0.48, V3.PAL.c_d9b53c); for (let x = -3; x <= 3; x += 0.6) C.add(x - 0.06, x + 0.06, 0.014, 0.024, 0.06, 0.44, V3.PAL.c_b8962a);
    const fm = q.fm || V3.Dis.DEF.bus; if (V3.Dis.BUS[fm] && fm !== 'clasica') V3.Dis.BUS[fm](C, { zf, zb, lc }); else {
    /* marquesina: cuatro postes, techo con franja del color de la línea, vidrio al fondo y al costado */
    for (const x of [-2.4, 2.4]) for (const z of [zf, zb]) C.pil(x, z, 0, 2.45, 0.045, V3.PAL.c_363c44);
    C.add(-2.7, 2.7, 2.45, 2.56, zf - 0.25, zb + 0.1, V3.PAL.c_555d66); C.add(-2.7, 2.7, 2.4, 2.45, zf - 0.25, zf - 0.19, lc); C.add(-2.7, 2.7, 2.56, 2.6, zf - 0.25, zb + 0.1, V3.PAL.c_8a9096);
    C.add(-2.4, 2.4, 0.3, 2.4, zb - 0.025, zb, V3.PAL.c_bfe0ea, 'v'); C.add(2.38, 2.42, 0.3, 2.4, zf, zb, V3.PAL.c_bfe0ea, 'v'); C.add(-2.4, 2.4, 0.3, 0.34, zb - 0.03, zb, V3.PAL.c_363c44);
    }
    /* banco, cartel luminoso con el mapa de la línea, papelera, poste con la señal */
    V3.Props.anotar(C, 'banca', -0.6, 0, zb - 0.34, Math.PI, { s: 1.4 });
    C.add(1.05, 2.25, 0.55, 2.15, zb - 0.1, zb - 0.05, V3.PAL.c_dff0f6, 'l'); C.add(1.05, 2.25, 0.55, 0.62, zb - 0.1, zb - 0.05, lc, 'l'); C.add(1.05, 2.25, 2.08, 2.15, zb - 0.1, zb - 0.05, lc, 'l');
    C.add(-3.5, -3.1, 0, 0.8, zb - 0.55, zb - 0.15, V3.PAL.c_3e5a46); C.add(-3.55, -3.05, 0.8, 0.86, zb - 0.6, zb - 0.1, V3.PAL.c_2d4234);
    C.pil(3.6, 0.7, 0, 3.2, 0.03, V3.PAL.c_4a5058); C.add(3.3, 3.9, 2.55, 3.15, 0.66, 0.74, V3.PAL.c_2a5fa8, 'l'); C.add(3.3, 3.9, 3.08, 3.15, 0.66, 0.74, lc, 'l'); C.add(3.42, 3.78, 2.7, 2.98, 0.74, 0.76, V3.PAL.blanco, 'l'); C.add(3.3, 3.9, 2.18, 2.5, 0.66, 0.74, V3.PAL.blanco, 'l'); C.add(3.4, 3.8, 2.28, 2.4, 0.74, 0.755, lc, 'l');
    /* tótem alto con el distintivo de bus (visible desde lejos) y pantalla de llegadas bajo la cubierta */
    C.pil(-3.5, 0.5, 0, 6.4, 0.045, V3.PAL.c_4a5058); C.add(-4.15, -2.85, 5.0, 6.7, 0.42, 0.58, V3.PAL.c_2a5fa8, 'l'); C.add(-4.15, -2.85, 6.6, 6.7, 0.4, 0.6, lc, 'l'); C.add(-4.15, -2.85, 4.9, 5.0, 0.4, 0.6, lc, 'l');
    for (const z of [0.4, 0.6]) { C.add(-3.95, -3.05, 5.15, 5.3, z - 0.01, z + 0.01, V3.PAL.blanco, 'l'); C.add(-3.95, -3.05, 5.3, 6.3, z - 0.01, z + 0.01, V3.PAL.blanco, 'l'); for (const x of [-3.75, -3.25]) C.add(x - 0.08, x + 0.08, 5.05, 5.2, z - 0.015, z + 0.015, V3.PAL.c_1a1c20); C.add(-3.85, -3.15, 5.55, 6.0, z - 0.02, z + 0.02, V3.PAL.c_2a5fa8, 'l'); } /* autobús de frente */
    C.add(-1.0, 1.0, 2.0, 2.4, zf + 0.05, zf + 0.09, V3.PAL.c_14181c); C.add(-0.9, 0.9, 2.05, 2.35, zf + 0.06, zf + 0.1, V3.PAL.c_ffb030, 'l'); /* pantalla de llegadas */
    const Nx = n0[0] * s, Nz = n0[1] * s, Tx = Nz, Tz = -Nx, y = (p.y != null ? p.y : j.mundo.heightAt(p.x, p.z)) + 0.28;
    const P = parte('bus', p.x + Nx * inner + Tx * off, y, p.z + Nz * inner + Tz * off, Nx, Nz, C, { sw, zf, zb, puerta: -0.55 });
    for (const x of [-2.1, -1.4, 1.0, 1.7, 2.2, -0.3, 0.5]) slot(P, x, zf + 0.4, 0, -1); slot(P, 3.0, 0.95, 0, -1); slot(P, -3.0, 1.05, 0, -1);
    P.ent = [-9, zf + 0.5]; return P;
  }
  /* ---------- tranvía: andén en isla sobre la franja central ---------- */
  function parteTranvia(j, q, c, col) {
    const p = c.p, f = (c.ch.tp.franjas || []).find((x) => x.t === 'tranvia'), cc = f ? f.c : 0, lc = hexOf(col), C = new Cajas(), H = 0.3, hw = 0.55;
    C.add(-14, 14, 0, H, -hw, hw, V3.PAL.c_aaa69c); C.add(-14, 14, H, H + 0.012, -hw, -hw + 0.12, V3.PAL.c_e0c030); C.add(-14, 14, H, H + 0.012, hw - 0.12, hw, V3.PAL.c_e0c030); C.add(-14, 14, H, H + 0.006, -0.3, 0.3, V3.PAL.c_b6b2a8);
    C.s.push([14, 14 + H * 12, -0.4, H, -hw, hw, V3.PAL.c_aaa69c, 'x', -H], [-14 - H * 12, -14, -0.4, 0, -hw, hw, V3.PAL.c_aaa69c, 'x', H]); /* rampas de acceso 1:12 en ambos extremos (antes escalones de 15 y 7 cm) */
    const fm = q.fm || V3.Dis.DEF.tranvia; if (V3.Dis.TRAM[fm] && fm !== 'clasica') { V3.Dis.TRAM[fm](C, { H, lc }); C.add(-3, -1, H + 0.12, H + 0.18, -0.12, 0.12, V3.PAL.c_8a6240); C.add(-3, -1, H, H + 0.12, -0.04, 0.04, V3.PAL.c_363c44); } else {
    /* refugio ligero con vidrio y luz, luminaria, tótem con el color de la línea */
    for (const x of [-5.5, 5.5]) for (const z of [-0.4, 0.4]) C.pil(x, z, H, 2.7, 0.03, V3.PAL.c_363c44);
    C.add(-6, 6, 2.7, 2.78, -0.62, 0.62, V3.PAL.c_555d66); C.add(-6, 6, 2.66, 2.7, -0.62, -0.58, lc); C.add(-6, 6, 2.66, 2.7, 0.58, 0.62, lc); C.add(-5.4, 5.4, 2.62, 2.66, -0.3, 0.3, V3.PAL.c_fff1c8, 'l');
    C.add(-5.5, -5.45, H + 0.2, 2.5, -0.4, 0.4, V3.PAL.c_bfe0ea, 'v'); C.add(5.45, 5.5, H + 0.2, 2.5, -0.4, 0.4, V3.PAL.c_bfe0ea, 'v'); C.add(-3, -1, H + 0.12, H + 0.18, -0.12, 0.12, V3.PAL.c_8a6240); C.add(-3, -1, H, H + 0.12, -0.04, 0.04, V3.PAL.c_363c44);
    }
    C.pil(0, 0, H, 3.4, 0.04, V3.PAL.c_4a5058); C.add(-0.35, 0.35, 3.3, 3.95, -0.05, 0.05, V3.PAL.c_2a5fa8, 'l'); C.add(-0.35, 0.35, 3.88, 3.95, -0.06, 0.06, lc, 'l'); C.add(-0.2, 0.2, 3.45, 3.78, -0.065, 0.065, V3.PAL.c_f4f4f0, 'l');
    C.pil(-6.5, 0, H, 6.2, 0.05, V3.PAL.c_4a5058); C.add(-7.2, -5.8, 4.9, 6.5, -0.12, 0.12, V3.PAL.c_2a5fa8, 'l'); C.add(-7.2, -5.8, 6.4, 6.5, -0.14, 0.14, lc, 'l'); C.add(-7.2, -5.8, 4.8, 4.9, -0.14, 0.14, lc, 'l');
    for (const z of [-0.13, 0.13]) { C.add(-6.9, -6.1, 5.4, 5.6, z - 0.01, z + 0.01, V3.PAL.c_f6f6f2, 'l'); C.add(-6.85, -6.15, 5.6, 6.25, z - 0.01, z + 0.01, V3.PAL.c_f6f6f2, 'l'); for (const x of [-6.7, -6.3]) C.add(x - 0.06, x + 0.06, 5.25, 5.4, z - 0.015, z + 0.015, V3.PAL.c_1a1c20); } /* tranvía de frente */
    C.add(3.5, 4.3, H, H + 1.5, 0.28, 0.5, V3.PAL.c_3a4048); C.add(3.6, 4.2, H + 0.9, H + 1.3, 0.5, 0.53, V3.PAL.c_fff1c8, 'l'); /* máquina de boletos */
    const nx = -p.tz, nz = p.tx, y = (p.y != null ? p.y : j.mundo.heightAt(p.x, p.z)) + 0.1;
    const P = parte('isla', p.x + nx * cc, y, p.z + nz * cc, nx, nz, C, { puerta: 0.8 });
    for (const x of [-4, -3.2, -0.6, 0.4, 1.4, 2.8, 3.8]) { const z = x < 0 ? 0.28 : -0.28; slot(P, x, z, 0, x < 0 ? 1 : -1); }
    const ac = Math.max(3, (c.ch.hw || 8) - 2.2); P.tcam = [-ac - cc, ac - cc].map((z) => [[-17.2, z, y - 0.05], [-17.2, 0, y]]); /* pasos desde cada acera hasta la punta de la isla */ P.ent = [-17.2, 0]; P.doorZ = (z) => (z < 0 ? -hw - 0.3 : hw + 0.3); P.alto = H; return P;
  }
  /* letra «M» hecha con cajas: dos palos y una V escalonada en el centro. (cx, y0) = centro de la base; w ancho, h alto */
  function glifoM(C, cx, y0, w, h, z0, z1) {
    const a = w * 0.17; C.add(cx - w / 2, cx - w / 2 + a, y0, y0 + h, z0, z1, V3.PAL.blanco, 'l'); C.add(cx + w / 2 - a, cx + w / 2, y0, y0 + h, z0, z1, V3.PAL.blanco, 'l');
    const n = 5, iw = (w - 2 * a) / 2 / n; for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const x0 = cx + s * (w / 2 - a - (k + 1) * iw), x1 = cx + s * (w / 2 - a - k * iw), yy = y0 + h - (k + 1) * (h * 0.62 / n); C.add(Math.min(x0, x1), Math.max(x0, x1), yy, yy + h * 0.2, z0, z1, V3.PAL.blanco, 'l'); }
  }
  /* ---------- acceso vertical normado (ADA / IBC): escalera de dos tramos con descanso + ascensor de vidrio ----------
     Alzada máx 0,18 m y huella 0,30 m (≥ 0,28), descanso de 1,6 m entre tramos (nunca más de 3,7 m de desnivel sin descanso), barandas de vidrio de 1,0 m
     (≥ 0,9 m), ancho libre por tramo 1,5 m (≥ 1,1 m) y ascensor de 2 × 2 m (cabina de camilla ≥ 1,07 × 1,98 m). Todo corre a lo largo de x; el lado «lateral» va en z.
     o = { aT: x del borde de la plataforma superior hacia las escaleras, s: sentido de bajada (±1 en x), b0: z de partida, t: sentido lateral (±1), yT, yB, col } */
  function accesoVertical(C, o) {
    const { aT, s, b0, t, yT, yB } = o, w = 1.5, LL = 1.6, run = 0.3, nS = Math.ceil((yT - yB) / 0.18), n1 = Math.ceil(nS / 2), n2 = nS - n1, rise = (yT - yB) / nS, tw = 2 * w + 0.2, rEnd = n1 * run + LL, yM = yT - n1 * rise, TL = 4.6;
    const A = (r) => aT + s * r, Bz = (l) => b0 + t * l;
    const bx = (r0, r1, y0, y1, l0, l1, c, k) => { const a0 = A(r0), a1 = A(r1), z0 = Bz(l0), z1 = Bz(l1); C.add(Math.min(a0, a1), Math.max(a0, a1), y0, y1, Math.min(z0, z1), Math.max(z0, z1), c, k); };
    const pil = (r, l, y1) => bx(r - 0.08, r + 0.08, yB, y1, l - 0.08, l + 0.08, V3.PAL.c_4a525a);
    const rail = (r0, r1, l, yHi, yLo, alto) => { /* baranda de vidrio inclinada entre r0 (extremo alto) y r1 (extremo bajo) */
      const aLo = Math.min(A(r0), A(r1)), aHi = Math.max(A(r0), A(r1)), z0 = Bz(l - 0.02), z1 = Bz(l + 0.02), D = yHi - yLo, altoEn = A(r0) < A(r1);
      C.v.push([aLo, aHi, (altoEn ? yHi : yLo) + 0.05, (altoEn ? yHi : yLo) + alto, Math.min(z0, z1), Math.max(z0, z1), V3.PAL.c_bfe0ea, 'x', altoEn ? -D : D]);
      C.s.push([aLo, aHi, (altoEn ? yHi : yLo) + alto - 0.05, (altoEn ? yHi : yLo) + alto + 0.03, Math.min(z0, z1) - 0.03, Math.max(z0, z1) + 0.03, V3.PAL.c_4a525a, 'x', altoEn ? -D : D]); /* pasamanos */ };
    bx(-TL, 0, yT - 0.18, yT, 0, tw, V3.PAL.c_7a828a); for (const r of [-TL + 0.08, -0.08]) for (const l of [0.08, tw - 0.08]) pil(r, l, yT - 0.18);
    bx(n1 * run, rEnd, yM - 0.18, yM, 0, tw, V3.PAL.c_7a828a); for (const r of [n1 * run + 0.08, rEnd - 0.08]) for (const l of [0.08, tw - 0.08]) pil(r, l, yM - 0.18);
    for (let i = 0; i < n1; i++) { const y = yT - (i + 1) * rise; bx(i * run, (i + 1) * run, y - 0.12, y, 0, w, V3.PAL.c_8a929a); if (i < n1 - 1) bx((i + 1) * run - 0.02, (i + 1) * run, y, y + rise, 0, w, V3.PAL.c_e0c030); }
    for (let j = 0; j < n2; j++) { const y = yM - (j + 1) * rise; bx(rEnd - (j + 1) * run, rEnd - j * run, y - 0.12, y, w + 0.2, tw, V3.PAL.c_8a929a); }
    bx(0, n1 * run, yM - 0.3, yT - 0.18, w, w + 0.2, V3.PAL.c_6a727a); /* viga central bajo los tramos */
    rail(0, n1 * run, -0.03, yT, yM, 1.0); rail(0, n1 * run, w + 0.1, yT, yM, 1.0); rail(rEnd, rEnd - n2 * run, tw + 0.03, yM, yM - n2 * rise, 1.0); rail(rEnd, rEnd - n2 * run, w + 0.1, yM, yM - n2 * rise, 1.0);
    /* barandas de los descansos */
    const baranda = (r0, r1, l0, l1, y) => { const a0 = A(r0), a1 = A(r1), z0 = Bz(l0), z1 = Bz(l1); C.v.push([Math.min(a0, a1) - 0.02, Math.max(a0, a1) + 0.02, y + 0.05, y + 1.0, Math.min(z0, z1) - 0.02, Math.max(z0, z1) + 0.02, V3.PAL.c_bfe0ea, 'x', 0]); };
    baranda(-TL, 0, -0.03, -0.03, yT); baranda(-TL, 0, tw + 0.03, tw + 0.03, yT); baranda(-TL, -TL, 0, tw, yT); baranda(n1 * run, rEnd, -0.03, -0.03, yM); baranda(n1 * run, rEnd, tw + 0.03, tw + 0.03, yM); baranda(rEnd, rEnd, 0, tw, yM);
    /* ascensor de vidrio de 2 × 2 m con cabina, luces y puertas (nivel inferior y superior) */
    const r0 = -TL + 0.1, r1 = r0 + 2.0, l0 = 0.1, l1 = 2.1, yTop = yT + 2.5;
    for (const r of [r0, r1]) for (const l of [l0, l1]) bx(r - 0.07, r + 0.07, yB, yTop, l - 0.07, l + 0.07, V3.PAL.c_4a525a);
    for (const r of [r0, r1]) bx(r - 0.01, r + 0.01, yB + 0.1, yTop, l0, l1, V3.PAL.c_bfe0ea, 'v'); for (const l of [l0, l1]) bx(r0, r1, yB + 0.1, yTop, l - 0.01, l + 0.01, V3.PAL.c_bfe0ea, 'v');
    bx(r0 - 0.1, r1 + 0.1, yTop, yTop + 0.15, l0 - 0.1, l1 + 0.1, V3.PAL.c_555d66); bx(r0, r1, yB, yB + 0.1, l0, l1, V3.PAL.c_7a828a);
    bx(r0 + 0.2, r1 - 0.2, yB + 0.1, yB + 2.3, l0 + 0.2, l1 - 0.2, V3.PAL.c_d5d9dd); bx(r0 + 0.3, r1 - 0.3, yB + 2.15, yB + 2.25, l0 + 0.3, l1 - 0.3, V3.PAL.c_fff1c8, 'l');
    bx(r1 - 0.03, r1 + 0.03, yB + 0.1, yB + 2.1, l0 + 0.45, l1 - 0.45, V3.PAL.c_55f08a, 'l'); bx(r1 - 0.03, r1 + 0.03, yT, yT + 2.1, l0 + 0.45, l1 - 0.45, V3.PAL.c_55f08a, 'l'); /* puertas iluminadas, a nivel de andén y de pasarela */
    (C.asc = C.asc || []).push({ x: A(r1), s, z: Bz((l0 + l1) / 2), w: l1 - l0 - 0.9, ys: [yB + 0.1, yT] }); /* puertas del ascensor: sentir.js les pone hojas que se deslizan */
    bx(r1 + 0.02, r1 + 0.3, yT + 2.15, yT + 2.45, l0 + 0.55, l1 - 0.55, V3.PAL.c_1d4f9a, 'l'); /* pictograma de accesibilidad */
  }
  /* rampa de fin de andén: pendiente 1:12 (máx ADA 8,33 %) desde la altura del andén hasta el suelo, a ambos extremos, con baranda. mode 0 = ambos extremos */
  function rampaFin(C, z0, W, H, nl, mode) {
    const y0 = -0.55, L = (H - y0) * 12, a = z0 + 0.9, b = z0 + W - 0.6;
    C.s.push([nl, nl + L, -2.2, H, a, b, V3.PAL.c_aaa69c, 'x', -(H - y0)], [-nl - L, -nl, -2.2, y0, a, b, V3.PAL.c_aaa69c, 'x', H - y0]);
    for (const [x0, x1, dir] of [[nl, nl + L, -1], [-nl - L, -nl, 1]]) for (const z of [a, b - 0.04]) C.v.push([x0, x1, dir < 0 ? H + 0.05 : y0 + 0.05, dir < 0 ? H + 1.0 : y0 + 1.0, z, z + 0.04, V3.PAL.c_bfe0ea, 'x', dir * (H - y0)]);
  }
  /* ---------- estación de tren: andén con marquesina larga, edificio de la estación, relojes y bancos ---------- */
  function parteAnden(j, q, c, col, lado2) {
    const p = c.p, lc = hexOf(col), C = new Cajas(), H = 0.9, z0 = 4.2, W = 5.5, nl = q.hl || 46, mq = nl - 14; /* largo del andén = largo del tren (q.hl) */ /* vía a 2,6 m del eje + medio ancho del tren 1,5 m = 4,1 m: el borde del andén a 4,2 m deja un hueco de 0,1 m (norma: ≤ 0,075 m con tren detenido, aquí 0,1 m por la holgura del dibujo) */
    C.add(-nl, nl, -2.2, H, z0 - 0.6, z0 + W, V3.PAL.c_9d9a92); C.add(-nl, nl, H, H + 0.014, z0, z0 + 0.6, V3.PAL.c_e0c030); for (let x = -nl; x < nl; x += 0.4) for (let zz = 0.1; zz < 0.6; zz += 0.2) C.add(x + 0.1, x + 0.25, H + 0.014, H + 0.03, z0 + zz, z0 + zz + 0.1, V3.PAL.c_b89a20); /* franja de aviso de 0,6 m con botones tactiles */
    C.add(-nl, nl, H, H + 0.008, z0 + 0.6, z0 + W, V3.PAL.c_aaa69c);
    /* marquesina: columnas cada 8 m, viga y cubierta */
    const zc = z0 + 3.6, fm = q.fm || V3.Dis.DEF.tren; if (V3.Dis.ANDEN[fm]) V3.Dis.ANDEN[fm](C, { H, z0, zc, lc, m: mq }); else { for (let x = -mq + 2; x <= mq - 2; x += 7.5) { C.pil(x, zc, H, 4.6, 0.12, V3.PAL.c_3b424a); C.add(x - 0.3, x + 0.3, 4.2, 4.6, zc - 1.6, zc + 1.6, V3.PAL.c_3b424a); }
    C.add(-mq, mq, 4.6, 4.75, z0 - 0.2, zc + 2.0, V3.PAL.c_555d66); C.add(-mq, mq, 4.55, 4.6, z0 - 0.2, z0 - 0.1, lc); C.add(-mq, mq, 4.4, 4.55, zc + 1.5, zc + 1.6, V3.PAL.c_585f66); }
    if (lado2) { /* andén del otro lado: solo losa, marquesina y bancos, para los trenes que llegan por la otra vía */
      for (const x of [-22, -12, 12, 22]) V3.Props.anotar(C, 'banca', x, H, zc, 0, { s: 1.3 });
      const nx = -p.tz, nz = p.tx, s = ((q.x - p.x) * nx + (q.z - p.z) * nz) >= 0 ? -1 : 1, y = (p.y != null ? p.y : j.mundo.heightAt(p.x, p.z)) + 0.55;
      accesoVertical(C, { aT: -40.9, s: 1, b0: z0 + 0.6, t: 1, yT: H + 5.9, yB: -0.55 }); rampaFin(C, z0, W, H, nl, 1);
      const P = parte('and', p.x, y, p.z, nx * s, nz * s, C, { puerta: z0 - 0.3, alto: H, lado: 1 }); for (const x of [-26, -20, -15, -9, -4, 4, 9, 15, 20, 26]) slot(P, x, z0 + 1.1 + rnd() * 0.6, 0, -1); P.ent = [0, z0 + 2]; P.sal = [0, z0 + 2]; return P; }
    for (let x = -28; x <= 28; x += 14) C.add(x - 0.5, x + 0.5, 4.0, 4.15, z0 + 0.3, z0 + 0.34, V3.PAL.c_fff1c8, 'l');
    /* edificio de la estación al fondo: según la forma elegida (torre de reloj de ladrillo, sala de cristal o apeadero de madera) */
    const bz0 = z0 + W + 2.2, fzOut = V3.Dis.TREN[q.fm || V3.Dis.DEF.tren](C, { bz0, lc });
    /* bancos y luminarias del andén, papelera, señal de la estación */
    for (const x of [-22, -12, 12, 22]) V3.Props.anotar(C, 'banca', x, H, zc, 0, { s: 1.3 });
    for (const x of [-34, 34]) { C.pil(x, z0 + 4.5, H, H + 3.4, 0.04, V3.PAL.c_4a5058); C.add(x - 0.9, x + 0.9, H + 3.0, H + 3.8, z0 + 4.45, z0 + 4.55, V3.PAL.c_1d4f9a, 'l'); C.add(x - 0.9, x + 0.9, H + 3.7, H + 3.8, z0 + 4.44, z0 + 4.56, lc, 'l'); }
    /* pasarela peatonal sobre las vías, con torre de escaleras en el andén, barandas y cartel de la estación */
    { const px = 42, zA = -(z0 + W) + 0.3, zB = z0 + W - 0.3, hy = H + 5.6; C.add(px - 1.1, px + 1.1, hy, hy + 0.3, zA, zB, V3.PAL.c_6a727a); for (const sx of [-1.1, 1.1]) C.add(px + sx - 0.04, px + sx + 0.04, hy + 0.3, hy + 1.3, zA, zB, V3.PAL.c_9aa0a6);
      C.add(px - 1.1, px + 1.1, hy + 1.9, hy + 2.05, zA, zB, V3.PAL.c_555d66); for (const z of [zA + 0.2, zB - 0.2]) for (const sx of [-1.1, 1.1]) C.pil(px + sx, z, -2.2, hy + 1.9, 0.07, V3.PAL.c_4a525a); for (let z = zA + 4; z < zB - 2; z += 7) for (const sx of [-1.1, 1.1]) C.pil(px + sx, z, -2.2, hy, 0.06, V3.PAL.c_4a525a);
      accesoVertical(C, { aT: px - 1.1, s: -1, b0: z0 + 0.6, t: 1, yT: hy + 0.3, yB: -0.55 });
      C.add(px - 2.8, px + 2.8, hy + 2.4, hy + 3.4, zA + 0.4, zA + 0.6, V3.PAL.c_1d4f9a, 'l'); C.add(px - 2.8, px + 2.8, hy + 3.3, hy + 3.4, zA + 0.38, zA + 0.62, lc, 'l'); }
    rampaFin(C, z0, W, H, nl, 0);
    const nx = -p.tz, nz = p.tx, s = ((q.x - p.x) * nx + (q.z - p.z) * nz) >= 0 ? 1 : -1, y = (p.y != null ? p.y : j.mundo.heightAt(p.x, p.z)) + 0.55;
    const Nx = nx * s, Nz = nz * s, P = parte('and', p.x, y, p.z, Nx, Nz, C, { puerta: z0 - 0.3, alto: H, lado: 1 });
    for (const x of [-26, -20, -15, -9, -4, 4, 9, 15, 20, 26]) slot(P, x, z0 + 1.1 + rnd() * 0.6, 0, -1); for (const x of [-12, 12, 22, -22]) slot(P, x + 0.2, zc + 1.0, 0, -1);
    P.ent = [0, bz0 - 0.4]; P.sal = [0, bz0 - 0.4]; P.fz = fzOut; return P;
  }
  /* ---------- estación de carga: andén de mercancías con grúa pórtico, patio de contenedores, silos y almacén con muelle de carga ---------- */
  /* el lado contrario de la vía está libre: ninguna calle ni servicio encima */
  function otroLado(j, q, c, z1) { const p = c.p, n = [-p.tz, p.tx], s = ((q.x - p.x) * n[0] + (q.z - p.z) * n[1]) >= 0 ? -1 : 1; for (const u of [-48, -24, 0, 24, 48]) for (const v of [6, (6 + z1) / 2, z1]) { const x = p.x + p.tx * u + n[0] * s * v, z = p.z + p.tz * u + n[1] * s * v, o = j.calles.cercano(x, z, 30, (ch) => ch.cls !== 'rail'); if ((o && o.borde < 0.5) || j.servicios.en(x, z, 1)) return false; } return true; }
  /* segundo andén de carga, para los trenes de la otra vía: losa, contenedores y una grúa pórtico */
  function parteCarga2(j, q, c, col) {
    const p = c.p, lc = hexOf(col), C = new Cajas(), H = 0.9, z0 = 4.9, nl = q.hl || 52, W = 14, cc = [V3.PAL.c_2a6fb0, V3.PAL.c_e8e4da, V3.PAL.c_c0392b, V3.PAL.c_2e8a5a, V3.PAL.c_e0a030];
    C.add(-nl, nl, -2.2, H, z0 - 0.6, z0 + W, V3.PAL.c_8f8c84); C.add(-nl, nl, H, H + 0.014, z0, z0 + 0.35, V3.PAL.c_e0c030); C.add(-nl, nl, H, H + 0.01, z0 + 0.6, z0 + W, V3.PAL.c_9d998f); C.add(-nl, nl, H + 0.5, H + 0.9, z0 - 0.6, z0 - 0.45, V3.PAL.c_e0c030);
    let k = 0; for (let x = -46; x < 32; x += 13.4) for (const z of [z0 + 8, z0 + 11]) { const n = 1 + ((k * 7) % 3); k++; for (let i = 0; i < n; i++) C.add(x, x + 12.2, H + i * 2.6, H + (i + 1) * 2.6, z, z + 2.5, cc[(k + i * 3) % cc.length]); }
    { const gx = 4, w = 16; for (const sx of [-w / 2, w / 2]) for (const zz of [z0 + 1.2, z0 + 7.2]) C.add(gx + sx - 0.4, gx + sx + 0.4, H, H + 12, zz - 0.4, zz + 0.4, V3.PAL.c_e08a30); C.add(gx - w / 2 - 1, gx + w / 2 + 1, H + 12, H + 13.3, z0 + 0.8, z0 + 7.6, V3.PAL.c_e08a30); C.add(gx - 1.2, gx + 1.2, H + 10.6, H + 12, z0 + 3, z0 + 5, V3.PAL.c_3a4048); C.add(gx - 0.12, gx + 0.12, H + 7, H + 10.6, z0 + 3.9, z0 + 4.1, V3.PAL.c_3a4048); C.add(gx - 2.8, gx + 2.8, H + 6.4, H + 7, z0 + 2.4, z0 + 5.6, V3.PAL.c_555d66); }
    C.add(36, 46, H, H + 4.4, z0 + 7.5, z0 + 13.2, V3.PAL.c_a8a49a); C.add(35.6, 46.4, H + 4.4, H + 4.9, z0 + 7.1, z0 + 13.6, V3.PAL.c_5a626a); C.add(36, 46, H + 3.6, H + 4.4, z0 + 7.44, z0 + 7.52, lc, 'l'); C.add(38.5, 43.5, H, H + 3.4, z0 + 7.42, z0 + 7.5, V3.PAL.c_30363c);
    for (const x of [-48, 48]) { C.pil(x, z0 + 3, H, H + 8, 0.05, V3.PAL.c_4a5058); C.add(x - 1.5, x + 1.5, H + 6, H + 8, z0 + 2.9, z0 + 3.1, V3.PAL.c_1d4f9a, 'l'); C.add(x - 1.5, x + 1.5, H + 7.8, H + 8, z0 + 2.85, z0 + 3.15, lc, 'l'); }
    const nx = -p.tz, nz = p.tx, s = ((q.x - p.x) * nx + (q.z - p.z) * nz) >= 0 ? -1 : 1, y = (p.y != null ? p.y : j.mundo.heightAt(p.x, p.z)) + 0.55; return parte('car', p.x, y, p.z, nx * s, nz * s, C, { puerta: z0, alto: H });
  }
  function parteCarga(j, q, c, col) {
    const p = c.p, lc = hexOf(col), C = new Cajas(), H = 0.9, z0 = 4.9, nl = q.hl || 52; /* doble vía */
    C.add(-nl, nl, -2.2, H, z0 - 0.6, z0 + 24, V3.PAL.c_8f8c84); C.add(-nl, nl, H, H + 0.014, z0, z0 + 0.35, V3.PAL.c_e0c030); /* andén y línea amarilla */
    C.add(-nl, nl, H, H + 0.01, z0 + 0.6, z0 + 24, V3.PAL.c_9d998f);
    const cc = [V3.PAL.c_c0392b, V3.PAL.c_2a6fb0, V3.PAL.c_e0a030, V3.PAL.c_2e8a5a, V3.PAL.c_e8e4da, V3.PAL.c_7a3a8a, V3.PAL.c_3a4a5a];
    let k = 0; for (let x = -44; x < 6; x += 13.4) for (let z = z0 + 8; z < z0 + 22; z += 3.6) { const n = 1 + ((k * 5) % 3); k++; for (let l = 0; l < n; l++) C.add(x, x + 12.2, H + l * 2.6, H + (l + 1) * 2.6, z, z + 2.5, cc[(k + l * 2) % cc.length]); }
    for (const z of [z0 + 5.6]) C.add(-45, 7, H, H + 0.012, z, z + 1.8, V3.PAL.c_6e6a60); /* vía de la grúa y calle de maniobras */
    for (const [gx, w] of [[-18, 16], [12, 16]]) { /* grúa pórtico sobre la vía: cuatro patas, viga, carro y cabina */
      for (const sx of [-w / 2, w / 2]) for (const zz of [z0 + 1.2, z0 + 7.2]) C.add(gx + sx - 0.4, gx + sx + 0.4, H, H + 12, zz - 0.4, zz + 0.4, V3.PAL.c_e08a30);
      C.add(gx - w / 2 - 1, gx + w / 2 + 1, H + 12, H + 13.3, z0 + 0.8, z0 + 7.6, V3.PAL.c_e08a30); C.add(gx - 1.2, gx + 1.2, H + 10.6, H + 12, z0 + 3, z0 + 5, V3.PAL.c_3a4048); C.add(gx - 0.12, gx + 0.12, H + 7, H + 10.6, z0 + 3.9, z0 + 4.1, V3.PAL.c_3a4048); C.add(gx - 2.8, gx + 2.8, H + 6.4, H + 7, z0 + 2.4, z0 + 5.6, V3.PAL.c_555d66);
    }
    /* silos y almacén al fondo */
    for (const [sx, r] of [[24, 3.6], [32, 3.6], [40, 3.6]]) { C.add(sx - r, sx + r, H, H + 14, z0 + 11 - r, z0 + 11 + r, V3.PAL.c_d8d4c8); C.add(sx - r - 0.2, sx + r + 0.2, H + 14, H + 15.2, z0 + 11 - r - 0.2, z0 + 11 + r + 0.2, V3.PAL.c_8a8e94); for (const dz of [-r, r]) C.add(sx - r, sx + r, H + 3, H + 3.25, z0 + 11 + dz - 0.05, z0 + 11 + dz + 0.05, V3.PAL.c_b8b4aa); }
    C.add(18, 48, H, H + 7.4, z0 + 17, z0 + 30, V3.PAL.c_a8a49a); C.add(17.5, 48.5, H + 7.4, H + 8, z0 + 16.5, z0 + 30.5, V3.PAL.c_5a626a); C.add(18, 48, H + 6.3, H + 7.4, z0 + 16.94, z0 + 17.02, lc, 'l');
    for (let x = 20; x < 46; x += 7) { C.add(x, x + 4.5, H, H + 4.2, z0 + 16.94, z0 + 17.02, V3.PAL.c_5a626a); C.add(x + 0.2, x + 4.3, H + 0.2, H + 4.0, z0 + 16.9, z0 + 16.96, V3.PAL.c_30363c); } /* puertas de muelle */
    C.add(-nl, nl, H + 0.5, H + 0.9, z0 - 0.6, z0 - 0.45, V3.PAL.c_e0c030); /* defensa del andén */
    C.add(-8, 8, H, H + 4.2, z0 + 30.5, z0 + 34.5, V3.PAL.c_bfb8a8); C.add(-8.4, 8.4, H + 4.2, H + 4.7, z0 + 30.2, z0 + 34.8, V3.PAL.c_5a626a); C.add(-6, 6, H + 2.4, H + 3.9, z0 + 30.45, z0 + 30.5, V3.PAL.c_1d4f9a, 'l'); /* oficina */
    for (const x of [-48, 48]) { C.pil(x, z0 + 3, H, H + 8, 0.05, V3.PAL.c_4a5058); C.add(x - 1.5, x + 1.5, H + 6, H + 8, z0 + 2.9, z0 + 3.1, V3.PAL.c_1d4f9a, 'l'); C.add(x - 1.5, x + 1.5, H + 7.8, H + 8, z0 + 2.85, z0 + 3.15, lc, 'l'); }
    C.add(-nl, -nl + 3, -2.2, H * 0.5, z0 - 0.6, z0 + 24, V3.PAL.c_8f8c84); C.add(nl - 3, nl, -2.2, H * 0.5, z0 - 0.6, z0 + 24, V3.PAL.c_8f8c84);
    const nx = -p.tz, nz = p.tx, s = ((q.x - p.x) * nx + (q.z - p.z) * nz) >= 0 ? 1 : -1, y = (p.y != null ? p.y : j.mundo.heightAt(p.x, p.z)) + 0.55;
    const Nx = nx * s, Nz = nz * s, P = parte('car', p.x, y, p.z, Nx, Nz, C, { puerta: z0, alto: H }); return P;
  }
  /* ---------- diseños de estación de metro (inspirados en estaciones reales; el estilo de la entrada y el de la sala subterránea van juntos) ---------- */
  const DIS = {
    clasico: { n: 'Clásica de andenes laterales', ic: '🚇' },
    hierro: { n: 'Parisina: hierro verde y bóveda', ic: '🌿' },
    moderno: { n: 'Moderna: vidrio y mamparas', ic: '🔷' },
    isla: { n: 'Andén isla con globos', ic: '🟢' },
    palacio: { n: 'Palacio subterráneo', ic: '🏛️' },
    roca: { n: 'Roca pintada', ic: '🪨' }
  };
  /* sala subterránea de los diseños distintos del clásico: suelo, vías, andenes y paredes propias. W = ancho medio de la sala */
  function salaDiseno(C, dis, lc) {
    const isla = dis === 'isla', W = dis === 'palacio' ? 11.6 : dis === 'roca' ? 9.5 : isla ? 7.6 : 10, L = 38, rj = [V3.PAL.c_2a5fb0, V3.PAL.c_1d4f9a];
    const bandas = (y0, y1, c, ci) => { for (const sg of [-1, 1]) C.add(-L + 4, L - 4, y0, y1, sg * (W - 0.55), sg * (W - 0.46), c, ci); };
    C.add(-L, L, -1.2, 0, -W, W, V3.PAL.c_5f646b); C.add(-L, L, 0, 0.22, -4.4, 4.4, V3.PAL.asfalto);
    for (const sg of [-1, 1]) for (const o of [-0.72, 0.72]) C.add(-L, L, 0.22, 0.32, sg * 3 + o - 0.06, sg * 3 + o + 0.06, V3.PAL.c_a0a6ac);
    for (let x = -L + 1; x < L - 1; x += 1.2) C.add(x, x + 0.3, 0.2, 0.24, -4.0, 4.0, V3.PAL.c_2a2420);
    C.add(-L, -L + 0.4, 0, 7.6, -W, W, V3.PAL.c_7a7f86); C.add(L - 0.4, L, 0, 7.6, -W, W, V3.PAL.c_7a7f86);
    const lat = (c1, c2) => { for (const sg of [-1, 1]) { const a = sg * 4.4, b = sg * (W - 0.6); C.add(-L, L, 0, 1.0, Math.min(a, b), Math.max(a, b), c1); C.add(-L, L, 1.0, 1.02, sg > 0 ? 4.4 : -4.8, sg > 0 ? 4.8 : -4.4, V3.PAL.c_e0c030); if (c2 != null) for (let x = -L + 2; x < L - 2; x += 4) C.add(x, x + 2, 1.0, 1.012, Math.min(a, b) + 0.4, Math.max(a, b) - 0.4, c2); for (let x = -L + 2; x < L - 2; x += 1.5) C.add(x, x + 0.7, 1.0, 1.01, sg * 5.0 - 0.2, sg * 5.0 + 0.2, V3.PAL.c_8a867c); for (let x = -34; x <= 34; x += 2) C.add(x, x + 0.5, 0.99, 1.04, sg * 4.45 - 0.05, sg * 4.45 + 0.05, V3.PAL.c_55f08a, 'l'); } };
    const muros = (c) => { for (const sg of [-1, 1]) C.add(-L, L, 0, 7.6, sg * (W - 0.4), sg * W, c); };
    const banco = (x, z) => V3.Props.anotar(C, 'banca', x, 1.0, z, 0, { s: 1.3 });
    /* bóveda escalonada: cada escalón cierra desde la pared hacia el centro */
    const boveda = (y0, alto, c, c2) => { const n = 6; for (let k = 0; k < n; k++) { const y = y0 + k * alto / n, hw = W * Math.sqrt(1 - Math.pow((k + 0.5) / n, 2) * 0.82); for (const sg of [-1, 1]) C.add(-L, L, y, y + alto / n + 0.01, sg * hw, sg * (W + 0.0), k % 2 ? c2 : c); } C.add(-L, L, y0 + alto, y0 + alto + 0.3, -W * 0.45, W * 0.45, c); };
    if (dis === 'hierro') {
      lat(V3.PAL.c_b4b0a6, null); muros(V3.PAL.c_f2f2ec); bandas(1.0, 1.35, V3.PAL.c_2f5a3a); bandas(1.35, 1.45, V3.PAL.c_d9b44a); bandas(5.1, 5.3, V3.PAL.c_2f5a3a); boveda(5.3, 2.3, V3.PAL.c_f2f2ec, V3.PAL.c_e4e4dc);
      for (const sg of [-1, 1]) { for (let x = -32; x <= 32; x += 8) { C.add(x - 0.35, x + 0.35, 2.0, 2.7, sg * (W - 0.5), sg * (W - 0.46), V3.PAL.c_1d5a38, 'l'); C.add(x - 0.5, x + 0.5, 3.5, 3.9, sg * (W - 0.52), sg * (W - 0.47), V3.PAL.c_2f5a3a); } for (let x = -28; x <= 28; x += 8) { C.add(x - 0.12, x + 0.12, 3.7, 4.4, sg * (W - 0.85), sg * (W - 0.6), V3.PAL.c_2f5a3a); C.add(x - 0.28, x + 0.28, 4.4, 4.9, sg * (W - 1.0), sg * (W - 0.7), V3.PAL.c_ffc060, 'l'); } for (const x of [-20, 4, 22]) banco(x, sg * 7.4); for (let x = -26; x <= 26; x += 26) { C.add(x - 2.4, x + 2.4, 2.9, 3.9, sg * (W - 0.54), sg * (W - 0.48), V3.PAL.c_1d4f9a, 'l'); C.add(x - 2.4, x + 2.4, 3.8, 3.9, sg * (W - 0.55), sg * (W - 0.47), lc, 'l'); } }
    } else if (dis === 'moderno') {
      lat(V3.PAL.c_cfd3d7, V3.PAL.c_c4c8cc); muros(V3.PAL.c_e8ecef); for (const sg of [-1, 1]) { for (let x = -32; x <= 32; x += 16) C.add(x - 6, x + 6, 1.2, 4.6, sg * (W - 0.55), sg * (W - 0.47), lc, 'l'); C.add(-L + 4, L - 4, 4.6, 4.7, sg * (W - 0.55), sg * (W - 0.47), V3.PAL.c_ffffff, 'l');
        /* mamparas de andén: paneles de cristal con hueco de puerta cada 4 m */ for (let x = -34; x < 34; x += 4) { C.add(x + 0.15, x + 1.75, 1.0, 3.2, sg * 4.5 - 0.02, sg * 4.5 + 0.02, V3.PAL.c_bfe0ea, 'v'); C.add(x + 2.25, x + 3.85, 1.0, 3.2, sg * 4.5 - 0.02, sg * 4.5 + 0.02, V3.PAL.c_bfe0ea, 'v'); C.add(x + 1.75, x + 2.25, 1.0, 3.2, sg * 4.5 - 0.03, sg * 4.5 + 0.03, V3.PAL.c_9aa0a6); C.add(x + 1.8, x + 2.2, 3.2, 3.5, sg * 4.5 - 0.04, sg * 4.5 + 0.04, V3.PAL.c_55f08a, 'l'); }
        C.add(-L + 3, L - 3, 3.2, 3.3, sg * 4.5 - 0.05, sg * 4.5 + 0.05, V3.PAL.c_9aa0a6); for (const x of [-20, 6, 24]) banco(x, sg * 7.4); for (let x = -30; x <= 30; x += 20) { C.add(x - 1.0, x + 1.0, 3.2, 3.9, sg * 7.9 - 0.08, sg * 7.9 + 0.08, V3.PAL.c_101418); C.add(x - 0.9, x + 0.9, 3.35, 3.8, sg * 7.9 - 0.1, sg * 7.9 + 0.1, V3.PAL.c_ffb040, 'l'); } }
      C.add(-L, L, 7.6, 7.9, -W, W, V3.PAL.c_c9ccd0); for (let x = -L + 3; x < L - 3; x += 5) for (const z of [-6.4, -2.2, 2.2, 6.4]) C.add(x, x + 3.8, 7.55, 7.6, z - 0.12, z + 0.12, V3.PAL.c_f4f8ff, 'l');
    } else if (dis === 'isla') {
      C.add(-L, L, 0, 1.0, -1.5, 1.5, V3.PAL.c_b4b0a6); for (const sg of [-1, 1]) { C.add(-L, L, 1.0, 1.02, sg * 1.5 - (sg > 0 ? 0.4 : 0), sg * 1.5 + (sg > 0 ? 0 : 0.4), V3.PAL.c_e0c030); for (let x = -34; x <= 34; x += 2) C.add(x, x + 0.5, 0.99, 1.04, sg * 1.55 - 0.05, sg * 1.55 + 0.05, V3.PAL.c_55f08a, 'l'); }
      muros(V3.PAL.c_d9d6cc); for (const sg of [-1, 1]) { C.add(-L, L, 1.0, 1.6, sg * (W - 0.46), sg * (W - 0.4), lc); for (let x = -30; x <= 30; x += 12) { C.add(x - 2.4, x + 2.4, 2.6, 3.4, sg * (W - 0.5), sg * (W - 0.45), V3.PAL.c_1d4f9a, 'l'); C.add(x - 2.4, x + 2.4, 3.3, 3.4, sg * (W - 0.52), sg * (W - 0.44), lc, 'l'); } C.add(-L, L, 4.2, 4.5, sg * (W - 0.9), sg * (W - 0.4), V3.PAL.c_4a525a); }
      for (let x = -32; x <= 32; x += 8) { C.pil(x, 0, 1.0, 4.6, 0.28, V3.PAL.c_bec3c8); C.add(x - 0.9, x + 0.9, 4.5, 4.7, -2.2, 2.2, V3.PAL.c_6a727a); C.add(x - 0.5, x + 0.5, 3.0, 3.8, -0.34, 0.34, V3.PAL.c_1d4f9a, 'l'); }
      C.add(-L, L, 4.7, 5.0, -3.6, 3.6, V3.PAL.c_555d66); C.add(-L, L, 5.0, 7.6, -W, W, V3.PAL.c_6a727a); for (let x = -34; x <= 34; x += 5) for (const z of [-5.2, 0, 5.2]) C.add(x, x + 2.4, 4.95, 5.0, z - 0.12, z + 0.12, V3.PAL.c_fff1c8, 'l'); for (const x of [-18, 0, 18]) { banco(x, 0.9); } for (let x = -32; x <= 32; x += 16) for (const z of [-3.9, 3.9]) C.add(x - 0.3, x + 0.3, 5.0, 5.4, z - 0.02, z + 0.02, V3.PAL.c_7bd96d, 'l');
    } else if (dis === 'palacio') {
      lat(V3.PAL.c_d8cfb8, null); for (const sg of [-1, 1]) for (let x = -L + 2; x < L - 2; x += 2) for (let z = 4.8; z < W - 1; z += 2) if (((x + L) / 2 + (z - 4.8) / 2) % 2 < 1) C.add(x, x + 2, 1.0, 1.015, sg * z - (sg > 0 ? 0 : 2), sg * z + (sg > 0 ? 2 : 0), V3.PAL.c_6a5a48);
      muros(V3.PAL.c_e4d9bf); for (const sg of [-1, 1]) { for (let x = -34; x <= 34; x += 6.8) { C.add(x - 0.5, x + 0.5, 0, 5.4, sg * (W - 3.4) - 0.5, sg * (W - 3.4) + 0.5, V3.PAL.c_e4d9bf); C.add(x - 0.6, x + 0.6, 5.4, 5.7, sg * (W - 3.4) - 0.6, sg * (W - 3.4) + 0.6, V3.PAL.c_d9b44a); C.add(x - 0.6, x + 0.6, 0, 0.5, sg * (W - 3.4) - 0.6, sg * (W - 3.4) + 0.6, V3.PAL.c_b8aa88); C.add(x + 0.5, x + 6.3, 4.6, 5.4, sg * (W - 3.4) - 0.5, sg * (W - 3.4) + 0.5, V3.PAL.c_e4d9bf); C.add(x - 0.3, x + 0.3, 2.4, 3.4, sg * (W - 3.4) - 0.52, sg * (W - 3.4) - 0.5, V3.PAL.c_ffd890, 'l'); } C.add(-L, L, 5.7, 5.85, sg * (W - 3.9), sg * (W - 0.4), V3.PAL.c_d9b44a); for (const x of [-20, 4, 22]) banco(x, sg * 5.6); for (let x = -30; x <= 30; x += 20) { C.add(x - 2.2, x + 2.2, 2.3, 3.6, sg * (W - 0.5), sg * (W - 0.45), V3.PAL.c_5a1c1c, 'l'); C.add(x - 2.2, x + 2.2, 3.5, 3.6, sg * (W - 0.52), sg * (W - 0.44), V3.PAL.c_d9b44a, 'l'); } }
      boveda(5.9, 2.0, V3.PAL.c_e4d9bf, V3.PAL.c_d2c4a2); for (let x = -30; x <= 30; x += 12) { C.add(x - 0.04, x + 0.04, 6.4, 7.4, -0.04, 0.04, V3.PAL.c_d9b44a); C.add(x - 1.0, x + 1.0, 5.7, 6.2, -1.0, 1.0, V3.PAL.c_ffd890, 'l'); C.add(x - 1.2, x + 1.2, 6.2, 6.3, -1.2, 1.2, V3.PAL.c_d9b44a); for (const [a, b] of [[-1.4, 0], [1.4, 0], [0, -1.4], [0, 1.4]]) C.add(x + a - 0.2, x + a + 0.2, 5.9, 6.3, b - 0.2, b + 0.2, V3.PAL.c_ffd890, 'l'); }
    } else { /* roca */
      lat(V3.PAL.c_9a948a, null); muros(V3.PAL.c_3a352f); for (const sg of [-1, 1]) { for (let x = -L + 1; x < L - 1; x += 1.9) { const r = Math.random(), r2 = Math.random(), r3 = Math.random(); C.add(x, x + 1.9, 1.0, 1.9 + r * 4.0, sg * (W - 0.5 - r2 * 1.1), sg * (W - 0.4), r3 > 0.5 ? V3.PAL.c_4a443c : V3.PAL.c_5a5249); if (r > 0.3) C.add(x + 0.3, x + 1.6, 1.9 + r * 4.0, 2.3 + r * 4.0 + r2, sg * (W - 0.4 - r2 * 1.3), sg * (W - 0.4), V3.PAL.c_4a443c); } for (let x = -L + 1; x < L - 1; x += 5.5) { C.add(x, x + 4.6, 1.2, 1.6 + Math.random() * 0.7, sg * (W - 1.3), sg * (W - 0.9), V3.PAL.c_2a5fb0); C.add(x + 0.4, x + 3.4, 1.7, 3.2, sg * (W - 1.5), sg * (W - 1.0), V3.PAL.c_2a5fb0); C.add(x + 0.9, x + 2.6, 3.0, 4.6 + Math.random(), sg * (W - 1.8), sg * (W - 1.3), V3.PAL.c_3a74c8); C.add(x + 1.3, x + 2.3, 4.6, 5.2, sg * (W - 1.0), sg * (W - 0.6), V3.PAL.c_e6ecf5); } for (const x of [-20, 4, 22]) banco(x, sg * 7.5); }
      for (let x = -L + 1; x < L - 1; x += 2.4) C.add(x, x + 2.4, 6.0 + Math.random() * 1.1, 7.8, -W, W, Math.random() > 0.5 ? V3.PAL.c_4a443c : V3.PAL.c_39342e); C.add(-L, L, 5.6, 6.0, -W, W, V3.PAL.c_3a352f);
      for (let x = -32; x <= 32; x += 8) { C.add(x - 0.5, x + 0.5, 5.4, 5.6, -0.3, 0.3, V3.PAL.c_ffe0a0, 'l'); C.add(x - 0.04, x + 0.04, 5.6, 6.0, -0.04, 0.04, V3.PAL.c_222222); }
    }
    for (const sg of [-1, 1]) for (let x = -L + 3; x <= L - 3; x += 10) if (dis !== 'moderno' && dis !== 'palacio') C.add(x - 0.4, x + 0.4, 5.0, 5.04, sg * 3.6 - 0.1, sg * 3.6 + 0.1, V3.PAL.c_fff1c8, 'l');
    return { W, L };
  }
  /* ---------- metro bajo tierra: estación, túnel y tren (solo se ve con la vista bajo tierra) ---------- */
  const PROF = 9;
  /* estación: andenes laterales (de 4,4 a 8,4 m del eje), dos vías a ±3 m, columnas, luces, carteles; más escaleras desde cada entrada de la acera */
  function estacionSub(j, sx, sz, tx, tz, col, ents, dis) {
    const lc = hexOf(col), C = new Cajas(), g = j.mundo.heightAt(sx, sz) - PROF, alt = dis && dis !== 'clasico' && DIS[dis]; let W = 10;
    if (alt) salaDiseno(C, dis, lc); else {
    C.add(-38, 38, -1.2, 0, -W, W, V3.PAL.c_5f646b); C.add(-38, 38, 0, 0.22, -4.4, 4.4, V3.PAL.asfalto);
    for (const sg of [-1, 1]) { const a = sg * 4.4, b = sg * 8.4; C.add(-38, 38, 0, 1.0, Math.min(a, b), Math.max(a, b), V3.PAL.c_b4b0a6); C.add(-38, 38, 1.0, 1.02, sg > 0 ? 4.4 : -4.8, sg > 0 ? 4.8 : -4.4, V3.PAL.c_e0c030); for (let x = -36; x < 36; x += 1.5) C.add(x, x + 0.7, 1.0, 1.01, sg * 5.0 - 0.2, sg * 5.0 + 0.2, V3.PAL.c_8a867c); }
    for (const sg of [-1, 1]) for (const o of [-0.72, 0.72]) C.add(-38, 38, 0.22, 0.32, sg * 3 + o - 0.06, sg * 3 + o + 0.06, V3.PAL.c_a0a6ac);
    for (let x = -37; x < 37; x += 1.2) C.add(x, x + 0.3, 0.2, 0.24, -4.0, 4.0, V3.PAL.c_2a2420);
    C.add(-38, 38, 0, 7, -W, -W + 0.4, V3.PAL.c_8a8f96); C.add(-38, 38, 0, 7, W - 0.4, W, V3.PAL.c_8a8f96); C.add(-38, -37.6, 0, 7, -W, W, V3.PAL.c_7a7f86); C.add(37.6, 38, 0, 7, -W, W, V3.PAL.c_7a7f86);
    C.add(-38, 38, 7, 7.4, -W, W, V3.PAL.c_bfc6cc, 'v');
    for (const sg of [-1, 1]) { C.add(-34, 34, 1.6, 2.9, sg * (W - 0.45), sg * (W - 0.4), lc, 'l'); C.add(-34, 34, 2.9, 3.0, sg * (W - 0.46), sg * (W - 0.4), V3.PAL.blanco, 'l'); for (let x = -32; x <= 32; x += 8) { C.pil(x, sg * 8.0, 1.0, 7, 0.25, V3.PAL.c_a4a9af); C.add(x - 1.2, x + 1.2, 6.9, 7.0, sg * 6.2 - 0.3, sg * 6.2 + 0.3, V3.PAL.c_fff1c8, 'l'); } for (const x of [-20, 6, 24]) { C.add(x - 1, x + 1, 1.45, 1.5, sg * 7.4 - 0.25, sg * 7.4 + 0.25, V3.PAL.c_8a6240); C.add(x - 0.9, x - 0.8, 1.0, 1.45, sg * 7.4 - 0.2, sg * 7.4 + 0.2, V3.PAL.c_363c44); C.add(x + 0.8, x + 0.9, 1.0, 1.45, sg * 7.4 - 0.2, sg * 7.4 + 0.2, V3.PAL.c_363c44); } }
    /* acabado realista: azulejo blanco con cenefa de la línea, bóveda con nervios, luces de techo, cartel de estación, mapas luminosos, balizas del borde del andén, cableado y puertas de servicio */
    for (const sg of [-1, 1]) {
      C.add(-34, 34, 1.0, 1.9, sg * (W - 0.55), sg * (W - 0.46), V3.PAL.c_eceef0); C.add(-34, 34, 3.0, 5.6, sg * (W - 0.5), sg * (W - 0.45), V3.PAL.c_dfe3e6); C.add(-34, 34, 5.6, 5.75, sg * (W - 0.55), sg * (W - 0.42), lc);
      for (let x = -28; x <= 28; x += 14) { C.add(x - 2.6, x + 2.6, 3.6, 4.7, sg * (W - 0.52), sg * (W - 0.47), V3.PAL.c_1d4f9a, 'l'); C.add(x - 2.6, x + 2.6, 4.6, 4.7, sg * (W - 0.53), sg * (W - 0.46), lc, 'l'); C.add(x - 2.2, x - 1.9, 3.8, 4.5, sg * (W - 0.54), sg * (W - 0.5), V3.PAL.blanco, 'l'); C.add(x + 1.9, x + 2.2, 3.8, 4.5, sg * (W - 0.54), sg * (W - 0.5), V3.PAL.blanco, 'l'); C.add(x - 1.9, x + 1.9, 4.1, 4.4, sg * (W - 0.54), sg * (W - 0.5), V3.PAL.blanco, 'l'); }
      for (const x of [-30, -3, 22]) { C.add(x - 0.9, x + 0.9, 1.9, 3.1, sg * (W - 0.58), sg * (W - 0.5), V3.PAL.c_fff1c8, 'l'); C.add(x - 0.95, x + 0.95, 1.85, 3.15, sg * (W - 0.6), sg * (W - 0.58), V3.PAL.c_4a5058); }
      for (let x = -34; x <= 34; x += 2) C.add(x, x + 0.5, 0.99, 1.04, sg * 4.45 - 0.05, sg * 4.45 + 0.05, V3.PAL.c_55f08a, 'l');
      for (let x = -33; x <= 33; x += 6.6) { C.add(x - 0.18, x + 0.18, 5.9, 7.0, sg * 6.2 - 0.18, sg * 6.2 + 0.18, V3.PAL.c_dfe3e6); C.add(x, x + 3.2, 6.7, 7.0, sg * 6.2 - 0.18, sg * 6.2 + 0.18, V3.PAL.c_dfe3e6); C.add(x, x + 3.2, 6.4, 6.7, sg * 3.4, sg * 8.6, V3.PAL.c_cfd3d7); }
      C.add(-37.6, -37.2, 1.0, 5.0, sg * 5.0 - 1.1, sg * 5.0 + 1.1, V3.PAL.c_555d66); C.add(37.2, 37.6, 1.0, 5.0, sg * 5.0 - 1.1, sg * 5.0 + 1.1, V3.PAL.c_555d66); /* salidas de emergencia en las dos cabeceras (recorrido máx. 100 m, NFPA 130): puerta con barra antipánico y letrero verde */ for (const xe of [-37.55, 37.55]) { C.add(xe - 0.06, xe + 0.06, 3.5, 4.0, sg * 5.0 - 0.7, sg * 5.0 + 0.7, V3.PAL.c_55f08a, 'l'); C.add(xe - 0.05, xe + 0.05, 1.0, 1.1, sg * 5.0 - 0.8, sg * 5.0 + 0.8, V3.PAL.c_b8bcc2); }
    }
    for (let x = -33; x <= 33; x += 6.6) for (const z of [-5.8, 0, 5.8]) C.add(x + 0.6, x + 2.6, 6.85, 6.92, z - 0.15, z + 0.15, V3.PAL.c_fff1c8, 'l');
    for (const x of [-12, 12]) for (const sg of [-1, 1]) { C.add(x - 0.8, x + 0.8, 1.0, 1.9, sg * (W - 1.0), sg * (W - 0.6), V3.PAL.c_2e4d6a); C.add(x - 0.7, x + 0.7, 1.1, 1.8, sg * (W - 1.02), sg * (W - 0.98), V3.PAL.c_9ac6e6, 'l'); }
    for (let x = -36; x < 36; x += 12) for (const sg of [-1, 1]) C.add(x, x + 12, 5.2, 5.32, sg * (W - 0.7), sg * (W - 0.5), V3.PAL.c_2a2e32); /* bandeja de cables */
    }
    const sta = armar(C, true), o = new T.Group(); sta.rotation.y = Math.atan2(-tz, tx); o.add(sta); o.position.set(sx, g, sz); o.userData.y = g; o.userData.sta = sta;
    /* escaleras: de cada entrada baja un graderío hasta el andén */
    for (const e of ents || []) { const dx = sx - e[0], dz = sz - e[1]; let D = Math.max(6, Math.hypot(dx, dz) - 7); const K = new Cajas(), n = Math.ceil(PROF / 0.18), rs = PROF / n; let xx = 0; for (let i = 0; i < n; i++) { const h = PROF - rs * (i + 1); K.add(xx, xx + 0.3, h, h + 0.14, -1.1, 1.1, V3.PAL.c_9a9890); xx += 0.3; if ((i + 1) % 20 === 0 && i < n - 1) { K.add(xx, xx + 1.6, h, h + 0.14, -1.1, 1.1, V3.PAL.c_8a8880); xx += 1.6; } } D = xx; K.add(0, D, 0, 0.12, -1.1, 1.1, V3.PAL.c_6a6f75); /* alzada 0,17 m, huella 0,30 m, descanso de 1,6 m cada 20 escalones (3,4 m) */ for (const z of [-1.2, 1.2]) K.add(0, D, 0, PROF + 1, z - 0.06, z + 0.06, V3.PAL.c_bfc6cc, 'v');
      const st = armar(K, true); st.position.set(e[0] - sx, 0, e[1] - sz); st.rotation.y = Math.atan2(-dz, dx); o.add(st); }
    return o;
  }
  /* ---------- tramos en superficie: vía con balasto, durmientes y rieles (se ve con luz normal; bajo el terreno la tapa el suelo) ---------- */
  function viaSup(j, pts) {
    const pos = [], col = [], idx = []; let nv = 0;
    const cinta = (lat, w, y, c) => { const k0 = nv; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let dx = b.x - a.x, dz = b.z - a.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; for (const o of [lat - w / 2, lat + w / 2]) { pos.push(p.x - dz * o, p.y + y, p.z + dx * o); col.push(c.r, c.g, c.b); nv++; } if (i) { const q = k0 + (i - 1) * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }); };
    cinta(0, 10.6, 0.02, hex(V3.PAL.c_7a736a)); for (const sg of [-3, 3]) { cinta(sg, 3.0, 0.1, hex(V3.PAL.c_5e584f)); cinta(sg - 0.72, 0.16, 0.34, hex(V3.PAL.c_b4bac0)); cinta(sg + 0.72, 0.16, 0.34, hex(V3.PAL.c_b4bac0)); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })); m.frustumCulled = false; const M = new T.Group(); M.add(m);
    /* durmientes: una malla instanciada */
    const n = Math.max(0, Math.floor(pts.reduce((s, p, i) => s + (i ? Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z) : 0), 0) / 1.3)), im = new T.InstancedMesh(new T.BoxGeometry(0.3, 0.12, 8.6), new T.MeshBasicMaterial({ color: V3.PAL.c_3e342b }), Math.max(1, n)), mt = new T.Matrix4(), q = new T.Quaternion(), ax = new T.Vector3(0, 1, 0);
    let k = 0, acc = 0; for (let i = 1; i < pts.length && k < n; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, ang = Math.atan2(b.x - a.x, b.z - a.z); q.setFromAxisAngle(ax, ang + Math.PI / 2); for (; acc < L && k < n; acc += 1.3) { const f = acc / L; mt.compose(new T.Vector3(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f + 0.2, a.z + (b.z - a.z) * f), q, new T.Vector3(1, 1, 1)); im.setMatrixAt(k++, mt); } acc -= L; }
    im.count = k; im.frustumCulled = false; M.add(im); M.userData.dispose = () => { g.dispose(); im.geometry.dispose(); }; return M;
  }
  /* portal de túnel: marco de hormigón con dintel, aleros y letrero de la línea; (x, y, z) = punto de la vía, (dx, dz) = sentido hacia el túnel */
  function portal(x, y, z, dx, dz, col) {
    const C = new Cajas(), lc = hexOf(col);
    C.add(-0.6, 0.9, 0, 5.2, -6.3, -5.2, V3.PAL.c_8f949a); C.add(-0.6, 0.9, 0, 5.2, 5.2, 6.3, V3.PAL.c_8f949a); C.add(-0.6, 0.9, 4.6, 6.0, -6.3, 6.3, V3.PAL.c_9a9fa5); C.add(-1.1, 1.4, 5.9, 6.2, -6.6, 6.6, V3.PAL.c_6e7379);
    C.add(-0.62, -0.6, 0.2, 4.6, -5.2, 5.2, V3.PAL.c_0b0d10); C.add(-0.7, 0.9, 5.2, 5.6, -5.4, 5.4, lc, 'l'); C.add(-0.66, -0.6, 5.0, 5.1, -4.9, 4.9, V3.PAL.c_fff1c8, 'l');
    for (const s of [-1, 1]) { C.add(-9, -0.6, 0, 0.9, s * 5.6 - 0.15, s * 5.6 + 0.15, V3.PAL.c_8f949a); C.add(-9, -0.6, 0.9, 1.0, s * 5.6 - 0.2, s * 5.6 + 0.2, V3.PAL.c_a4a9af); }
    const g = armar(C, false); g.position.set(x, y, z); g.rotation.y = Math.atan2(-dz, dx) + Math.PI; return g;
  }
  /* estación de superficie: vía doble con balasto, dos andenes laterales con marquesina de cristal, columnas, bancos, farolas, pasarela con escaleras y rampas, torres con la «M» */
  function estacionSup(j, sx, sz, col) {
    const lc = hexOf(col), C = new Cajas(), g = j.mundo.heightAt(sx, sz), nl = 40;
    C.add(-nl - 8, nl + 8, -0.4, 0.15, -6.0, 6.0, V3.PAL.c_7a736a); for (const sg of [-3, 3]) { C.add(-nl - 8, nl + 8, 0.15, 0.22, sg - 1.5, sg + 1.5, V3.PAL.c_5e584f); for (const o of [-0.72, 0.72]) C.add(-nl - 8, nl + 8, 0.22, 0.34, sg + o - 0.07, sg + o + 0.07, V3.PAL.c_b4bac0); } for (let x = -nl - 7; x < nl + 7; x += 1.3) C.add(x, x + 0.28, 0.2, 0.26, -4.4, 4.4, V3.PAL.c_3e342b);
    for (const sg of [-1, 1]) {
      const a = sg * 4.4, b = sg * 9.6; C.add(-nl, nl, -0.4, 1.0, Math.min(a, b), Math.max(a, b), V3.PAL.c_c8c4ba); C.add(-nl, nl, 1.0, 1.02, sg > 0 ? 4.4 : -5.0, sg > 0 ? 5.0 : -4.4, V3.PAL.c_e0c030); /* franja de aviso de 0,6 m */ for (let x = -nl + 1; x < nl; x += 1.5) C.add(x, x + 0.7, 1.02, 1.03, sg * 5.4 - 0.25, sg * 5.4 + 0.25, V3.PAL.c_a09a8e);
      C.add(-nl, nl, 1.0, 1.04, sg * 9.5 - 0.1, sg * 9.5 + 0.1, V3.PAL.c_9a948a); C.s.push([nl, nl + 12, -0.4, 1.0, Math.min(a, b) + 0.6, Math.max(a, b) - 0.6, V3.PAL.c_c8c4ba, 'x', -1.0], [-nl - 12, -nl, -0.4, 0, Math.min(a, b) + 0.6, Math.max(a, b) - 0.6, V3.PAL.c_c8c4ba, 'x', 1.0]); /* rampas de borde 1:12 */
      for (let x = -nl + 4; x <= nl - 4; x += 8) { C.pil(x, sg * 8.8, 1.0, 5.0, 0.13, V3.PAL.c_e8eaec); C.add(x - 4, x + 4, 5.0, 5.35, sg * 8.8 - 0.25, sg * 8.8 + 0.25, V3.PAL.c_6a727a); }
      C.add(-nl + 2, nl - 2, 5.05, 5.12, sg * 4.6, sg * 10.0, V3.PAL.c_8a929a); C.add(-nl + 2, nl - 2, 5.12, 5.2, sg * 4.6, sg * 10.0, V3.PAL.c_bfe0ea, 'v'); C.add(-nl + 2, nl - 2, 5.0, 5.05, sg * 4.55, sg * 4.65, lc, 'l'); /* cubierta con vidrio */
      for (let x = -nl + 5; x < nl - 4; x += 8) C.add(x + 0.2, x + 7.8, 1.1, 3.4, sg * 9.45 - 0.03, sg * 9.45 + 0.03, V3.PAL.c_bfe0ea, 'v'); /* cortavientos */
      for (const x of [-26, -10, 14, 30]) V3.Props.anotar(C, 'banca', x, 1.0, sg * 8.2, sg > 0 ? Math.PI : 0, { s: 1.4 });
      for (let x = -nl + 8; x < nl - 6; x += 16) { C.add(x - 1.4, x + 1.4, 3.3, 4.0, sg * 5.0 - 0.04, sg * 5.0 + 0.04, V3.PAL.c_1d4f9a, 'l'); C.add(x - 1.4, x + 1.4, 3.9, 4.0, sg * 5.0 - 0.05, sg * 5.0 + 0.05, lc, 'l'); } /* cartel de andén colgado */
      for (let x = -nl + 6; x < nl - 4; x += 8) C.add(x - 1.2, x + 1.2, 4.9, 4.96, sg * 7.0 - 0.3, sg * 7.0 + 0.3, V3.PAL.c_fff1c8, 'l');
    }
    /* pasarela peatonal sobre las vías; en cada extremo, escalera normada de dos tramos con descanso y ascensor de vidrio hasta la calle (los andenes se alcanzan por las rampas 1:12 de sus extremos) */
    { const px = -14; C.add(px - 1.8, px + 1.8, 6.2, 6.5, -10.4, 10.4, V3.PAL.c_6a727a); for (const s2 of [-1.8, 1.8]) C.add(px + s2 - 0.04, px + s2 + 0.04, 6.5, 7.6, -10.4, 10.4, V3.PAL.c_bfe0ea, 'v'); C.add(px - 2, px + 2, 7.6, 7.8, -10.6, 10.6, V3.PAL.c_555d66);
      for (const sg of [-1, 1]) accesoVertical(C, { aT: px + 1.8, s: 1, b0: sg * 10.4, t: sg, yT: 6.5, yB: 0 }); }
    /* torres con el distintivo en ambos extremos */
    for (const x of [-nl - 6, nl + 6]) { C.pil(x, 11.2, -0.4, 10, 0.1, V3.PAL.c_3a4048); C.add(x - 1.4, x + 1.4, 8.0, 11.3, 10.9, 11.5, V3.PAL.c_1d4f9a, 'l'); C.add(x - 1.4, x + 1.4, 11.2, 11.4, 10.85, 11.55, lc, 'l'); C.add(x - 1.4, x + 1.4, 7.9, 8.1, 10.85, 11.55, lc, 'l'); glifoM(C, x, 8.5, 2.0, 2.4, 10.82, 10.88); glifoM(C, x, 8.5, 2.0, 2.4, 11.52, 11.58); }
    for (const x of [-nl - 4, nl + 4]) for (const z of [-5.2, 5.2]) { C.pil(x, z, 0, 5, 0.04, V3.PAL.c_4a5058); C.add(x - 0.4, x + 0.4, 5.0, 5.2, z - 0.15, z + 0.15, V3.PAL.c_fff1c8, 'l'); }
    const sta = armar(C, false), o = new T.Group(); o.add(sta); o.position.set(sx, g, sz); o.userData.y = g; o.userData.sta = sta; o.userData.sup = true; return o;
  }
  /* aplana el solar de una estación de superficie (una sola vez) con el sentido de la vía */
  function nivelar(j, q, dx, dz) {
    const e = q.est; if (!e || !e.sup || e.niv) return; e.niv = 1; const y = j.mundo.heightAt(e.sx, e.sz); j.mundo.levelObb({ x: e.sx, z: e.sz, rot: Math.atan2(dz, dx), w: 108, d: 28 }, y, 4); e.sup.position.y = y; e.sup.userData.y = y; if (j.arboles) { j.arboles.removeIf((x, z) => Math.abs((x - e.sx) * dx + (z - e.sz) * dz) < 56 && Math.abs(-(x - e.sx) * dz + (z - e.sz) * dx) < 15); j.arboles.dirty = true; }
  }
  const mu = (a) => a;
  function orientar(q, dx, dz, j) { const e = q.est; if (!e) return; if (e.sup) { if (j) nivelar(j, q, dx / (Math.hypot(dx, dz) || 1), dz / (Math.hypot(dx, dz) || 1)); e.sup.userData.sta.rotation.y = Math.atan2(-dz, dx); const L = Math.hypot(dx, dz) || 1; for (const P of e.partes) if (P.sup) { const sg = P.sg; P.nx = -dz / L * sg; P.nz = dx / L * sg; P.tx = P.nz; P.tz = -P.nx; if (j) P.oy = j.mundo.heightAt(e.sx, e.sz) + 1.0; for (const s of P.slots) { const w = mundoA(P, s.lx, s.lz); s.p.x = w[0]; s.p.z = w[1]; s.p.y = P.oy; s.p.hx = -P.nx; s.p.hz = -P.nz; } } return; } if (!e.sub || !e.sub.userData.sta) return; e.sub.userData.sta.rotation.y = Math.atan2(-dz, dx); const L = Math.hypot(dx, dz) || 1; for (const P of e.partes) if (P.sub) { const sg = P.sg; P.nx = -dz / L * sg; P.nz = dx / L * sg; P.tx = P.nz; P.tz = -P.nx; for (const s of P.slots) { const w = mundoA(P, s.lx, s.lz); s.p.x = w[0]; s.p.z = w[1]; s.p.hx = -P.nx; s.p.hz = -P.nz; } } }
  function trenMetro(col, normal) {
    const C = new Cajas(), lc = hexOf(col);
    for (let k = 0; k < 3; k++) { const z0 = (k - 1.5) * 18.4 + 0.2, z1 = z0 + 18; C.add(-1.3, 1.3, 0.4, 3.2, z0, z1, V3.PAL.c_dadcde); C.add(-1.31, 1.31, 0.9, 1.4, z0, z1, lc); C.add(-1.32, 1.32, 1.6, 2.6, z0 + 0.4, z1 - 0.4, V3.PAL.c_232c36); for (let d = 0; d < 3; d++) { const zz = z0 + 2 + d * 5.6; C.add(-1.34, 1.34, 0.45, 2.8, zz, zz + 1.5, V3.PAL.c_9aa4ac); } C.add(-1.33, 1.33, 1.7, 2.55, z0 + 0.6, z1 - 0.6, V3.PAL.c_fff1c8, 'l'); C.add(-1.2, 1.2, 0.2, 0.4, z0 + 1, z1 - 1, V3.PAL.c_2a2d31); C.add(-0.5, 0.5, 3.2, 3.5, z0 + 3, z1 - 3, V3.PAL.c_8a929a); }
    C.add(-1.28, 1.28, 0.4, 3.2, 27.4, 27.9, V3.PAL.c_dadcde); C.add(-1.0, 1.0, 1.3, 2.9, 27.9, 28.0, V3.PAL.c_15181c); C.add(-0.9, -0.5, 0.8, 1.1, 27.9, 28.05, V3.PAL.c_fff7d0, 'l'); C.add(0.5, 0.9, 0.8, 1.1, 27.9, 28.05, V3.PAL.c_fff7d0, 'l'); C.add(-1.28, 1.28, 0.4, 3.2, -28.0, -27.5, V3.PAL.c_dadcde); C.add(-1.0, 1.0, 1.3, 2.9, -28.05, -27.95, V3.PAL.c_15181c); C.add(-0.9, -0.5, 0.8, 1.1, -28.1, -27.95, V3.PAL.c_ff3030, 'l'); C.add(0.5, 0.9, 0.8, 1.1, -28.1, -27.95, V3.PAL.c_ff3030, 'l');
    for (let k = 0; k < 3; k++) { const z0 = (k - 1.5) * 18.4 + 0.2, z1 = z0 + 18; C.add(-1.33, 1.33, 3.0, 3.2, z0, z1, V3.PAL.c_c4c8cc); C.add(-1.2, 1.2, 0.62, 0.7, z0 + 0.6, z1 - 0.6, V3.PAL.asfalto); for (let d = 0; d < 3; d++) { const zz = z0 + 2 + d * 5.6; C.add(-1.355, 1.355, 0.5, 2.82, zz - 0.04, zz, V3.PAL.c_30363c); C.add(-1.355, 1.355, 0.5, 2.82, zz + 1.5, zz + 1.54, V3.PAL.c_30363c); } }
    const g = armar(C, !normal); return g;
  }
  /* túnel: cilindro translúcido, solera de hormigón, balasto y dos vías (a ±3 m del eje), luces laterales */
  function tunel(j, pts, col) {
    if (pts.length < 2) return null; const P = [], I = [], R = 6, N = 10, M = new T.Group();
    pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let dx = b.x - a.x, dz = b.z - a.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; const RR = p.prof != null && p.prof < 1.5 ? 0.001 : R; for (let k = 0; k < N; k++) { const an = k / N * Math.PI * 2, u = Math.cos(an) * RR, v = Math.sin(an) * RR + (RR > 1 ? 3.5 : 0); P.push(p.x - dz * u, p.y + v, p.z + dx * u); } if (i) for (let k = 0; k < N; k++) { const a0 = (i - 1) * N + k, a1 = (i - 1) * N + (k + 1) % N, b0 = i * N + k, b1 = i * N + (k + 1) % N; I.push(a0, a1, b0, a1, b1, b0); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I);
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: V3.PAL.c_9aa4ae, transparent: true, opacity: 0.3, depthWrite: false, depthTest: false, side: T.DoubleSide })); m.renderOrder = 7; m.frustumCulled = false; M.add(m);
    /* cintas sobre el piso */
    const pos = [], col2 = [], idx = []; let nv = 0;
    const cinta = (lat, w, y, c) => { const k0 = nv; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let dx = b.x - a.x, dz = b.z - a.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; for (const o of [lat - w / 2, lat + w / 2]) { pos.push(p.x - dz * o, p.y + y, p.z + dx * o); col2.push(c.r, c.g, c.b); nv++; } if (i) { const q = k0 + (i - 1) * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }); };
    cinta(0, 11, -0.05, hex(V3.PAL.c_6a6f75)); for (const sg of [-3, 3]) { cinta(sg, 2.8, 0.02, hex(V3.PAL.asfalto)); cinta(sg - 0.72, 0.14, 0.08, hex(V3.PAL.c_a0a6ac)); cinta(sg + 0.72, 0.14, 0.08, hex(V3.PAL.c_a0a6ac)); } cinta(5.3, 0.25, 0.1, hex(V3.PAL.c_fff1c8)); cinta(-5.3, 0.25, 0.1, hex(V3.PAL.c_fff1c8));
    const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g2.setAttribute('color', new T.Float32BufferAttribute(col2, 3)); g2.setIndex(idx); const m2 = new T.Mesh(g2, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, opacity: 0.92, depthTest: false, depthWrite: false })); m2.renderOrder = 8; m2.frustumCulled = false; M.add(m2);
    M.userData.dispose = () => { g.dispose(); g2.dispose(); }; return M;
  }
  /* con la vista bajo tierra el terreno se vuelve translúcido para ver túneles, estaciones y trenes */
  let _ter = null;
  function fantasma(j, on) {
    const m = V3.mat.terrain; if (!m || true) return; if (on && !_ter) { _ter = { t: m.transparent, o: m.opacity, d: m.depthWrite }; m.transparent = true; m.opacity = 0.32; m.depthWrite = false; m.needsUpdate = true; } else if (!on && _ter) { m.transparent = _ter.t; m.opacity = _ter.o; m.depthWrite = _ter.d; m.needsUpdate = true; _ter = null; }
  }

  /* ---------- construcción de una parada ---------- */
  function construir(j, l, q) {
    const tipo = l.tipo || 'bus', col = l.c, G = new T.Group(), est = { partes: [] };
    if (V3.Elev.es(tipo)) { Object.assign(est, V3.Elev.construir(j, l, q)); }
    else if (tipo === 'bus') {
      const c = j.calles.cercano(q.x, q.z, 40, (ch) => ch.cls === 'via'); if (c) { const n0 = [-c.p.tz, c.p.tx], s0 = ((q.x - c.p.x) * n0[0] + (q.z - c.p.z) * n0[1]) >= 0 ? 1 : -1; for (const [s, off] of [[s0, 0], [-s0, 9]]) { const P = parteBus(j, q, c, s, off, col); if (P) est.partes.push(P); } }
    } else if (tipo === 'tranvia') {
      const c = j.calles.cercano(q.x, q.z, 40, (ch) => ch.cls === 'via' && ch.tp.tranvia); if (c) est.partes.push(parteTranvia(j, q, c, col));
    } else if (tipo === 'carga') {
      const c = j.calles.cercano(q.x, q.z, 60, (ch) => ch.cls === 'rail'); if (c) { est.partes.push(parteCarga(j, q, c, col)); if (otroLado(j, q, c, 19)) est.partes.push(parteCarga2(j, q, c, col)); }
    } else if (tipo === 'tren') {
      const c = j.calles.cercano(q.x, q.z, 60, (ch) => ch.cls === 'rail'); if (c) { est.partes.push(parteAnden(j, q, c, col)); est.partes.push(parteAnden(j, q, c, col, true)); camino(j, est, est.partes[0]); }
    } else if (tipo === 'metro' && q.sup) {
      est.sx = q.x; est.sz = q.z; est.tx = 1; est.tz = 0; est.sup = estacionSup(j, q.x, q.z, col); j.transporte.g.add(est.sup);
      const y0 = j.mundo.heightAt(q.x, q.z) + 1.0; /* dos andenes con pasajeros; el marco se reorienta con la estación (orientar) */
      for (const sg of [1, -1]) { const P = parte('and', q.x, y0, q.z, 0, sg, new Cajas(), { puerta: 4.3, lado: 1, doorZ: () => 4.3, alto: 1.0 }); P.ent = [-43, 7.2]; for (const x of [-30, -24, -18, -12, -6, 6, 12, 18, 24, 30]) slot(P, x, 5.6 + rnd() * 1.4, 0, -1); P.sal = [-43, 7.2]; P.sup = 1; P.sg = sg; est.partes.push(P); }
    } else if (tipo === 'metro') {
      const c = j.calles.cercano(q.x, q.z, 40, (ch) => ch.cls === 'via'); let tx = 1, tz = 0, sx = q.x, sz = q.z;
      if (c) { const p = c.p; tx = p.tx; tz = p.tz; sx = p.x; sz = p.z; est.partes.push(...V3.Accesos.construir(j, q, c, col, est)); }
      else { const y = j.mundo.heightAt(q.x, q.z); /* plaza sin calle cerca: el mismo acceso, sobre un tramo de acera imaginario */ est.partes.push(...V3.Accesos.construir(j, { x: q.x, z: q.z, dis: q.dis }, { p: { x: q.x - (q.nx || 0) * 3, z: q.z - (q.nz || 1) * 3, y, tx: q.nz || 1, tz: -(q.nx || 0) }, ch: { pts: [], tp: { hw: 3, franjas: [] } } }, col, est)); }
      est.sub = estacionSub(j, sx, sz, tx, tz, col, est.partes.map((P) => [P.ox, P.oz]), q.dis); est.sx = sx; est.sz = sz; est.tx = tx; est.tz = tz;
      /* andenes subterráneos con pasajeros (solo se ven con la vista bajo tierra) */
      const isla = q.dis === 'isla', yS = j.mundo.heightAt(sx, sz) - PROF + 1.0, Wd = q.dis === 'palacio' ? 6.5 : isla ? 0.7 : 6.0, nT = Math.hypot(tx, tz) || 1;
      for (const sg of [1, -1]) { const nx = -tz / nT * sg, nz = tx / nT * sg, P = parte('and', sx, yS, sz, nx, nz, new Cajas(), { puerta: isla ? 1.7 : 4.3, lado: 1, doorZ: () => (isla ? 1.7 : 4.3), alto: 1.0 }); P.sub = 1; P.sg = sg; P.ent = [-34, Wd]; P.sal = [-34, Wd]; for (const x of [-28, -22, -16, -10, -4, 4, 10, 16, 22, 28]) slot(P, x, Wd - 0.5 + rnd() * 1.0, 0, -1); est.partes.push(P); }
    }
    for (const P of est.partes) G.add(P.g); q.est = est; q.mesh = G; j.transporte.g.add(G); if (est.sub) j.transporte.gSub.add(est.sub);
    return G;
  }
  /* camino peatonal desde la puerta exterior de la estación hasta la acera de la calle más cercana (a menos de 220 m), siguiendo el terreno */
  function camino(j, est, P) {
    if (!P || P.fz == null) return; est.fa = 0.4; est.sin = 1; /* sin camino hasta la calle, casi nadie llega */ const sx = P.ox + P.nx * (P.fz + 7), sz = P.oz + P.nz * (P.fz + 7), c = j.calles.cercano(sx, sz, 220, (ch) => ch.cls === 'via' && ch.tp.carriles >= 1); if (!c) return;
    const hx = sx - c.p.x, hz = sz - c.p.z, L = Math.hypot(hx, hz) || 1, ex = c.p.x + (hx / L) * (c.ch.hw + 0.5), ez = c.p.z + (hz / L) * (c.ch.hw + 0.5), D = Math.hypot(ex - sx, ez - sz); if (D < 1) return; est.sin = 0; est.min = D / 1.25 / 60; est.fa = est.min < 3 ? 1 : est.min < 5 ? 0.7 : 0.45; /* tiempo a pie desde la calle */
    const n = Math.max(2, Math.ceil(D / 4)), w = 1.3, px = -(ez - sz) / D, pz = (ex - sx) / D, pos = [], col = [], idx = [], k = hex(V3.PAL.c_bdb7a8);
    for (let i = 0; i <= n; i++) { const t = i / n, x = sx + (ex - sx) * t, z = sz + (ez - sz) * t, y = j.mundo.heightAt(x, z) + 0.1; pos.push(x + px * w, y, z + pz * w, x - px * w, y, z - pz * w); col.push(k.r, k.g, k.b, k.r, k.g, k.b); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const loc = (x, z, y) => [(x - P.ox) * P.tx + (z - P.oz) * P.tz, (x - P.ox) * P.nx + (z - P.oz) * P.nz, y]; P.cam = []; for (let i = n; i >= 0; i--) { const t = i / n, x = sx + (ex - sx) * t, z = sz + (ez - sz) * t; P.cam.push(loc(x, z, j.mundo.heightAt(x, z) + 0.15)); } P.camLen = D; /* de la calle a la puerta */
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; j.transporte.g.add(m); (est.extra = est.extra || []).push(m);
  }
  function quitar(j, q) { if (q && q.pin) { if (q.mesh) q.mesh.remove(q.pin); q.pin.material.map.dispose(); q.pin.material.dispose(); q.pin = null; } if (!q || !q.est) return; const e = q.est, iv = VIVOS.indexOf(q); if (iv >= 0) VIVOS.splice(iv, 1); for (const m of e.extra || []) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); m.material.dispose(); } /* que nadie la dibuje ya sin estación */ V3.Elev.quitar(j, e); if (q.mesh && q.mesh.parent) q.mesh.parent.remove(q.mesh); for (const P of e.partes) P.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); if (e.sup) { e.sup.parent && e.sup.parent.remove(e.sup); e.sup.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); } if (e.sub) { e.sub.parent && e.sub.parent.remove(e.sub); e.sub.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); } q.est = null; }

  /* ---------- marcador sobre cada parada o estación: icono de la línea y nombre, tamaño fijo en pantalla ---------- */
  const ICONO = { bus: '🚌', metro: '🚇', tren: '🚆', tranvia: '🚋', carga: '🚂', ferry: '⛴️', mono: '🚝', tele: '🚡' };
  function marcador(j, l, q) {
    if (!q.mesh) return; if (q.pin) { q.mesh.remove(q.pin); q.pin.material.map.dispose(); q.pin.material.dispose(); q.pin = null; }
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const g = cv.getContext('2d'), col = '#' + hexOf(l.c).toString(16).padStart(6, '0'), nom = String(q.nombre || '').slice(0, 24);
    g.fillStyle = 'rgba(14,24,34,0.88)'; g.beginPath(); g.roundRect ? g.roundRect(10, 160, 236, 56, 18) : g.rect(10, 160, 236, 56); g.fill();
    g.fillStyle = '#fff'; g.font = 'bold ' + (nom.length > 14 ? Math.max(17, Math.round(420 / nom.length)) : 30) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nom, 128, 188, 220);
    g.fillStyle = col; g.beginPath(); g.arc(128, 84, 66, 0, Math.PI * 2); g.fill(); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke(); g.font = '70px sans-serif'; g.fillStyle = '#fff'; g.fillText(ICONO[l.tipo || 'bus'] || '🚏', 128, 88);
    const tex = new T.CanvasTexture(cv), sp = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true, sizeAttenuation: false })); sp.scale.set(0.1, 0.1, 1); sp.renderOrder = 20;
    const P = q.est && q.est.partes[0], y = (P ? P.oy : j.mundo.heightAt(q.x, q.z)) + (l.tipo === 'bus' ? 7 : 11); sp.position.set(P ? P.ox : q.x, y, P ? P.oz : q.z); q.pin = sp; q.mesh.add(sp);
  }
  function pines(j) { const c = j.cam.position, TR = j.transporte; for (const q of TR.todas().concat(TR.cocheras)) if (q.pin) { const d = Math.hypot(q.x - c.x, q.z - c.z, c.y - q.y); q.pin.visible = TR.pinOk(q) && d > 40 && d < 3000; } }
  /* ---------- pasajeros ---------- */
  const VIVOS = []; let VISTA = null;
  function hora(j) { const h = j.hora == null ? 12 : j.hora; return 1 + 1.6 * Math.exp(-((h - 8) ** 2) / 3) + 1.6 * Math.exp(-((h - 17.5) ** 2) / 4) - (h < 5.5 || h > 23 ? 0.85 : 0); }
  function nuevoW(P, a, b, op) { const q = Object.assign(V3.Gente.nuevo(false), { x: P.ox, y: P.oy, z: P.oz, hx: 1, hz: 0, mv: 1 }); const w = Object.assign({ p: q, a, b, t: 0, len: Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1])), v: 1.15 + rnd() * 0.4 }, op || {}); P.w.push(w); return w; }
  /* peatón que recorre varios puntos locales [lx,lz,y]: el camino exterior, la puerta y el andén */
  function rutaW(P, pts, op) { const w = nuevoW(P, pts[0], pts[1], Object.assign({ ruta: pts, ri: 1 }, op || {})); return w; }
  /* puertas reales del vehículo detenido, en coordenadas locales de la parada (lx a lo largo del andén): por ahí suben y bajan los pasajeros */
  const PUERTAS = { bus: [4.35, 0.1], tranvia: [10, 0.5, -10], metro: (() => { const z = []; for (let k = 0; k < 3; k++) for (let d = 0; d < 3; d++) z.push((k - 1.5) * 18.4 + 0.2 + 2 + d * 5.6 + 0.65); return z; })() };
  function puertasLocal(P, l, b) {
    const out = [], tipo = l.tipo || 'bus', lst = tipo === 'tren' ? (b.cars || []).slice(1, -1).map((m) => [m, [-7.8, 0, 7.8]]) : [[b.mesh, PUERTAS[tipo] || PUERTAS.bus]];
    for (const [m, zs] of lst) { const hd = m.rotation.y, fx = Math.sin(hd), fz = Math.cos(hd); for (const z of zs) { const x = m.position.x + fx * z, zz = m.position.z + fz * z, lx = (x - P.ox) * P.tx + (zz - P.oz) * P.tz; if (Math.abs(lx) < 34) out.push(lx); } }
    return out;
  }
  function actualizarParte(j, l, q, P, dt, R) {
    const pop = j.sim ? j.sim.pop : 0, rate = (0.06 + Math.min(0.5, pop / 18000)) * R * (q.carga || 1) * (q.est && q.est.fa != null ? q.est.fa : 1);
    const lat = (b) => (b.mesh.position.x - P.ox) * P.nx + (b.mesh.position.z - P.oz) * P.nz; /* de qué lado del andén está el vehículo */
    if (P.slots.length) { P.acc += rate * dt; if (P.acc >= 1) { P.acc -= 1; if (P.n + P.w.filter((w) => w.llega).length < P.slots.length && P.w.length < (P.cam || P.tcam ? 16 : 6)) { const i = P.n + P.w.filter((w) => w.llega).length, s = P.slots[i]; if (P.cam) rutaW(P, P.cam.concat([[0, P.fz + 0.6, P.oy], [P.ent[0], P.ent[1], P.oy], [s.lx, s.lz, P.oy]]), { llega: s }); else if (P.tcam) rutaW(P, P.tcam[(rnd() * 2) | 0].concat([[s.lx, s.lz, P.oy]]), { llega: s }); else nuevoW(P, P.ent, [s.lx, s.lz], { llega: s }); } } }
    if (P.vias) { /* acceso de metro: goteo continuo, oleada que sale con el tren parado y otra que entra cuando se acerca */
      const e = q.est, gr = P.tipoAcc === 'escalera' || P.tipoAcc === 'ascensor' ? 1 : 2.4, tope = 12 * gr; let sale = 0.12, entra = 0.16;
      for (const b of l.buses || []) { const d = Math.hypot(b.mesh.position.x - e.sx, b.mesh.position.z - e.sz); if (b.wait > 0.2 && d < 34) sale = 1.1; else if (d > 34 && d < 140) entra = 0.7; }
      const f = Math.min(1.6, 0.5 + R * 0.4) * gr * dt; P.sa = (P.sa || rnd()) + sale * f; P.enn = (P.enn || rnd()) + entra * f; if (P.sa >= 1) { P.sa -= 1; if (P.w.length < tope) V3.Accesos.pasa(P, -1); } if (P.enn >= 1) { P.enn -= 1; if (P.w.length < tope && V3.Accesos.pasa(P, 1)) { const c = e.cola = e.cola || []; if (c.length < 8) c.push(7 + rnd() * 4); } /* el que baja por la escalera aparece luego en el andén */ }
      for (const w of P.w) V3.Accesos.poner(P, w, dt); P.w = P.w.filter((w) => !w.hecho); V3.Accesos.maquinas(P, dt); return;
    }
    if (P.sub && P.tipo === 'and' && q.est.cola && q.est.cola.length) { const c = q.est.cola; for (let i = c.length - 1; i >= 0; i--) if ((c[i] -= dt) <= 0) { if (P.slots.length && P.n + P.w.filter((w) => w.llega).length < P.slots.length && P.w.length < 6) { const s = P.slots[P.n + P.w.filter((w) => w.llega).length]; nuevoW(P, P.ent, [s.lx, s.lz], { llega: s }); c.splice(i, 1); } else if (c[i] < -20) c.splice(i, 1); } } /* los que llegan por la escalera del acceso */
    if (P.tipo === 'and' && P.sal) { P.acc2 = (P.acc2 || 0) + rate * 1.3 * dt; if (P.acc2 >= 1) { P.acc2 -= 1; if (P.w.length < 5 && rnd() < 0.5) nuevoW(P, P.sal, [(rnd() - 0.5) * 30, P.puerta + 0.6], { fin: 1 }); } }
    /* un vehículo detenido en la parada: sube la gente que espera y baja pasajeros */
    const cerca = (l.buses || []).find((b) => b.wait > 0.2 && Math.min(...(b.cars || [b.mesh]).map((m) => Math.hypot(m.position.x - P.ox, m.position.z - P.oz))) < (P.tipo === 'and' ? 50 : P.tipo === 'isla' ? 30 : 24) && (!P.lado || lat(b) * P.lado > 0.5)); /* para el tren se mide con el coche más cercano, no con la locomotora */
    if (cerca && P.tipo !== 'ent' && P.tipo !== 'car') {
      P.bo += dt; P.al += dt;
      const pu = cerca.door == null || cerca.door > 0.6 ? puertasLocal(P, l, cerca) : []; /* solo con las puertas abiertas */
      if (pu.length && P.bo > 0.55 && P.n > 0 && P.w.length < 6) { P.bo = 0; const i = --P.n, s = P.slots[i], dz = P.doorZ ? P.doorZ(s.lz) : P.puerta; let dx = pu[0]; for (const x of pu) if (Math.abs(x - s.lx) < Math.abs(dx - s.lx)) dx = x; rutaW(P, [[s.lx, s.lz], [dx, s.lz], [dx, dz]], { sube: 1 }); }
      if (pu.length && P.al > 0.8 && P.w.length < 6 && cerca.wait > 1) { P.al = 0; const dx = pu[(rnd() * pu.length) | 0], dz = P.doorZ ? P.doorZ(rnd() < 0.5 ? -1 : 1) : P.puerta; if (P.cam) rutaW(P, [[dx, dz, P.oy], [P.ent[0], P.ent[1], P.oy], [0, P.fz + 0.6, P.oy]].concat(P.cam.slice().reverse()), { baja: 1 }); else if (P.tcam) rutaW(P, [[dx, dz, P.oy], [P.ent[0], P.ent[1], P.oy]].concat(P.tcam[(rnd() * 2) | 0].slice().reverse().slice(1)), { baja: 1 }); else rutaW(P, [[dx, dz], [P.ent[0], P.ent[1]]], { baja: 1 }); }
    }
    for (const w of P.w) {
      w.t += w.v * dt / w.len; const t = Math.min(1, w.t), lx = w.a[0] + (w.b[0] - w.a[0]) * t, lz = w.a[1] + (w.b[1] - w.a[1]) * t, W = mundoA(P, lx, lz), q2 = w.p; q2.x = W[0]; q2.z = W[1]; q2.y = P.oy; q2.mv = 1; q2.ph += dt * w.v * 2.6;
      const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], L = Math.hypot(dx, dz) || 1; q2.hx = P.tx * dx / L + P.nx * dz / L; q2.hz = P.tz * dx / L + P.nz * dz / L;
      if (w.sink) { const k = w.sink > 0 ? Math.max(0, (t - 0.8) / 0.2) : Math.max(0, 1 - t / 0.25); q2.y -= k * 2.2 * (P.k || 1); if (k > 0.9) q2.y = -999; }
      if (w.sube && (!w.ruta || w.ri >= w.ruta.length - 1) && t > 0.92) q2.y = -999; /* entra por la puerta del vehículo */
      if (w.ruta && w.a[2] != null) q2.y = w.a[2] + ((w.b[2] != null ? w.b[2] : w.a[2]) - w.a[2]) * t;
      if (t >= 1) { if (w.ruta && w.ri < w.ruta.length - 1) { w.a = w.b; w.b = w.ruta[++w.ri]; w.t = 0; w.len = Math.max(0.5, Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1])); continue; } w.hecho = 1; if (w.llega) { P.n = Math.min(P.slots.length, P.n + 1); } }
    }
    if (P.sub) for (const w of P.w) if (w.hecho && w.baja) { const E = q.est.partes.filter((x) => x.vias); if (E.length) V3.Accesos.pasa(E[(rnd() * E.length) | 0], -1); } /* el que bajó del metro sube por la escalera de un acceso */
    P.w = P.w.filter((w) => !w.hecho);
  }
  function update(j, dt) {
    const T0 = j.transporte; if (!T0) return; const cam = j.camTarget; VISTA = T0.vista; VIVOS.length = 0; pines(j);
    for (const q of T0.todas()) { const l = T0.lineas.find((o) => o.paradas.includes(q)) || T0._pseudo(q.tipo); const e = q.est; if (!e) continue; const d = Math.hypot(q.x - cam.x, q.z - cam.z); if (d > 420) continue; VIVOS.push(q); if (d > 220 && Math.random() < 0.6) continue; const R = hora(j); const sv = T0.vista === 'subte'; for (const P of e.partes) { if (!!P.sub !== sv) continue; actualizarParte(j, l, q, P, Math.min(dt, 0.2) * (d > 220 ? 2 : 1), R); } }
  }
  /* dibuja la gente (la llama Trafico._dibujar entre ini() y fin() de V3.Gente) */
  function gente(G, cam) {
    for (const q of VIVOS) { const sv = VISTA === 'subte'; for (const P of q.est.partes) { if (!!P.sub !== sv) continue; if ((P.ox - cam.x) ** 2 + (P.oz - cam.z) ** 2 > 90000) continue; for (let i = 0; i < P.n; i++) { const s = P.slots[i].p; s.ph += 0.02; s.mv = 0; G.fig(s); } for (const w of P.w) if (w.p.y > -900) G.fig(w.p); } }
  }
  V3.Estaciones = { puertasLocal, _k: { Cajas, geo, parte, hexOf }, DIS, disDef: 'clasico', construir, marcador, quitar, update, gente, tunel, trenMetro, orientar, fantasma, PROF, hexOf, viaSup, portal };
})();
