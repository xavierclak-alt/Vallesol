/* Vallesol v3 — tres centrales nuevas. Incineradora: quema la basura y da luz según lo que quema. Represa: cruza un río de orilla a orilla
   (it.L = metros de muro, it.ac = metros de acceso hasta la calle). Geotérmica: rinde según el calor del subsuelo (recurso «calor»). */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, S = V3.Servicios, C = (h) => new T.Color(h), WL = V3.CFG.WL, MAXL = 260, F = (n) => V3.fmtNum(Math.round(n));
  V3.Ind.RECURSO.calor = { n: 'Calor del subsuelo', ic: '♨️', col: [1, 0.32, 0.55], sem: 503, esc: 330, a: 0.5, b: 0.68 };
  S.registrar({ id: 'incineradora', cat: 'ba', n: 'Incineradora', ic: '🔥', w: 56, d: 42, costo: 78000, mant: 700, ba: 45000, en: 90, quema: true, hum: 2.2, m: 'inciner' });
  S.registrar({ id: 'represa', cat: 'en', n: 'Represa hidroeléctrica', ic: '🌊', w: 40, d: 34, costo: 85000, mant: 380, en: 260, costero: true, hidro: true, limpia: true, m: 'represa' });
  S.registrar({ id: 'geotermica', cat: 'en', n: 'Geotérmica', ic: '♨️', w: 50, d: 38, costo: 46000, mant: 240, en: 180, geo: true, limpia: true, m: 'geoter' });
  S.PLAN_MOD.incineradora = [{ ...S.MODULOS.caldera, n: 'Otro horno', ic: '🔥', prod: 0.4, costo: 26000, mant: 240 }];
  const caudal = (L) => V3.clamp((L || 60) / 130, 0.25, 1.7);
  const Pl = {
    MAXL, _q: 0,
    reset() { this._q = 0; },
    /* parte de su potencia que da ahora cada central (1 = toda) */
    k(sv, it) {
      const d = it.def, j = sv.j; if (d.quema) return this._q;
      if (d.hidro) { const c = j.ambiente ? j.ambiente.clima : 0; return caudal(it.L) * (c === 2 ? 1.15 : c === 3 ? 0.8 : 1) * V3.Cal.rio(j); }
      if (d.geo) { if (it._calor == null) it._calor = V3.Ind.rinde(j, 'calor', it.x, it.z).k; return it._calor; } return 1;
    },
    /* la basura se reparte entre todos los sitios según su capacidad: eso es lo que queman los hornos */
    calcular(j, r) { let p = 0; for (const i of j.servicios.items) if (i.def.ba) p += i.def.ba * j.servicios.fprod(i); this._q = p > 0 ? Math.min(1, (r.ba.dem || 0) / p) : 0; },
    /* desde la casa de máquinas hacia el agua, ¿hay otra orilla enfrente? Deja Q.L y Q.ac puestos; devuelve el motivo o '' */
    sitio(j, Q) {
      const m = j.mundo, SZ = V3.CFG.SZ, cs = Math.cos(Q.rot), sn = Math.sin(Q.rot), P = (u, v) => [Q.x + cs * u - sn * v, Q.z + sn * u + cs * v], v0 = Q.d / 2; Q.L = 0; Q.ac = 0; let L = 0; const alt = (v) => { const q = P(0, v); return m.heightAt(q[0], q[1]); };
      if (alt(v0) > WL + 0.1) return 'La casa de máquinas va en la orilla y el muro sale hacia el agua';
      for (; L <= MAXL; L += 2) { const q = P(0, v0 + L); if (q[0] < 6 || q[1] < 6 || q[0] > SZ - 6 || q[1] > SZ - 6) return 'El río se sale del mapa por aquí'; if (alt(v0 + L) > WL + 0.1) break; if (j.calles.holgura(q[0], q[1]) < 8) return 'Hay un puente o una calle en medio'; }
      if (L > MAXL) return 'No hay otra orilla a menos de ' + MAXL + ' m: hace falta un río'; if (L < 14) return 'Aquí hay muy poca agua'; { const q = P(0, v0 + L + 3); if (!m.propia(q[0], q[1])) return 'La otra orilla no es tuya: compra ese terreno'; }
      for (const o of j.servicios.items) { if (o === Q.padre) continue; const c2 = Math.cos(o.rot), s2 = Math.sin(o.rot); for (let v = v0; v <= v0 + L; v += 8) { const q = P(0, v); if (V3.inObb(o, q[0], q[1], 6)) return 'Choca con otro servicio'; if (o.def.hidro) for (let w = o.d / 2; w <= o.d / 2 + o.L; w += 8) if (Math.hypot(o.x - s2 * w - q[0], o.z + c2 * w - q[1]) < 90) return 'Demasiado cerca de otra represa'; } }
      for (const l of (j.transporte && j.transporte.lineas) || []) if (l.tipo === 'ferry') for (const p of l.pts || []) for (let v = v0; v <= v0 + L; v += 10) { const q = P(0, v); if (Math.hypot(p.x - q[0], p.z - q[1]) < 14) return 'Cortaría la ruta de un ferry'; }
      /* camino de acceso desde el frente hasta la calle */
      let ac = 0; for (; ac < 90; ac += 1.5) { const q = P(0, -v0 - ac); if (j.calles.holgura(q[0], q[1]) < 1) break; if (ac > 3 && (j._loteEn(q[0], q[1]) || j.servicios.en(q[0], q[1], 3) && j.servicios.en(q[0], q[1], 3) !== Q.padre || m.heightAt(q[0], q[1]) < WL + 0.4)) return 'No hay paso libre desde la calle hasta la orilla'; } if (ac >= 90) return 'Debe estar cerca de una calle';
      Q.L = L; Q.ac = +ac.toFixed(1); return '';
    },
    filas(sv, it, fila) {
      const d = it.def, k = Math.round(100 * this.k(sv, it)), b = (t) => fila(t, `<span class="barra"><i style="width:${Math.min(100, k)}%;background:${k < 25 ? '#e0553a' : k < 55 ? '#e0c13a' : '#4ad06a'}"></i></span> ${k} %`);
      return d.quema ? b('Hornos encendidos') : d.hidro ? b('Caudal') + fila('Muro', F(it.L) + ' m de orilla a orilla') + fila('Clima', 'más luz si llueve, menos con calor') : d.geo ? b('Calor del subsuelo') : '';
    },
    /* parte de su potencia que daría en un sitio, para la ficha de colocar */
    pronostico(j, def, g) { return def.geo ? V3.Ind.rinde(j, 'calor', g.x, g.z).k : caudal(g.L); },
  };
  V3.Plantas = Pl;

  /* ---------- modelos ---------- */
  const M = V3.ModelosServ, U = V3.PiezasServ;
  M.inciner = (E, def, SV, H) => {
    const hw = SV.w / 2, hd = SV.d / 2, W = U(E, H), ver = C(V3.PAL.c_4f8a5c), cl = C(V3.PAL.c_e6e9e4), osc = C(V3.PAL.c_4a525a), te = C(V3.PAL.c_b9c0bc); W.plano(-hw + 0.3, hw - 0.3, -hd + 0.3, hd - 0.3, 0.07, V3.tint('asfalto', 0.05));
    for (const [r, h, t, f] of [[H.R(-hw + 3, 4, -4, hd - 3), 20, cl, 10], [H.R(4, 18, 0, hd - 3), 27, C(V3.PAL.c_8fb59a), 9], [H.R(-hw + 3, -6, -hd + 9, -4), 11, cl, 11]]) { E.block(r, H.y0, H.y0 + h, { fac: 'metal', tint: t, floorH: f, roof: te }); E.base(r, H.y0); }
    for (let k = 0; k < 4; k++) W.caja(-hw + 2.8, 4.1, -4.25, -4, 12 + k * 1.8, 12.9 + k * 1.8, k % 2 ? ver : C(V3.PAL.c_9cc48a)); for (let i = 0; i < 3; i++) { const u = -hw + 6.4 + i * 5; W.caja(u - 1.9, u + 1.9, -hd + 8.7, -hd + 9, 0.1, 5.2, osc); W.caja(u - 2.1, u + 2.1, -hd + 8.6, -hd + 9, 5.2, 5.8, C(V3.PAL.c_e0a020)); }
    for (let k = 0; k < 6; k++) W.cil(22.5, hd - 8, 1.9 - k * 0.1, k * 9, 9, C(k > 3 ? (k % 2 ? V3.PAL.c_d23a2c : V3.PAL.c_f2f2ee) : V3.PAL.c_dfe2de), 1.8 - k * 0.1); W.tubo([18, hd - 8, 14], [22.5, hd - 8, 14], 1.3, osc); for (const v of [3, 9]) { W.cil(22, v, 2.4, 0, 9, C(V3.PAL.c_d4d9d6)); W.cil(22, v, 2.4, 9, 1.8, te, 0.5); }
    W.caja(8, hw - 3, -hd + 5, -hd + 13, 0, 4.2, C(V3.PAL.c_e8e4d8)); W.caja(7.6, hw - 2.6, -hd + 4.6, -hd + 13.4, 4.2, 4.6, ver); W.caja(9, hw - 4, -hd + 4.9, -hd + 5.02, 1.4, 3, C(V3.PAL.c_2b3a4a)); for (let i = 0; i < 3; i++) { W.caja(7 + i * 5, 10 + i * 5, -5.5, -3, 0.2, 2.8, C(V3.PAL.c_8fa6b8)); for (const s of [0.7, 1.5, 2.3]) W.cil(7 + i * 5 + s, -4.2, 0.12, 2.8, 1, C(V3.PAL.c_8a5a3a)); }
    for (const u of [-hw + 2, -4, 5]) W.arbol(u, -hd + 3, 0.75);
  };
  const EJE = 14; /* el muro sale a este lado de la casa de máquinas; aguas abajo es +u */
  M.represa = (E, def, SV, H) => {
    const hw = SV.w / 2, hd = SV.d / 2, W = U(E, H), hor = V3.tint('concreto', 0.12), hor2 = V3.tint('concreto', -0.08), osc = C(V3.PAL.c_4a525a), am = C(V3.PAL.c_e0a020), az = C(V3.PAL.c_2f6fa8), y0 = H.y0, suelto = SV.L == null, L = SV.L || 60, wl = suelto ? 0 : WL - y0, bajo = suelto ? 0 : wl - 5, alto = Math.max(wl + 9, 1.2); /* suelto = miniatura */
    if (suelto) W.plano(-60, 60, 4, hd + L, 0.03, C(V3.PAL.c_2f7f9a)); W.caja(-hw + 0.5, hw - 0.5, -hd + 0.5, hd, bajo, 0.06, hor); W.plano(-hw + 0.6, hw - 0.6, -hd + 0.6, hd - 0.2, 0.09, V3.tint('concreto', 0.18));
    const a = H.R(-hw + 3, 6, -1, hd - 3); E.block(a, y0, y0 + 13, { fac: 'concreto', tint: C(V3.PAL.c_e9e6dc), floorH: 6.5, roof: C(V3.PAL.c_9aa0a0) }); E.base(a, y0); W.caja(-hw + 2.8, 6.2, -1.2, -0.98, 9.5, 11.2, az); W.puerta(a, 0.4, { w: 5, h: 5, col: osc, step: false });
    for (let i = 0; i < 3; i++) { W.caja(-hw + 4 + i * 5.4, -hw + 7.6 + i * 5.4, -hd + 6, -hd + 9.4, 0.1, 3.2, C(V3.PAL.c_8fa6b8)); for (const s of [0.8, 1.8, 2.8]) W.cil(-hw + 4 + s + i * 5.4, -hd + 7.7, 0.13, 3.2, 1.1, C(V3.PAL.c_8a5a3a)); } for (const u of [-hw + 3, 1]) W.caja(u - 0.15, u + 0.15, -hd + 4, -hd + 4.3, 0, 9, C(V3.PAL.c_9aa2a8)); W.caja(-hw + 3, 1, -hd + 4.05, -hd + 4.25, 8.4, 8.8, C(V3.PAL.c_9aa2a8));
    /* muro con pilas y compuertas, de v = hd a v = hd + L */
    const n = Math.max(1, Math.round(L / 13)), paso = L / n, f = hd + L; for (let i = 0; i <= n; i++) { const v = hd + i * paso; W.caja(EJE - 5, EJE + 7, v - 1.1, v + 1.1, bajo, alto, i % 2 ? hor : hor2); W.caja(EJE - 6.4, EJE - 5, v - 0.7, v + 0.7, bajo, alto - 4, hor); }
    for (let i = 0; i < n; i++) { const v = hd + i * paso; W.caja(EJE - 1, EJE + 0.2, v + 1.1, v + paso - 1.1, bajo, wl + 3.6, az); for (let y = 1; y < 3.4; y += 1.1) W.caja(EJE + 0.2, EJE + 0.45, v + 1.1, v + paso - 1.1, wl + y, wl + y + 0.25, C(V3.PAL.c_24557f)); W.caja(EJE - 4.4, EJE - 2.4, v + paso * 0.35, v + paso * 0.65, alto + 0.9, alto + 3.6, am); W.caja(EJE - 4.6, EJE - 2.2, v + paso * 0.35 - 0.2, v + paso * 0.65 + 0.2, alto + 3.6, alto + 3.9, osc); }
    W.caja(EJE - 5, EJE + 6.4, hd - 8, f + 5, alto, alto + 0.9, hor); W.plano(EJE + 0.6, EJE + 5.6, hd - 8, f + 5, alto + 0.95, V3.col('asfalto')); for (const u of [EJE - 4.9, EJE + 6.2]) { W.caja(u - 0.08, u + 0.08, hd - 8, f + 5, alto + 1.8, alto + 1.95, am); for (let v = hd - 8; v <= f + 5; v += 4) W.caja(u - 0.08, u + 0.08, v - 0.08, v + 0.08, alto + 0.9, alto + 1.9, am); }
    W.caja(EJE - 6.5, EJE + 7.5, hd - 9, hd + 0.6, bajo, alto, hor2); W.caja(EJE - 6.5, EJE + 7.5, f - 0.6, f + 9, bajo, alto, hor2);
    /* acceso a la calle, pegado al terreno */
    if (!suelto && SV.ac > 1) { const m = window.vallesol && window.vallesol.mundo, mb = E.mb('plain'), k = V3.col('asfalto'), n2 = Math.ceil(SV.ac / 2.5), p = (u, t) => { const q = H.P(u, -hd - SV.ac * t); return [q[0], Math.max(m.heightAt(q[0], q[1]) + 0.12, t === 0 ? y0 + 0.05 : -1e9), q[1]]; }; if (m) for (let i = 0; i < n2; i++) for (const u of [-3, 0]) mb.quad(p(u + 3, i / n2), p(u, i / n2), p(u, (i + 1) / n2), p(u + 3, (i + 1) / n2), k, 1, 1); }
  };
  M.geoter = (E, def, SV, H) => {
    const hw = SV.w / 2, hd = SV.d / 2, W = U(E, H), pl = C(V3.PAL.c_c9d0d4), osc = C(V3.PAL.c_4a525a), rj = C(V3.PAL.c_c8603a); W.plano(-hw + 0.3, hw - 0.3, -hd + 0.3, hd - 0.3, 0.07, V3.tint('grava', 0)); W.plano(2, hw - 3, -hd, -hd + 9, 0.1, V3.col('asfalto'));
    const a = H.R(2, hw - 3, -hd + 10, 2); E.block(a, H.y0, H.y0 + 10, { fac: 'metal', tint: C(V3.PAL.c_e2ded2), floorH: 10, roof: C(V3.PAL.c_a86a4a) }); E.base(a, H.y0); W.caja(1.9, hw - 2.9, -hd + 9.8, -hd + 10.02, 6.6, 8.2, rj); W.puerta(a, 0.5, { w: 4, h: 4.4, col: osc, step: false });
    for (let i = 0; i < 3; i++) { const u = 5.6 + i * 6.6, v = (3 + hd) / 2; W.caja(u - 3, u + 3, 6, hd - 3, 0, 6.4, C(V3.PAL.c_b7a58a)); W.cil(u, v, 2.6, 6.4, 1.8, C(V3.PAL.c_d8d2c2), 2.9); W.cil(u, v, 2.4, 6.5, 1.75, C(V3.PAL.c_3a4046)); for (let y = 0.8; y < 5.6; y += 1.1) W.caja(u - 3.08, u + 3.08, 5.92, 6.02, y, y + 0.5, C(V3.PAL.c_8a7a62)); }
    /* pozos y tuberías con sus codos de dilatación */
    for (const [u, v] of [[-hw + 6, -hd + 6], [-hw + 6, 3], [-hw + 6, hd - 6]]) { W.plano(u - 2.6, u + 2.6, v - 2.6, v + 2.6, 0.1, V3.col('concreto')); W.cil(u, v, 0.5, 0, 3.2, rj); W.cil(u, v, 0.95, 1.1, 0.4, osc); W.cil(u, v, 0.8, 2.6, 0.35, osc); W.tubo([u, v, 1.9], [u + 3.4, v, 1.9], 0.34, pl); }
    [-hd + 6, 3, hd - 6].forEach((v, k) => { const u = -hw + 9.4, x = -4 + k * 1.4, w = -4 + k * 1.6, T0 = [[u, v, 1.9], [u + 3, v, 1.9], [u + 3, v, 4.6], [u + 5.6, v, 4.6], [u + 5.6, v, 1.9], [x, v, 1.9], [x, w, 1.9], [2.2, w, 1.9]]; for (let i = 1; i < T0.length; i++) W.tubo(T0[i - 1], T0[i], 0.42, pl); for (const q of [u + 1.5, u + 7]) W.caja(q - 0.15, q + 0.15, v - 0.5, v + 0.5, 0, 1.6, osc); });
    for (const v of [-9, -5.6]) { W.cil(-1.6, v, 1.2, 0.6, 6.5, C(V3.PAL.c_e6e9ea)); W.cil(-1.6, v, 1.2, 7.1, 0.8, C(V3.PAL.c_c8cdd0), 0.2); }
  };
})();
