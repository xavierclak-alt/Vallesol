/* Vallesol v3 — policía y bomberos de varios tipos: de la caseta de barrio al cuartel general. Cada uno llega más o menos lejos, atiende a más o menos gente y sabe hacer algo que los demás no. */
(function () {
  'use strict';
  const V3 = window.V3, S = V3.Servicios, T = THREE, C = (h) => new T.Color(h);
  const pol = (id, n, ic, w, d, costo, mant, cap, min, c, desc, mas) => ({ id, cat: 'se', n, ic, w, d, costo, mant, cob: 'pol', r: min * 45, _cap: cap, _min: min, m: 'civico', c: { fac: 'estuco', pisos: 2, tint: V3.PAL.c_e6e8ea, acento: V3.PAL.c_2a5ea8, tipo: 'policia', ...c }, desc, ...mas });
  const bom = (id, n, ic, w, d, costo, mant, cap, min, c, desc, mas) => ({ id, cat: 'se', n, ic, w, d, costo, mant, cob: 'bom', r: min * 45, _cap: cap, _min: min, m: 'civico', c: { fac: 'ladrillo', pisos: 2, tint: V3.PAL.c_f0d8cc, acento: V3.PAL.rojo, tipo: 'bomberos', ...c }, desc, ...mas });
  const LISTA = [
    pol('caseta', 'Caseta de policía', '👮', 14, 13, 3500, 50, 1200, 2, { pisos: 1, sub: 'caseta', tint: V3.PAL.blanco }, 'Un puesto pequeño con una patrulla. Barata y rápida para un barrio nuevo.', { celdas: 0 }),
    pol('transito', 'Policía de tránsito', '🏍️', 36, 26, 16000, 190, 2500, 6, { sub: 'transito', tint: V3.PAL.c_f2ead0, acento: V3.PAL.c_d9a514 }, 'Sus motoristas vigilan las calles: donde llega hay un tercio menos de accidentes.', { celdas: 0 }),
    pol('cuartel', 'Cuartel general de policía', '🛡️', 66, 50, 75000, 720, 20000, 9, { sub: 'cuartel', pisos: 4, fac: 'concreto', tint: V3.PAL.c_dfe4ea, acento: V3.PAL.c_1d3f78 }, 'Mando central con helicóptero y 60 celdas. Atiende a media ciudad y responde lejos.', { celdas: 60 }),
    bom('reten', 'Retén de bomberos', '🧯', 24, 20, 4500, 65, 1500, 2, { pisos: 1, sub: 'reten', ptas: 1 }, 'Un camión y su cochera. Llega enseguida a un barrio pequeño.'),
    bom('forestal', 'Bomberos forestales', '🌲', 32, 28, 13000, 150, 2500, 7, { pisos: 1, sub: 'forestal', ptas: 2, tint: V3.PAL.c_d8c49a, acento: V3.PAL.c_3f7a4a }, 'Una torre vigía avisa del humo: en su zona se declaran menos incendios. Ideal para las afueras.'),
    bom('rescate', 'Unidad de rescate', '🛟', 46, 34, 28000, 310, 5000, 7, { sub: 'rescate', ptas: 4, tint: V3.PAL.c_f0e2c4, acento: V3.PAL.c_e8841a }, 'Apaga incendios y va a los choques graves: saca a los heridos a tiempo y salva vidas.'),
    bom('central', 'Cuartel central de bomberos', '🚒', 68, 46, 82000, 780, 24000, 8, { sub: 'central', pisos: 3, ptas: 6 }, 'Seis cocheras y camiones con escalera: apaga rápido hasta los edificios altos.'),
  ];
  for (const d of LISTA) { S.CAP[d.id] = d._cap; V3.Alcance.MIN[d.id] = ['em', d._min]; delete d._cap; delete d._min; S.registrar(d); }
  S.def = (id) => S.DEFS.find((d) => d.id === id); S.def('policia').celdas = 12; S.def('policia').n = 'Comisaría'; S.def('bomberos').n = 'Estación de bomberos';
  /* en el menú, de menor a mayor y cada familia junta */
  { const ord = ['caseta', 'policia', 'transito', 'cuartel', 'reten', 'bomberos', 'forestal', 'rescate', 'central'], D = S.DEFS, i0 = D.findIndex((d) => d.cat === 'se'), L = ord.map((id) => S.def(id)); for (const d of L) D.splice(D.indexOf(d), 1); D.splice(i0, 0, ...L); }

  { const M = S.MODULOS, P = S.PLAN_MOD, V = S.VEHICULOS, pa = V.policia, bo = V.bomberos;
    P.transito = [M.cochera]; P.cuartel = [M.cochera, M.carcel, M.detectives]; P.reten = [M.cochera]; P.forestal = [M.cochera, M.heli]; P.rescate = [M.cochera, M.entreno]; P.central = [M.cochera, M.cuartel, M.entreno];
    V.caseta = { ...pa, base: 1 }; V.transito = { ...pa, n: 'Patrullas y motos', base: 3, mod: 'moto' }; V.cuartel = { ...pa, base: 6 }; V.reten = { ...bo, base: 1 }; V.forestal = { ...bo, base: 2 }; V.rescate = { ...bo, base: 3 }; V.central = { ...bo, base: 6 }; }

  /* ---------- lo que distingue a cada edificio (u a lo largo de la calle, v hacia adentro) ---------- */
  function dibuja(sub, { E, P, R, y0, hw, hd, fy, H, ac }) {
    const cil = (u, v, r, h, k, rt, y) => { const p = P(u, v); E.cyl(p[0], y0 + (y || 0), p[1], r, h, k, rt); }, bx = (a, b, c, d, y, y2, k) => E.box(R(a, b, c, d), y0 + y, y0 + y2, k), met = V3.col('metal'), bl = C(V3.PAL.blanco), osc = C(V3.PAL.c_2b3440), fr = -hd + fy;
    if (sub === 'caseta') { bx(-hw + 1.4, hw - 1.4, fr - 1.6, fr + 0.1, 2.7, 2.9, ac); cil(-hw + 2.6, fr + 1.4, 0.35, 0.7, C(V3.PAL.c_2f7fe0), 0.3, H + 0.9); cil(hw - 1.6, fr - 2.4, 0.1, 5.4, met); bx(hw - 2.6, hw - 0.6, fr - 2.5, fr - 2.3, 4.2, 5.4, ac); }
    else if (sub === 'transito') {
      for (let i = 0, u = -hw + 2; u < hw - 2.4; u += 1.1, i++) for (const k of [0, 1]) bx(u, u + 1.1, fr - 0.55, fr - 0.4, H - 1.3 + k * 0.6, H - 0.7 + k * 0.6, (i + k) % 2 ? osc : bl); /* ajedrezado */
      cil(-hw + 3, -hd + 2, 0.12, 5, met); bx(-hw + 2.6, -hw + 3.4, -hd + 1.6, -hd + 2.4, 3.2, 5.4, osc); [V3.PAL.c_d8342a, V3.PAL.c_e8b020, V3.PAL.c_35a852].forEach((k, i) => bx(-hw + 2.75, -hw + 3.25, -hd + 1.5, -hd + 1.6, 4.75 - i * 0.68, 5.2 - i * 0.68, C(k)));
      for (let i = 0; i < 5; i++) { const u = 1 + i * 1.7, v = fr - 2.6; bx(u - 0.13, u + 0.13, v - 0.75, v + 0.65, 0.45, 0.85, i % 2 ? bl : C(V3.PAL.c_24559c)); for (const s of [-0.7, 0.6]) bx(u - 0.07, u + 0.07, v + s - 0.3, v + s + 0.3, 0.08, 0.68, osc); bx(u - 0.38, u + 0.38, v - 0.62, v - 0.55, 1, 1.07, met); } }
    else if (sub === 'cuartel') {
      const t = R(-hw * 0.3, hw * 0.3, -2, hd * 0.55); E.block(t, y0 + H, y0 + H + 14.4, { fac: 'vidrio', tint: C(V3.PAL.c_9fc0dc), floorH: 3.6 }); cil(-hw * 0.2, hd * 0.4, 0.35, 16, met, 0.08, H + 15); for (const y of [20, 24, 28]) bx(-hw * 0.2 - 1.6, -hw * 0.2 + 1.6, hd * 0.4 - 0.08, hd * 0.4 + 0.08, H + y - 1, H + y - 0.8, C(V3.PAL.c_d8342a));
      { const u = hw * 0.62, v = hd * 0.25, c = P(u, v), an = (r) => Array.from({ length: 24 }, (_, i) => [c[0] + Math.cos(i / 24 * 6.2832) * r, c[1] + Math.sin(i / 24 * 6.2832) * r]); cil(u, v, 7, 0.5, C(V3.PAL.c_4a545e), 7, H + 0.9); E.flat(an(6.2), y0 + H + 1.43, bl); E.flat(an(5.7), y0 + H + 1.46, C(V3.PAL.c_4a545e)); for (const [a, b, c2, d2] of [[-2.2, -1.5, -2.8, 2.8], [1.5, 2.2, -2.8, 2.8], [-1.5, 1.5, -0.35, 0.35]]) E.flat(R(u + a, u + b, v + c2, v + d2), y0 + H + 1.5, bl); }
      for (const u of [-6, -2, 2, 6]) cil(u, fr - 1.8, 0.45, H - 3.6, bl); bx(-8, 8, fr - 2.6, fr, H - 3.6, H - 2.7, ac); }
    else if (sub === 'reten') { const u = hw - 3.4, v = hd - 5; cil(u, v, 0.14, 8.5, met); cil(u, v, 0.55, 0.9, C(V3.PAL.c_d8342a), 0.75, 8.5); }
    else if (sub === 'forestal') {
      const u = hw - 4.6, v = hd - 5, mad = C(V3.PAL.c_7a5a38), y = 17; for (const a of [-1, 1]) for (const b of [-1, 1]) cil(u + a * 2, v + b * 2, 0.2, y, mad); for (let k = 3; k < y; k += 4.6) { for (const s of [-2, 2]) { bx(u - 2, u + 2, v + s - 0.09, v + s + 0.09, k, k + 0.2, mad); bx(u + s - 0.09, u + s + 0.09, v - 2, v + 2, k, k + 0.2, mad); } }
      bx(u - 3, u + 3, v - 3, v + 3, y, y + 0.3, mad); bx(u - 2.2, u + 2.2, v - 2.2, v + 2.2, y + 0.3, y + 1.3, C(V3.PAL.c_d8c49a)); bx(u - 2.1, u + 2.1, v - 2.1, v + 2.1, y + 1.3, y + 2.6, C(V3.PAL.c_9fc6d8)); E.hip(R(u - 3, u + 3, v - 3, v + 3), y0 + y + 2.6, 1.6, C(V3.PAL.c_3f6a48)); for (const s of [-3, 2.9]) { bx(u - 3, u + 3, v + s, v + s + 0.1, y + 1.1, y + 1.25, mad); bx(u + s, u + s + 0.1, v - 3, v + 3, y + 1.1, y + 1.25, mad); } }
    else if (sub === 'rescate') { const u = -hw + 7; for (let k = 0; k < 3; k++) bx(u - 3 + (k % 2), u + 3 + (k % 2), hd - 7.4, hd - 4.8, 0.02 + k * 2.6, 2.6 + k * 2.6, [C(V3.PAL.c_2f6f9c), C(V3.PAL.c_e8841a), C(V3.PAL.c_5a7a4a)][k]); /* contenedores de práctica */ cil(hw - 5, hd - 6, 0.3, 15, C(V3.PAL.c_e8841a)); bx(hw - 14, hw - 3, hd - 6.3, hd - 5.7, 15, 15.6, C(V3.PAL.c_e8841a)); cil(hw - 13, hd - 6, 0.05, 6, osc, 0.05, 9); bx(hw - 13.6, hw - 12.4, hd - 6.6, hd - 5.4, 7.6, 9, bl); }
    else if (sub === 'central') { const u = -hw + 7, v = hd - 7, r = R(u - 4, u + 4, v - 4, v + 4), h = 24; E.block(r, y0, y0 + h, { fac: 'ladrillo', tint: C(V3.PAL.c_e0b8a8), floorH: 4 }); for (let y = 4; y < h; y += 4) bx(u - 2.4, u + 2.4, v - 5.2, v - 4, y, y + 0.2, met); bx(u + 4.05, u + 4.2, v - 0.4, v + 0.4, 0.4, h, ac); bx(-10, 10, fr - 0.6, fr - 0.1, H - 2.6, H - 1.5, ac); }
  }

  /* ---------- efectos ---------- */
  const Seg = {
    dibuja,
    /* alcances de los servicios de un tipo, para preguntar por puntos o calles */
    zonas(j, id) { const V = j.servicios, o = []; for (const i of V.items) if (i.id === id) { const a = V._alcance(i); if (a) o.push(a); } return o; },
    enCalle(j, Z, ch) { if (!Z.length) return false; const ix = j.servicios.G.ids.get(ch.id); if (!ix) return false; const n = ix[ix.length >> 1]; return Z.some((a) => a.has(n)); },
    enLote(j, Z, l) { if (!Z.length) return false; const V = j.servicios; V._compDe(l.cx, l.cz, l); const e = l._cn && l._cn.e; return !!e && Z.some((a) => a.has(e.n)); },
    /* segundos de juego que tarda en apagarse: los edificios altos piden escalera */
    apaga(j, l, it) { const alto = l.info && l.info.pisos > 8; return alto && !(it && it.id === 'central') ? 16 : it && it.id === 'central' ? 4 : 6; },
    /* de los que cumplen f, el que antes llega por calle a un punto: [servicio, segundos] */
    cerca(j, x, z, f) { const V = j.servicios, D = V3.Alcance.desde(V, x, z, 1500); if (!D) return null; let b = null, bt = Infinity; for (const i of V.items) { if (!f(i)) continue; if (i._ne === undefined) i._ne = V._nodoDe(i.x, i.z); if (!i._ne) continue; const t = D.en(i._ne.n); if (t < bt) { bt = t; b = i; } } return b && [b, bt]; },

    /* ---------- despacho común: todo incidente pide unidades por aquí ---------- */
    inc: [], st: { ok: 0, perd: 0, suma: 0, n: 0 }, _t: 0, _av: {},
    NOM: { pol: 'policía', amb: 'ambulancia', bom: 'bomberos' }, MOD: { pol: 'patrulla', amb: 'ambulancia', bom: 'bomberos' }, VEL: { pol: 16, amb: 14, bom: 18 },
    reset() { this.inc = []; this.st = { ok: 0, perd: 0, suma: 0, n: 0 }; this._av = {}; },
    /* ¿tiene el servicio un vehículo de ese tipo (pol, amb, bom) libre? Los de ronda no cuentan: se apartan */
    libre(j, i) { return j.vida.movs.filter((m) => m.it === i && m.tipo !== 'ronda' && !m.dead).length < i.veh; },
    hay(j, k) { return j.servicios.items.some((i) => { const v = j.servicios.vehDe(i); return v && v.t === k && i.veh > 0; }); },
    /* quien ya tiene todas sus unidades fuera, o no existe la estación, se avisa una sola vez cada rato */
    avisa(j, k, txt) { if (this._av[k] > this._t) return; this._av[k] = this._t + 90; j.aviso(txt); },
    sinEstacion(j, k) {
      const D = V3.Desbloqueo, id = { pol: 'policia', bom: 'bomberos', amb: 'hospital' }[k], b = D && id ? D.bloqueo(j, { id }) : null, n = { pol: 'una comisaría', bom: 'una estación de bomberos', amb: 'un hospital' }[k];
      this.avisa(j, k, (k === 'bom' ? '🚒 ' : k === 'pol' ? '🚓 ' : '🚑 ') + 'No hay ' + this.NOM[k] + ' en la ciudad: nadie acude al incidente. ' + (b ? b.replace('Bloqueado: ', 'Todavía no puedes construir ' + n + ': ') : 'Construye ' + n + '.'));
    },
    /* abre un incidente; need = { pol: 1, bom: 2 } es lo que hay que mandar (se reintenta si las unidades están fuera) */
    abre(j, tp, ic, x, z, txt, op) { const n = { id: (this._id = (this._id || 0) + 1), tp, ic, x, z, txt, t: 0, u: [], lleg: null, lim: 300, ...op }; this.inc.push(n); return n; },
    cierra(n, res) { if (!n || n.fin) return; n.fin = 1; this.inc = this.inc.filter((q) => q !== n); if (res === 'ok') { this.st.ok++; if (n.lleg != null) { this.st.suma += n.lleg; this.st.n++; } } else this.st.perd++; },
    /* manda la unidad libre de tipo k que antes llega, de una estación que cubra el lugar si la hay; devuelve { it, eta } o null */
    envia(j, x, z, k, op) {
      op = op || {}; const S = j.servicios, V = j.vida; if (!V || !S._grafo()) return null; const dst = op.dst || S._nodoDe(x, z); if (!dst) return null; const A = V3.Alcance.desde(S, x, z, 1500); if (!A) return null;
      let c = null, ct = Infinity, a = null, at = Infinity;
      for (const i of S.items) { const v = S.vehDe(i); if (!v || v.t !== k || (op.f && !op.f(i)) || !this.libre(j, i)) continue; if (i._ne === undefined) i._ne = S._nodoDe(i.x, i.z); if (!i._ne) continue; const t = A.en(i._ne.n); if (!(t < Infinity)) continue; if (t < at) { at = t; a = i; } const al = S._alcance(i); if (al && al.has(dst.n) && t < ct) { ct = t; c = i; } }
      if (!c || (a && at < ct * 0.6)) { c = a; ct = at; } if (!c || ct > (op.max || 500)) return null;
      const finU = { k, it: c, llego: null }, llega = () => { finU.llego = op.inc ? op.inc.t : 0; if (op.inc && op.inc.lleg == null) op.inc.lleg = op.inc.t; if (op.llega) op.llega(finU); };
      const pts = c._ne.n === dst.n ? null : V._pts(c._ne.n, dst.n), m = pts && V._mov(this.MOD[k], pts, { tipo: op.tipo || 'apoyo', it: c, sirena: 1, v: this.VEL[k], espera: op.espera || 8, llega });
      if (m) { if (op.corta) m.len = Math.max(m.len * 0.5, m.len - op.corta); finU.m = m; finU.eta = m.len / m.v; } else { finU.eta = 0; llega(); }
      if (op.inc) op.inc.u.push(finU); return finU;
    },
    /* cada segundo de juego: reintenta lo que falta, cierra lo resuelto y lanza los delitos */
    tick(j, dt) {
      this._t += dt; this.acc = (this.acc || 0) + dt; if (this.acc < 1) return; dt = this.acc; this.acc = 0;
      for (const n of [...this.inc]) {
        n.t += dt; const need = n.need || {};
        for (const k in need) { const h = n.u.filter((u) => u.k === k).length; if (h >= need[k]) continue; if (!this.hay(j, k)) { n.falta = k; this.sinEstacion(j, k); continue; } n.falta = null; n.re = (n.re || 0) - dt; if (n.re > 0) continue; n.re = 3; for (let q = h; q < need[k]; q++) if (!this.envia(j, n.x, n.z, k, { inc: n, tipo: 'choque', espera: n.esp || 10, corta: n.corta, llega: n.llega })) break; }
        if (n.auto !== false) { if (n.lleg != null && n.t - n.lleg > (n.trab || 10) && n.u.every((u) => u.llego != null || !u.m)) { if (n.fin1) n.fin1(n); this.cierra(n, 'ok'); } else if (n.lleg == null && n.t > n.lim) { if (n.fin0) n.fin0(n); this.cierra(n, 'perdido'); } }
      }
      if (j.sim && j.sim.pop > 300 && j.edificios && (this._dl = (this._dl || 0) - dt) < 0) { this._dl = 22; this._delito(j); }
      if (V3.Gob && V3.Gob.abierto() && V3.Gob.tab === 'seguridad') V3.Gob.pintar();
    },
    /* los delitos del día (crimen.js) se vuelven casos con lugar: sale la patrulla más cercana y el caso se resuelve al llegar */
    _delito(j) {
      const r = V3.Crimen.res; if (!r || !r.delitos || this.inc.filter((n) => n.tp === 'delito').length >= 3) return; if (Math.random() > Math.min(0.9, r.delitos / 25 + 0.15)) return;
      const L = [...j.edificios.lotes.values()].filter((l) => l.estado === 'listo' && l.info && l.cri != null && !l.fuego); if (!L.length) return; let l = L[(Math.random() * L.length) | 0]; for (let q = 0; q < 3; q++) { const o = L[(Math.random() * L.length) | 0]; if (o.cri > l.cri) l = o; } /* donde hay más riesgo ocurre más */
      const T = [['🦹', 'Robo'], ['👊', 'Pelea'], ['🚔', 'Altercado']], t = T[(Math.random() * T.length) | 0], N = V3.Nombres, b = N && N.barrios && N.barrios.length && N.barrioEn ? N.barrioEn(l.cx, l.cz) : null;
      const n = this.abre(j, 'delito', t[0], l.cx, l.cz, t[1] + (b ? ' en ' + b.nom : ''), { need: { pol: 1 }, trab: 8, lim: 150, fin1: () => { l.cri = Math.max(0, l.cri - 0.03); }, fin0: () => { l.cri = Math.min(1, l.cri + 0.03); } });
      if (!this.hay(j, 'pol')) this.sinEstacion(j, 'pol');
    },
  };
  V3.Seg = Seg;
})();
