/* Vallesol v3 — crimen: cada edificio tiene un riesgo (l.cri, 0-1) que depende de la policía que le llega, la pobreza, el desempleo, el abandono, la escuela y las leyes.
   El riesgo da delitos por día, detenidos y presos; baja el valor del suelo, la felicidad y el turismo, y provoca incendios. */
(function () {
  'use strict';
  const V3 = window.V3, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const CELDAS = 12, CARCEL = 60, CONDENA = 4; /* celdas de un servicio que no diga otra cosa, de cada módulo de cárcel · días que pasa preso un detenido */
  const CAUSAS = ['Poca policía cerca', 'Pobreza del barrio', 'Desempleo', 'Edificios abandonados', 'Pocas escuelas', 'Leyes', 'Cárcel llena'];
  const Crimen = {
    CAUSAS, res: null,
    /* riesgo de un edificio y lo que aporta cada causa (mismo orden que CAUSAS) */
    riesgo(l, c) {
      const s = l.srv || {}, viv = l.vivo == null ? 0.45 : l.vivo;
      const p = [0.4 * (1 - (s.pol || 0)), 0.45 * cl(0.6 - viv, 0, 0.6), c.paro * 0.25, l.estado === 'abandonado' ? 0.25 : 0, 0.08 * (1 - (s.edu || 0)), 0, c.llena * 0.12].map((v) => v * c.tam);
      let t = 0.03; for (const v of p) t += v; p[5] = t * (c.ley - 1); return [cl(t + p[5], 0, 1), p];
    },
    calcular(j, L, pop, emp) {
      const S = j.servicios, ant = this.res, c = { tam: cl(0.4 + 0.6 * pop / 4000, 0.4, 1), /* un pueblo pequeño es más tranquilo: la policía hace falta poco a poco */ paro: pop > 100 ? cl(1 - emp / (pop * 0.45), 0, 1) : 0, ley: V3.Ord.k(j.sim, 'cri'), llena: ant ? ant.llena : 0 }; this.ctx = c;
      const det = S.items.some((i) => i.def.cob === 'pol' && i.mods.some((m) => m.id === 'detectives')) ? 1.2 : 1; let sum = 0, w = 0, del = 0, resu = 0; const tipos = [0, 0, 0, 0];
      for (const l of L) {
        const i = l.info, g = (i.pop || 0) + 0.5 * (i.emp || 0) + (l.estado === 'abandonado' ? 20 : 0); l.cri = this.riesgo(l, c)[0]; const d = g * l.cri * 0.004, com = i.zona === 2 ? 1 : 0; l.delitos = d;
        sum += g * l.cri; w += g; del += d; resu += d * Math.min(0.95, (0.1 + 0.7 * ((l.srv && l.srv.pol) || 0)) * det);
        const ab = l.estado === 'abandonado' ? 0.25 : 0.06; tipos[0] += d * (0.45 + 0.2 * com); tipos[1] += d * (0.49 - 0.1 * com - ab); tipos[2] += d * (0.06 + 0.1 * (1 - com)) ; tipos[3] += d * ab * 0.5;
      }
      { let t = 0; for (const v of tipos) t += v; for (let q = 0; q < 4; q++) tipos[q] *= t > 0 ? del / t : 0; }
      let cel = 0; for (const it of S.items) if (it.def.cob === 'pol') cel += (it.def.celdas == null ? CELDAS : it.def.celdas) + CARCEL * it.mods.filter((m) => m.id === 'carcel').length;
      const quieren = resu * 0.5 * CONDENA; return (this.res = { indice: pop < 100 || !w ? 0 : sum / w, delitos: del, resueltos: resu, tipos, celdas: cel, presos: Math.min(cel, quieren), quieren, llena: cel > 0 ? cl(quieren / cel - 1, 0, 1) : 0 });
    },
    /* barrios de más a menos crimen, con sus causas y el punto donde hace más falta policía */
    barrios(j) {
      const N = j.nombres, m = new Map(), c = this.ctx; if (!c) return [];
      for (const l of j.edificios.lotes.values()) {
        if (l.cri == null || !l.info || !l.delitos) continue; const b = N && N.barrios.length ? N.barrioEn(l.cx, l.cz) : null, k = b ? b.id : 0; let o = m.get(k); if (!o) m.set(k, o = { nom: b ? b.nom : 'La ciudad', w: 0, s: 0, d: 0, ca: CAUSAS.map(() => 0), cel: new Map() });
        const w = l.delitos / Math.max(0.01, l.cri); o.w += w; o.s += w * l.cri; o.d += l.delitos; { const u = l.delitos * (1.05 - ((l.srv && l.srv.pol) || 0)), q = Math.floor(l.cx / 160) + ',' + Math.floor(l.cz / 160); let e = o.cel.get(q); if (!e) o.cel.set(q, e = [0, 0, 0]); e[0] += u; e[1] += u * l.cx; e[2] += u * l.cz; } const p = this.riesgo(l, c)[1]; for (let q = 0; q < p.length; q++) o.ca[q] += p[q] * w;
      }
      const R = []; for (const o of m.values()) { let e = [0, 0, 0]; for (const q of o.cel.values()) if (q[0] > e[0]) e = q; R.push({ nom: o.nom, v: o.s / o.w, d: o.d, x: e[1] / e[0], z: e[2] / e[0], /* la zona del barrio con más delitos sin policía cerca */ ca: o.ca.map((v, q) => [CAUSAS[q], v / o.w]).filter((q) => q[1] >= 0.01).sort((a, b) => b[1] - a[1]) }); }
      const mx = Math.max(...R.map((r) => r.d), 0); return R.filter((r) => r.d >= mx * 0.2).sort((a, b) => b.v - a.v); /* un barrio casi vacío no encabeza la lista */
    },
    nivel(v) { return v < 0.2 ? 'bajo' : v < 0.4 ? 'medio' : 'alto'; },
  };
  V3.Crimen = Crimen;
})();
