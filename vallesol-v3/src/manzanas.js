/* Vallesol v3 — MANZANAS: los edificios se construyen a partir de la manzana, no al revés.
   1) Se rasteriza el mapa (2 m): calzada+acera, agua, pendiente, servicios.  2) El espacio libre se "abre" (erosión+dilatación)
   para redondear las esquinas.  3) Marching squares saca el contorno de cada manzana.  4) Los tramos de contorno que dan a una
   calle se cortan en PARCELAS: cada una es un polígono que sigue la fachada (curvas, esquinas en L, cuñas).  5) Cada parcela
   toma su zona de una trama de zonificación persistente. Un edificio se genera luego con la forma de su parcela. */
(function () {
  'use strict';
  const V3 = window.V3, { WL } = V3.CFG;
  const RC = 2, ZC = 4, ACERA = 2.8, RHO = 7, DMAX = 34; let G, ZW; V3.CFG.on.push(() => { G = V3.CFG.SZ / RC; ZW = V3.CFG.SZ / ZC; }); G = V3.CFG.SZ / RC; ZW = V3.CFG.SZ / ZC;
  const INF = 60000;

  function dt(src, W) { /* transformada de distancia 3-4: 3 por celda ortogonal, 4 diagonal; src[i]=1 son fuentes */
    const d = new Uint16Array(W * W);
    for (let i = 0; i < d.length; i++) d[i] = src[i] ? 0 : INF;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i; let v = d[k]; if (!v) continue;
      if (i > 0) v = Math.min(v, d[k - 1] + 3);
      if (j > 0) { v = Math.min(v, d[k - W] + 3); if (i > 0) v = Math.min(v, d[k - W - 1] + 4); if (i < W - 1) v = Math.min(v, d[k - W + 1] + 4); }
      d[k] = v;
    }
    for (let j = W - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) {
      const k = j * W + i; let v = d[k]; if (!v) continue;
      if (i < W - 1) v = Math.min(v, d[k + 1] + 3);
      if (j < W - 1) { v = Math.min(v, d[k + W] + 3); if (i < W - 1) v = Math.min(v, d[k + W + 1] + 4); if (i > 0) v = Math.min(v, d[k + W - 1] + 4); }
      d[k] = v;
    }
    return d;
  }
  /* marching squares sobre celdas "libres": devuelve anillos de [hx,hz] (unidades de media celda).
     Cada punto es el centro de un borde de celda (borde superior = 2k, borde izquierdo = 2k+1) y toca como mucho dos segmentos, así que los vecinos caben en dos tablas fijas */
  const SEG = [null, [3, 2], [2, 1], [3, 1], [0, 1], [0, 3, 2, 1], [0, 2], [0, 3], [0, 3], [0, 2], [0, 1, 3, 2], [0, 1], [3, 1], [2, 1], [3, 2], null]; /* lados: 0 arriba, 1 derecha, 2 abajo, 3 izquierda */
  let _va = null, _vb = null, _vis = null;
  function anillos(free, W) {
    const N = W * W * 2; if (!_va || _va.length !== N) { _va = new Int32Array(N).fill(-1); _vb = new Int32Array(N).fill(-1); _vis = new Uint8Array(N); }
    const va = _va, vb = _vb, vis = _vis, claves = [];
    const id = (k, e) => (e === 0 ? 2 * k : e === 1 ? 2 * k + 3 : e === 2 ? 2 * (k + W) : 2 * k + 1);
    const une = (a, b) => { if (va[a] < 0) { va[a] = b; claves.push(a); } else vb[a] = b; };
    for (let j = 0; j < W - 1; j++) for (let k = j * W, fin = k + W - 1; k < fin; k++) {
      const s = SEG[(free[k] ? 8 : 0) | (free[k + 1] ? 4 : 0) | (free[k + W + 1] ? 2 : 0) | (free[k + W] ? 1 : 0)]; if (!s) continue;
      for (let q = 0; q < s.length; q += 2) { const a = id(k, s[q]), b = id(k, s[q + 1]); une(a, b); une(b, a); }
    }
    const rings = [];
    for (const k0 of claves) {
      if (vis[k0]) continue;
      const ring = []; let prev = -1, cur = k0;
      for (let n = 0; n < 200000; n++) {
        vis[cur] = 1; const c = cur >> 1, i = c % W, j = (c / W) | 0; ring.push(cur & 1 ? [2 * i, 2 * j + 1] : [2 * i + 1, 2 * j]);
        const a = va[cur], b = vb[cur]; let nx = a >= 0 && a !== prev && !vis[a] ? a : b >= 0 && b !== prev && !vis[b] ? b : -1;
        if (nx < 0 && ring.length > 2 && k0 !== prev && (a === k0 || b === k0)) nx = k0;
        if (nx < 0 || nx === k0 && ring.length > 2) { if (nx === k0) ring.push(ring[0]); break; }
        prev = cur; cur = nx;
      }
      if (ring.length > 8) rings.push(ring);
    }
    for (const k of claves) { va[k] = vb[k] = -1; vis[k] = 0; }
    return rings;
  }
  const insidePoly = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > z) !== (b[1] > z) && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const simple = (P) => { const n = P.length; const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; const c = P[j], d = P[(j + 1) % n]; if (cr(a, b, c) * cr(a, b, d) < 0 && cr(c, d, a) * cr(c, d, b) < 0) return false; } } return true; };
  const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };
  V3.insidePoly = insidePoly; V3.polyArea = area; V3.simplePoly = (P) => simple(P);
  function lineInter(p, d, q, e) { const den = d[0] * e[1] - d[1] * e[0]; if (Math.abs(den) < 1e-6) return null; const t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / den; return [p[0] + d[0] * t, p[1] + d[1] * t]; }

  /* proyecta P[a..b] sobre su línea simplificada (Douglas-Peucker) con tolerancia tol */
  function enderezar(P, a, b, tol) {
    if (b - a < 2) return; const A = P[a], B = P[b], dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz) || 1; let m = 0, k = -1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((P[i][0] - A[0]) * dz - (P[i][1] - A[1]) * dx) / l; if (d > m) { m = d; k = i; } }
    if (m > tol) { enderezar(P, a, k, tol); enderezar(P, k, b, tol); return; }
    for (let i = a + 1; i < b; i++) { const u = ((P[i][0] - A[0]) * dx + (P[i][1] - A[1]) * dz) / (l * l); P[i] = [A[0] + dx * u, A[1] + dz * u]; }
  }
  class Manzanas {
    constructor(mundo, calles) {
      this.mundo = mundo; this.calles = calles; this.parcelas = []; this.obstaculos = []; this.manuales = [];
      this.zon = new Uint8Array(ZW * ZW); this.est = new Uint32Array(ZW * ZW);
      this.mask = null; this.free = null; this.label = null; this.nid = 1; this.version = 0; this.onChange = [];
      this.tiempo = 0;
    }
    clear() { this.zon.fill(0); this.est.fill(0); this.mask = null; this._guardadas = null; this.manuales = []; this.parcelas = []; this._indexar(); }
    /* ---------- trama de zonas ---------- */
    /* ---------- raster ---------- */
    /* máscara de ocupación (0 libre, 1 calle+acera, 2 autopista o vía, 3 agua/pendiente/borde, 4 servicio). Con zonas = [[i0,j0,i1,j1]...] solo se rehacen esas ventanas de celdas */
    _mascara(zonas) {
      const m = this.mundo, todo = [0, 0, G - 1, G - 1]; let base = this._base;
      const relieve = ([i0, j0, i1, j1]) => { for (let j = Math.max(0, j0); j <= Math.min(G - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(G - 1, i1); i++) {
        const x = (i + 0.5) * RC, z = (j + 0.5) * RC; base[j * G + i] = i < 4 || j < 4 || i >= G - 4 || j >= G - 4 || !m.propia(x, z) || m.heightAt(x, z) < WL + 0.9 || m.slopeAt(x, z) > 0.55 ? 3 : 0;
      } };
      /* la parte que solo depende del terreno se conserva y se repasa donde cambió el relieve */
      const rel = base ? m.desde(this._turno) : null; this._turno = m.turno;
      if (!rel) { base = this._base = new Uint8Array(G * G); relieve(todo); } else for (const [x0, z0, x1, z1] of rel) relieve([Math.floor(x0 / RC), Math.floor(z0 / RC), Math.ceil(x1 / RC), Math.ceil(z1 / RC)]);
      const mask = zonas ? this.mask : new Uint8Array(G * G), pts = [[], []], cj = []; /* celdas: 0 libre, 1 calle, 2 otra vía, 3 terreno, 4 servicio, 5 callejón (ocupa, pero no da frente) */
      for (const ch of this.calles.chains) { const lot = V3.TIPOS_VIA[ch.tipo].lotes, r = lot ? ch.hw + (ch.tp && ch.tp.aceraPropia ? 0.8 : ACERA) : ch.hw + 4; for (const p of ch.pts) if (!p.tunel && !(lot && p.bridge)) (lot ? V3.esCallejon(ch) ? cj : pts[1] : pts[0]).push(p.x, p.z, V3.esCallejon(ch) ? ch.hw + 1 : r); }
      for (const [w0, v0, w1, v1] of zonas || [todo]) {
        for (let j = v0; j <= v1; j++) mask.set(base.subarray(j * G + w0, j * G + w1 + 1), j * G + w0);
        const stamp = (x, z, r, val, over) => {
          const i0 = Math.max(w0, Math.floor((x - r) / RC)), i1 = Math.min(w1, Math.ceil((x + r) / RC)), j0 = Math.max(v0, Math.floor((z - r) / RC)), j1 = Math.min(v1, Math.ceil((z + r) / RC));
          for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
            const dx = (i + 0.5) * RC - x, dz = (j + 0.5) * RC - z; if (dx * dx + dz * dz > r * r) continue;
            if (val === 1 && !m.propia((i + 0.5) * RC, (j + 0.5) * RC)) continue; const k = j * G + i; if (over || mask[k] === 0 || mask[k] === 3) mask[k] = val; /* la calle manda sobre el agua */
          }
        };
        for (let q = 0; q < pts[0].length; q += 3) stamp(pts[0][q], pts[0][q + 1], pts[0][q + 2], 2, false);
        for (let q = 0; q < cj.length; q += 3) stamp(cj[q], cj[q + 1], cj[q + 2], 5, true);
        for (let q = 0; q < pts[1].length; q += 3) stamp(pts[1][q], pts[1][q + 1], pts[1][q + 2], 1, true);
        for (const r of this.calles.rotondas || []) stamp(r.x, r.z, Math.max(0, this.calles._radioIsla(r)) + 2, 2, false); /* la isleta de una rotonda no se zonifica */
        for (const o of this.obstaculos) { const r = Math.hypot(o.w, o.d) / 2 + 3; const i0 = Math.max(w0, Math.floor((o.x - r) / RC)), i1 = Math.min(w1, Math.ceil((o.x + r) / RC)), j0 = Math.max(v0, Math.floor((o.z - r) / RC)), j1 = Math.min(v1, Math.ceil((o.z + r) / RC)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (V3.inObb(o, (i + 0.5) * RC, (j + 0.5) * RC, 3)) mask[j * G + i] = 4; }
      }
      this._obsPrev = new Map(this.obstaculos.map((o) => [this._claveObs(o), o]));
      return mask;
    }
    fijarTerreno() { this._mascara(); }
    _claveObs(o) { return [o.x, o.z, o.w, o.d, o.rot].map((v) => (+v || 0).toFixed(2)).join(); }
    /* ventanas de celdas que cambiaron desde la última máscara, o null si hay que rehacerla entera */
    _zonasSucias() {
      const C = this.calles.cambios, m = this.mundo, L = []; if (!this.mask || !this._base || !C || C.todo) return null;
      const rel = m.desde(this._turno); if (!rel) return null;
      const mete = (x0, z0, x1, z1) => L.push([Math.floor(x0 / RC), Math.floor(z0 / RC), Math.ceil(x1 / RC), Math.ceil(z1 / RC)]);
      for (const ch of C.l) { const r = ch.hw + 8, P = ch.pts; for (let i = 0; i < P.length; i += 40) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let q = i; q <= Math.min(P.length - 1, i + 40); q++) { a = Math.min(a, P[q].x); b = Math.min(b, P[q].z); c = Math.max(c, P[q].x); d = Math.max(d, P[q].z); } mete(a - r, b - r, c + r, d + r); } }
      for (const r of rel) { if ((r[2] - r[0]) * (r[3] - r[1]) > 6e6) return null; mete(r[0], r[1], r[2], r[3]); }
      const ob = new Map(this.obstaculos.map((o) => [this._claveObs(o), o])), pr = this._obsPrev || new Map(), dif = [];
      for (const [k, o] of ob) if (!pr.has(k)) dif.push(o); for (const [k, o] of pr) if (!ob.has(k)) dif.push(o);
      for (const o of dif) { const r = Math.hypot(o.w, o.d) / 2 + 5; mete(o.x - r, o.z - r, o.x + r, o.z + r); }
      for (const q of this.calles.rotondas || []) if (!(this._rotPrev || []).includes(q.x + ',' + q.z + ',' + q.r)) mete(q.x - q.r - 6, q.z - q.r - 6, q.x + q.r + 6, q.z + q.r + 6);
      const M = L.map(([a, b, c, d]) => [Math.max(0, a), Math.max(0, b), Math.min(G - 1, c), Math.min(G - 1, d)]).filter(([a, b, c, d]) => a <= c && b <= d);
      /* ventanas que se pisan se juntan: así ninguna celda se rehace dos veces */
      for (let i = 0; i < M.length; i++) for (let k = i + 1; k < M.length; k++) { const a = M[i], b = M[k]; if (a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3]) { M[i] = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; M.splice(k, 1); i = -1; break; } }
      let ar = 0; for (const [a, b, c, d] of M) ar += (c - a + 1) * (d - b + 1); return ar > G * G * 0.6 ? null : M;
    }
    /* los lotes son fijos: cambian solo si una vía o un servicio les pasa por encima o se quedan sin calle. Se revisan únicamente los que tocan las zonas cambiadas */
    recalc() {
      const zs = this._listo ? this._zonasSucias() : null, C = this.calles.cambios; if (C) { C.todo = false; C.l = []; } this._rotPrev = (this.calles.rotondas || []).map((q) => q.x + ',' + q.z + ',' + q.r); this.retirados = [];
      if (!this._listo) { this._generar(); this._listo = true; return; }
      const antes = this.mask.slice(); this.mask = this._mascara(zs);
      const quita = new Set();
      for (const p of this.parcelas) {
        if (p.estado !== 'vacio') continue; if (!p.manual && !p.zona) { quita.add(p); continue; } /* a una parcela clásica sin zona no le queda nada */
        let a = 1e9, b = 1e9, c = -1, d = -1; for (const q of p.poly) { a = Math.min(a, q[0]); c = Math.max(c, q[0]); b = Math.min(b, q[1]); d = Math.max(d, q[1]); } a = Math.max(0, Math.floor(a / RC) - 8); b = Math.max(0, Math.floor(b / RC) - 8); c = Math.min(G - 1, Math.ceil(c / RC) + 8); d = Math.min(G - 1, Math.ceil(d / RC) + 8);
        if (zs && !zs.some((w) => w[0] <= c && a <= w[2] && w[1] <= d && b <= w[3])) continue;
        let tot = 0, mal = 0; for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) if (insidePoly(p.poly, (i + 0.5) * RC, (j + 0.5) * RC)) { tot++; const v = this.mask[j * G + i]; if (v && v !== 3 && !antes[j * G + i]) mal++; }
        if (mal > 2 && mal > tot * 0.05) { quita.add(p); this.retirados.push(p); continue; }
        const F = p.front, A = F[0], B = F[F.length - 1], mz = p.args || F.length > 2 ? F[F.length >> 1] : [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], c2 = this.calles.cercano(mz[0], mz[1], 40, p.callejon ? (ch) => V3.TIPOS_VIA[ch.tipo].lotes : V3.viaFrente);
        if (c2 && c2.borde <= 14) continue;
        const r = p.manual ? this._parcelaManual(p.poly) : {}; if (r.p) { for (const k of ['front', 'rear', 'poly', 'nA', 'nB', 'tA', 'tB', 'd', 'nM', 'tM', 'dalta', 'frente', 'callejon']) p[k] = r.p[k]; continue; } /* ahora da a otra calle */
        quita.add(p); this.retirados.push(p);
      }
      if (quita.size) this._sacar(quita);
      this.version++; for (const f of this.onChange) f();
    }
    _sacar(quita) {
      for (const p of quita) { if (p.prev && p.prev.next === p) p.prev.next = null; if (p.next && p.next.prev === p) p.next.prev = null; }
      const rec = new Set(); for (const p of quita) if (p.rec) rec.add(p.rec); this.parcelas = this.parcelas.filter((p) => !quita.has(p)); if (rec.size) this.manuales = this.manuales.filter((r) => !rec.has(r)); this._indexar();
    }
    /* al deshacer una obra vuelven los lotes que quitó, con su zona y vacíos */
    reponer(lista) {
      let n = 0; for (const p of lista || []) {
        if (this.parcelas.includes(p) || this._cerca(p.cx, p.cz, 120).some((q) => insidePoly(q.poly, p.cx, p.cz) || insidePoly(p.poly, q.cx, q.cz))) continue; /* un roce entre vecinos ya existía antes de la obra */
        p.estado = 'vacio'; p.b = null; p.prev = p.next = null; this.parcelas.push(p); if (p.rec) this.manuales.push(p.rec); this._unificar(p, (p.zona << 2) | p.dens, (p.reg << 2) | p.estilo); n++;
      }
      if (n) { this._indexar(); this.version++; for (const f of this.onChange) f(); } return n;
    }
    /* reparto inicial al abrir una ciudad. Las partidas nuevas traen sus lotes guardados; en las viejas se deducen de la trama de zonas, como cuando se hicieron */
    _generar() {
      this.dbg = { runs: 0, corto: 0, fino: 0, chica: 0 }; const mask = this._mascara(); this.mask = mask; const nuevas = [];
      if (this._guardadas) { for (const p of this._guardadas) if (p.zv) this._unificar(p, p.zv, p.ze); nuevas.push(...this._guardadas); } else if (this.zon.some((v) => v > 3)) this._deducir(mask, nuevas);
      this._guardadas = null; this._insertarManuales(nuevas);
      for (let i = nuevas.length - 1; i >= 0; i--) { const q = nuevas[i]; if (!q.manual && !(this._zonaDe(q).v >> 2)) nuevas.splice(i, 1); }
      for (const p of nuevas) p.id = this.nid++;
      this.parcelas = nuevas; this._asignar(); this.version++; for (const f of this.onChange) f();
    }
    _deducir(mask, nuevas) {
      const free0 = new Uint8Array(G * G), road = new Uint8Array(G * G);
      for (let k = 0; k < mask.length; k++) { free0[k] = mask[k] === 0 ? 0 : 1; road[k] = mask[k] === 1 ? 1 : 0; } /* free0 aquí = fuentes de "no libre" */
      if (!this.antigua) this._cuadras(mask, nuevas, free0); /* las manzanas cerradas por calles se reparten enteras (parcelario.js); lo demás, por tramos de fachada */
      const thr = (RHO / RC) * 3, dNo = dt(free0, G), er = new Uint8Array(G * G);
      for (let k = 0; k < er.length; k++) er[k] = dNo[k] >= thr ? 1 : 0;
      const dEr = dt(er, G), free = new Uint8Array(G * G);
      for (let k = 0; k < free.length; k++) free[k] = dEr[k] <= thr && mask[k] === 0 ? 1 : 0;
      this.free = free;
      const dRoad = dt(road, G), bandMax = (34 / RC) * 3, label = new Int32Array(G * G); let nl = 0;
      for (let k = 0; k < label.length; k++) {
        if (!free[k] || dRoad[k] > bandMax || label[k]) continue;
        nl++; const st = [k]; label[k] = nl;
        while (st.length) { const c = st.pop(), i = c % G, j = (c / G) | 0; for (const n of [i > 0 ? c - 1 : -1, i < G - 1 ? c + 1 : -1, j > 0 ? c - G : -1, j < G - 1 ? c + G : -1]) if (n >= 0 && free[n] && !label[n] && dRoad[n] <= bandMax) { label[n] = nl; st.push(n); } }
      }
      this.label = label; this.nLabels = nl; this.dRoad = dRoad;
      /* contornos → runs de fachada → parcelas */
      for (let ring of anillos(free, G)) {
        let pts = ring.map(([hx, hz]) => [(hx / 2 + 0.5) * RC, (hz / 2 + 0.5) * RC]);
        for (let it = 0; it < 2; it++) { const n = pts.length; pts = pts.map((p, i) => { const a = pts[(i + n - 2) % n], b = pts[(i + n - 1) % n], c = pts[(i + 1) % n], d = pts[(i + 2) % n]; return [(a[0] + 2 * b[0] + 6 * p[0] + 2 * c[0] + d[0]) / 12, (a[1] + 2 * b[1] + 6 * p[1] + 2 * c[1] + d[1]) / 12]; }); }
        /* orientación: el interior libre debe quedar a la izquierda del avance en (x,z) → normal (tz,-tx)... se decide con una prueba */
        const test = (sg) => { let ok = 0; for (let i = 0; i < pts.length; i += 7) { const a = pts[i], b = pts[(i + 1) % pts.length]; let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; const px = a[0] + sg * -tz * 2.5, pz = a[1] + sg * tx * 2.5, ii = (px / RC) | 0, jj = (pz / RC) | 0; if (ii >= 0 && jj >= 0 && ii < G && jj < G && free[jj * G + ii]) ok++; } return ok; };
        const sg = test(1) >= test(-1) ? 1 : -1;
        const n = pts.length, front = new Array(n);
        for (let i = 0; i < n; i++) { const [x, z] = pts[i]; let f = false; for (let a = 0; a < 8 && !f; a++) { const px = x + Math.cos(a * 0.785) * 4.4, pz = z + Math.sin(a * 0.785) * 4.4, ii = (px / RC) | 0, jj = (pz / RC) | 0; if (ii >= 0 && jj >= 0 && ii < G && jj < G && mask[jj * G + ii] === 1) f = true; } front[i] = f; }
        const all = front.every(Boolean); if (!front.some(Boolean)) continue;
        let start = 0; if (!all) { while (!(front[start] && !front[(start + n - 1) % n])) start++; }
        let cur = [], runs = [];
        for (let q = 0; q < n; q++) { const i = (start + q) % n; if (front[i]) cur.push(pts[i]); else { if (cur.length) runs.push(cur); cur = []; } }
        if (cur.length) runs.push(cur);
        for (const run of runs) { this.dbg.runs++; this._run(run, sg, all, nuevas); }
      }
      this._sinChoques(nuevas);
      this._rellenar(nuevas);
      this._sinChoques(nuevas);
    }

    _cuadras(mask, nuevas, free0) {
      const lib = new Uint8Array(G * G); for (let k = 0; k < lib.length; k++) lib[k] = mask[k] === 0 || mask[k] === 4 ? 1 : 0; let nb = 0;
      const zonaEn = (x, z) => { const cnt = {}; let b = 0, bc = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const a = V3.clamp((x / ZC | 0) + i * 2, 0, ZW - 1), c = V3.clamp((z / ZC | 0) + j * 2, 0, ZW - 1), v = this.zon[c * ZW + a]; if (v >> 2 && (cnt[v] = (cnt[v] || 0) + 1) > bc) { bc = cnt[v]; b = v; } } return b; };
      for (const ring of anillos(lib, G)) {
        const C = ring.map(([a, b]) => [(a / 2 + 0.5) * RC, (b / 2 + 0.5) * RC]), ar = Math.abs(area(C)); if (ar < 350 || ar > 115000) continue;
        let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of C) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
        const cel = []; let den = 0, zo = 0; for (let j = Math.floor(z0 / RC); j <= Math.ceil(z1 / RC); j++) for (let i = Math.floor(x0 / RC); i <= Math.ceil(x1 / RC); i++) if (i >= 0 && j >= 0 && i < G && j < G && insidePoly(C, (i + 0.5) * RC, (j + 0.5) * RC)) { const k = j * G + i; cel.push(k); if (lib[k]) den++; if (this.zon[Math.min(ZW - 1, (j * RC / ZC) | 0) * ZW + Math.min(ZW - 1, (i * RC / ZC) | 0)] >> 2) zo++; }
        if (den < cel.length * 0.85 || !zo) continue; /* es un hueco (lago, rotonda) o nadie ha zonificado ahí */
        const h = ((Math.imul(Math.round(C[0][0]) + 7, 73856093) ^ Math.imul(Math.round(C[0][1]) + 3, 19349663)) >>> 0) / 4294967296;
        const L = this.repartirManzana(ring.map(([a, b]) => [(a / 2 + 0.5) * RC, (b / 2 + 0.5) * RC]), (x, z) => { const v = zonaEn(x, z); return v ? V3.anchoLote(v >> 2, v & 3, h) : 20; }, this.manuales.map((r) => r.poly).filter((P) => P[0][0] > x0 - 90 && P[0][0] < x1 + 90 && P[0][1] > z0 - 90 && P[0][1] < z1 + 90)); if (!L || !L.length) continue;
        nb++; const un = L.length > 2 && L.every((p, i) => { const q = L[(i + 1) % L.length], A = p.front[p.front.length - 1], B = q.front[0]; return Math.hypot(A[0] - B[0], A[1] - B[1]) < 62; });
        L.forEach((p, i) => { p.bloque = 500000 + nb; p.mz = L.contorno; if (un) { p.next = L[(i + 1) % L.length]; p.next.prev = p; } nuevas.push(p); });
        for (const k of cel) free0[k] = 1; /* esta manzana ya está repartida */
      }
      this.dbg.cuadras = nb;
    }

    /* ---------- lotes dibujados a mano ---------- */
    /* ¿se tocan dos polígonos? (muestreo cada 3 m del primero dentro del segundo) */
    _solapan(A, B) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of A) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
      let b0 = 1e9, b1 = -1e9, c0 = 1e9, c1 = -1e9; for (const q of B) { b0 = Math.min(b0, q[0]); b1 = Math.max(b1, q[0]); c0 = Math.min(c0, q[1]); c1 = Math.max(c1, q[1]); }
      if (b0 > x1 || b1 < x0 || c0 > z1 || c1 < z0) return false;
      for (let x = Math.max(x0, b0); x <= Math.min(x1, b1); x += 3) for (let z = Math.max(z0, c0); z <= Math.min(z1, c1); z += 3) if (insidePoly(A, x, z) && insidePoly(B, x, z)) return true;
      return false;
    }
    /* convierte un contorno en una parcela con frente (la arista más cercana a una calle); devuelve {p} o {motivo} */
    _parcelaManual(poly0, guardado, forzar) {
      const poly = poly0.map((q) => [q[0], q[1]]), n = poly.length; if (n < 3) return { motivo: 'Faltan puntos' };
      const ar = Math.abs(area(poly)); if (ar < 70) return { motivo: 'El lote es demasiado pequeño (mínimo 70 m²)' }; if (ar > 16000) return { motivo: 'El lote es demasiado grande' };
      if (!simple(poly)) return { motivo: 'El contorno se cruza a sí mismo' };
      if (this.mask) { /* debe estar sobre terreno libre: ni calle, ni agua, ni servicios, ni terreno sin comprar */
        let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of poly) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
        let tot = 0, mal = 0, razon = 0; /* rozar la acera medio metro pesa más en un lote corto: la tolerancia crece al bajar el área */ for (let x = x0; x <= x1; x += 2.5) for (let z = z0; z <= z1; z += 2.5) { if (!insidePoly(poly, x, z)) continue; tot++; const i = (x / RC) | 0, j = (z / RC) | 0; const mk = i >= 0 && j >= 0 && i < G && j < G ? this.mask[j * G + i] : 3; if (mk !== 0) { mal++; razon = Math.max(razon, mk === 5 ? 1 : mk); } }
        if (tot && mal / tot > (guardado ? 0.45 : 0) + (razon === 1 ? V3.clamp(3.4 / Math.sqrt(ar), 0.15, 0.26) : 0.08)) return { motivo: razon === 1 ? 'El lote pisa una calle o su acera' : razon === 4 ? 'El lote pisa un servicio' : 'El lote cae sobre agua, pendiente o terreno sin comprar' };
        if (!guardado && V3.Estructura) { const ve = V3.Estructura.vanoLibre(poly); if (ve) return { motivo: ve }; } /* el puente de arriba necesita pilares */
      }
      let best = -1, bd = 1e9, vf = V3.viaFrente, callejon = false;
      const busca = () => { for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 4) continue; const c = this.calles.cercano((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 40, vf); const d = c ? c.borde : 1e9; if (d < bd - (best >= 0 ? 0.8 : 0)) { bd = d; best = i; } } }; busca(); /* en una esquina manda el primer lado: el frente que eligió quien lo trazó */
      /* el frente nunca da a un callejón. Un lote guardado de antes que solo tiene callejón se conserva, pero no se vuelve a construir en él */
      if ((best < 0 || bd > 14) && !forzar) { best = -1; bd = 1e9; vf = (ch) => V3.TIPOS_VIA[ch.tipo].lotes; busca(); if (best >= 0 && bd <= 14) { if (!guardado) return { motivo: 'El lote solo da a un callejón: el frente necesita una calle (por el callejón van el servicio y la basura)' }; callejon = true; } }
      if (forzar) { best = 0; bd = 0; } /* girar: el frente es el primer lado, tal cual */
      if (best < 0 || bd > 14) return { motivo: 'Un lado del lote debe dar a una calle (a menos de 14 m)' };
      const P = poly.slice(best).concat(poly.slice(0, best)), A = P[0], B = P[1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), t = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
      let cx = 0, cz = 0; for (const q of P) { cx += q[0]; cz += q[1]; } cx /= n; cz /= n;
      let nr = [-t[1], t[0]]; if ((cx - A[0]) * nr[0] + (cz - A[1]) * nr[1] < 0) nr = [t[1], -t[0]];
      let d = 0; for (const q of P) d = Math.max(d, (q[0] - A[0]) * nr[0] + (q[1] - A[1]) * nr[1]);
      if (d < 6) return { motivo: 'El lote es demasiado poco profundo' };
      const front = [A, B], rear = P.slice(2);
      return { p: { args: null, id: 0, front, rear, poly: P, area: ar, nA: nr, nB: nr, tA: t, tB: t, cx, cz, esq: false, d, nM: nr, tM: t, dalta: d * 0.62, cerrado: false, zona: 0, dens: 0, estilo: 0, reg: 0, estado: 'vacio', b: null, frente: L, bloque: 0, prev: null, next: null, manual: true, callejon } };
    }
    /* ¿hay un edificio guardado sobre este contorno? ocupadas = centros de los lotes con edificio de la partida que se abre */
    _ocupado(poly) { let x = 0, z = 0; for (const q of poly) { x += q[0]; z += q[1]; } x /= poly.length; z /= poly.length; return (this.ocupadas || []).some((q) => Math.abs(q[0] - x) < 0.03 && Math.abs(q[1] - z) < 0.03); }
    _insertarManuales(nuevas) {
      if (!this.manuales.length) return;
      const ok = [];
      for (const rec of this.manuales) {
        let r = this._parcelaManual(rec.poly, true); if (!r.p && this._ocupado(rec.poly)) r = this._parcelaManual(rec.poly, true, true); /* se quedó sin calle pero tiene un edificio: se conserva, como durante la partida */ if (!r.p) continue; /* la calle nueva lo invalida: se descarta */
        let choca = false; for (const q of ok) if (insidePoly(q.p.poly, r.p.cx, r.p.cz) || insidePoly(r.p.poly, q.p.cx, q.p.cz)) { choca = true; break; } if (choca) continue; /* al guardar se redondea: un roce con el vecino no borra el lote */
        r.p.rec = rec; ok.push({ p: r.p, rec });
      }
      this.manuales = ok.map((q) => q.rec);
      for (const { p } of ok) {
        for (let i = nuevas.length - 1; i >= 0; i--) { const q = nuevas[i]; if (q.manual || Math.hypot(q.cx - p.cx, q.cz - p.cz) > 120) continue; /* dos dibujados que solo se rozan por el redondeo conviven */ if (insidePoly(p.poly, q.cx, q.cz) || insidePoly(q.poly, p.cx, p.cz) || this._solapan(q.poly, p.poly)) nuevas.splice(i, 1); }
        nuevas.push(p);
      }
    }
    /* añade lotes a mano (lista de contornos) y los zonifica; devuelve {n, motivo, cambiadas} */
    añadirLotes(polys, zona, dens, estilo) {
      const nuevos = [];
      for (const poly of polys) {
        const r = this._parcelaManual(poly); if (!r.p) return { n: 0, motivo: r.motivo, cambiadas: [] };
        for (const q of this.parcelas) if (q.estado !== 'vacio' && this._solapan(r.p.poly, q.poly)) return { n: 0, motivo: 'Ya hay un edificio en ese terreno', cambiadas: [] };
        for (const q of nuevos) if (this._solapan(q.p.poly, r.p.poly)) return { n: 0, motivo: 'Los lotes se solapan entre sí', cambiadas: [] };
        nuevos.push({ p: r.p, rec: { poly: poly.map((q) => [+q[0].toFixed(2), +q[1].toFixed(2)]) } });
      }
      /* un lote dibujado no cambia calles ni terreno: basta quitar las parcelas libres que tapa y añadirlo (antes se recalculaba toda la ciudad con cada lote) */
      for (const q of nuevos) this.manuales.push(q.rec);
      for (const { p, rec } of nuevos) {
        p.rec = rec; this.parcelas = this.parcelas.filter((q) => {
          if (Math.hypot(q.cx - p.cx, q.cz - p.cz) > 120 || !(insidePoly(p.poly, q.cx, q.cz) || insidePoly(q.poly, p.cx, p.cz) || this._solapan(q.poly, p.poly))) return true;
          if (q.prev && q.prev.next === q) q.prev.next = null; if (q.next && q.next.prev === q) q.next.prev = null; if (q.manual) this.manuales = this.manuales.filter((r) => r !== q.rec); return false;
        });
        p.id = this.nid++; p.bloque = this._bloqueDe(p); this.parcelas.push(p);
      }
      this._indexar(); this.version++; for (const f of this.onChange) f();
      const cambiadas = []; for (const q of nuevos) { const p = this.parcelas.find((x) => x.rec === q.rec); if (p) this._pintarParcela(p, zona, dens, estilo, cambiadas); }
      return { n: nuevos.length, cambiadas };
    }
    /* quita el lote a mano bajo el punto (solo si está vacío) */
    quitarLote(x, z) {
      const p = this.parcelas.find((q) => q.manual && insidePoly(q.poly, x, z)); if (!p) return { n: 0, motivo: 'Aquí no hay un lote dibujado a mano' };
      if (p.estado !== 'vacio') return { n: 0, motivo: 'Tiene un edificio: demuélelo primero' };
      this._limpiarCeldas(p); this._sacar(new Set([p])); this.version++; for (const f of this.onChange) f(); return { n: 1 };
    }
    /* normal interior a la izquierda con signo sg: n = sg*(-tz, tx) */
    _run(P, sg, cerrado, out) {
      if (P.length < 5) return;
      const n = P.length, s = [0]; for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      const L = s[n - 1]; if (L < 12) { this.dbg.corto++; return; }
      const tan = P.map((p, i) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(n - 1, i + 2)]; const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; });
      const nor = tan.map((t) => [sg * -t[1], sg * t[0]]);
      const hd = tan.map((t) => Math.atan2(t[1], t[0]));
      const turn = new Float32Array(n); for (let i = 1; i < n; i++) { let d = hd[i] - hd[i - 1]; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; turn[i] = d; }
      /* tramos de esquina: giro sostenido > 0,05 rad/m acumulando ≥ 0,7 rad */
      const corner = []; let i = 1;
      while (i < n) {
        const dsd = (k) => Math.abs(turn[k]) / Math.max(0.5, s[k] - s[k - 1]);
        if (sg * turn[i] > 0 && dsd(i) > 0.05) { let j = i, tot = 0; while (j < n && dsd(j) > 0.035) { tot += turn[j]; j++; } if (sg * tot > 0.7) corner.push([Math.max(0, i - 2), Math.min(n - 1, j + 1)]); i = j + 1; } else i++;
      }
      /* se parte la polilínea en tramos normales y esquinas */
      const trozos = []; let pos = 0;
      for (const [a, b] of corner) { if (a > pos + 1) trozos.push({ a: pos, b: a, esq: false }); trozos.push({ a: Math.max(a, pos), b, esq: true }); pos = b; }
      if (pos < n - 1) trozos.push({ a: pos, b: n - 1, esq: false });
      /* el borde sale de una trama de 2 m y ondula: los tramos casi rectos se enderezan, y las fachadas quedan alineadas */
      P = P.slice(); if (!this.antigua) for (const t of trozos) if (!t.esq) enderezar(P, t.a, t.b, 1.1);
      for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 2)], b = P[Math.min(n - 1, i + 2)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; if (corner.some((c) => i >= c[0] && i <= c[1])) continue; tan[i] = [dx / l, dz / l]; nor[i] = [sg * -dz / l, sg * dx / l]; }
      const rndB = V3.rng(Math.round((P[0][0] + this.mundo.sx * V3.CFG.PSZ) * 7 + (P[0][1] + this.mundo.sy * V3.CFG.PSZ) * 13)); /* semilla en coordenadas de región: no cambia si el mapa se desplaza al ampliarlo */
      const parcelasRun = [];
      for (const t of trozos) {
        const len = s[t.b] - s[t.a]; if (len < 6) continue;
        let k = 1;
        let fr = null;
        if (!t.esq) {
          if (cerrado) { /* manzana completa: anchos variables 14-26 m, como una parcelación real */
            k = Math.max(1, Math.round(len / 20)); const w = []; let sw = 0; for (let q = 0; q < k; q++) { const v = 0.55 + rndB() * 0.9; w.push(v); sw += v; }
            fr = []; let acc = 0; for (let q = 0; q < k - 1; q++) { acc += w[q] / sw; fr.push(acc); }
          } else k = Math.max(1, Math.round(len / (9 + rndB() * 2))); /* abierta: cuadritos pequeños */
        }
        const idx = [t.a]; for (let q = 1; q < k; q++) { const target = s[t.a] + (fr ? len * fr[q - 1] : (len * q) / k); let ii = idx[idx.length - 1]; while (ii < t.b && s[ii] < target) ii++; idx.push(ii); } idx.push(t.b);
        for (let q = 0; q < idx.length - 1; q++) { if (idx[q + 1] - idx[q] < 2) continue; const p = this._parcela(P, nor, tan, idx[q], idx[q + 1], t.esq, cerrado); if (p) { parcelasRun.push(p); } }
      }
      for (let q = 0; q < parcelasRun.length; q++) { parcelasRun[q].prev = parcelasRun[q - 1] || (cerrado ? parcelasRun[parcelasRun.length - 1] : null); parcelasRun[q].next = parcelasRun[q + 1] || (cerrado ? parcelasRun[0] : null); out.push(parcelasRun[q]); }
    }
    /* las parcelas no se solapan: la que choca se recorta en profundidad (las de esquina tienen prioridad) */
    _sinChoques(L) {
      const pip = (x, z, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > z) !== (b[1] > z) && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
      const bb = (p) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of p.poly) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); } p.bb = [x0, z0, x1, z1]; };
      const muestras = (p) => { if (p._m) return p._m; const m = []; for (let x = p.bb[0] + 0.5; x < p.bb[2]; x += 1) for (let z = p.bb[1] + 0.5; z < p.bb[3]; z += 1) if (pip(x, z, p.poly)) m.push([x, z]); p._m = m; return m; };
      for (let it = 0; it < 6; it++) {
        let cambio = false; for (const p of L) if (!p.bb || p.rehecha) { bb(p); p.rehecha = false; p._m = null; }
        const grid = new Map(); L.forEach((p, i) => { for (let gx = (p.bb[0] / 24) | 0; gx <= (p.bb[2] / 24) | 0; gx++) for (let gz = (p.bb[1] / 24) | 0; gz <= (p.bb[3] / 24) | 0; gz++) { const k = gx + ',' + gz; (grid.get(k) || grid.set(k, []).get(k)).push(i); } });
        const vistos = new Set();
        for (const lst of grid.values()) for (let u = 0; u < lst.length; u++) for (let v = u + 1; v < lst.length; v++) {
          const key = lst[u] * 100000 + lst[v]; if (vistos.has(key)) continue; vistos.add(key);
          const A = L[lst[u]], B = L[lst[v]]; if (!A || !B || A.muerta || B.muerta) continue;
          if (A.bb[0] > B.bb[2] || B.bb[0] > A.bb[2] || A.bb[1] > B.bb[3] || B.bb[1] > A.bb[3]) continue;
          const mA = muestras(A); let n = 0; const ba = A.bb, bq = B.bb; for (const q of mA) if (q[0] >= bq[0] && q[0] <= bq[2] && q[1] >= bq[1] && q[1] <= bq[3] && pip(q[0], q[1], B.poly)) n++;
          if (n < 2) { const mB = muestras(B); for (const q of mB) if (q[0] >= ba[0] && q[0] <= ba[2] && q[1] >= ba[1] && q[1] <= ba[3] && pip(q[0], q[1], A.poly)) n++; if (n < 2) continue; } /* también si B queda dentro de A */
          const X = A.relleno && !B.relleno ? A : B.relleno && !A.relleno ? B : (A.esq && !B.esq) ? B : (B.esq && !A.esq) ? A : (A.area < B.area ? A : B);
          if (X.relleno && !X.args) { /* sobrante: se encoge hacia su centro hasta dejar de chocar */
            const sc = (pt) => [X.cx + (pt[0] - X.cx) * 0.84, X.cz + (pt[1] - X.cz) * 0.84]; X.poly = X.poly.map(sc); X.front = X.front.map(sc); X.rear = X.rear.map(sc); X.area = Math.abs(area(X.poly)); X.d *= 0.84; X.frente *= 0.84; X.rehecha = true; X._m = null; if (X.area < 45) X.muerta = true; cambio = true; continue;
          }
          const nd = X.d * 0.72, q = (nd < 7 || !X.args) ? null : this._parcela(...X.args, nd);
          if (!q) { X.muerta = true; } else { const pv = X.prev, nx = X.next, id = X.id; Object.assign(X, q, { prev: pv, next: nx, id, rehecha: true, _m: null }); }
          cambio = true;
        }
        if (!cambio) break;
      }
      for (let i = L.length - 1; i >= 0; i--) if (L[i].muerta) { const p = L[i]; if (p.prev && p.prev.next === p) p.prev.next = p.next; if (p.next && p.next.prev === p) p.next.prev = p.prev; L.splice(i, 1); }
    }
    /* terrenos sobrantes (interiores, cuñas, restos junto a calles incompletas): cada metro cuenta → se convierten en parcelas propias */
    _rellenar(L) {
      const free = this.free, label = this.dRoad, mask = this.mask; if (!free || !label) return;
      const pip = (x, z, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > z) !== (b[1] > z) && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
      const cov = new Uint8Array(G * G), cubrir = (p) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of p.poly) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); } for (let j = Math.max(0, (z0 / RC) | 0); j <= Math.min(G - 1, (z1 / RC) | 0); j++) for (let i = Math.max(0, (x0 / RC) | 0); i <= Math.min(G - 1, (x1 / RC) | 0); i++) if (!cov[j * G + i] && pip((i + 0.5) * RC, (j + 0.5) * RC, p.poly)) cov[j * G + i] = 1; };
      for (const p of L) cubrir(p);
      let sob = new Uint8Array(G * G); for (let k = 0; k < sob.length; k++) sob[k] = free[k] && label[k] <= (70 / RC) * 3 && !cov[k] ? 1 : 0;
      for (let pass = 0; pass < 1; pass++) { const e = new Uint8Array(sob); for (let j = 1; j < G - 1; j++) for (let i = 1; i < G - 1; i++) { const k = j * G + i; if (sob[k] && !(sob[k - 1] && sob[k + 1] && sob[k - G] && sob[k + G])) e[k] = 0; } sob = e; }
      const seen = new Uint8Array(G * G); let creadas = 0;
      const orden = new Float64Array(G * G), ordenar = (cells, f) => { for (const c of cells) orden[c] = f(c); return Int32Array.from(cells).sort((a, b) => orden[a] - orden[b]); }; /* la proyección se calcula una vez por celda */
      const procesar = (cells, prof) => {
        if (creadas >= 600 * (G * RC / 1280) * (G * RC / 1280)) return; /* tope por parcela de región: un mapa ampliado admite más */
        if (cells.length < 5) return;
        let mx = 0, mz = 0; for (const c of cells) { mx += ((c % G) + 0.5) * RC; mz += (((c / G) | 0) + 0.5) * RC; } mx /= cells.length; mz /= cells.length;
        let sxx = 0, szz = 0, sxz = 0; for (const c of cells) { const dx = ((c % G) + 0.5) * RC - mx, dz = (((c / G) | 0) + 0.5) * RC - mz; sxx += dx * dx; szz += dz * dz; sxz += dx * dz; }
        const ang = 0.5 * Math.atan2(2 * sxz, sxx - szz), ux = Math.cos(ang), uz = Math.sin(ang), vx = -uz, vz = ux;
        let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const c of cells) { const dx = ((c % G) + 0.5) * RC - mx, dz = (((c / G) | 0) + 0.5) * RC - mz, u = dx * ux + dz * uz, v = dx * vx + dz * vz; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
        u0 -= RC; u1 += RC; v0 -= RC; v1 += RC;
        const P = (u, v) => [mx + ux * u + vx * v, mz + uz * u + vz * v];
        const ok = (q) => { const i = (q[0] / RC) | 0, j = (q[1] / RC) | 0; return i >= 0 && j >= 0 && i < G && j < G && free[j * G + i] && !cov[j * G + i]; };
        /* el rectángulo se encoge hasta que casi todo su interior sea realmente terreno libre */
        let rect = null;
        for (let f = 0; f < 6 && !rect; f++) {
          const k = 1 - f * 0.08, cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, hu = ((u1 - u0) / 2) * k, hv = ((v1 - v0) / 2) * k;
          let tot = 0, bad = 0; for (let a = -1; a <= 1.01; a += 0.25) for (let b = -1; b <= 1.01; b += 0.25) { tot++; if (!ok(P(cu + a * hu, cv + b * hv))) bad++; }
          if (bad / tot < 0.12) rect = [cu - hu, cu + hu, cv - hv, cv + hv];
        }
        if (!rect) { /* forma irregular: se parte en dos por el eje largo y se prueba cada mitad */
          if (cells.length > 16 && prof < 7) { const proj = (c) => (((c % G) + 0.5) * RC - mx) * (u1 - u0 >= v1 - v0 ? ux : vx) + ((((c / G) | 0) + 0.5) * RC - mz) * (u1 - u0 >= v1 - v0 ? uz : vz); const sorted = ordenar(cells, proj), h = sorted.length >> 1; procesar(sorted.slice(0, h), prof + 1); procesar(sorted.slice(h), prof + 1); }
          return;
        }
        if (cells.length > 16 && prof < 7 && (rect[1] - rect[0]) * (rect[3] - rect[2]) > 900) { const proj = (c) => (((c % G) + 0.5) * RC - mx) * (u1 - u0 >= v1 - v0 ? ux : vx) + ((((c / G) | 0) + 0.5) * RC - mz) * (u1 - u0 >= v1 - v0 ? uz : vz); const sorted = ordenar(cells, proj), h = sorted.length >> 1; procesar(sorted.slice(0, h), prof + 1); procesar(sorted.slice(h), prof + 1); return; }
        const C = [P(rect[0], rect[2]), P(rect[1], rect[2]), P(rect[1], rect[3]), P(rect[0], rect[3])];
        if (Math.abs(area(C)) < 30) return;
        /* frente = lado más cercano a una calle */
        let best = 0, bd = 1e9;
        for (let e = 0; e < 4; e++) { const A = C[e], B = C[(e + 1) % 4], mxp = (A[0] + B[0]) / 2, mzp = (A[1] + B[1]) / 2, ex = B[0] - A[0], ez = B[1] - A[1], l = Math.hypot(ex, ez) || 1; let nx = ez / l, nz = -ex / l; if (nx * (mx - mxp) + nz * (mz - mzp) < 0) { nx = -nx; nz = -nz; } let dd = 90; for (let t = 1; t < 90; t += 2) { const px = mxp - nx * t, pz = mzp - nz * t, i = (px / RC) | 0, j = (pz / RC) | 0; if (i < 0 || j < 0 || i >= G || j >= G) break; if (cov[j * G + i] && !free[j * G + i]) break; if (cov[j * G + i] && t > 2) break; /* otra parcela tapa el camino: no hay acceso directo */ if (mask[j * G + i] === 1) { dd = t; break; } } if (dd < bd) { bd = dd; best = e; } }
        const A = C[best], B = C[(best + 1) % 4], R2 = C[(best + 2) % 4], R3 = C[(best + 3) % 4], ex = B[0] - A[0], ez = B[1] - A[1], l = Math.hypot(ex, ez) || 1; let nx = ez / l, nz = -ex / l; if (nx * (mx - (A[0] + B[0]) / 2) + nz * (mz - (A[1] + B[1]) / 2) < 0) { nx = -nx; nz = -nz; }
        if (bd > 9) return; /* sin calle que conecte: la parcela ni existe */
        const poly = [A, B, R2, R3], d = Math.hypot(R3[0] - A[0], R3[1] - A[1]), tx = ex / l, tz = ez / l;
        const p = { args: null, id: 0, front: [A, B], rear: [R2, R3], poly, area: Math.abs(area(poly)), nA: [nx, nz], nB: [nx, nz], tA: [tx, tz], tB: [tx, tz], cx: mx, cz: mz, esq: false, d, nM: [nx, nz], tM: [tx, tz], relleno: true, sinAcceso: bd > 12, motivo: bd > 12 ? 'sin calle que llegue hasta ella' : '', cerrado: false, zona: 0, dens: 0, estilo: 0, reg: 0, estado: 'vacio', b: null, frente: l, bloque: 0, prev: null, next: null };
        L.push(p); cubrir(p); creadas++;
            };
      for (let k0 = 0; k0 < sob.length; k0++) {
        if (!sob[k0] || seen[k0]) continue;
        const cells = [], st = [k0]; seen[k0] = 1;
        while (st.length) { const c = st.pop(); cells.push(c); const i = c % G, j = (c / G) | 0; for (const n of [i > 0 ? c - 1 : -1, i < G - 1 ? c + 1 : -1, j > 0 ? c - G : -1, j < G - 1 ? c + G : -1]) if (n >= 0 && sob[n] && !seen[n]) { seen[n] = 1; st.push(n); } }
        procesar(cells, 0);
      }
      this.dbg.relleno = creadas;
    }
    _libre(x, z, nx, nz) { /* profundidad libre en la dirección interior y si el muro del fondo es otra fachada */
      let d = 1; const free = this.free;
      for (; d < 70; d += 1) { const px = x + nx * d, pz = z + nz * d, i = (px / RC) | 0, j = (pz / RC) | 0; if (i < 0 || j < 0 || i >= G || j >= G || !free[j * G + i]) break; }
      const px = x + nx * (d + 3), pz = z + nz * (d + 3), i = (px / RC) | 0, j = (pz / RC) | 0;
      const opp = i >= 0 && j >= 0 && i < G && j < G && this.mask[j * G + i] === 1;
      return { d: d - 1, opp };
    }
    _parcela(P, nor, tan, a, b, esq, cerrado, dcap) {
      const A = P[a], B = P[b], nA = nor[a], nB = nor[b], nM = nor[(a + b) >> 1];
      const fl = [this._libre(A[0], A[1], nA[0], nA[1]), this._libre((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, nM[0], nM[1]), this._libre(B[0], B[1], nB[0], nB[1])];
      const an = this.antigua; let d = cerrado ? (an ? 26 : DMAX) : an ? 18 : 26; for (const f of fl) d = Math.min(d, f.opp ? f.d * (an && cerrado ? 0.4 : 0.5) - 0.3 : f.d - 0.8); /* las dos filas de la cuadra se tocan por el fondo: no queda un hueco de monte en el medio */
      if (dcap) d = Math.min(d, dcap);
      if (d < 7) { this.dbg.fino++; return null; }
      const front = P.slice(a, b + 1); if (front.length < 2) return null;
      let rear;
      if (esq) {
        const rA = [A[0] + nA[0] * d, A[1] + nA[1] * d], rB = [B[0] + nB[0] * d, B[1] + nB[1] * d];
        let Q = lineInter(rB, tan[b], rA, tan[a]); const mid = [(rA[0] + rB[0]) / 2, (rA[1] + rB[1]) / 2];
        const okQ = (q) => { const i = (q[0] / RC) | 0, j = (q[1] / RC) | 0; return i >= 0 && j >= 0 && i < G && j < G && this.free[j * G + i]; };
        if (!Q || Math.hypot(Q[0] - mid[0], Q[1] - mid[1]) > d * 1.65 || !okQ(Q)) { this.dbg.esqNula = (this.dbg.esqNula || 0) + 1; return null; } /* sin esquina limpia: queda para el relleno */
        if (Math.hypot(rA[0] - rB[0], rA[1] - rB[1]) < 0.4 * Math.hypot(A[0] - B[0], A[1] - B[1])) { this.dbg.cono = (this.dbg.cono || 0) + 1; return null; } /* normales convergentes: cuña */
        rear = [rB, Q, rA];
      } else {
        rear = []; const step = Math.max(1, Math.floor(front.length / 4));
        for (let i = b; i >= a; i -= step) rear.push([P[i][0] + nor[i][0] * d, P[i][1] + nor[i][1] * d]);
        const last = rear[rear.length - 1], rA = [A[0] + nA[0] * d, A[1] + nA[1] * d]; if (Math.hypot(last[0] - rA[0], last[1] - rA[1]) > 0.2) rear.push(rA);
        rear[0] = [B[0] + nB[0] * d, B[1] + nB[1] * d];
      }
      const poly = front.concat(rear), ar = Math.abs(area(poly)); if (!simple(poly)) { this.dbg.cruzada = (this.dbg.cruzada || 0) + 1; return null; } if (ar < 70) { this.dbg.chica++; return null; }
      let cx = 0, cz = 0; for (const p of poly) { cx += p[0]; cz += p[1]; } cx /= poly.length; cz /= poly.length;
      return { args: [P, nor, tan, a, b, esq, cerrado], id: 0, front, rear, poly, area: ar, nA, nB, tA: tan[a], tB: tan[b], cx, cz, esq, d, nM, tM: tan[(a + b) >> 1], dalta: (() => { let q = an ? 30 : 36; for (const f of fl) q = Math.min(q, f.opp ? f.d * (an ? 0.62 : 0.5) - 0.3 : f.d - 0.8); return Math.max(q, d); })(), cerrado: !!cerrado, zona: 0, dens: 0, estilo: 0, reg: 0, estado: 'vacio', b: null, frente: Math.hypot(B[0] - A[0], B[1] - A[1]), bloque: 0, prev: null, next: null };
    }
    /* zona de una parcela: la que domina entre las celdas de 4 m que caen dentro de su polígono (no solo la del centro) */
    _zonaDe(p) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of p.poly) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
      const cnt = new Map(); let n = 0;
      for (let j = Math.floor(z0 / ZC); j <= Math.ceil(z1 / ZC); j++) for (let i = Math.floor(x0 / ZC); i <= Math.ceil(x1 / ZC); i++) {
        if (i < 0 || j < 0 || i >= ZW || j >= ZW || !insidePoly(p.poly, (i + 0.5) * ZC, (j + 0.5) * ZC)) continue;
        const k = j * ZW + i, key = this.zon[k] * 4294967296 + this.est[k]; cnt.set(key, (cnt.get(key) || 0) + 1); n++;
      }
      if (!n) { const k = V3.clamp((p.cz / ZC) | 0, 0, ZW - 1) * ZW + V3.clamp((p.cx / ZC) | 0, 0, ZW - 1); return { v: this.zon[k], est: this.est[k] }; }
      let best = 0, bc = -1; for (const [key, c] of cnt) if (c > bc || (c === bc && key > best)) { bc = c; best = key; } /* empate: gana la zonificada */
      return { v: Math.floor(best / 4294967296), est: best % 4294967296 };
    }
    _limpiarCeldas(p) { for (let j = Math.floor(Math.min(...p.poly.map((q) => q[1])) / ZC); j <= Math.ceil(Math.max(...p.poly.map((q) => q[1])) / ZC); j++) for (let i = Math.floor(Math.min(...p.poly.map((q) => q[0])) / ZC); i <= Math.ceil(Math.max(...p.poly.map((q) => q[0])) / ZC); i++) { if (i < 0 || j < 0 || i >= ZW || j >= ZW) continue; if (insidePoly(p.poly, (i + 0.5) * ZC, (j + 0.5) * ZC)) { this.zon[j * ZW + i] = 0; this.est[j * ZW + i] = 0; } } }
    /* índice espacial: cuadrícula de 32 m por centroide */
    _indexar() { const g = new Map(), pb = new Map(); for (const p of this.parcelas) { const k = ((p.cx / 32) | 0) + ',' + ((p.cz / 32) | 0); (g.get(k) || g.set(k, []).get(k)).push(p); if (p.bloque !== undefined) (pb.get(p.bloque) || pb.set(p.bloque, []).get(p.bloque)).push(p); } this._gp = g; this._pb = pb; }
    _cerca(x, z, r) { const g = this._gp, out = []; if (!g) return this.parcelas; const c = Math.ceil(r / 32), cx = (x / 32) | 0, cz = (z / 32) | 0; for (let a = -c; a <= c; a++) for (let b = -c; b <= c; b++) { const l = g.get((cx + a) + ',' + (cz + b)); if (l) for (const p of l) out.push(p); } return out; }
    /* manzana etiquetada más próxima a una celda sin etiqueta (el centro de la parcela puede caer sobre la banda de la calle) */
    _bloqueCerca(i, j) { for (let r = 1; r <= 8; r++) { let best = 0, bd = 1e9; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= G || y >= G) continue; const l = this.label[y * G + x], d = a * a + b * b; if (l && d < bd) { bd = d; best = l; } } if (best) return best; } return 0; }
    /* manzana de una parcela: la etiqueta del reparto inicial o, en los lotes dibujados, la casilla de 96 m donde están */
    _bloqueDe(p) { if (!p.manual && this.label) { const i = (p.cx / RC) | 0, j = (p.cz / RC) | 0, l = this.label[j * G + i] || this._bloqueCerca(i, j); if (l) return l; } return 1000000 + ((p.cx / 96) | 0) * 1000 + ((p.cz / 96) | 0); }
    _asignar() {
      for (const p of this.parcelas) {
        if (p.estado === 'vacio') {
          if (p.sinAcceso && (this.zon[V3.clamp((p.cz / ZC) | 0, 0, ZW - 1) * ZW + V3.clamp((p.cx / ZC) | 0, 0, ZW - 1)] >> 2)) this._limpiarCeldas(p); /* una parcela sin acceso no conserva su zona en la trama */
          const z = this._zonaDe(p); p.zona = z.v >> 2; p.dens = z.v & 3; p.estilo = z.est & 3; p.reg = z.est >> 2; this._unificar(p, z.v, z.est);
        }
        if (!p.bloque) p.bloque = this._bloqueDe(p);
      }
      this._indexar();
    }
    /* una parcela tiene una sola zona: todas las celdas de la trama bajo ella pasan a la zona elegida (sin mezclas de comercial e industrial) */
    _unificar(p, v, est) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of p.poly) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
      for (let j = Math.floor(z0 / ZC); j <= Math.ceil(z1 / ZC); j++) for (let i = Math.floor(x0 / ZC); i <= Math.ceil(x1 / ZC); i++) {
        if (i < 0 || j < 0 || i >= ZW || j >= ZW || !insidePoly(p.poly, (i + 0.5) * ZC, (j + 0.5) * ZC)) continue;
        const k = j * ZW + i; this.zon[k] = v; this.est[k] = v ? est || 0 : 0;
      }
    }
    /* ---------- pintar zonas ---------- */
    /* pincel circular; devuelve parcelas cuyo estado de zona cambió */
    pintar(x, z, r, zona, dens, estilo, soloVacias) {
      const cambiadas = [];
      for (let j = Math.floor((z - r) / ZC); j <= Math.ceil((z + r) / ZC); j++) for (let i = Math.floor((x - r) / ZC); i <= Math.ceil((x + r) / ZC); i++) {
        if (i < 0 || j < 0 || i >= ZW || j >= ZW) continue; if (Math.hypot((i + 0.5) * ZC - x, (j + 0.5) * ZC - z) > r) continue;
        if (zona && this.mask) { const mk = this.mask[(((j + 0.5) * ZC / RC) | 0) * G + (((i + 0.5) * ZC / RC) | 0)]; if (mk === 1 || mk === 2) continue; } /* no se zonifica sobre calles ni aceras */
        const k = j * ZW + i; this.zon[k] = zona ? (zona << 2) | dens : 0; this.est[k] = zona ? estilo || 0 : 0;
      }
      for (const p of this._cerca(x, z, r + 40)) {
        if (Math.hypot(p.cx - x, p.cz - z) > r + p.d) continue;
        if (p.estado !== 'vacio') continue;
        const q = this._zonaDe(p), v = q.v; this._unificar(p, v, q.est);
        if (p.zona !== v >> 2 || p.dens !== (v & 3) || p.estilo !== (q.est & 3) || p.reg !== (q.est >> 2)) { p.zona = v >> 2; p.dens = v & 3; p.estilo = q.est & 3; p.reg = q.est >> 2; cambiadas.push(p); }
      }
      return cambiadas;
    }
    /* pinta la trama bajo el polígono de una parcela y actualiza su zona si está vacía */
    _pintarParcela(p, zona, dens, estilo, cambiadas) {
      if (zona && p.sinAcceso) return; /* sin calle no se zonifica: evita recuadros fantasma */
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of p.poly) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
      for (let j = Math.floor(z0 / ZC); j <= Math.ceil(z1 / ZC); j++) for (let i = Math.floor(x0 / ZC); i <= Math.ceil(x1 / ZC); i++) { if (i < 0 || j < 0 || i >= ZW || j >= ZW) continue; if (insidePoly(p.poly, (i + 0.5) * ZC, (j + 0.5) * ZC)) { const kk = j * ZW + i; this.zon[kk] = zona ? (zona << 2) | dens : 0; this.est[kk] = zona ? estilo || 0 : 0; } }
      if (p.estado !== 'vacio') return;
      if (zona && V3.paletaLote != null) p.pers = { ...(p.pers || {}), p: V3.paletaLote }; /* color elegido en el panel */
      if (zona && (V3.tpLote || V3.movLote && V3.MOV[V3.movLote])) p.pers = { ...(p.pers || {}), ...(V3.movLote && V3.MOV[V3.movLote] ? { m: V3.movLote } : {}), ...(V3.sinHilera ? { nh: 1 } : {}), ...(V3.tpLote ? { tp: V3.tpLote } : {}) }; /* estilo de manzana elegido en el panel */
      if (zona && V3.medLote) p.pers = { ...(p.pers || {}), r: V3.medLote, ...(V3.sueltoLote ? { suelto: 1 } : {}) }; else if (p.pers && p.pers.r) { p.pers = { ...p.pers }; delete p.pers.r; } /* medidas reales del barrio o del tamaño elegido */
      const q = this._zonaDe(p), v = q.v;
      if (p.zona !== v >> 2 || p.dens !== (v & 3) || p.estilo !== (q.est & 3) || p.reg !== (q.est >> 2)) { p.zona = v >> 2; p.dens = v & 3; p.estilo = q.est & 3; p.reg = q.est >> 2; cambiadas.push(p); }
    }
    pintarParcelas(lista, zona, dens, estilo) { const cambiadas = []; for (const p of lista) this._pintarParcela(p, zona, dens, estilo, cambiadas); return cambiadas; }
    parcelaEn(x, z) { let best = null, bd = 1e9; for (const p of this._cerca(x, z, 40)) { const d = Math.hypot(p.cx - x, p.cz - z); if (d < bd && d < 40 && insidePoly(p.poly, x, z)) { bd = d; best = p; } } return best; }
    /* serialización de la trama (RLE) */
    toSave() { const rle = (a) => { const o = []; let v = a[0], c = 0; for (const x of a) { if (x === v && c < 65000) c++; else { o.push(v, c); v = x; c = 1; } } o.push(v, c); return o; }; return { zon: rle(this.zon), est: rle(this.est), man: (() => { const oc = new Map(); for (const p of this.parcelas) if (p.rec && p.estado !== 'vacio') oc.set(p.rec, p); return this.manuales.map((r) => { const p = oc.get(r); return p ? p.poly.map((q) => [+q[0].toFixed(2), +q[1].toFixed(2)]) : r.poly; }); })(), /* con edificio, la fachada va primero: si se queda sin calle no gira al reabrir */ cla: this._clasicas() }; }
    /* parcelas clásicas de partidas viejas, tal como están: contornos en cm como diferencias entre puntos */
    _clasicas() {
      const vm = new Set(), L = this.parcelas.filter((p) => !p.manual && (p.zona || p.estado !== 'vacio')), ix = new Map(L.map((p, i) => [p, i])), cm = (P) => { const o = []; let a = 0, b = 0; for (const q of P) { const x = Math.round(q[0] * 100), z = Math.round(q[1] * 100); o.push(x - a, z - b); a = x; b = z; } return o; }, ang = (v) => Math.round(Math.atan2(v[1], v[0]) * 1000);
      return L.map((p) => [cm(p.front), cm(p.rear), [p.nA, p.nB, p.nM, p.tA, p.tB, p.tM].map(ang), [p.d, p.dalta || p.d, p.frente, p.area].map((v) => +v.toFixed(2)), (p.esq ? 1 : 0) | (p.cerrado ? 2 : 0) | (p.relleno ? 4 : 0) | (p.sinAcceso ? 8 : 0) | (p.cuadra ? 16 : 0), p.bloque | 0, p.next && ix.has(p.next) ? ix.get(p.next) : -1, Math.round(p.cx * 100), Math.round(p.cz * 100), (p.zona << 2) | p.dens, (p.reg << 2) | p.estilo].concat(p.mz && !vm.has(p.mz) ? (vm.add(p.mz), [cm(p.mz)]) : []));
    }
    _leerClasicas(A, dx, dz) {
      const pt = (o) => { const P = []; let a = 0, b = 0; for (let i = 0; i < o.length; i += 2) { a += o[i]; b += o[i + 1]; P.push([a / 100 + dx, b / 100 + dz]); } return P; }, v = (a) => [Math.cos(a / 1000), Math.sin(a / 1000)];
      const L = A.map(([f, r, n, m, k, bloque, , px, pz, zv, ze]) => { const front = pt(f), rear = pt(r), poly = front.concat(rear); let cx = 0, cz = 0; for (const q of poly) { cx += q[0]; cz += q[1]; } const [nA, nB, nM, tA, tB, tM] = n.map(v); return { args: null, id: 0, front, rear, poly, area: m[3], nA, nB, nM, tA, tB, tM, cx: px == null ? cx / poly.length : px / 100 + dx, cz: pz == null ? cz / poly.length : pz / 100 + dz, esq: !!(k & 1), cerrado: !!(k & 2), relleno: !!(k & 4), sinAcceso: !!(k & 8), cuadra: !!(k & 16), zv, ze, motivo: '', d: m[0], dalta: m[1], frente: m[2], zona: 0, dens: 0, estilo: 0, reg: 0, estado: 'vacio', b: null, bloque, prev: null, next: null }; });
      const mz = new Map(); for (const q of A) if (q[11]) mz.set(q[5], pt(q[11])); L.forEach((p) => { if (p.cuadra && mz.has(p.bloque)) p.mz = mz.get(p.bloque); });
      A.forEach((q, i) => { const s = L[q[6]]; if (s) { L[i].next = s; s.prev = L[i]; } }); return L;
    }
    fromSave(d, kOld, oi, oj) {
      if (!d || !Array.isArray(d.zon) || !Array.isArray(d.est)) return;
      this.manuales = Array.isArray(d.man) ? d.man.map((poly) => ({ poly: poly.map((q) => [q[0] + ((!kOld || kOld === V3.CFG.KP) ? 0 : (oi || 0) * ZC), q[1] + ((!kOld || kOld === V3.CFG.KP) ? 0 : (oj || 0) * ZC)]) })) : [];
      this._listo = false; this.antigua = !Array.isArray(d.cla) && Array.isArray(d.zon) && d.zon.length > 2; /* partidas de antes de guardar los lotes: se deducen con las medidas de entonces */ { const des = !kOld || kOld === V3.CFG.KP; this._guardadas = Array.isArray(d.cla) ? this._leerClasicas(d.cla, des ? 0 : (oi || 0) * ZC, des ? 0 : (oj || 0) * ZC) : null; }
      const un = (r, a) => { let k = 0; for (let i = 0; i < r.length; i += 2) for (let c = 0; c < r[i + 1] && k < a.length; c++) a[k++] = r[i]; };
      if (!kOld || kOld === V3.CFG.KP) { un(d.zon, this.zon); un(d.est, this.est); return; }
      const Wo = (V3.CFG.PSZ * kOld) / ZC, zo = new Uint8Array(Wo * Wo), eo = new Uint32Array(Wo * Wo); un(d.zon, zo); un(d.est, eo);
      for (let j = 0; j < Wo; j++) for (let i = 0; i < Wo; i++) { const ii = i + oi, jj = j + oj; if (ii < 0 || jj < 0 || ii >= ZW || jj >= ZW) continue; this.zon[jj * ZW + ii] = zo[j * Wo + i]; this.est[jj * ZW + ii] = eo[j * Wo + i]; }
    }
  }
  /* polígono de una fachada con profundidad db: front [[x,z]..], nM normal interior media */
  Manzanas.poligonoProf = function (front, esq, nA, nB, tA, tB, nM, db, free) {
    const n = front.length, nor = front.map((p, i) => { const a = front[Math.max(0, i - 1)], b = front[Math.min(n - 1, i + 1)]; let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; let nx = -tz / l, nz = tx / l; if (nx * nM[0] + nz * nM[1] < 0) { nx = -nx; nz = -nz; } return [nx, nz]; });
    const A = front[0], B = front[n - 1];
    if (esq) {
      const rA = [A[0] + nA[0] * db, A[1] + nA[1] * db], rB = [B[0] + nB[0] * db, B[1] + nB[1] * db], mid = [(rA[0] + rB[0]) / 2, (rA[1] + rB[1]) / 2];
      let Q = lineInter(rB, tB, rA, tA); if (!Q || Math.hypot(Q[0] - mid[0], Q[1] - mid[1]) > db * 1.2) Q = mid;
      return front.concat([rB, Q, rA]);
    }
    const rear = []; const step = Math.max(1, Math.floor(n / 4));
    for (let i = n - 1; i >= 0; i -= step) rear.push([front[i][0] + nor[i][0] * db, front[i][1] + nor[i][1] * db]);
    const last = rear[rear.length - 1], rA = [A[0] + nor[0][0] * db, A[1] + nor[0][1] * db]; if (Math.hypot(last[0] - rA[0], last[1] - rA[1]) > 0.2) rear.push(rA);
    rear[0] = [B[0] + nor[n - 1][0] * db, B[1] + nor[n - 1][1] * db];
    return front.concat(rear);
  };
  Manzanas.RC = RC; Manzanas.ZC = ZC; Manzanas.anillos = anillos;
  V3.Manzanas = Manzanas;
})();
