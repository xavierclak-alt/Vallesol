/* Vallesol v3 — formas hechas sobre la red: rotondas y mover un cruce. Son métodos de V3.Calles. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, TIPOS = V3.TIPOS_VIA, { LIFT, SP } = V3.VIA, { WL } = V3.CFG;
  let SZ = V3.CFG.SZ; V3.CFG.on.push(() => { SZ = V3.CFG.SZ; });
  class Parte {
    /* ---------- rotondas ---------- */
    _radioIsla(r) { const tp = TIPOS[r.tipo] || TIPOS.calle; return r.r * 0.965 - (tp.hwCalz || tp.hw) - 0.7; }
    rotondaPts(cx, cz, R) { const n = Math.max(8, Math.floor(2 * Math.PI * R / 11)), out = []; for (let k = 0; k <= n; k++) { const a = (k % n) / n * Math.PI * 2; out.push({ x: cx + Math.cos(a) * R, z: cz + Math.sin(a) * R }); } return out; }
    rotondaMin(tipo) { const tp = TIPOS[tipo] || TIPOS.calle; return Math.max(15, Math.ceil((tp.hwCalz || tp.hw) + 9)); } /* NCHRP 672: diámetro inscrito ≥ 30 m en rotonda urbana de un carril */
    planRotonda(cx, cz, R, tipo, opts) {
      opts = opts || {}; const tp = TIPOS[tipo], res = { ok: false, razon: '', piezas: [], costo: 0, puente: false, tipo, nivel: opts.nivel | 0, pu: opts.pu };
      if (!tp || tp.cls !== 'via') { res.razon = 'La rotonda solo se hace con calles'; return res; }
      if (R < this.rotondaMin(tipo)) { res.razon = 'Muy pequeña para esta vía (mín. ' + this.rotondaMin(tipo) + ' m)'; return res; }
      if (R > 70) { res.razon = 'Muy grande (máx. 70 m)'; return res; }
      const pts = this.rotondaPts(cx, cz, R); res.ok = true;
      for (let i = 0; i < pts.length - 1; i++) { const pl = this.plan(pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z, tipo, opts); if (!pl.ok) { if (pl.razon === 'Muy corto' || pl.razon === 'Ya existe' || pl.razon === 'Mismo punto') continue; res.ok = false; res.razon = pl.razon; res.piezas.push(...pl.piezas); continue; } res.piezas.push(...pl.piezas); res.costo += pl.costo; res.puente = res.puente || pl.puente; }
      if (res.ok && !res.piezas.length) { res.ok = false; res.razon = 'Ya existe'; }
      if (res.ok && !res.puente) res.piezas = pts.slice(1).map((b, i) => ({ a: pts[i], b })); /* el anillo completo: también se despeja donde ya había calle y plan() no crea nada */
      return res;
    }
    /* la rotonda se arma entera: anillo cerrado de un solo sentido, y cada calle que llegaba al cruce se recorta y entra al anillo por su lado */
    hacerRotonda(cx, cz, R, tipo, opts) {
      opts = opts || {}; const nv = opts.nivel | 0, RE = R + 15, tp0 = TIPOS[tipo] || TIPOS.calle, an = nv || /^anillo/.test(tipo) ? tipo : (tp0.carriles >= 4 ? 'anillo2' : tp0.carriles ? 'anillo1' : tipo), ent = [], fuera = [], TAU = Math.PI * 2;
      const D = (n) => Math.hypot(n.x - cx, n.z - cz), ang = (x, z) => (Math.atan2(z - cz, x - cx) + TAU) % TAU;
      for (const sg of this.segs.values()) {
        if (TIPOS[sg.tipo].cls !== 'via' || (sg.nivel | 0) !== nv) continue;
        const a = this.nodes.get(sg.a), b = this.nodes.get(sg.b), da = D(a), db = D(b), dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((cx - a.x) * dx + (cz - a.z) * dz) / L2)), dm = Math.hypot(a.x + dx * t - cx, a.z + dz * t - cz);
        if (da >= RE && db >= RE && dm > R + 4) continue;
        fuera.push(sg); const h = Math.sqrt(Math.max(0, R * R - dm * dm) / L2);
        const llega = (o, inn, s) => { const q = dm < R ? V3.clamp(t + s * h, 0, 1) : t, x = a.x + dx * q, z = a.z + dz * q; ent.push({ n: o.id, a: ang(x, z), sg, sale: o === a }); };
        if (da >= RE) llega(a, b, -1); if (db >= RE) llega(b, a, 1);
      }
      for (const sg of fuera) { this.segs.delete(sg.id); this.nodes.get(sg.a).segs.delete(sg.id); this.nodes.get(sg.b).segs.delete(sg.id); }
      ent.sort((p, q) => p.a - q.a); const bocas = [];
      for (const e of ent) { const u = bocas[bocas.length - 1]; if (u && (e.a - u.a) * R < 12) u.e.push(e); else bocas.push({ a: e.a, e: [e] }); }
      if (bocas.length > 1 && (bocas[0].a + TAU - bocas[bocas.length - 1].a) * R < 12) bocas[0].e.push(...bocas.pop().e);
      if (!bocas.length) bocas.push({ a: 0, e: [] });
      let made = 0; const anillo = [];
      bocas.forEach((b, k) => { const a1 = k + 1 < bocas.length ? bocas[k + 1].a : bocas[0].a + TAU, n = Math.max(1, Math.round((a1 - b.a) * R / 11)); for (let q = 0; q < n; q++) { const w = b.a + (a1 - b.a) * q / n, nd = this._newNode(cx + Math.cos(w) * R, cz + Math.sin(w) * R); anillo.push(nd.id); if (!q) b.n = nd.id; } });
      for (let k = 0; k < anillo.length; k++) { this._newSeg(anillo[k], anillo[(k + 1) % anillo.length], an, false, true, nv, opts.alt); made++; }
      for (const b of bocas) for (const e of b.e) { const s = e.sg; if (e.sale) this._newSeg(e.n, b.n, s.tipo, false, true, s.nivel, s.alt, s.plano, s.pu, s.nom, s); else this._newSeg(b.n, e.n, s.tipo, false, true, s.nivel, s.alt, s.plano, s.pu, s.nom, s); made++; }
      for (const [id, n] of [...this.nodes]) if (!n.segs.size) this.nodes.delete(id);
      this.rotondas = this.rotondas.filter((r) => Math.hypot(r.x - cx, r.z - cz) > R); this.rotondas.push({ x: cx, z: cz, r: R, tipo: an, monu: opts.monu || '' });
      this.rebuild(); return made;
    }
    /* convertir un cruce que ya existe: el anillo lleva uno o dos carriles según la calle más ancha, y el radio más chico en el que caben todas las entradas */
    planConvertir(nid) {
      const n = this.nodes.get(nid), res = { ok: false, razon: '', piezas: [], costo: 0, nid, puente: false, nivel: 0 }; if (!n || n.segs.size < 3) { res.razon = 'Ahí no hay un cruce'; return res; }
      const brazos = [...n.segs].map((q) => this.segs.get(q)).map((s) => { const m = this.nodes.get(s.a === nid ? s.b : s.a); return { s, tp: TIPOS[s.tipo], a: Math.atan2(m.z - n.z, m.x - n.x) }; }).sort((p, q) => p.a - q.a);
      if (this.rotondas.some((r) => Math.hypot(n.x - r.x, n.z - r.z) < r.r + 3)) { res.razon = 'Ese cruce ya es de una rotonda'; return res; }
      if (brazos.some((b) => b.tp.cls !== 'via' || b.s.tipo === 'rampa')) { res.razon = 'Ahí llega una autopista o una rampa'; return res; }
      if (brazos.some((b) => b.s.nivel | 0)) { res.razon = 'Solo se convierten cruces a nivel de suelo'; return res; }
      if (brazos.some((b) => (b.tp.carriles || 0) > 4)) { res.razon = 'Una vía de 6 u 8 carriles no cabe en una rotonda (máximo 2 carriles por entrada): ahí va mejor el semáforo'; return res; }
      let mayor = brazos[0]; for (const b of brazos) if ((b.tp.carriles || 0) > (mayor.tp.carriles || 0) || (b.tp.carriles === mayor.tp.carriles && b.tp.hw > mayor.tp.hw)) mayor = b;
      const an = mayor.tp.carriles >= 4 ? 'anillo2' : 'anillo1'; /* se mide con el ancho real del anillo, para no derribar de más */
      let R = this.rotondaMin(an); brazos.forEach((b, k) => { const o = brazos[(k + 1) % brazos.length], d = (o.a - b.a + Math.PI * 2) % (Math.PI * 2); R = Math.max(R, Math.min(60, (b.tp.hw + o.tp.hw + 4) / Math.max(0.2, d))); }); R = Math.ceil(R);
      const pl = this.planRotonda(n.x, n.z, R, an, { nivel: 0 }); return Object.assign(pl, { nid, R, x: n.x, z: n.z });
    }
    /* semáforo puesto a mano en un cruce de calles chicas (los de vías anchas lo traen solos) */
    planSemaforo(nid) {
      const n = this.nodes.get(nid), res = { ok: false, razon: '', costo: 1200, nid, piezas: [], nivel: 0 }; if (!n || n.segs.size < 3) { res.razon = 'Ahí no hay un cruce'; return res; }
      if (this.semNodes && this.semNodes.has(nid)) { res.razon = 'Ese cruce ya tiene semáforo'; return res; }
      const S = [...n.segs].map((q) => this.segs.get(q)); if (S.some((s) => TIPOS[s.tipo].cls !== 'via' || TIPOS[s.tipo].rampa || s.tipo === 'rampa') || this.rotondas.some((r) => Math.abs(Math.hypot(n.x - r.x, n.z - r.z) - r.r) < 3)) { res.razon = 'Ahí no va un semáforo'; return res; }
      for (const o of this.nodes.values()) if (o !== n && o.segs.size >= 3 && Math.hypot(o.x - n.x, o.z - n.z) < 22) { res.razon = 'Está pegado a otro cruce'; return res; }
      if (S.some((s) => { const o = this.nodes.get(s.a === nid ? s.b : s.a); return (s.nivel | 0) !== (S[0].nivel | 0) || (o.segs.size !== 2 && Math.hypot(o.x - n.x, o.z - n.z) < 26); })) { res.razon = 'Una de las calles es muy corta'; return res; }
      res.ok = true; return res;
    }
    semaforo(nid, si) { const n = this.nodes.get(nid); n.sem = +si; for (const q of n.segs) this.segs.get(q).nuevo = true; this.rebuild(); }
    /* quitar una rotonda: fuera el anillo, y cada calle que entraba sigue hasta el centro */
    _bocas(r) { const A = [...this.segs.values()].filter((s) => /^anillo/.test(s.tipo) || TIPOS[s.tipo].unico).filter((s) => [s.a, s.b].every((id) => { const n = this.nodes.get(id); return Math.abs(Math.hypot(n.x - r.x, n.z - r.z) - r.r) < 2; })), I = new Set(A.map((s) => s.id)), N = new Set(A.flatMap((s) => [s.a, s.b])); return { A, B: [...N].map((id) => ({ n: this.nodes.get(id), e: [...this.nodes.get(id).segs].filter((q) => !I.has(q)).map((q) => this.segs.get(q)) })).filter((b) => b.e.length) }; }
    planDeshacer(r) { const { A, B } = this._bocas(r), res = { ok: false, razon: '', costo: 0 }; if (!A.length) { res.razon = 'No se encuentra el anillo'; return res; } if (B.length < 2) { res.razon = 'Hacen falta al menos dos calles unidas a ella'; return res; } if (B.some((b) => b.e.some((s) => s.nivel | 0))) { res.razon = 'Solo se convierten rotondas a nivel de suelo'; return res; } for (const b of B) res.costo += r.r * TIPOS[b.e[0].tipo].costo; res.costo = Math.round(res.costo); res.ok = true; return res; }
    deshacerRotonda(r) {
      const { A, B } = this._bocas(r); for (const s of A) { this.segs.delete(s.id); this.nodes.get(s.a).segs.delete(s.id); this.nodes.get(s.b).segs.delete(s.id); } this.rotondas = this.rotondas.filter((q) => q !== r); const c = this._newNode(r.x, r.z);
      for (const b of B) { const s = b.e.reduce((x, y) => (TIPOS[y.tipo].hw > TIPOS[x.tipo].hw ? y : x)); if (s.b === b.n.id) this._newSeg(b.n.id, c.id, s.tipo, false, true, s.nivel, s.alt, s.plano, s.pu, s.nom, s); else this._newSeg(c.id, b.n.id, s.tipo, false, true, s.nivel, s.alt, s.plano, s.pu, s.nom, s); }
      for (const [id, n] of [...this.nodes]) if (!n.segs.size) this.nodes.delete(id); this.rebuild(); return c.id;
    }
    /* ---------- mover un cruce ---------- */
    planMover(nid, x, z) {
      const n = this.nodes.get(nid), res = { ok: false, razon: '', piezas: [], costo: 0, nid, x, z, tipo: null, nivel: 0, puente: false };
      if (!n) { res.razon = 'Sin cruce'; return res; }
      const segs = [...n.segs].map((q) => this.segs.get(q));
      if (!this.mundo.inside(x, z, 3)) { res.razon = 'Fuera del mapa'; return res; }
      if (this.mundo.propia && !this.mundo.propia(x, z)) { res.razon = 'Terreno sin comprar'; return res; }
      if (segs.some((s) => !(s.nivel | 0)) && this.mundo.heightAt(x, z) < WL + 0.3) { res.razon = 'No se puede mover al agua'; return res; }
      for (const o of this.nodes.values()) if (o.id !== nid && Math.hypot(o.x - x, o.z - z) < 8) { res.razon = 'Muy cerca de otro cruce'; return res; }
      res.tipo = segs[0].tipo; res.nivel = segs[0].nivel | 0;
      for (const s of segs) {
        const m = this.nodes.get(s.a === nid ? s.b : s.a), L = Math.hypot(m.x - x, m.z - z);
        if (L < 8) { res.razon = 'Quedaría muy corto'; return res; }
        for (const o of this.segs.values()) {
          if (o === s || o.a === m.id || o.b === m.id || o.a === nid || o.b === nid) continue;
          if ((o.nivel | 0) !== (s.nivel | 0) || TIPOS[o.tipo].cls !== TIPOS[s.tipo].cls) continue;
          const a = this.nodes.get(o.a), b = this.nodes.get(o.b); if (V3.segInter(m.x, m.z, x, z, a.x, a.z, b.x, b.z)) { res.razon = 'Cruzaría otra vía'; return res; }
        }
        if (this.bloqueado && !(s.nivel | 0)) { for (let k = 0; k <= 6; k++) { const px = m.x + (x - m.x) * k / 6, pz = m.z + (z - m.z) * k / 6; if (this.bloqueado(px, pz, TIPOS[s.tipo].hw)) { res.razon = 'Hay un edificio en el camino'; return res; } } }
        res.piezas.push({ a: { x: m.x, z: m.z }, b: { x, z } }); res.costo += L * TIPOS[s.tipo].costo * 0.3;
      }
      res.ok = true; return res;
    }
    mover(plan) {
      const n = this.nodes.get(plan.nid); if (!n) return;
      this.rotondas = this.rotondas.filter((r) => Math.abs(Math.hypot(n.x - r.x, n.z - r.z) - r.r) > 1.5);
      n.x = plan.x; n.z = plan.z; for (const q of n.segs) this.segs.get(q).nuevo = true; this.rebuild();
    }
  }
  for (const k of Object.getOwnPropertyNames(Parte.prototype)) if (k !== 'constructor') Object.defineProperty(V3.Calles.prototype, k, Object.getOwnPropertyDescriptor(Parte.prototype, k));
})();
