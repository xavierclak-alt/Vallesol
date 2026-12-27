/* Vallesol v3 — hitos (objetivos con premio) y apagones; los demás desastres están en desastres.js. Panel 🏆. Todo se guarda en sim.toSave().hitos */
(function () {
  'use strict';
  const V3 = window.V3;
  const F = (n) => V3.fmtNum(n);
  /* cada hito: id, texto, cómo se cumple, premio en Ⓥ */
  const HITOS = [
    { id: 'p0', ic: '🏠', t: 'Primer barrio: 200 habitantes', ok: (s) => s.pop >= 200, premio: 5000 },
    { id: 'p1', ic: '🏘️', t: 'Aldea: 1.000 habitantes', ok: (s) => s.pop >= 1000, premio: 15000 },
    { id: 'p2', ic: '🏡', t: 'Pueblo: 5.000 habitantes', ok: (s) => s.pop >= 5000, premio: 40000 },
    { id: 'p3', ic: '🏙️', t: 'Ciudad: 20.000 habitantes', ok: (s) => s.pop >= 20000, premio: 120000 },
    { id: 'p4', ic: '🌆', t: 'Gran ciudad: 100.000 habitantes', ok: (s) => s.pop >= 100000, premio: 500000 },
    { id: 'p5', ic: '🌃', t: 'Metrópolis: 500.000 habitantes', ok: (s) => s.pop >= 500000, premio: 2000000 },
    { id: 'e1', ic: '💼', t: 'Pleno empleo: empleos para el 45 % de la gente (mín. 1.000 hab.)', ok: (s) => s.pop >= 1000 && s.emp >= s.pop * 0.45, premio: 25000 },
    { id: 'f1', ic: '😀', t: 'Ciudad feliz: felicidad de 70 o más (mín. 2.000 hab.)', ok: (s, j) => s.pop >= 2000 && (j.servicios.felicidad || 0) >= 70, premio: 60000 },
    { id: 's1', ic: '🏗️', t: '20 servicios construidos', ok: (s, j) => j.servicios.items.length >= 20, premio: 30000 },
    { id: 'c1', ic: '🛣️', t: 'Conectada: 3 conexiones con mapas vecinos', ok: (s, j) => j.vecinos && j.vecinos.con.length >= 3, premio: 40000 },
    { id: 't1', ic: '🚌', t: 'Transporte público: 3 líneas', ok: (s, j) => j.transporte && j.transporte.lineas.length >= 3, premio: 35000 },
    { id: 'd1', ic: '💰', t: 'Sanear las cuentas: ahorrar 500.000 Ⓥ', ok: (s) => !s.ilimitado && s.dinero >= 500000, premio: 100000 },
    { id: 'v1', ic: '🏛️', t: 'Cultura y gobierno: ayuntamiento y 3 edificios culturales', ok: (s, j) => j.servicios.items.some((i) => i.id === 'ayuntamiento') && j.servicios.items.filter((i) => i.def && /biblioteca|museo|galeria|teatro|cine|centroCultural|auditorio/.test(i.id)).length >= 3, premio: 50000 },
  ];
  const Hitos = {
    HITOS,
    /* cada 4 s: ¿se cumplió algún hito? y ¿toca un desastre? */
    update(S, dt) {
      const j = S.j; this._t = (this._t || 0) + dt; if (this._t < 4) return; const dt4 = this._t; this._t = 0;
      S.hitos = S.hitos || []; if (!S.pop) return;
      for (const h of HITOS) { if (S.hitos.includes(h.id)) continue; let ok = false; try { ok = h.ok(S, j); } catch (e) { ok = false; } if (ok) { S.hitos.push(h.id); if (!S.ilimitado) S.dinero += h.premio; j.aviso('🏆 Hito: ' + h.t + (S.ilimitado ? '' : ' · premio Ⓥ ' + F(h.premio)) + (V3.Desbloqueo && V3.Desbloqueo.abre(h.id) && !S.ilimitado ? ' · 🔓 desbloquea ' + V3.Desbloqueo.resumen(h.id) : '')); this._refrescar(); } }
      if (j.servicios.apagon > 0) j.servicios.apagon = Math.max(0, j.servicios.apagon - dt4); /* un apagón en curso termina aunque se apaguen los desastres */
      if (S.desastres !== 0 && S.pop > 3000) this._desastres(S, dt4); /* dt ya viene multiplicado por la velocidad */
    },
    _desastres(S, dt) {
      const j = S.j, sv = j.servicios;
      /* apagón: tormenta sobre la red; la luz cae al 30 % unos 60 s (un apagón cada ~10 días de media) */
      if (!sv.apagon && Math.random() < dt / 2000) { sv.apagon = 60; j.aviso('⚡ Apagón por tormenta: la luz cae unos segundos. Las baterías y una red mayor lo suavizan.'); }
      V3.Des.azar(S, dt); /* tornado, inundación, terremoto e incendio grande */
    },
    panel(j) {
      let el = document.getElementById('panelHitos'); if (!el) { el = document.createElement('div'); el.id = 'panelHitos'; document.body.appendChild(el); }
      el.classList.toggle('on'); this._el = el; this._j = j; if (el.classList.contains('on')) this._refrescar();
    },
    _refrescar() {
      const el = this._el; if (!el || !el.classList.contains('on')) return; const S = this._j.sim, hs = S.hitos || [];
      el.innerHTML = '<button class="x">×</button><h3>🏆 Hitos</h3>' + `<p class="peAyuda">${hs.length} de ${HITOS.length} cumplidos</p>` + HITOS.map((h) => `<div class="hit${hs.includes(h.id) ? ' ok' : ''}"><span>${hs.includes(h.id) ? '✅' : h.ic} ${h.t}</span><small>Ⓥ ${F(h.premio)}</small>${V3.Desbloqueo && V3.Desbloqueo.abre(h.id) ? `<div class="hitA">🔓 ${V3.Desbloqueo.resumen(h.id)}</div>` : ''}</div>`).join('') +
        `<label class="hitD"><input type="checkbox" id="hitDes" ${S.desastres === 0 ? '' : 'checked'}> Que lleguen desastres solos (se ven en ⚖️ Gobierno → Emergencias)</label>`;
      el.querySelector('.x').onclick = () => el.classList.remove('on'); el.querySelector('#hitDes').onchange = (e) => { S.desastres = e.target.checked ? 1 : 0; };
    },
  };
  V3.Hitos = Hitos;
})();
