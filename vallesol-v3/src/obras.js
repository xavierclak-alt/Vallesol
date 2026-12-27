/* Vallesol v3 — fases de construcción. Cada obra pasa por: terreno (excavadora y volquetes), cimientos (losa, armadura, mezcladora), estructura
   (columnas y losas por piso con grúa), muros (la fachada sube por plantas, con andamios), techo y acabados (se desmontan andamios y grúa).
   Los muros son el edificio real recortado por un plano de altura (clipping), así que no se deforman. Los obreros usan las figuras de gente.js.
   Lo pesado (andamios, estructura, vehículos) solo se monta si la cámara está a menos de 450 m; de lejos la obra crece como antes.
   Ganchos en edificios.js: construir -> Obras.iniciar, avanzar -> Obras.avanzar, y o.fin() al quitar la obra. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, rnd = Math.random, cl = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (u) => u * u * (3 - 2 * u);
  const FASES = [[0, 'Terreno'], [0.1, 'Cimientos'], [0.22, 'Estructura'], [0.36, 'Muros'], [0.72, 'Techo'], [0.84, 'Acabados']];
  const fase = (p) => { let n = FASES[0][1]; for (const f of FASES) if (p >= f[0]) n = f[1]; return n; };
  const lam = new T.MeshLambertMaterial({ vertexColors: true });
  const rgb = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
  const COL = { tierra: rgb(0x7a5a3c), foso: rgb(0x4b3a2b), losa: rgb(0x9a9a96), hierro: rgb(0x4a3a36), conc: rgb(0xa8a8a2), andamio: rgb(0x8a929a), tabla: rgb(0xb08a54), valla: rgb(0xe8742a), vallaB: rgb(0xeeeeea), amar: rgb(0xf2c230), neg: rgb(0x2a2c30), gris: rgb(0x70747a), azul: rgb(0x2c5fa8), blanco: rgb(0xeeeeea), rojo: rgb(0xc23b2e), caja: rgb(0x9a7440), ladr: rgb(0xa8553a), viga: rgb(0x6a7a8a) };

  /* ---------- constructor de mallas de cajas y prismas ---------- */
  class Cons {
    constructor() { this.P = []; this.N = []; this.C = []; }
    quad(a, b, c, d, col, cen) { /* orienta la cara hacia afuera de cen */
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const mx = (a[0] + c[0]) / 2 - cen[0], my = (a[1] + c[1]) / 2 - cen[1], mz = (a[2] + c[2]) / 2 - cen[2]; if (nx * mx + ny * my + nz * mz < 0) { [b, d] = [d, b]; nx = -nx; ny = -ny; nz = -nz; }
      for (const q of [a, b, c, a, c, d]) { this.P.push(q[0], q[1], q[2]); this.N.push(nx, ny, nz); this.C.push(col[0], col[1], col[2]); }
    }
    box(cx, cy, cz, sx, sy, sz, ry, col) {
      const c = Math.cos(ry), s = Math.sin(ry), hx = sx / 2, hy = sy / 2, hz = sz / 2, V = [];
      for (const [a, b, d] of [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]) { const lx = a * hx, lz = d * hz; V.push([cx + lx * c + lz * s, cy + b * hy, cz - lx * s + lz * c]); }
      const cen = [cx, cy, cz]; for (const [i, j, k, l] of [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]]) this.quad(V[i], V[j], V[k], V[l], col, cen);
    }
    /* prisma sobre un polígono [x,z]: tapa superior triangulada y costados */
    prisma(poly, y0, y1, col) {
      const cx = poly.reduce((a, q) => a + q[0], 0) / poly.length, cz = poly.reduce((a, q) => a + q[1], 0) / poly.length;
      let tri = []; try { const sg = new T.ShapeGeometry(new T.Shape(poly.map((q) => new T.Vector2(q[0], q[1])))), ix = sg.index.array; for (let i = 0; i < ix.length; i += 3) tri.push([ix[i], ix[i + 1], ix[i + 2]]); sg.dispose(); } catch (e) { tri = []; }
      if (!tri.length) for (let i = 1; i < poly.length - 1; i++) tri.push([0, i, i + 1]);
      for (const t of tri) { const A = poly[t[0]], B = poly[t[1]], D = poly[t[2]], cr = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]); const o = cr > 0 ? [t[0], t[2], t[1]] : t; for (const i of o) { this.P.push(poly[i][0], y1, poly[i][1]); this.N.push(0, 1, 0); this.C.push(col[0], col[1], col[2]); } }
      for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05) continue; this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], col, [cx, (y0 + y1) / 2, cz]); }
    }
    geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.C, 3)); return g; }
  }
  const reducir = (poly, f, c) => poly.map((q) => [c[0] + (q[0] - c[0]) * f, c[1] + (q[1] - c[1]) * f]);
  /* pieza de vehículo o máquina: caja con color propio, compartida por todas las obras */
  const boxGeo = (sx, sy, sz, col) => { const b = new Cons(); b.box(0, 0, 0, sx, sy, sz, 0, col); return b.geo(); };
  const GEO = {}; const G = (k, f) => GEO[k] || (GEO[k] = f());
  const parte = (g, x, y, z, parent) => { const m = new T.Mesh(g, lam); m.position.set(x, y, z); m.castShadow = true; if (parent) parent.add(m); return m; };
  const rueda = (r, w) => G('rueda' + r + w, () => { const g = new T.CylinderGeometry(r, r, w, 10); g.rotateX(Math.PI / 2); const n = g.attributes.position.count, c = new Float32Array(n * 3).fill(0.12); g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; });
  const cil = (r, l, col) => { const g = new T.CylinderGeometry(r, r, l, 12); g.rotateZ(Math.PI / 2); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set(col, i * 3); g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; };

  function camion(tipo) {
    const g = new T.Group(); const chas = G('chas', () => boxGeo(6.2, 0.5, 2.3, COL.neg)), cab = G('cab', () => boxGeo(1.9, 1.7, 2.3, COL.blanco));
    parte(chas, 0, 0.95, 0, g); parte(cab, 2.1, 1.9, 0, g); parte(G('para', () => boxGeo(0.12, 0.7, 1.9, COL.neg)), 3.08, 2.15, 0, g);
    for (const x of [-1.9, 0.6, 2.4]) for (const z of [-1.1, 1.1]) { parte(rueda(0.55, 0.4), x, 0.55, z, g); parte(G('cubo', () => boxGeo(0.34, 0.34, 0.06, COL.gris)), x, 0.55, z * 1.2, g); }
    for (const x of [-1.9, 0.6]) for (const z of [-0.62, 0.62]) parte(rueda(0.55, 0.4), x, 0.55, z, g); /* ruedas dobles atrás */
    for (const x of [-1.9, 0.6, 2.4]) for (const z of [-1.1, 1.1]) parte(G('guarda', () => boxGeo(1.4, 0.1, 0.6, COL.neg)), x, 1.2, z * 1.05, g); /* guardabarros */
    parte(G('rejilla', () => boxGeo(0.1, 0.7, 1.7, COL.gris)), 3.12, 1.55, 0, g); parte(G('parach', () => boxGeo(0.4, 0.35, 2.4, COL.neg)), 3.2, 0.95, 0, g); parte(G('parach2', () => boxGeo(0.35, 0.3, 2.4, COL.neg)), -3.2, 0.95, 0, g);
    for (const z of [-1, 1]) { parte(G('vent', () => boxGeo(1.0, 0.65, 0.05, COL.azul)), 2.3, 2.25, z * 1.17, g); parte(G('espejo', () => boxGeo(0.12, 0.55, 0.3, COL.neg)), 3.0, 2.1, z * 1.4, g); parte(G('faro', () => boxGeo(0.08, 0.2, 0.35, COL.blanco)), 3.15, 1.2, z * 0.8, g); parte(G('piloto', () => boxGeo(0.06, 0.2, 0.4, COL.rojo)), -3.22, 1.1, z * 0.9, g); parte(G('depos', () => cil(0.32, 1.3, [0.5, 0.52, 0.55])), 0.0, 0.85, z * 1.2, g); }
    parte(G('visera', () => boxGeo(0.5, 0.08, 2.3, COL.neg)), 3.0, 2.8, 0, g); parte(G('escape', () => boxGeo(0.14, 1.9, 0.14, COL.gris)), 0.95, 2.25, 1.05, g);
    const o = { g };
    if (tipo === 'volquete') { const piv = new T.Group(); piv.position.set(-2.9, 1.3, 0); g.add(piv); parte(G('cajon', () => boxGeo(5.0, 1.5, 2.2, COL.amar)), 2.5, 0.75, 0, piv); parte(G('carga', () => boxGeo(4.6, 0.3, 2.0, COL.tierra)), 2.5, 1.45, 0, piv); o.bed = piv; }
    else if (tipo === 'mezcla') { const piv = new T.Group(); piv.position.set(-0.6, 2.35, 0); piv.rotation.z = 0.2; g.add(piv); const d = new T.Mesh(G('tambor', () => cil(1.15, 4.6, COL.gris)), lam); d.castShadow = true; piv.add(d); parte(G('banda', () => boxGeo(4.4, 0.12, 0.5, COL.naranja || COL.valla)), 0, 1.1, 0, d); o.drum = d; }
    else if (tipo === 'plataforma') { parte(G('plat', () => boxGeo(5.6, 0.2, 2.3, COL.tabla)), -1.0, 1.3, 0, g); o.carga = new T.Group(); o.carga.position.set(-1.0, 1.4, 0); g.add(o.carga); for (let i = 0; i < 4; i++) parte(G('viga', () => boxGeo(5.0, 0.22, 0.28, COL.viga)), 0, 0.12 + i * 0.24, -0.7 + (i % 2) * 1.4, o.carga); for (let i = 0; i < 6; i++) parte(G('ladr', () => boxGeo(0.9, 0.5, 0.9, COL.ladr)), -1.6 + (i % 3) * 1.1, 0.25, -0.3 + ((i / 3) | 0) * 1.0, o.carga); }
    else { parte(G('furg', () => boxGeo(3.6, 1.8, 2.2, COL.blanco)), -1.0, 2.2, 0, g); parte(G('furgf', () => boxGeo(3.62, 0.3, 2.22, COL.azul)), -1.0, 2.6, 0, g); }
    return o;
  }
  function excavadora() {
    const g = new T.Group(); parte(G('orug', () => boxGeo(3.6, 0.7, 2.6, COL.neg)), 0, 0.4, 0, g);
    const torre = new T.Group(); torre.position.y = 0.8; g.add(torre); parte(G('xcab', () => boxGeo(2.4, 1.6, 2.2, COL.amar)), -0.4, 0.8, 0, torre); parte(G('xvid', () => boxGeo(0.9, 0.9, 2.0, COL.azul)), 0.65, 1.1, 0, torre); parte(G('xcon', () => boxGeo(1.0, 0.8, 2.0, COL.gris)), -1.9, 0.6, 0, torre);
    const boom = new T.Group(); boom.position.set(0.9, 0.7, 0); torre.add(boom); parte(G('boom', () => boxGeo(4.6, 0.5, 0.5, COL.amar)), 2.3, 0.2, 0, boom);
    const stick = new T.Group(); stick.position.set(4.5, 0.3, 0); boom.add(stick); parte(G('stick', () => boxGeo(0.4, 3.0, 0.4, COL.amar)), 0, -1.4, 0, stick);
    const cuch = new T.Group(); cuch.position.set(0, -2.9, 0); stick.add(cuch); parte(G('cuch', () => boxGeo(1.1, 0.7, 1.3, COL.gris)), 0.4, 0.1, 0, cuch);
    return { g, torre, boom, stick, cuch };
  }
  function grua(kc) {
    const g = new T.Group(); const mast = parte(G('mast', () => boxGeo(1.2, 1, 1.2, COL.amar)), 0, 0.5, 0, g); const top = new T.Group(); g.add(top);
    const jib = new T.Group(); top.add(jib); parte(G('jib', () => boxGeo(30, 0.9, 0.9, COL.amar)), 11, 0.5, 0, jib); parte(G('cjib', () => boxGeo(9, 0.9, 0.9, COL.amar)), -4.5, 0.5, 0, jib); parte(G('cw', () => boxGeo(2.4, 2.0, 2.0, COL.gris)), -8.2, -0.3, 0, jib);
    parte(G('gcab', () => boxGeo(1.6, 1.6, 1.4, COL.blanco)), 1.4, -0.9, 1.1, jib); parte(G('torreta', () => boxGeo(1.0, 3.5, 1.0, COL.amar)), 0, 2.3, 0, jib);
    const car = new T.Group(); jib.add(car); parte(G('carro', () => boxGeo(1.6, 0.5, 1.2, COL.neg)), 0, 0, 0, car);
    const cable = parte(G('cable', () => boxGeo(0.07, 1, 0.07, COL.neg)), 0, -0.5, 0, car); const gancho = new T.Group(); car.add(gancho); parte(G('bloque', () => boxGeo(0.7, 0.6, 0.7, COL.rojo)), 0, 0, 0, gancho); const viga = parte(G('vgrua', () => boxGeo(3.2, 0.25, 0.3, COL.viga)), 0, -0.9, 0, gancho);
    g.scale.setScalar(kc); return { g, mast, top, jib, car, cable, gancho, viga };
  }

  /* ---------- montaje de una obra (solo cerca de la cámara) ---------- */
  function montar(ed, lote, o) {
    const poly = lote.poly, cx = poly.reduce((a, q) => a + q[0], 0) / poly.length, cz = poly.reduce((a, q) => a + q[1], 0) / poly.length, y0 = o.y0, h = Math.max(4, lote.info.h || 8), nF = cl(Math.round(h / 3.3), 1, 40), fh = h / nF, c0 = [cx, cz];
    const X = { ed, lote, o, y0, h, nF, fh, poly, c0, t: rnd() * 50, g: new T.Group(), wk: [], cic: rnd() * 30 };
    const area = Math.abs(V3.polyArea ? V3.polyArea(poly) : lote.area || 200); X.area = area;
    /* portón: el medio del frente; "dentro" apunta del portón al centro */
    const F = lote.front, mf = F[(F.length / 2) | 0] || c0; let dx = cx - mf[0], dz = cz - mf[1]; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl; X.S = mf; X.dir = [dx, dz]; X.dist = dl;
    /* tierra y foso */
    let b = new Cons(); b.prisma(poly, y0, y0 + 0.06, COL.tierra); b.prisma(reducir(poly, 0.78, c0), y0 + 0.06, y0 + 0.08, COL.foso); X.tierra = new T.Mesh(b.geo(), lam);
    /* losa de cimentación con armadura */
    b = new Cons(); b.prisma(reducir(poly, 0.94, c0), y0, y0 + 0.5, COL.losa); X.losa = new T.Mesh(b.geo(), lam);
    b = new Cons(); const x0 = Math.min(...poly.map((q) => q[0])), x1 = Math.max(...poly.map((q) => q[0])), z0 = Math.min(...poly.map((q) => q[1])), z1 = Math.max(...poly.map((q) => q[1])), en = (x, z) => V3.insidePoly(poly, x, z) && V3.insidePoly(reducir(poly, 0.9, c0), x, z);
    const cols = []; for (let x = x0 + 2; x < x1; x += 5) for (let z = z0 + 2; z < z1; z += 5) if (en(x, z)) cols.push([x, z]); if (cols.length > 90) cols.length = 90;
    for (const [x, z] of cols) b.box(x, y0 + 1.0, z, 0.1, 1.0, 0.1, 0, COL.hierro); X.arma = new T.Mesh(b.geo(), lam);
    /* esqueleto: columnas de todo el alto y una losa por piso */
    b = new Cons(); const cs = cols.length ? cols : [c0]; for (const [x, z] of cs) b.box(x, y0 + h / 2, z, 0.55, h, 0.55, 0, COL.conc); const red = reducir(poly, 0.94, c0);
    for (let k = 1; k <= nF; k++) b.prisma(red, y0 + k * fh - 0.3, y0 + k * fh, COL.losa); X.esq = new T.Mesh(b.geo(), lam);
    /* andamios (edificios bajos y medios) */
    if (h <= 32) { b = new Cons(); const ext = reducir(poly, 1.0, c0); for (let i = 0; i < ext.length; i++) { const a = ext[i], e = ext[(i + 1) % ext.length], L = Math.hypot(e[0] - a[0], e[1] - a[1]); if (L < 1.5) continue; const tx = (e[0] - a[0]) / L, tz = (e[1] - a[1]) / L; let nx = tz, nz = -tx; const mx = (a[0] + e[0]) / 2 - cx, mz = (a[1] + e[1]) / 2 - cz; if (nx * mx + nz * mz < 0) { nx = -nx; nz = -nz; } const off = 0.9, ry = Math.atan2(-tz, tx), n = Math.max(1, Math.round(L / 3));
        for (let k = 0; k <= n; k++) { const u = (k / n) * L; b.box(a[0] + tx * u + nx * off, y0 + (h + 2.5) / 2, a[1] + tz * u + nz * off, 0.08, h + 2.5, 0.08, 0, COL.andamio); }
        for (let y = 2; y <= h + 2; y += 2) { b.box((a[0] + e[0]) / 2 + nx * off, y0 + y, (a[1] + e[1]) / 2 + nz * off, L, 0.07, 0.07, ry, COL.andamio); if (y % 4 === 0) b.box((a[0] + e[0]) / 2 + nx * (off - 0.2), y0 + y, (a[1] + e[1]) / 2 + nz * (off - 0.2), L, 0.06, 0.9, ry, COL.tabla); } } X.and = new T.Mesh(b.geo(), lam); }
    /* valla perimetral con un portón en el frente */
    b = new Cons(); { const v = reducir(poly, 1.0, c0); for (let i = 0; i < v.length; i++) { const a = v[i], e = v[(i + 1) % v.length], L = Math.hypot(e[0] - a[0], e[1] - a[1]), n = Math.max(1, Math.round(L / 2.5)), tx = (e[0] - a[0]) / L, tz = (e[1] - a[1]) / L, ry = Math.atan2(-tz, tx); for (let k = 0; k < n; k++) { const u = (k + 0.5) / n * L, x = a[0] + tx * u, z = a[1] + tz * u; if (Math.hypot(x - mf[0], z - mf[1]) < 4.5) continue; b.box(x, y0 + 0.9, z, L / n - 0.08, 1.8, 0.06, ry, k % 2 ? COL.valla : COL.vallaB); } } } X.valla = new T.Mesh(b.geo(), lam);
    for (const m of [X.tierra, X.losa, X.arma, X.esq, X.and, X.valla]) if (m) { m.castShadow = m.receiveShadow = true; X.g.add(m); }
    /* clipping: planos de altura por pieza (se mueven con el avance) */
    X.pE = new T.Plane(new T.Vector3(0, -1, 0), 0); X.pM = new T.Plane(new T.Vector3(0, -1, 0), 0); X.pA = new T.Plane(new T.Vector3(0, -1, 0), 0);
    const clip = (m, pl) => { const mm = m.material.clone(); mm.clippingPlanes = [pl]; mm.clipShadows = true; mm.side = T.DoubleSide; m.material = mm; };
    clip(X.esq, X.pE); if (X.and) clip(X.and, X.pA);
    X.base = o.meshes.map((m) => m.material); X.clon = o.meshes.map((m, i) => { const b0 = X.base[i], mm = b0.clone(); mm.onBeforeCompile = b0.onBeforeCompile; mm.customProgramCacheKey = b0.customProgramCacheKey; mm.clippingPlanes = [X.pM]; mm.clipShadows = true; return mm; });
    /* grúa, excavadora, camiones */
    if (h > 9) { X.gr = grua(cl(h / 28, 0.6, 1.5)); X.gr.g.position.set(cx - X.dir[0] * 0, y0, cz); X.g.add(X.gr.g); }
    X.ex = excavadora(); X.ex.g.position.set(cx, y0 + 0.08, cz); X.g.add(X.ex.g);
    X.cam = { volquete: camion('volquete'), mezcla: camion('mezcla'), plataforma: camion('plataforma'), furgon: camion('furgon') }; for (const k in X.cam) { X.cam[k].g.visible = false; X.cam[k].g.scale.setScalar(0.8); X.g.add(X.cam[k].g); }
    X.cic = rnd() * 40; X.camT = rnd() * 22;
    const n = cl(Math.round(Math.sqrt(area) / 5), 2, 8); for (let i = 0; i < n; i++) { const pp = V3.Gente.nuevo(false, 'obr'); const w = { look: pp.look, tipo: 'obr', ph: rnd() * 6, mv: 0, x: cx, y: y0, z: cz, hx: 1, hz: 0, tx: cx, tz: cz, wait: rnd() * 3, pose: undefined, modo: i % 3 === 2 && h <= 32 ? 2 : i % 3 === 1 ? 1 : 0, v: 1.1 + rnd() * 0.3 }; X.wk.push(w); }
    X.activo = false; ed.scene.add(X.g); o.x = X; o.fin = () => fin(o);
    return X;
  }
  function fin(o) { const X = o.x; if (!X) return; if (X.activo) desactivar(X); X.g.removeFromParent(); for (const m of [X.tierra, X.losa, X.arma, X.esq, X.and, X.valla]) if (m) { m.geometry.dispose(); if (m.material !== lam) m.material.dispose(); } for (const m of X.clon) m.dispose(); o.x = null; }
  function activar(X) { if (X.activo) return; X.activo = true; X.o.meshes.forEach((m, i) => { m.material = X.clon[i]; m.scale.y = 1; m.position.y = 0; }); const R = window.vallesol && window.vallesol.renderer; if (R) R.localClippingEnabled = true; X.g.visible = true; }
  function desactivar(X) { if (!X.activo) return; X.activo = false; X.o.meshes.forEach((m, i) => { m.material = X.base[i]; m.visible = true; }); X.g.visible = false; }

  /* punto al azar dentro del solar */
  function punto(X, f) { const P = reducir(X.poly, f || 0.7, X.c0); for (let i = 0; i < 20; i++) { const q = P[(rnd() * P.length) | 0], r = rnd(), x = X.c0[0] + (q[0] - X.c0[0]) * r, z = X.c0[1] + (q[1] - X.c0[1]) * r; if (V3.insidePoly(X.poly, x, z)) return [x, z]; } return X.c0; }

  function actualizar(X, p, dt) {
    X.t += dt; const t = X.t, y0 = X.y0, h = X.h, fh = X.fh;
    const fT = p < 0.1, fC = p >= 0.1 && p < 0.22, fE = p >= 0.22;
    const cutE = p < 0.22 ? y0 : y0 + h * cl((p - 0.22) / 0.30, 0, 1) + 0.01, cutM = p < 0.36 ? y0 - 1 : y0 + h * 0.9 * cl((p - 0.36) / 0.36, 0, 1) + (p >= 0.72 ? h * 0.1 * cl((p - 0.72) / 0.12, 0, 1) + 3 : 0);
    X.pE.constant = (p >= 0.78 ? y0 : cutE) ; X.pM.constant = cutM; X.pA.constant = p < 0.84 ? y0 + Math.min(h + 2.5, cutM + 4) : y0 + (h + 2.5) * (1 - cl((p - 0.84) / 0.14, 0, 1));
    X.esq.visible = p >= 0.22 && p < 0.78; X.arma.visible = p >= 0.1 && p < 0.3; X.losa.visible = p >= 0.1 && p < 0.34; X.tierra.visible = p < 0.36; if (X.and) X.and.visible = p >= 0.3 && p < 0.98;
    X.o.meshes.forEach((m) => { m.visible = p >= 0.36; });
    /* excavadora: cava mientras hay terreno y cimientos */
    const ex = X.ex; ex.g.visible = p < 0.24; if (ex.g.visible) { const a = t * 0.8; ex.torre.rotation.y = Math.sin(t * 0.25) * 1.2; ex.boom.rotation.z = -0.45 + Math.sin(a) * 0.3; ex.stick.rotation.z = 0.9 + Math.sin(a + 1) * 0.5; ex.cuch.rotation.z = -0.4 + Math.sin(a + 2) * 0.5; }
    /* grúa */
    const gr = X.gr; if (gr) { const vis = p >= 0.12 && p < 0.9; gr.g.visible = vis; if (vis) { const kc = gr.g.scale.x, alt = (h + 9) * cl((p - 0.12) / 0.2, 0.15, 1) * (p > 0.84 ? cl(1 - (p - 0.84) / 0.06, 0, 1) : 1); gr.mast.scale.y = Math.max(0.5, alt); gr.mast.position.y = Math.max(0.5, alt) / 2; gr.top.position.y = Math.max(0.5, alt); gr.jib.rotation.y = Math.sin(t * 0.22) * 1.3 + 0.4; gr.car.position.set(7 + Math.sin(t * 0.37) * 6, 0, 0); const ll = (2 + (alt * 0.6) * (0.5 + 0.5 * Math.sin(t * 0.7))); gr.cable.scale.y = ll; gr.cable.position.y = -ll / 2; gr.gancho.position.y = -ll; gr.viga.visible = Math.sin(t * 0.7) > -0.2 && p < 0.8; } }
    /* camiones: ciclo de 26 s (entra, descarga, da la vuelta, sale) con el vehículo que toca en cada fase */
    X.camT += dt; const ciclo = 26, u = X.camT % ciclo, key = fT ? 'volquete' : fC ? 'mezcla' : p < 0.84 ? 'plataforma' : 'furgon'; for (const k in X.cam) X.cam[k].g.visible = false;
    if (u < 22) { const C = X.cam[key], g = C.g, S = X.S, d = X.dir, D = [S[0] + d[0] * Math.min(7, X.dist * 0.5), S[1] + d[1] * Math.min(7, X.dist * 0.5)], O = [S[0] - d[0] * 24, S[1] - d[1] * 24]; let f = 0, ang = Math.atan2(-d[1], d[0]), work = false;
      if (u < 5) f = sm(u / 5); else if (u < 15) { f = 1; work = true; } else if (u < 17) { f = 1; ang += Math.PI * sm((u - 15) / 2); } else { f = 1 - sm((u - 17) / 5); ang += Math.PI; }
      const gy = X.ed.mundo ? y0 : y0; g.position.set(O[0] + (D[0] - O[0]) * f, gy + 0.02, O[1] + (D[1] - O[1]) * f); g.rotation.y = ang; g.visible = true;
      if (C.bed) C.bed.rotation.z = work ? -0.6 * sm(cl((u - 7) / 2, 0, 1)) * (u < 12 ? 1 : 1 - sm(cl((u - 12) / 2.5, 0, 1))) : 0; if (C.drum) C.drum.rotation.x = t * (work ? 2.4 : 1.0); if (C.carga) C.carga.visible = u < 12 || !work;
    }
    /* obreros */
    for (const w of X.wk) {
      w.wait -= dt; let dx = w.tx - w.x, dz = w.tz - w.z; const d = Math.hypot(dx, dz);
      let yT = y0 + 0.08; const lvl = Math.max(0, Math.floor((cutE - y0 - 0.2) / fh) * fh);
      if (w.modo === 1 && p >= 0.22 && p < 0.9) yT = y0 + 0.3 + (p < 0.72 ? lvl : h); else if (w.modo === 2 && p >= 0.36 && p < 0.98) { yT = y0 + cl(p < 0.84 ? cutM - 2 : (h + 2.5) * (1 - cl((p - 0.84) / 0.14, 0, 1)) - 2, 0.5, h + 1); }
      w.y += (yT - w.y) * Math.min(1, dt * 1.5);
      if (w.wait > 0) { w.mv += (0 - w.mv) * Math.min(1, dt * 6); w.ph += dt * 6; }
      else if (d > 0.4) { w.hx = dx / d; w.hz = dz / d; const st = Math.min(d, w.v * dt); w.x += w.hx * st; w.z += w.hz * st; w.mv += (1 - w.mv) * Math.min(1, dt * 6); w.ph += dt * w.v * 4.4; w.pose = undefined; }
      else { w.wait = 3 + rnd() * 6; const q = w.modo === 2 ? borde(X) : punto(X); w.tx = q[0]; w.tz = q[1]; w.pose = w.modo === 2 ? (p >= 0.84 ? 'pintar' : 'martillar') : p >= 0.72 ? 'martillar' : rnd() < 0.5 ? 'cargar' : 'martillar'; if (w.modo === 2) { const a = X.poly; const s = nearEdge(X, w.x, w.z); if (s) { w.hx = s[0]; w.hz = s[1]; } } }
      if (w.wait > 0 && w.pose && w.pose !== 'cargar') w.ph += dt * 1.5;
    }
  }
  /* punto al borde del solar (para los que trabajan en la fachada) */
  function borde(X) { const P = X.poly, i = (rnd() * P.length) | 0, a = P[i], b = P[(i + 1) % P.length], u = 0.15 + rnd() * 0.7, x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, dx = X.c0[0] - x, dz = X.c0[1] - z, l = Math.hypot(dx, dz) || 1; return [x - dx / l * 0.55, z - dz / l * 0.55]; }
  function nearEdge(X, x, z) { const dx = X.c0[0] - x, dz = X.c0[1] - z, l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; }

  const Obras = {
    fase: (lote) => fase(cl(lote.progreso || 0, 0, 1)), FASES,
    iniciar(ed, lote, o) { o.fin = () => fin(o); if (o.grua) o.grua.visible = false; },
    avanzar(ed, lote, o, dt) {
      const h = (lote.info && lote.info.h) || 8; lote.progreso += dt / (14 + h * 0.6); const p = cl(lote.progreso, 0, 1), J = window.vallesol, cam = J && J.cam ? J.cam.position : null;
      const near = cam && (lote.cx - cam.x) ** 2 + (lote.cz - cam.z) ** 2 < 450 * 450;
      if (near) { let X = o.x; if (!X) X = montar(ed, lote, o); activar(X); actualizar(X, p, dt); }
      else { if (o.x && o.x.activo) desactivar(o.x); const s = cl(p, 0.04, 1); for (const me of o.meshes) { me.scale.y = s; me.position.y = o.y0 * (1 - s); } }
      if (lote.progreso >= 1) ed._terminar(lote, o);
    },
    /* figuras de los obreros para el dibujo de gente */
    gente(Gt, cam) {
      const ed = window.vallesol && window.vallesol.edificios; if (!ed) return;
      for (const o of ed.obras.values()) { const X = o.x; if (!X || !X.activo) continue; if ((X.lote.cx - cam.x) ** 2 + (X.lote.cz - cam.z) ** 2 > 360000) continue; for (const w of X.wk) Gt.fig(w); }
    },
  };
  V3.Obras = Obras;
})();
