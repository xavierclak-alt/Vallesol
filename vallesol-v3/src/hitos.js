/* Vallesol v3 — hitos (objetivos con premio) y apagones; los demás desastres están en desastres.js. Panel 🏆. Todo se guarda en sim.toSave().hitos */
(function () {
  'use strict';
  const V3 = window.V3;
  const F = (n) => V3.fmtNum(n);
  /* cada hito: id, texto, cuánto va cumplido (1 = hecho), premio en Ⓥ y edificio que regala */
  const hay = (j, re) => j.servicios.items.filter((i) => re.test(i.id)).length, cob = (j, L) => Math.min(...L.map((k) => (j.servicios.res.cob[k] || 0) / 60));
  const HITOS = [
    { id: 'a1', ic: '🏛️', t: 'Inaugura el ayuntamiento', v: (s, j) => hay(j, /^ayuntamiento$/), premio: 5000, da: 'plaza' },
    { id: 'p0', ic: '🏠', t: 'Primer barrio: 200 habitantes', v: (s, j) => s.pop / 200, premio: 5000, da: 'n_cafe' },
    { id: 'p1', ic: '🏘️', t: 'Aldea: 1.000 habitantes', v: (s, j) => s.pop / 1000, premio: 15000, da: 'n_super' },
    { id: 'p2', ic: '🏡', t: 'Pueblo: 5.000 habitantes', v: (s, j) => s.pop / 5000, premio: 40000, da: 'n_cine' },
    { id: 'p3', ic: '🏙️', t: 'Ciudad: 20.000 habitantes', v: (s, j) => s.pop / 20000, premio: 120000, da: 'n_hotel' },
    { id: 'p4', ic: '🌆', t: 'Gran ciudad: 100.000 habitantes', v: (s, j) => s.pop / 100000, premio: 500000, da: 'n_mall' },
    { id: 'p5', ic: '🌃', t: 'Metrópolis: 500.000 habitantes', v: (s, j) => s.pop / 500000, premio: 2000000, da: 'n_garaje' },
    { id: 'e1', ic: '💼', t: 'Pleno empleo: empleos para el 45 % de la gente (mín. 1.000 hab.)', v: (s, j) => Math.min(s.pop / 1000, (s.empleos || 0) / Math.max(1, s.pop * 0.45)), premio: 25000, da: 'n_rest' },
    { id: 'f1', ic: '😀', t: 'Ciudad feliz: felicidad de 70 o más (mín. 2.000 hab.)', v: (s, j) => Math.min(s.pop / 2000, (j.servicios.felicidad || 0) / 70), premio: 60000, da: 'jardin' },
    { id: 's1', ic: '🏗️', t: '20 servicios construidos', v: (s, j) => j.servicios.items.length / 20, premio: 30000, da: 'n_gas' },
    { id: 'c1', ic: '🛣️', t: 'Conectada: 3 conexiones con mapas vecinos', v: (s, j) => (j.vecinos ? j.vecinos.con.length : 0) / 3, premio: 40000, da: 'n_hotel' },
    { id: 't1', ic: '🚌', t: 'Transporte público: 3 líneas', v: (s, j) => (j.transporte ? j.transporte.lineas.length : 0) / 3, premio: 35000, da: 'n_garaje' },
    { id: 'd1', ic: '💰', t: 'Sanear las cuentas: ahorrar 500.000 Ⓥ', v: (s, j) => s.ilimitado ? 0 : s.dinero / 500000, premio: 100000, da: 'n_autos' },
    { id: 'v1', ic: '🏛️', t: 'Cultura y gobierno: ayuntamiento y 3 edificios culturales', v: (s, j) => ((hay(j, /^ayuntamiento$/) ? 1 : 0) + Math.min(3, hay(j, /biblioteca|museo|galeria|teatro|cine|centroCultural|auditorio/))) / 4, premio: 50000, da: 'monumento' },
    { id: 'g1', ic: '🚓', t: 'Ciudad segura: policía y bomberos llegan al 60 % (mín. 1.500 hab.)', v: (s, j) => Math.min(s.pop / 1500, cob(j, ['pol', 'bom'])), premio: 30000, da: 'jardin' },
    { id: 'k1', ic: '🌳', t: 'Ciudad verde: los parques llegan al 60 % (mín. 1.500 hab.)', v: (s, j) => Math.min(s.pop / 1500, cob(j, ['par'])), premio: 30000, da: 'parque' },
    { id: 'u1', ic: '🎓', t: 'Todos a clase: la educación llega al 60 % (mín. 1.500 hab.)', v: (s, j) => Math.min(s.pop / 1500, cob(j, ['edu'])), premio: 30000, da: 'plaza' },
  ];
  const Hitos = {
    HITOS,
    /* cada 4 s: ¿se cumplió algún hito? y ¿toca un desastre? */
    update(S, dt) {
      const j = S.j; this._t = (this._t || 0) + dt; if (this._t < 4) return; const dt4 = this._t; this._t = 0;
      S.hitos = S.hitos || []; let nuevo = 0;
      for (const h of HITOS) if (!S.hitos.includes(h.id) && this.va(h, S, j) >= 1) { S.hitos.push(h.id); S.cobra(h.premio); V3.Premios.hito(j, h); nuevo = 1; }
      if (nuevo) this._refrescar(); if (!S.pop) return;
      if (j.servicios.apagon > 0) j.servicios.apagon = Math.max(0, j.servicios.apagon - dt4); /* un apagón en curso termina aunque se apaguen los desastres */
      if (S.desastres !== 0 && S.pop > 3000) this._desastres(S, dt4); /* dt ya viene multiplicado por la velocidad */
    },
    _desastres(S, dt) {
      const j = S.j, sv = j.servicios;
      /* apagón: tormenta sobre la red; la luz cae al 30 % unos 60 s (un apagón cada ~10 días de media) */
      if (!sv.apagon && Math.random() < dt / 2000) { sv.apagon = 60; j.aviso('⚡ Apagón por tormenta: la luz cae unos segundos. Las baterías y una red mayor lo suavizan.'); }
      V3.Des.azar(S, dt); /* tornado, inundación, terremoto e incendio grande */
    },
    va(h, S, j) { const v = h.v(S, j); return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0; },
    panel(j) {
      let el = document.getElementById('panelHitos'); if (!el) { el = document.createElement('div'); el.id = 'panelHitos'; document.body.appendChild(el); }
      el.classList.toggle('on'); this._el = el; this._j = j; if (el.classList.contains('on')) this._refrescar();
    },
    _refrescar() {
      const el = this._el; if (!el || !el.classList.contains('on')) return; const S = this._j.sim, hs = S.hitos || [];
      const j = this._j, D = V3.Desbloqueo, L = HITOS.map((h) => [h, hs.includes(h.id) ? 2 : this.va(h, S, j)]).sort((a, b) => (a[1] > 1) - (b[1] > 1)); /* los cumplidos, al final */
      el.innerHTML = '<button class="x">×</button><h3>🏆 Premios</h3>' + V3.Premios.pinta(j) + `<p class="peAyuda">${hs.length} de ${HITOS.length} hitos cumplidos. Cada uno da dinero y un premio: un negocio privado que paga la obra (y da empleos) o un adorno como plazas, jardines y monumentos.</p>` + L.map(([h, v]) => `<div class="hit${v > 1 ? ' ok' : ''}"><span>${v > 1 ? '✅' : h.ic} ${h.t}</span>${v > 1 ? '' : `<u><i style="width:${Math.round(v * 100)}%"></i></u>`}<small>Ⓥ ${F(h.premio)} y ${V3.Premios.privado(h.da) ? 'una inversión privada' : 'un adorno para la ciudad'}: ${V3.Premios.nombre(h.da).toLowerCase()}</small>${D.abre(h.id) && !D.abierto(j) ? `<div class="hitA">${v > 1 ? 'Abrió' : 'Abre'} ${D.resumen(h.id)}</div>` : ''}</div>`).join('') +
        `<label class="hitD"><input type="checkbox" id="hitDes" ${S.desastres === 0 ? '' : 'checked'}> Que lleguen desastres solos (se ven en ⚖️ Gobierno → Emergencias)</label>`;
      V3.Premios.enlaza(j, el); el.querySelector('.x').onclick = () => el.classList.remove('on'); el.querySelector('#hitDes').onchange = (e) => { S.desastres = e.target.checked ? 1 : 0; };
    },
  };
  V3.Hitos = Hitos;
})();
