/* Etapas de vida: niños, adolescentes, jóvenes adultos, adultos y ancianos. Cada edificio residencial reparte sus habitantes
   entre las 5 etapas (según densidad y riqueza); cada etapa tiene sus propias necesidades. La satisfacción de cada etapa
   mueve la felicidad, la mezcla de edades de los barrios y los peatones que se ven en la calle. */
(function () {
  const V3 = window.V3;
  const ETAPAS = [
    { id: 'nino', n: 'Niños', ic: '🧒', edad: '0-12' },
    { id: 'adol', n: 'Adolescentes', ic: '🧑‍🎓', edad: '13-17' },
    { id: 'joven', n: 'Jóvenes adultos', ic: '🧑', edad: '18-34' },
    { id: 'adulto', n: 'Adultos', ic: '🧑‍💼', edad: '35-64' },
    { id: 'anc', n: 'Ancianos', ic: '👴', edad: '65+' },
  ];
  /* mezcla base por densidad del edificio (baja = familias, alta = jóvenes) */
  const BASE = { 1: [0.20, 0.12, 0.16, 0.38, 0.14], 2: [0.14, 0.09, 0.27, 0.35, 0.15], 3: [0.08, 0.05, 0.38, 0.32, 0.17] };
  /* necesidades: clave -> [nombre, icono]; cada etapa pesa distinto cada una (suman 1) */
  const NEC = {
    edu: ['Escuelas', '🎓'], sal: ['Salud', '🏥'], pol: ['Seguridad', '👮'], par: ['Parques y juegos', '🌳'], cul: ['Cultura y ocio', '🎭'],
    bus: ['Transporte público', '🚌'], hogar: ['Luz, agua y drenaje', '💡'], emp: ['Empleo', '💼'], viv: ['Vivienda digna', '🏠'],
    com: ['Comercios cerca', '🛍️'], paz: ['Aire limpio y silencio', '🍃'], tra: ['Tráfico fluido', '🚗'],
  };
  const PESOS = [
    { edu: 0.30, par: 0.25, sal: 0.15, pol: 0.15, hogar: 0.15 },
    { edu: 0.25, par: 0.15, cul: 0.20, bus: 0.15, pol: 0.10, com: 0.15 },
    { emp: 0.30, viv: 0.20, bus: 0.15, cul: 0.15, com: 0.20 },
    { emp: 0.25, sal: 0.15, com: 0.15, tra: 0.15, hogar: 0.15, paz: 0.15 },
    { sal: 0.30, par: 0.15, paz: 0.15, com: 0.15, bus: 0.10, pol: 0.15 },
  ];
  const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
  const cl = (v) => Math.max(0, Math.min(1, v));

  function mezcla(l, sat) {
    const i = l.info, b = BASE[i.dens || 1] || BASE[1], m = [], rico = l.vivo == null ? 0.45 : l.vivo; let s = 0;
    for (let k = 0; k < 5; k++) {
      let v = b[k] * (0.85 + 0.3 * hash(l.cx + k * 7.1, l.cz - k * 3.3)); /* cada edificio es distinto */
      if (k === 4) v *= 0.85 + 0.5 * rico; /* los barrios ricos tienen mejor salud y más mayores */
      if (sat) v *= 0.6 + 0.4 * sat[k]; /* si una etapa no tiene lo que necesita, se va a otra ciudad */
      m.push(v); s += v;
    } return m.map((v) => v / s);
  }

  const Etapas = {
    ETAPAS, NEC, PESOS,
    calcular(S, L, r, pop, emp) {
      const sat0 = (this.res && this.res.sat) || null, tot = [0, 0, 0, 0, 0], D = V3.Desbloqueo;
      /* solo pide lo que el jugador ya puede construir: sin ese servicio desbloqueado la necesidad no cuenta (sus pesos se reparten entre las demás) */
      const PES = PESOS.map((w) => { const o = {}; let t = 0; for (const q in w) if (!D || D.okCob(S.j, q)) { o[q] = w[q]; t += w[q]; } for (const q in o) o[q] /= t || 1; return o; });
      const am = S.j.ambiente, tf = S.j.transporte && S.j.transporte.flujo;
      const mp = am ? Math.min(1, am.mp * 1.5 + am.mr * 0.8) : 0, tra = tf ? cl(1.3 - tf.max) : 1, com = r.cobCom == null ? 0.5 : cl(r.cobCom * 1.3);
      /* 1.ª pasada: reparto de habitantes */
      for (const l of L) { if (l.info.zona !== 1 || !l.info.pop) { l.etp = null; continue; } const m = mezcla(l, sat0), p = l.info.pop; l.etp = { m }; for (let k = 0; k < 5; k++) tot[k] += m[k] * p; }
      const trab = tot[2] + tot[3] + tot[1] * 0.1, er = trab > 0 ? cl(emp / trab) : 1; /* empleos disponibles frente a quienes pueden trabajar */
      /* 2.ª pasada: satisfacción por etapa en cada edificio y en la ciudad */
      const num = [0, 0, 0, 0, 0], nec = PESOS.map(() => ({}));
      for (const l of L) {
        if (!l.etp) continue; const c = l.srv || {}, p = l.info.pop;
        const val = { edu: c.edu || 0, sal: c.sal || 0, pol: c.pol || 0, par: c.par || 0, cul: c.cul || 0, bus: c.bus || 0, hogar: Math.min(c.luz == null ? 1 : c.luz, c.agua == null ? 1 : c.agua, c.alc == null ? 1 : c.alc), emp: er, viv: l.vivo == null ? 0.45 : cl(l.vivo + 0.15), com, paz: 1 - mp, tra };
        l.etp.sat = [];
        for (let k = 0; k < 5; k++) { let s = 0; for (const q in PES[k]) { const v = cl(val[q]); s += PES[k][q] * v; nec[k][q] = (nec[k][q] || 0) + v * l.etp.m[k] * p; } l.etp.sat.push(s); num[k] += s * l.etp.m[k] * p; }
      }
      const res = { pop: tot, sat: [], nec: [], trab, er, hay: pop > 0 };
      for (let k = 0; k < 5; k++) { res.sat.push(tot[k] > 0 ? num[k] / tot[k] : 0.5); const o = []; for (const q in PES[k]) o.push({ k: q, n: NEC[q][0], ic: NEC[q][1], w: PES[k][q], v: tot[k] > 0 ? nec[k][q] / tot[k] : 0.5 }); o.sort((a, b) => a.v * 1 - b.v * 1); res.nec.push(o); }
      this.res = res; return res;
    },
    /* cuánto pesa cada etapa en la ciudad (0-1), para felicidad y peatones */
    cuota(k) { const r = this.res; if (!r || !r.hay) return null; const t = r.pop.reduce((a, b) => a + b, 0); return t > 0 ? r.pop[k] / t : null; },
    /* multiplicador de aparición de cada tipo de peatón según las edades de la ciudad */
    peso(tipo) {
      const m = { nino: 0, estu: 1, ofi: 2, adulto: 3, anc: 4 }[tipo]; if (m == null) return 1;
      const q = this.cuota(m); if (q == null) return 1; const b = (BASE[2][m]); return Math.max(0.25, Math.min(3, q / b));
    },
    /* aporta a la felicidad: cada etapa suma o resta según cuánto tiene de lo que necesita */
    felicidad(add) {
      const r = this.res; if (!r || !r.hay) return;
      for (let k = 0; k < 5; k++) { const q = this.cuota(k); if (q == null || q < 0.01) continue; add(ETAPAS[k].n, (r.sat[k] - 0.6) * 45 * q); }
      if (r.er < 0.8) add('Desempleo de adultos', -(0.8 - r.er) * 12);
    },
    filas(l, fila) {
      if (!l.etp) return ''; const o = fila('Etapas de vida', ETAPAS.map((e, k) => e.ic + ' ' + Math.round(l.etp.m[k] * (l.info.pop || 0))).join(' · '));
      return o;
    },
    panel(j) {
      let el = document.getElementById('panelEtapas'); if (!el) { el = document.createElement('div'); el.id = 'panelEtapas'; document.body.appendChild(el); }
      el.classList.toggle('on'); if (!el.classList.contains('on')) return;
      const pintar = () => {
        if (!el.classList.contains('on')) return; const r = this.res, f = V3.fmtNum;
        if (!r || !r.hay) { el.innerHTML = '<button class="x">×</button><h3>Etapas de vida</h3><p>Aún no vive nadie. Zonifica vivienda y, cuando lleguen habitantes, aquí verás cuántos son niños, adolescentes, jóvenes, adultos y ancianos y qué necesita cada grupo.</p>'; el.querySelector('.x').onclick = () => el.classList.remove('on'); return; }
        const tot = r.pop.reduce((a, b) => a + b, 0) || 1, col = (v) => v >= 0.65 ? '#4ad06a' : v >= 0.4 ? '#f2c14e' : '#e0554a';
        el.innerHTML = '<button class="x">×</button><h3>Etapas de vida</h3>' + ETAPAS.map((e, k) => {
          const s = r.sat[k], falta = r.nec[k].filter((q) => q.v < 0.5).slice(0, 3);
          return `<div class="etp"><div class="etpC"><b>${e.ic} ${e.n}</b> <small>${e.edad} años</small><span>${f(Math.round(r.pop[k]))} · ${Math.round(100 * r.pop[k] / tot)}%</span></div><div class="etpB" title="Satisfacción ${Math.round(s * 100)}%"><i style="width:${Math.round(s * 100)}%;background:${col(s)}"></i></div>` +
            r.nec[k].slice().sort((a, b) => b.w - a.w).map((q) => `<div class="etpN" title="Peso ${Math.round(q.w * 100)}% de esta etapa"><span>${q.ic} ${q.n}</span><span class="etpV" style="color:${col(q.v)}">${Math.round(q.v * 100)}%</span></div>`).join('') +
            (falta.length ? `<div class="etpF">Pide: ${falta.map((q) => q.ic + ' ' + q.n.toLowerCase()).join(', ')}</div>` : '<div class="etpF ok">Satisfechos</div>') + '</div>';
        }).join('') + `<p class="peAyuda">Trabajadores posibles: ${f(Math.round(r.trab))} · empleos: ${f(j.sim.empleos)}. Si una etapa está insatisfecha, sus habitantes se van y baja la felicidad; la mezcla de edades también cambia a los peatones de la calle.</p>`;
        el.querySelector('.x').onclick = () => el.classList.remove('on');
      };
      pintar(); clearInterval(this._iv); this._iv = setInterval(() => { if (!el.classList.contains('on')) clearInterval(this._iv); else pintar(); }, 1500);
    },
  };
  V3.Etapas = Etapas;
})();
