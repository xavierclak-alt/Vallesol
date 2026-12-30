/* Vallesol v3 — trenes de paso: llegan de otras ciudades por la vía de la región, cruzan el mapa y se van por el otro lado (o al revés).
   No los pone el jugador: aparecen solos donde una vía entra y sale del mapa. Bajan las barreras de los pasos a nivel y respetan a los trenes de las líneas. */
(function () {
  'use strict';
  const V3 = window.V3, FUERA = 1700, VEL = 22, COLS = [V3.PAL.c_2f6db0, V3.PAL.c_b0413a, V3.PAL.c_3f7a4a, V3.PAL.c_8a5a2a];
  const rnd = Math.random, largo = (id) => V3.Veh.X[id].L;
  class TrenPaso {
    constructor(j) { this.j = j; this.g = new THREE.Group(); this.g.name = 'trenesDePaso'; j.scene.add(this.g); this.lineas = []; this.v = ''; this.vias = Object.create(j.transporte); this.vias._lat = (l, s, dir) => dir; /* va siempre por la vía de su derecha */ }
    /* une los tramos de vía de un borde del mapa a otro y les añade el camino de fuera */
    _rutas() {
      const j = this.j, C = j.calles, N = new Map(), Z = V3.CFG.SZ, viejas = this.lineas, B = 14; this.lineas = [];
      for (const ch of C.chains) { if (ch.cls !== 'rail' || !ch.pts || ch.pts.length < 2) continue; for (const e of [0, 1]) { const id = e ? ch.nb : ch.na; let l = N.get(id); if (!l) N.set(id, (l = [])); l.push([ch, e]); } }
      const punta = (ch, e) => (e ? ch.pts[ch.pts.length - 1] : ch.pts[0]), borde = (p) => p.x < B || p.z < B || p.x > Z - B || p.z > Z - B, usado = new Set();
      for (const [id, l] of N) {
        if (l.length !== 1 || usado.has(id) || !borde(punta(...l[0]))) continue; let [ch, e] = l[0], fin = null; const P = [], vis = new Set();
        while (ch && !vis.has(ch)) { vis.add(ch); const p = e ? ch.pts.slice().reverse() : ch.pts, lf = V3.VIA.LIFT.rail || 0; for (const q of p) { const o = P[P.length - 1]; if (!o || Math.hypot(q.x - o.x, q.z - o.z) > 0.3) P.push({ x: q.x, y: q.y + 0.68 + lf, z: q.z, d: 1 }); }
          const nid = e ? ch.na : ch.nb, u = p[p.length - 1], w = p[p.length - 2], L = (N.get(nid) || []).filter(([c]) => !vis.has(c)); let m = null, g = 0.5; for (const [c, f] of L) { const a = f ? c.pts[c.pts.length - 1] : c.pts[0], b = f ? c.pts[c.pts.length - 2] : c.pts[1], h1 = Math.hypot(u.x - w.x, u.z - w.z) || 1, h2 = Math.hypot(b.x - a.x, b.z - a.z) || 1, k = ((u.x - w.x) * (b.x - a.x) + (u.z - w.z) * (b.z - a.z)) / (h1 * h2); if (k > g) { g = k; m = [c, f]; } }
          if (m) [ch, e] = m; else { ch = null; if (borde(u)) fin = nid; } }
        if (fin == null || P.length < 3) continue; usado.add(id); usado.add(fin); const a = V3.Horizonte.salida(P[0].x, P[0].z), b = V3.Horizonte.salida(P[P.length - 1].x, P[P.length - 1].z), corta = (s) => (s ? s.p.filter((q) => q.s > 6 && q.s < FUERA).map((q) => ({ x: q.x, y: q.y + 1.0, z: q.z })) : []); const A = corta(a), E = corta(b); if (!A.length && !E.length) continue;
        const pts = A.reverse().concat(P, E), sp = [0]; for (let i = 1; i < pts.length; i++) sp.push(sp[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
        const n = { tipo: 'tren', paso: 1, pts, sp, len: sp[sp.length - 1], buses: [], xo: null, i0: sp[A.length], i1: sp[A.length + P.length - 1], prox: { 1: 2 + rnd() * 12, '-1': 14 + rnd() * 30 } }, k = viejas.find((o) => Math.abs(o.len - n.len) < 3 && Math.hypot(o.pts[0].x - pts[0].x, o.pts[0].z - pts[0].z) < 3); if (k) { n.buses = k.buses; n.prox = k.prox; k.buses = []; } this.lineas.push(n);
      }
      for (const l of viejas) for (const b of l.buses) this._quita(b);
    }
    _quita(b) { for (const c of b.cars) this.g.remove(c); }
    _nuevo(l, dir) {
      const carga = rnd() < 0.5 + Math.min(0.3, V3.Vecindad.tren() / 800), ids = carga ? ['locomotora', ...Array.from({ length: 6 + (rnd() * 4 | 0) }, () => (rnd() < 0.5 ? 'vagonPlat' : 'furgonCarga'))] : ['locomotora', 'vagon', 'vagon', 'vagon', 'vagon', 'locomotora'], col = COLS[rnd() * COLS.length | 0], ln = ids.map(largo), off = [0]; for (let k = 1; k < ids.length; k++) off.push(off[k - 1] + (ln[k - 1] + ln[k]) / 2 + 1);
      const cars = ids.map((id, k) => { const m = V3.Veh.suelto(id, id !== 'locomotora' ? col : carga ? V3.PAL.c_d9822b : V3.PAL.c_dadcde, true); if (id !== 'locomotora') m.userData.sinLuz = 1; if (!carga && k === ids.length - 1) { m.userData.inv = 1; m.userData.sinLuz = 1; } m.visible = false; this.g.add(m); return m; });
      l.buses.push({ dir, s: dir > 0 ? 0 : l.len, v: VEL, wait: 0, cars, off, ln, mesh: cars[0], fr: ln[0] / 2, ba: off[off.length - 1] + ln[ln.length - 1] / 2, par: 0 });
    }
    /* posición sobre esta ruta de los trenes de las líneas del jugador (se mira cuatro veces por segundo) */
    _otros(l) {
      const R = [], T = this.j.transporte; for (const o of T.lineas) { if ((o.tipo !== 'tren' && o.tipo !== 'carga') || !o.pts) continue; for (const b of o.buses) { const p = T._pose(o, b.s), x = p.a.x + (p.c.x - p.a.x) * p.t, z = p.a.z + (p.c.z - p.a.z) * p.t; let m = -1, d = 12; for (let i = 0; i < l.pts.length; i++) { const e = Math.hypot(l.pts[i].x - x, l.pts[i].z - z); if (e < d) { d = e; m = i; } } if (m < 0) { d = 40; for (let i = 0; i < l.pts.length; i++) { const e = Math.hypot(l.pts[i].x - x, l.pts[i].z - z); if (e < d) { d = e; m = i; } } } if (m < 0) continue; const q = l.pts[Math.min(l.pts.length - 1, m + 1)], u = l.pts[Math.max(0, m - 1)], g = ((p.c.x - p.a.x) * (q.x - u.x) + (p.c.z - p.a.z) * (q.z - u.z)) * b.dir; R.push({ b, s: l.sp[m], dir: g > 0 ? 1 : -1, ba: b.ba || 40, fr: b.fr || 10 }); } } return R;
    }
    /* ¿un tren de línea tiene delante, en su vía, uno de paso? */
    bloquea(b) { for (const l of this.lineas) { const o = (l.ot || []).find((q) => q.b === b); if (!o) continue; for (const t of l.buses) { if (t.dir !== o.dir) continue; const d = (t.s - o.s) * o.dir - t.ba - o.fr; if (d > -30 && d < 14) return true; } } return false; }
    update(dt) {
      const j = this.j, E = V3.Horizonte.estado; if (!E || !j.calles.chains) return; const v = j.calles.version + '|' + (E.ver | 0); if (v !== this.v || this.ref !== j.calles.chains || this.E !== E) { this.v = v; this.ref = j.calles.chains; this.E = E; this._rutas(); }
      if (!dt) return; this.t = (this.t || 0) + dt; const mira = this.t > 0.25; if (mira) this.t = 0;
      for (const l of this.lineas) {
        if (mira) l.ot = this._otros(l);
        for (const dir of [1, -1]) { l.prox[dir] -= dt; if (l.prox[dir] <= 0) { l.prox[dir] = (45 + rnd() * 60) * (V3.Vecindad.tren() > 20 ? 0.65 : 1); if (l.buses.filter((b) => b.dir === dir).length < 2) this._nuevo(l, dir); } }
        for (const b of l.buses) {
          let libre = 1e9; for (const o of l.buses) if (o !== b && o.dir === b.dir) { const d = (o.s - b.s) * b.dir; if (d > 0) libre = Math.min(libre, d - o.ba - b.fr); } if (b.par < 60) for (const o of l.ot || []) if (o.dir === b.dir) { const d = (o.s - b.s) * b.dir; if (d > 0) libre = Math.min(libre, d - o.ba - b.fr); }
          const vt = Math.min(VEL, Math.sqrt(2 * 2.2 * Math.max(0, libre - 12))); b.v += Math.max(-4 * dt, Math.min(1.6 * dt, vt - b.v)); if (b.v < 0) b.v = 0; b.par = b.v < 0.3 ? b.par + dt : Math.max(0, b.par - dt * 0.5); b.wait = b.v < 0.3 ? 9 : 0; b.s += b.v * b.dir * dt;
          for (let k = 0; k < b.cars.length; k++) { const c = b.cars[k], s = b.s - b.dir * b.off[k]; c.visible = s > 8 && s < l.len - 8; if (!c.visible) continue; const p = this.vias._carril(l, s, b.dir); if (!V3.Vista.ve(p.x, p.y, p.z, 30)) { c.visible = false; continue; } this.vias._coloca(l, b, c, k, 'tren', dt); }
          if (b.dir > 0 ? b.s - b.ba > l.len : b.s + b.ba < 0) { b.fin = 1; this._quita(b); }
        }
        if (l.buses.some((b) => b.fin)) l.buses = l.buses.filter((b) => !b.fin);
      }
    }
    dispose() { this.j.scene.remove(this.g); this.lineas = []; }
  }
  V3.TrenPaso = TrenPaso;
})();
