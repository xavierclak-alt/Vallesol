/* Vallesol v3 — flujo de tráfico: cuántos autos por hora lleva cada vía en cada sentido y qué tan llena va.
   Trabaja sobre un grafo propio de cadenas (nodos = cruces y extremos): incluye calles, autopistas y rampas, respeta los sentidos únicos y las isletas cerradas.
   La carga de un tramo (ch._rat, 1 = lleno) es la peor de dos: la del tramo mismo y la del cruce al que llega (semáforo, alto o entrada a una rotonda).
   Los viajes salen de una secuencia fija: la misma ciudad da siempre los mismos números. */
(function () {
  'use strict';
  const V3 = window.V3;
  /* autos por hora y carril en marcha libre, por tipo de vía */
  const porCarril = (ch) => { const tp = ch.tp; if (ch.cls === 'auto') return 1900; if (tp.rampa) return 1400; if (ch.tipo === 'carretera') return 1200; if (ch.tipo === 'callejon') return 350; return (tp.carriles >= 4 ? 1100 : 900) * ((tp.estac || []).length ? 0.9 : 1); };
  const SAT = 1750; /* autos por hora de verde y carril en un semáforo */
  V3.capacidadVia = (ch, dir) => { const L = V3.Trafico.util.lanesFor, n = dir ? L(ch, dir).length : L(ch, 1).length + L(ch, -1).length; return n * porCarril(ch); };
  const azar = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  V3.porCarril = porCarril;
  const NO = 0, SEM = 1, ALTO = 2, ROT = 3, DESTINOS = 4;

  /* grafo: arcos dirigidos {ch, a, b, carr, cap, t0, r}; r = carga suavizada, se conserva al rehacer el grafo si el tramo no cambió */
  function grafo(tr) {
    const C = tr.j.calles, prevG = tr._gt; if (prevG && prevG.C === C && prevG.v === C.version && prevG.rv === (C.rv | 0)) return prevG; if (V3.Calzada) V3.Calzada.enganchar(tr.j);
    const ix = new Map(), nod = [], arcos = [], de = new Map(), lanesFor = V3.Trafico.util.lanesFor, mem = tr._cargas || (tr._cargas = new Map()), memF = tr._flujos || (tr._flujos = new Map());
    const nodo = (id) => { let i = ix.get(id); if (i === undefined) { ix.set(id, i = nod.length); nod.push({ id, sal: [], ent: [], br: 0, libre: false, anillo: false, t: NO }); } return i; };
    for (const ch of C.chains) {
      if ((ch.cls !== 'via' && ch.cls !== 'auto') || !(ch.tp.carriles > 0) || ch.pts.length < 2) continue;
      const a = nodo(ch.na), b = nodo(ch.nb), p = ch.pts, n = p.length, par = [null, null]; nod[a].br++; nod[b].br++; if (ch.rot) nod[a].anillo = nod[b].anillo = true;
      if (ch.cls === 'auto' || ch.tp.rampa) nod[a].libre = nod[b].libre = true;
      for (const dir of [1, -1]) {
        const carr = lanesFor(ch, dir).length; if (!carr) continue; const k = ch.segs[0] + ':' + ch.segs[ch.segs.length - 1] + ':' + ch.tipo + dir, i0 = dir > 0 ? p[0] : p[n - 1], i1 = dir > 0 ? p[1] : p[n - 2], f0 = dir > 0 ? p[n - 2] : p[1], f1 = dir > 0 ? p[n - 1] : p[0];
        const kf = ch.segs[0] + ':' + ch.segs[ch.segs.length - 1] + ':' + dir, e = { i: arcos.length, ch, dir, k, kf, a: dir > 0 ? a : b, b: dir > 0 ? b : a, carr, cap: carr * porCarril(ch) * V3.capK(ch), t0: ch.len / V3.velVia(ch), sx: i1.x - i0.x, sz: i1.z - i0.z, ex: f1.x - f0.x, ez: f1.z - f0.z, fl: 0, fq: memF.has(kf) ? memF.get(kf) : null, r: mem.has(k) ? mem.get(k) : null };
        arcos.push(e); nod[e.a].sal.push(e); nod[e.b].ent.push(e); par[dir > 0 ? 0 : 1] = e;
      }
      de.set(ch.id, par);
    }
    for (const n of nod) if (n.br >= 3 && !n.libre) n.t = n.anillo ? ROT : C.semNodes && C.semNodes.has(n.id) ? SEM : ALTO;
    { const br = new Map(); for (const ch of C.chains) if ((ch.cls === 'via' || ch.cls === 'auto') && ch.tp.carriles > 0 && ch.pts.length > 1) for (const e of [0, 1]) { const q = e ? ch.pts[ch.pts.length - 1] : ch.pts[0], k = ix.get(e ? ch.nb : ch.na); if (k === undefined || nod[k].t !== ALTO) continue; let l = br.get(k); if (!l) br.set(k, (l = [])); l.push({ ch, dx: e ? -q.tx : q.tx, dz: e ? -q.tz : q.tz, key: ch.id + ':' + e }); } for (const [k, l] of br) { nod[k].pref = new Set(); for (const i of V3.prefCruce(C.nodes.get(nod[k].id), l)) nod[k].pref.add(l[i].key); } }
    const G = { C, v: C.version, rv: C.rv | 0, ix, nod, arcos, de, dist: new Float64Array(nod.length), marca: new Int32Array(nod.length), por: new Array(nod.length), vuelta: 0, pasada: 0, k: prevG ? prevG.k : 0 };
    for (const ch of C.chains) pinta(G, ch); return tr._gt = G;
  }
  const pinta = (G, ch) => { const p = G.de.get(ch.id); if (!p) return; let r = null; for (const e of p) if (e && e.r != null) r = Math.max(r || 0, e.r); if (r != null) ch._rat = r; };
  /* segundos que cuesta recorrer un arco, con lo que se espera en el cruce del final */
  const PEAJE_S = [0, 14, 32, 75]; /* segundos que pesa cada tarifa al elegir ruta */
  const costo = (G, e) => { const r = e.r || 0, N = G.nod[e.b], t = N.t === ALTO && N.pref && N.pref.has(e.ch.id + ':' + (e.dir > 0 ? 1 : 0)) ? -1 : N.t; /* la calle con preferencia no se detiene; el callejón es para servicio, no para atajar */ return PEAJE_S[e.ch.pj | 0] + (V3.esCallejon(e.ch) ? 25 : 0) + e.t0 * (1 + 0.5 * Math.min(6, r * r * r)) + (t === SEM ? 9 : t === ALTO ? 5 : t === ROT && !e.ch.rot ? 3 : 0) * (1 + Math.min(4, r * r)); };

  /* Dijkstra desde los dos extremos posibles del tramo de salida */
  function arbol(G, ini) {
    const D = G.dist, M = G.marca, P = G.por, v = ++G.vuelta, C = G.C, isl = C.isletas && C.isletas.size, h = [];
    const push = (d, n) => { let i = h.length; h.push([d, n]); while (i > 0) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; const t = h[p]; h[p] = h[i]; h[i] = t; i = p; } };
    const pop = () => { const t = h[0], l = h.pop(); if (h.length) { h[0] = l; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < h.length && h[a][0] < h[m][0]) m = a; if (b < h.length && h[b][0] < h[m][0]) m = b; if (m === i) break; const q = h[m]; h[m] = h[i]; h[i] = q; i = m; } } return t; };
    const llega = (n, d, e) => { if (M[n] === v && D[n] <= d) return; M[n] = v; D[n] = d; P[n] = e; push(d, n); };
    for (const [e, d] of ini) llega(e.b, d, e);
    while (h.length) { const [d, n] = pop(); if (d > D[n]) continue; const N = G.nod[n], x = P[n], ci = isl && C.isletas.has(N.id); for (const e of N.sal) { if (e.ch === x.ch && N.br > 1) continue; if (ci && !C.giroLibre(N.id, x.ex, x.ez, e.sx, e.sz)) continue; llega(e.b, d + costo(G, e), e); } }
    return v;
  }

  /* carga del cruce al que llega el arco e. ent = [{e, q (autos/h), carr}] de todo lo que entra. Semáforo = suma de las dos fases críticas; alto = todo lo que entra contra lo que un cruce así despacha;
     rotonda = lo que quiere entrar contra los huecos que deja lo que ya da la vuelta (el anillo tiene la prioridad) */
  const rotonda = (circ, carr) => Math.max(150, 1130 * Math.exp(-0.001 * circ)) * Math.max(1, Math.min(2, carr));
  function X(N, t, ent, e, sale) { /* sale = autos/h que dejan la rotonda en este nodo: esos no estorban al que entra */
    if (t === NO || !ent.length) return 0;
    if (t === ROT) { if (e.ch.rot) return 0; let circ = 0, yo = null; for (const o of ent) { if (o.e.ch.rot) circ += o.q; if (o.e === e) yo = o; } return yo ? yo.q / rotonda(Math.max(0, circ - (sale || 0)), yo.carr) : 0; }
    if (t === SEM) { const b = ent[0].e, bl = Math.hypot(b.ex, b.ez) || 1, f = [0, 0]; for (const o of ent) { const a = o.e, g = Math.abs(a.ex * b.ex + a.ez * b.ez) / (bl * (Math.hypot(a.ex, a.ez) || 1)) > 0.7 ? 0 : 1; f[g] = Math.max(f[g], o.q / (o.carr * SAT)); } return (f[0] + f[1]) / 0.88; }
    if (N.pref && N.pref.size) { let pr = 0, yo = null; for (const o of ent) { if (N.pref.has(o.e.ch.id + ':' + (o.e.dir > 0 ? 1 : 0))) pr += o.q; if (o.e === e) yo = o; } if (yo) return N.pref.has(e.ch.id + ':' + (e.dir > 0 ? 1 : 0)) ? yo.q / (SAT * yo.carr) : yo.q / Math.max(120, 1000 * Math.exp(-0.0009 * pr) * Math.max(1, Math.min(2, yo.carr))); } /* alto solo en la secundaria: la principal no espera y la otra entra en los huecos */
    let q = 0, c = 0; for (const o of ent) { q += o.q; c += o.carr; } return q / (1200 + 200 * Math.max(0, c - 2));
  }
  V3.flujoCruce = { NO, SEM, ALTO, ROT, X, rotonda };
  V3.saleAnillo = (N, k) => { let s = 0; for (const o of N.sal) if (!o.ch.rot) s += o[k] || 0; return s; };
  const cruce = (G, e) => { const N = G.nod[e.b]; return N.t === NO ? 0 : X(N, N.t, N.ent.map((o) => ({ e: o, q: o.fl, carr: o.carr })), e, N.t === ROT ? V3.saleAnillo(N, 'fl') : 0); };

  V3.Transporte.prototype.flujo_ = function (L, pb) {
    const S = this.j.servicios; S._grafo(); const G = grafo(this), v = S.G.v, orig = L.filter((l) => l._cn && l._cn.v === v && l._cn.e && l.info && l.estado !== 'abandonado');
    if (orig.length < 2) { if (L.length < 2) { this.flujo = { n: 0, max: 0 }; this._fj = null; } return; } /* tras un trazo, los lotes vuelven a buscar su calle: mientras tanto vale lo último calculado */
    let F = this._fj;
    if (!F || F.G !== G) { this._pie(L); this._pasada = (this._pasada | 0) + (F ? 0 : 1); const rnd = azar(this._pasada * 7919 + 17); F = this._fj = { G, k: 0, NS: Math.min(orig.length, 120 + Math.min(180, (orig.length / 20) | 0)), n0: orig.length, rnd, u: rnd() }; for (const e of G.arcos) { e.fl = 0; e.t0 = e.ch.len / V3.velVia(e.ch); e.cap = e.carr * porCarril(e.ch) * V3.capK(e.ch); } /* el desgaste y los choques cambian la vía sin cambiar la red */ }
    const wp = [], we = []; let sp = 0, se = 0; for (const l of orig) { sp += (l.info.pop || 0) + 1; wp.push(sp); se += (l.info.emp || 0) + 1; we.push(se); }
    const rnd = F.rnd, elige = (cum, tot) => { const r = rnd() * tot; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < r) lo = m + 1; else hi = m; } return orig[lo]; };
    const pos = (l) => { const c = l._cn.e, par = G.de.get(c.ch.id); return par ? { ch: c.ch, par, s: c.i == null ? c.ch.len / 2 : c.ch.pts[c.i].s } : null; };
    const hasta = Math.min(F.NS, F.k + 12), fac = F.n0 / F.NS / DESTINOS;
    for (; F.k < hasta; F.k++) {
      const o = orig[Math.min(orig.length - 1, ((F.k + F.u) * orig.length / F.NS) | 0)], pop = o.info.pop || 0, emp = o.info.emp || 0, A = pos(o); const ds = []; for (let i = 0; i < DESTINOS; i++) ds.push(pop >= emp ? elige(we, se) : elige(wp, sp)); if (!A) continue;
      const bus = o.srv && o.srv.bus || 0, trips = (pop * 0.6 * (1 - (o.pie || 0)) + emp * 0.4 * (1 - (o.piet || 0))) * (1 - Math.min(0.6, 0.3 * V3.Ord.k(this.j.sim, 'viajeros') * this.prioBus()) * bus) * V3.Ord.k(this.j.sim, 'auto') * 0.2 * fac; if (!(trips > 0)) continue;
      const ini = []; for (const e of A.par) if (e) ini.push([e, costo(G, e) * (e.dir > 0 ? A.ch.len - A.s : A.s) / A.ch.len]); if (!ini.length) continue; const vv = arbol(G, ini);
      for (const d of ds) {
        if (d === o) continue; const B = pos(d); if (!B || B.ch === A.ch) continue; let mej = null, md = 1e18;
        for (const e of B.par) if (e && G.marca[e.a] === vv) { const c = G.dist[e.a] + costo(G, e) * (e.dir > 0 ? B.s : B.ch.len - B.s) / B.ch.len; if (c < md) { md = c; mej = e; } }
        if (!mej) continue; mej.fl += trips; let e = G.por[mej.a], tope = 4000; while (e && tope--) { e.fl += trips; if (e.ch === A.ch) break; e = G.por[e.a]; }
      }
    }
    if (F.k < F.NS) return; this._fj = null;
    const k = 0.7 + 0.3 * (pb && pb.cl != null ? pb.cl : 1); G.k = k; G.pasada++; this._flujos = new Map(); const al = Math.max(0.15, 1 / (G.pasada + 1)); /* fq = flujo medio de las últimas pasadas: cada una es una muestra de viajes y sola salta mucho */ let mx = 0, nn = 0; const mem = this._cargas = new Map();
    for (const e of G.arcos) { const r = Math.max(e.fl / (e.cap * k), e.fl > 0 ? cruce(G, e) / k : 0); e.fq = e.fq == null ? e.fl : e.fq + (e.fl - e.fq) * al; this._flujos.set(e.kf, e.fq); e.r = e.r == null ? r : 0.5 * e.r + 0.5 * r; mem.set(e.k, e.r); }
    for (const ch of G.C.chains) { const p = G.de.get(ch.id); if (!p) continue; pinta(G, ch); ch._fl = (p[0] ? p[0].fl : 0) + (p[1] ? p[1].fl : 0); if (ch._rat > mx) mx = ch._rat; if (ch._rat > 0.9) nn++; }
    this.flujo = { n: nn, max: mx };
  };
  V3.Transporte.prototype.grafoVias = function () { return grafo(this); };
})();
