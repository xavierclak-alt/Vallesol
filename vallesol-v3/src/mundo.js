/* Vallesol v3 — el mundo: terreno 161×161 vértices (1280 m), agua, borde de maqueta, herramientas de paisaje. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, { CS, WL } = V3.CFG; let N, SZ, NV;
  const sync = () => { N = V3.CFG.CELLS; SZ = V3.CFG.SZ; NV = N + 1; }; sync(); V3.CFG.on.push(sync);

  class Mundo {
    constructor(scene, reg, sx, sy) {
      this.scene = scene; this.reg = reg; this.sx = sx; this.sy = sy; this.N = N; this.CS = CS; this.SZ = SZ; this.WL = WL;
      this.H = new Float32Array(NV * NV);
      this.noise = new Float32Array(NV * NV);
      /* relieve pulido: se calcula con margen y se suaviza el detalle fino (así empalma con las parcelas vecinas) */
      const PAD = 4, NE = NV + PAD * 2; let E = new Float32Array(NE * NE);
      for (let j = 0; j < NE; j++) for (let i = 0; i < NE; i++) E[j * NE + i] = V3.Region.height(reg, sx * V3.CFG.PSZ + (i - PAD) * CS, sy * V3.CFG.PSZ + (j - PAD) * CS);
      for (let pass = 0; pass < 3; pass++) {
        const T1 = new Float32Array(E.length), T2 = new Float32Array(E.length);
        for (let j = 0; j < NE; j++) for (let i = 0; i < NE; i++) { const a = E[j * NE + Math.max(0, i - 1)], b = E[j * NE + i], c = E[j * NE + Math.min(NE - 1, i + 1)]; T1[j * NE + i] = (a + 2 * b + c) / 4; }
        for (let j = 0; j < NE; j++) for (let i = 0; i < NE; i++) { const a = T1[Math.max(0, j - 1) * NE + i], b = T1[j * NE + i], c = T1[Math.min(NE - 1, j + 1) * NE + i]; T2[j * NE + i] = (a + 2 * b + c) / 4; }
        E = T2;
      }
      for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) {
        const X = sx * V3.CFG.PSZ + i * CS, Z = sy * V3.CFG.PSZ + j * CS;
        this.H[j * NV + i] = E[(j + PAD) * NE + i + PAD];
        this.noise[j * NV + i] = V3.fbm(X / 90, Z / 90, reg.seed + 5, 3);
      }
      this.buildMesh();
    }
    buildMesh() {
      this.ver = (this.ver || 0) + 1;
      const g = new T.BufferGeometry(), n = NV * NV;
      this.pos = new Float32Array(n * 3); this.nor = new Float32Array(n * 3); this.col = new Float32Array(n * 3);
      for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) { const k = (j * NV + i) * 3; this.pos[k] = i * CS; this.pos[k + 2] = j * CS; }
      const idx = [];
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const a = j * NV + i, b = a + 1, c = a + NV, d = c + 1;
        if ((i + j) % 2 === 0) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b);
      }
      g.setAttribute('position', new T.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(this.nor, 3)); g.setAttribute('color', new T.BufferAttribute(this.col, 3));
      g.setIndex(idx);
      this.mesh = new T.Mesh(g, V3.mat.terrain); this.mesh.receiveShadow = true; this.scene.add(this.mesh);
      this.water = V3.Agua.crear(this); this.scene.add(this.water);
      this.skirt = new T.Mesh(new T.BufferGeometry(), V3.mat.plain); this.scene.add(this.skirt);
      this.refresh(0, 0, N, N); this.buildSkirt();
    }
    refresh(i0, j0, i1, j1, lote) {
      this.ver = (this.ver || 0) + 1; this._anotar((i0 - 2) * CS, (j0 - 2) * CS, (i1 + 2) * CS, (j1 + 2) * CS, lote);
      i0 = Math.max(0, i0 - 1); j0 = Math.max(0, j0 - 1); i1 = Math.min(N, i1 + 1); j1 = Math.min(N, j1 + 1);
      const H = this.H, c = new T.Color();
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const k = j * NV + i, h = H[k];
        const hl = H[j * NV + Math.max(0, i - 1)], hr = H[j * NV + Math.min(N, i + 1)], hu = H[Math.max(0, j - 1) * NV + i], hd = H[Math.min(N, j + 1) * NV + i];
        const nx = (hl - hr) / (2 * CS), nz = (hu - hd) / (2 * CS), l = Math.hypot(nx, 1, nz);
        this.pos[k * 3 + 1] = h; this.nor[k * 3] = nx / l; this.nor[k * 3 + 1] = 1 / l; this.nor[k * 3 + 2] = nz / l;
        if (this.arena && this.arena.has(k) && h < WL + 3) c.copy(V3.col('arena')); else V3.sueloColor(h, 1 / l, this.noise[k], WL, c); /* playa hecha por el jugador: arena pura, el shader no le pone piedra */
        this.col[k * 3] = c.r; this.col[k * 3 + 1] = c.g; this.col[k * 3 + 2] = c.b;
      }
      const g = this.mesh.geometry;
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.color.needsUpdate = true;
      g.boundingSphere = null; g.boundingBox = null; /* se recalculan solos al usarse: antes se hacía en cada edificio (103 mil vértices por vez) */
      this.minimapDirty = true;
    }
    /* borde de maqueta: paredes de tierra hasta el fondo */
    buildSkirt() {
      const mb = new V3.MB(), col = V3.col('tierra').clone().lerp(V3.col('tierraOscura'), 0.5), D = -26, H = this.H;
      const y = (i, j) => H[j * NV + i];
      const wall = (ax, ay, az, bx, by, bz, out) => {
        const A = [ax, ay, az], B = [bx, by, bz], A2 = [ax, D, az], B2 = [bx, D, bz];
        if (out) mb.quad(B, A, A2, B2, col, 1, 1); else mb.quad(A, B, B2, A2, col, 1, 1);
      };
      for (let k = 0; k < N; k++) {
        wall(k * CS, y(k, 0), 0, (k + 1) * CS, y(k + 1, 0), 0, true);
        wall(k * CS, y(k, N), SZ, (k + 1) * CS, y(k + 1, N), SZ, false);
        wall(0, y(0, k), k * CS, 0, y(0, k + 1), (k + 1) * CS, false);
        wall(SZ, y(N, k), k * CS, SZ, y(N, k + 1), (k + 1) * CS, true);
      }
      this.skirt.geometry.dispose(); this.skirt.geometry = mb.geometry();
    }
    /* playa hecha a mano o con sombrillas: esa orilla es de arena, nunca de piedra */
    marcarArena(x, z, r) {
      const S = this.arena || (this.arena = new Set()), i0 = Math.max(0, Math.ceil((x - r) / CS)), i1 = Math.min(N, Math.floor((x + r) / CS)), j0 = Math.max(0, Math.ceil((z - r) / CS)), j1 = Math.min(N, Math.floor((z + r) / CS)), n = S.size;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (Math.hypot(i * CS - x, j * CS - z) <= r) S.add(j * NV + i);
      if (S.size > n) this.refresh(i0, j0, i1, j1, true);
    }
    heightAt(x, z) {
      const fi = V3.clamp(x / CS, 0, N - 0.0001), fj = V3.clamp(z / CS, 0, N - 0.0001), i = fi | 0, j = fj | 0, u = fi - i, v = fj - j, H = this.H;
      const a = H[j * NV + i], b = H[j * NV + i + 1], c = H[(j + 1) * NV + i], d = H[(j + 1) * NV + i + 1];
      if ((i + j) % 2 === 0) return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
      return u >= v ? a + (b - a) * u + (d - b) * v : a + (d - c) * u + (c - a) * v;
    }
    slopeAt(x, z) { const e = 3; return Math.hypot(this.heightAt(x + e, z) - this.heightAt(x - e, z), this.heightAt(x, z + e) - this.heightAt(x, z - e)) / (2 * e); }
    /* rayo contra el terreno: avanza y afina por bisección */
    rayHit(o, d) {
      let t = 0, prev = 0;
      for (let n = 0; n < 3000 && t < 7000; n++) {
        const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
        const inside = x >= -60 && x <= SZ + 60 && z >= -60 && z <= SZ + 60;
        if (inside && y <= this.heightAt(x, z)) {
          let a = prev, b = t;
          for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (o.y + d.y * m <= this.heightAt(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; }
          const px = o.x + d.x * b, pz = o.z + d.z * b;
          return { x: px, z: pz, y: this.heightAt(px, pz) };
        }
        prev = t; t += 5 * Math.max(1, t / 500);
      }
      return null;
    }
    inside(x, z, m) { m = m || 0; return x > m && z > m && x < SZ - m && z < SZ - m; }
    /* herramientas de paisaje: up | down | level | smooth */
    edit(kind, x, z, radius, amount, levelY) {
      const i0 = Math.floor((x - radius) / CS), i1 = Math.ceil((x + radius) / CS), j0 = Math.floor((z - radius) / CS), j1 = Math.ceil((z + radius) / CS);
      const H = this.H; let avg = 0, cnt = 0;
      if (kind === 'smooth') for (let j = Math.max(0, j0); j <= Math.min(N, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(N, i1); i++) { avg += H[j * NV + i]; cnt++; }
      avg = cnt ? avg / cnt : 0;
      for (let j = Math.max(0, j0); j <= Math.min(N, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(N, i1); i++) {
        const d = Math.hypot(i * CS - x, j * CS - z); if (d > radius) continue;
        const w = V3.smoothstep(radius, 0, d) * amount, k = j * NV + i;
        if (kind === 'playa') { /* playa: lleva la costa a una pendiente suave; el suelo bajo ~1,8 m sobre el mar sale como arena */
          if (this.protegido && this.protegido(i * CS, j * CS)) continue;
          const r = H[k] - WL; if (r < -5 || r > 9) continue;
          const t = r >= 0 ? Math.min(r, 0.3 + r * 0.25) : r * 0.6; H[k] = V3.lerp(H[k], WL + t, Math.min(1, w * 0.6)); (this.arena || (this.arena = new Set())).add(k); continue;
        }
        if (kind === 'up') H[k] += w; else if (kind === 'down') H[k] -= w;
        else if (kind === 'level') H[k] = V3.lerp(H[k], levelY, Math.min(1, w)); else if (kind === 'smooth') H[k] = V3.lerp(H[k], avg, Math.min(1, w * 0.3));
      }
      this.refresh(i0, j0, i1, j1);
    }
    /* aplana suavemente el terreno bajo un rectángulo orientado */
    /* baja el terreno que asoma por encima de un suelo ya construido (solo baja, nunca sube; las calles no se tocan) */
    despejar(poly, y) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of poly) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
      const i0 = Math.max(0, Math.floor(x0 / CS) - 1), i1 = Math.min(N, Math.ceil(x1 / CS) + 1), j0 = Math.max(0, Math.floor(z0 / CS) - 1), j1 = Math.min(N, Math.ceil(z1 / CS) + 1); let n = 0; const mg = CS * 1.05;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const k = j * NV + i, x = i * CS, z = j * CS; if (this.H[k] <= y + 0.02) continue;
        if (!V3.insidePoly(poly, x, z)) { let d = 1e9; for (let q = 0; q < poly.length; q++) { const a = poly[q], b = poly[(q + 1) % poly.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz)); } if (d > mg) continue; }
        const m = Math.max(y, this.viaY ? this.viaY(x, z) : -1e9); if (this.H[k] <= m + 0.02) continue;
        this.H[k] = m; n++;
      }
      if (n) this.refresh(i0, j0, i1, j1, true); return n;
    }
    levelObb(o, y, margin, tope) { /* tope: solo baja lo que asome hasta 1,5 m sobre y, sin rellenar */
      margin = margin == null ? 5 : margin;
      const r = Math.hypot(o.w, o.d) / 2 + margin + CS, i0 = Math.floor((o.x - r) / CS), i1 = Math.ceil((o.x + r) / CS), j0 = Math.floor((o.z - r) / CS), j1 = Math.ceil((o.z + r) / CS);
      const c = Math.cos(o.rot), s = Math.sin(o.rot);
      for (let j = Math.max(0, j0); j <= Math.min(N, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(N, i1); i++) {
        const dx = i * CS - o.x, dz = j * CS - o.z, u = Math.abs(dx * c + dz * s) - o.w / 2, v = Math.abs(-dx * s + dz * c) - o.d / 2;
        const d = Math.max(u, v); if (d > margin) continue;
        if (this.protegido && this.protegido(i * CS, j * CS)) continue; /* el suelo de las calles no se toca */
        if (tope) { const q = this.H[j * NV + i]; if (q > y && q < y + 1.5) this.H[j * NV + i] = y; continue; }
        const w = d <= 0 ? 1 : V3.smoothstep(margin, 0, d), k = j * NV + i;
        this.H[k] = V3.lerp(this.H[k], y, w);
      }
      this.refresh(i0, j0, i1, j1, true);
    }
    /* devuelve a su altura anterior las celdas de una obra ([celda, antes, después]...) si nadie las tocó luego */
    volver(h) { let a = 1e9, b = 1e9, c = -1, d = -1; for (let q = 0; q < h.length; q += 3) { const k = h[q]; if (Math.abs(this.H[k] - h[q + 2]) > 0.011) continue; this.H[k] = h[q + 1]; const i = k % NV, j = (k / NV) | 0; a = Math.min(a, i); c = Math.max(c, i); b = Math.min(b, j); d = Math.max(d, j); } if (c >= 0) this.refresh(a, b, c, d); }
    /* diario de cambios de relieve [x0, z0, x1, z1, lote]: calles y manzanas solo repasan esas zonas. lote = nivelación bajo un edificio (no afecta a las vías) */
    _anotar(x0, z0, x1, z1, lote) { const d = this.diario || (this.diario = { n0: 0, l: [] }); d.l.push([x0, z0, x1, z1, lote ? 1 : 0]); if (d.l.length > 6000) { d.n0 += 3000; d.l.splice(0, 3000); } }
    get turno() { return this.diario ? this.diario.n0 + this.diario.l.length : 0; }
    /* cambios desde el turno t; null = se perdió la cuenta y hay que repasarlo todo */
    desde(t) { const d = this.diario; if (!d) return []; return t == null || t < d.n0 ? null : d.l.slice(t - d.n0); }
    /* aplana corredores de calle: pts [{x,z,y,bridge}], semiancho hw */
    /* corta o rellena el terreno bajo varias vías a la vez: cada celda obedece a la vía más cercana (hechas una por una, la siguiente cuadra aplanaba la punta de la anterior y dejaba un escalón).
       vias = [{pts, hw}] nuevas; fijas = vías que ya estaban: su franja no se toca */
    carve(vias, fijas) {
      const RAMPA = 28;
      const best = new Map(); let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9;
      for (const { pts, hw, tp } of vias) {
        const R = hw + 17, pu = pts.filter((p) => p.bridge);
        for (const p of pts) {
          if (p.bridge || p.tunel) continue; const orilla = pu.length > 0 && pu.some((q) => Math.abs(q.x - p.x) < R && Math.abs(q.z - p.z) < R);
          const Rp = orilla ? hw + RAMPA : R; /* junto a un paso elevado el corte se funde en más distancia: sin meseta ni escalón */
          bx0 = Math.min(bx0, p.x - Rp); bx1 = Math.max(bx1, p.x + Rp); bz0 = Math.min(bz0, p.z - Rp); bz1 = Math.max(bz1, p.z + Rp);
          const i0 = Math.floor((p.x - Rp) / CS), i1 = Math.ceil((p.x + Rp) / CS), j0 = Math.floor((p.z - Rp) / CS), j1 = Math.ceil((p.z + Rp) / CS);
          for (let j = Math.max(0, j0); j <= Math.min(N, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(N, i1); i++) {
            const d = Math.hypot(i * CS - p.x, j * CS - p.z); if (d > Rp) continue;
            const k = j * NV + i, cur = best.get(k), e = d - hw;
            if (cur && e >= cur.e) continue; let mar = 0;
            if (tp && tp.malecon) { const q = pts.indexOf(p), a = pts[Math.max(0, q - 1)], b = pts[Math.min(pts.length - 1, q + 1)]; if ((i * CS - p.x) * -(b.z - a.z) + (j * CS - p.z) * (b.x - a.x) > 0) mar = 1; }
            best.set(k, { e, y: p.y, orilla, mar });
          }
        }
      }
      if (!best.size) return;
      for (const { pts, hw } of fijas || []) for (const p of pts) {
        if (p.bridge || p.tunel || p.x < bx0 || p.x > bx1 || p.z < bz0 || p.z > bz1) continue; const r = hw + 6.5;
        for (let j = Math.max(0, Math.ceil((p.z - r) / CS)); j <= Math.min(N, Math.floor((p.z + r) / CS)); j++) for (let i = Math.max(0, Math.ceil((p.x - r) / CS)); i <= Math.min(N, Math.floor((p.x + r) / CS)); i++) {
          const k = j * NV + i, v = best.get(k); if (v && Math.hypot(i * CS - p.x, j * CS - p.z) - hw <= v.e) best.delete(k);
        }
      }
      /* una calle que llega a un malecón no rellena la arena del otro lado del muro */
      for (const v of [...vias, ...(fijas || [])]) {
        if (!v.tp || !v.tp.malecon) continue; const P = v.pts, near = new Map(), R = v.hw + 17;
        P.forEach((p, q) => { if (p.bridge || p.x < bx0 || p.x > bx1 || p.z < bz0 || p.z > bz1) return;
          for (let j = Math.max(0, Math.ceil((p.z - R) / CS)); j <= Math.min(N, Math.floor((p.z + R) / CS)); j++) for (let i = Math.max(0, Math.ceil((p.x - R) / CS)); i <= Math.min(N, Math.floor((p.x + R) / CS)); i++) { const k = j * NV + i; if (!best.has(k)) continue; const d = Math.hypot(i * CS - p.x, j * CS - p.z), n = near.get(k); if (d <= R && (!n || d < n.d)) near.set(k, { d, q, x: i * CS, z: j * CS }); } });
        for (const [k, n] of near) { const p = P[n.q], a = P[Math.max(0, n.q - 1)], b = P[Math.min(P.length - 1, n.q + 1)], tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1, dx = n.x - p.x, dz = n.z - p.z; if (n.d - v.hw > 3.5 && (dz * tx - dx * tz) / l > 0 && Math.abs(dx * tx + dz * tz) / l < CS) best.set(k, { e: n.d - v.hw, y: p.y, orilla: false, mar: 1 }); }
      }
      let a = 1e9, b = 1e9, c = -1, e = -1;
      for (const [k, v] of best) {
        if (v.orilla && v.e > 3 && this.H[k] < WL + 0.4 && v.y - 0.3 > this.H[k]) continue; /* junto a un puente no se rellena el agua: si no, los ríos angostos quedaban tapados como con una represa */
        if (v.mar && v.e > 3.5) { /* malecón: del lado del mar no se rellena; la arena queda más baja que el paseo y el muro se ve */
          const t = Math.max(Math.min(v.y - 0.3, WL + 0.5), v.y - 0.3 - 1.9 * V3.smoothstep(3.5, 7, v.e)), h = this.H[k]; if (h > t) this.H[k] = V3.lerp(h, t, V3.smoothstep(17, 9, v.e));
          const i = k % NV, j = (k / NV) | 0; a = Math.min(a, i); c = Math.max(c, i); b = Math.min(b, j); e = Math.max(e, j); continue;
        }
        let w = v.e <= 6.5 ? 1 : V3.smoothstep(17, 6.5, v.e), ty = v.y; /* corredor plano, a la altura de la vía: si se hunde, queda un escalón con el terreno de las vías que ya estaban y asoma césped en el cruce */
        if (v.orilla) { w = v.e <= 4.5 ? 1 : V3.smoothstep(RAMPA, 4.5, v.e); if (v.e > 4.5) ty = Math.max(this.H[k] - 3, Math.min(this.H[k] + 3, ty)); } /* rampa: el terreno sube o baja poco a poco, nunca más de 3 m fuera de la calzada */
        this.H[k] = V3.lerp(this.H[k], ty, w);
        const i = k % NV, j = (k / NV) | 0; a = Math.min(a, i); c = Math.max(c, i); b = Math.min(b, j); e = Math.max(e, j);
      }
      if (c >= 0) this.refresh(a, b, c, e);
    }
    /* alisa el terreno junto a los pasos elevados (reparación de partidas viejas): solo fuera del suelo de las calles, sin tocar el agua */
    alisarElevados(bridgePts, R) {
      const k0 = new Set(); let a = 1e9, b = 1e9, c = -1, e = -1;
      for (const p of bridgePts) for (let j = Math.max(1, Math.ceil((p.z - R) / CS)); j <= Math.min(N - 1, Math.floor((p.z + R) / CS)); j++) for (let i = Math.max(1, Math.ceil((p.x - R) / CS)); i <= Math.min(N - 1, Math.floor((p.x + R) / CS)); i++) {
        if (Math.hypot(i * CS - p.x, j * CS - p.z) > R) continue; const k = j * NV + i; if (this.H[k] < WL + 0.5 || (this.protegido && this.protegido(i * CS, j * CS))) continue; k0.add(k);
      }
      for (let it = 0; it < 6; it++) for (const k of k0) { const m = (this.H[k - 1] + this.H[k + 1] + this.H[k - NV] + this.H[k + NV]) / 4; this.H[k] = V3.lerp(this.H[k], m, 0.5); const i = k % NV, j = (k / NV) | 0; a = Math.min(a, i); c = Math.max(c, i); b = Math.min(b, j); e = Math.max(e, j); }
      if (c >= 0) { this.redondear(); this.refresh(a, b, c, e); } return k0.size;
    }
    /* armonizar límites: devuelve el borde del mapa a su valor regional para que empalme con las vecinas */
    harmonize() {
      const { sx, sy, reg } = this;
      for (let t = 0; t <= N; t++) for (const [i, j] of [[t, 0], [t, N], [0, t], [N, t]]) {
        const h = V3.Region.height(reg, sx * V3.CFG.PSZ + i * CS, sy * V3.CFG.PSZ + j * CS);
        for (let r = 0; r < 6; r++) {
          const ii = V3.clamp(i + (i === 0 ? r : i === N ? -r : 0), 0, N), jj = V3.clamp(j + (j === 0 ? r : j === N ? -r : 0), 0, N);
          const k = jj * NV + ii; this.H[k] = V3.lerp(this.H[k], h, 1 - r / 6);
        }
      }
      this.refresh(0, 0, N, N); this.buildSkirt();
    }
    /* el relieve vive en centímetros, igual que en el archivo guardado: así una vía junto al agua no pasa de puente a calle solo por el redondeo al reabrir */
    redondear() { const H = this.H; for (let i = 0; i < H.length; i++) H[i] = Math.round(H[i] * 100) / 100; }
    toSave() {
      const q = new Int16Array(NV * NV); for (let i = 0; i < q.length; i++) q[i] = Math.round(this.H[i] * 100);
      let s = ''; const u8 = new Uint8Array(q.buffer); for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192));
      return btoa(s);
    }
    fromSave(b64) {
      const s = atob(b64), u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
      const q = new Int16Array(u8.buffer.slice(0, u8.length - (u8.length % 2))); if (q.length !== this.H.length) throw new Error('Esta partida es de una versión anterior (el terreno guardado tiene otro tamaño: ' + q.length + ' en vez de ' + this.H.length + ') y no se puede cargar.');
      for (let i = 0; i < this.H.length; i++) this.H[i] = q[i] / 100;
      this.refresh(0, 0, N, N); this.buildSkirt();
    }
    /* parcelas compradas (coordenadas locales de parcela); sin conjunto = todo propio */
    propia(x, z) { if (!this.comp) return true; const P = V3.CFG.PSZ, a = Math.floor(x / P), b = Math.floor(z / P), n = this.comp.size; if (a === this._pa && b === this._pb && n === this._pn && this._pc === this.comp) return this._pr; /* casi siempre se pregunta por la misma parcela que antes */ this._pa = a; this._pb = b; this._pn = n; this._pc = this.comp; return (this._pr = this.comp.has(a + ',' + b)); }
    /* carga un relieve guardado de un mapa más pequeño (kOld parcelas) colocándolo en (oi, oj) celdas */
    fromSaveDesp(b64, kOld, oi, oj) {
      const s = atob(b64), u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
      const q = new Int16Array(u8.buffer), No = V3.CFG.PC * kOld, NVo = No + 1;
      if (q.length !== NVo * NVo) throw new Error('Esta partida es de una versión anterior (terreno de otro tamaño) y no se puede ampliar.');
      for (let j = 0; j < NVo; j++) for (let i = 0; i < NVo; i++) { const ii = i + oi, jj = j + oj; if (ii < 0 || jj < 0 || ii >= NV || jj >= NV) continue; this.H[jj * NV + ii] = q[j * NVo + i] / 100; }
      this.refresh(0, 0, N, N); this.buildSkirt();
    }
    dispose() { for (const m of [this.mesh, this.water, this.skirt]) { this.scene.remove(m); m.geometry.dispose(); } if (this.water.userData.agua) { this.water.userData.agua.tex.dispose(); this.water.material.dispose(); } }
  }
  V3.Mundo = Mundo;
})();
