/* Vallesol v3 — estadísticas: botón de salud de la ciudad (arriba a la izquierda) y tablero con gente, economía y servicios (Esc lo cierra). */
(function () {
  'use strict';
  const V3 = window.V3, $ = (id) => document.getElementById(id);
  const F = (n) => (V3.fmtNum ? V3.fmtNum(Math.round(n)) : String(Math.round(n)));
  const col = (p) => (p >= 80 ? '#6fd99a' : p >= 50 ? '#f2c14e' : '#ff6b57');
  const J = () => window.vallesol, jugando = () => { const j = J(); return !!(j && j.mundo && !j.cargando && j.sim && $('hud') && !$('hud').classList.contains('oculto')); };
  let H = { sim: null, pop: [], din: [] }, tPrev = 0, abierto = false, tab = 'res';
  const ETQ = [['🧒', 'Niños', '#6bd66b'], ['🧑‍🎓', 'Adolescentes', '#59d4c4'], ['🧑', 'Jóvenes', '#59a8ff'], ['🧑‍💼', 'Adultos', '#f2c14e'], ['👴', 'Mayores', '#c79bff']];
  function ratio(q) { return q.dem < 0.01 ? null : Math.min(100, Math.round(100 * q.prod / q.dem)); }
  function linea(v, c) {
    if (v.length < 2) return '<div class="tvacio">Reuniendo datos…</div>'; const mn = Math.min(...v), mx = Math.max(...v), d = mx - mn || 1;
    const pts = v.map((y, i) => `${(i / (v.length - 1) * 300).toFixed(1)},${(70 - (y - mn) / d * 62).toFixed(1)}`).join(' ');
    return `<svg class="tl" viewBox="0 0 300 76" preserveAspectRatio="none"><polygon fill="${c}22" points="0,76 ${pts} 300,76"/><polyline fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round" points="${pts}"/></svg>`;
  }
  function barra(ic, n, p, extra) { return `<div class="tb"><span>${ic} ${n}</span><div><u style="width:${p == null ? 0 : p}%;background:${p == null ? '#555' : col(p)}"></u></div><b>${p == null ? '—' : p + '%'}</b></div>` + (extra ? `<small class="tex">${extra}</small>` : ''); }
  function dona(vals) {
    const t = vals.reduce((a, b) => a + b, 0); if (t <= 0) return ''; let off = 0, s = '';
    vals.forEach((v, i) => { const p = v / t * 100; s += `<circle cx="21" cy="21" r="15.9" fill="none" stroke="${ETQ[i][2]}" stroke-width="7" stroke-dasharray="${p.toFixed(2)} ${(100 - p).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 21 21)"/>`; off += p; });
    return `<div class="tdona"><svg viewBox="0 0 42 42">${s}</svg><ul>${vals.map((v, i) => `<li><i style="background:${ETQ[i][2]}"></i>${ETQ[i][0]} ${ETQ[i][1]} ${Math.round(v / t * 100)}%</li>`).join('')}</ul></div>`;
  }
  function datos() {
    const j = J(), sim = j.sim, S = j.servicios, r = S.res, P = S.problemas || [], E = V3.Etapas && V3.Etapas.res;
    return { j, sim, S, r, P, E, urg: P.filter((q) => (q.g || 1) >= 2).length };
  }
  function muestrear() {
    const j = J(); if (!j || !j.sim) return; if (H.sim !== j.sim) H = { sim: j.sim, pop: [], din: [] };
    const t = performance.now(); if (t - tPrev < 3000) return; tPrev = t; H.pop.push(j.sim.pop); H.din.push(j.sim.dinero); if (H.pop.length > 90) { H.pop.shift(); H.din.shift(); }
  }
  function boton() {
    let b = $('salud'); if (!b) { b = document.createElement('button'); b.id = 'salud'; $('hud').appendChild(b); b.onclick = () => alternar(); }
    const d = datos(), n = d.P.length, est = d.urg ? ['🙁', '#ff6b57', 'Ciudad en crisis'] : n ? ['😐', '#f2c14e', 'Con problemas'] : ['🙂', '#6fd99a', 'Ciudad sana'];
    const k = est[2] + n + F(d.sim.pop); if (b._k !== k) { b._k = k; b.innerHTML = `<i style="background:${est[1]}">${est[0]}</i><div><b>${est[2]}</b><small>${F(d.sim.pop)} hab. · ${n ? n + (n > 1 ? ' problemas' : ' problema') : 'sin problemas'}</small></div>`; }
    b.classList.toggle('mal', d.urg > 0);
  }
  function tablero() {
    let t = $('tablero'); if (!t) {
      t = document.createElement('div'); t.id = 'tablero'; t.className = 'oculto'; $('hud').appendChild(t);
      t.innerHTML = '<h4><span class="tbTit">Ciudad</span><nav id="tbTabs"><button data-t="res">Resumen</button><button data-t="eco">Dinero</button><button data-t="hit">Premios</button>' + V3.Gob.TABS.map((q) => `<button data-gob="${q[0]}">${V3.Ico.limpio(q[1])}</button>`).join('') + '</nav><button class="tx" title="Cerrar">×</button></h4><div id="tbRes"></div><div id="tbEco"></div><div id="tbHit"></div>';
      t.querySelector('.tx').onclick = () => alternar(false);
      t.querySelectorAll('#tbTabs [data-gob]').forEach((x) => { x.onclick = () => { alternar(false); V3.Gob.abrir(J(), x.dataset.gob); }; });
      t.querySelectorAll('#tbTabs [data-t]').forEach((x) => { x.onclick = () => pestana(x.dataset.t); });
    } return t;
  }
  function pestana(k) {
    const t = tablero(), j = J(); tab = k; t.dataset.tab = k;
    t.querySelectorAll('#tbTabs button').forEach((x) => x.classList.toggle('on', x.dataset.t === k)); if (V3.NX) V3.NX.pestanas($('tbTabs'));
    const P = $('panelEco');
    if (k === 'eco') { if (P.parentNode !== $('tbEco')) $('tbEco').appendChild(P); if (j) j._eco0(true); P.classList.remove('oculto'); }
    else { if (j && !P.classList.contains('oculto')) j._eco0(false); P.classList.add('oculto'); if (k === 'res') pintar(true); }
    const Hh = V3.Hitos, el = $('panelHitos');
    if (k === 'hit' && Hh && j) { if (el) el.classList.remove('on'); Hh._p0.call(Hh, j); const e2 = $('panelHitos'); if (e2.parentNode !== $('tbHit')) $('tbHit').appendChild(e2); Hh._refrescar(); }
    else if (el) el.classList.remove('on');
  }
  const ZN = { 1: ['🏠', 'Vivienda'], 2: ['🏬', 'Comercio'], 3: ['🏭', 'Industria'] }, NV = ['Baja', 'Media', 'Alta'];
  const pal = (d) => (d >= 0.45 ? ['Mucha', '#6fd99a'] : d >= 0.2 ? ['Buena', '#7fe0d3'] : d >= 0 ? ['Poca', '#f2c14e'] : ['Sobra', '#ff8a6b']);
  function demanda(sim) {
    const D = sim.demanda; if (!D) return '<div class="tvacio">Aún sin datos</div>'; let h = '<p class="tay">Barra llena = la ciudad quiere más de eso. «Sobra» = ya hay de más.</p>', top = null;
    for (const z of [1, 2, 3]) {
      const a = D[z], mx = Math.max(...a); if (!top || mx > top.d) top = { d: mx, z, i: a.indexOf(mx) };
      h += `<div class="tz"><b>${ZN[z][0]} ${ZN[z][1]}</b>` + a.map((d, i) => { const q = pal(d), w = Math.max(0, Math.min(100, Math.round(d / 0.45 * 100))); return `<div class="tb2"><span>${NV[i]}</span><div><u style="width:${w}%;background:${q[1]}"></u></div><em style="color:${q[1]}">${q[0]}</em></div>`; }).join('');
      const why = []; for (let i = 0; i < 3; i++) for (const t of (sim.explicar ? sim.explicar(z, i) : [])) { const k = t.replace(/\d+/g, '#'); if (!why.some((w) => w[0] === k)) why.push([k, t, i]); }
      h += why.slice(0, 3).map((w) => `<small class="tex">${NV[w[2]]}: ${w[1]}</small>`).join('') + '</div>';
    }
    if (top && top.d > 0.15) h += `<div class="tsug">💡 Lo que más falta: <b>${ZN[top.z][1]} de densidad ${NV[top.i].toLowerCase()}</b>. Zonifica más de eso.</div>`;
    else h += '<div class="tsug">💡 La ciudad está equilibrada ahora mismo.</div>';
    return h;
  }
  function pintar(f) {
    const t = tablero(); if (t.classList.contains('oculto') || tab !== 'res') return; const d = datos(), { sim, r, E } = d, S = d.S;
    const bal = r.ingreso - r.mant, trab = E && E.hay ? E.trab : null, cub = trab ? Math.min(100, Math.round(100 * sim.empleos / Math.max(1, trab))) : null;
    const D = sim.demanda || {}, dm = (z) => { const a = D[z]; if (!a) return null; return Math.max(0, Math.min(100, Math.round(100 * Math.max(...a)))); };
    const fel = S.felicidad != null ? Math.round(S.felicidad) : null;
    const gastoMax = Math.max(r.ingreso, r.mant, 1);
    const html = `<div class="tc"><label>Gente</label>
 <div class="tk"><small>Población</small><b>${F(sim.pop)}</b>${linea(H.pop, '#7fe0d3')}</div>
 <div class="tk"><small>Edades</small>${E && E.hay ? dona(E.pop) : '<div class="tvacio">Aún no vive nadie</div>'}${fel != null ? barra('🙂', 'Felicidad', Math.max(0, Math.min(100, fel))) : ''}</div></div>
<div class="tc"><label>Economía</label>
 <div class="tk"><small>Balance diario</small><b class="${bal < 0 ? 'neg' : 'pos'}">${bal < 0 ? '− ' : '+ '}Ⓥ ${F(Math.abs(bal))}</b>
  <div class="tbal"><div><u style="height:${Math.round(70 * r.ingreso / gastoMax)}px;background:#6fd99a"></u><span>Ingresos<br>Ⓥ ${F(r.ingreso)}</span></div><div><u style="height:${Math.round(70 * r.mant / gastoMax)}px;background:#ff6b57"></u><span>Gastos<br>Ⓥ ${F(r.mant)}</span></div></div></div>
 <div class="tk"><small>Dinero</small><b>Ⓥ ${F(sim.dinero)}</b>${linea(H.din, '#f2c14e')}</div>
 <div class="tk"><small>Empleos</small><b>${F(sim.empleos)}</b>${barra('💼', 'Trabajadores con empleo', cub)}</div>
 <button class="tbIr" data-t="eco">⚙ Impuestos, presupuesto y tarifas →</button></div>
<div class="tc"><label>Servicios</label>
 <div class="tk">${barra('⚡', 'Energía', ratio(r.en))}${barra('💧', 'Agua', ratio(r.ag))}${barra('🚰', 'Alcantarillado', ratio(r.al))}${barra('🗑️', 'Basura', ratio(r.ba))}</div>
 <div class="tk tdem"><small>Qué pide la ciudad</small>${demanda(sim)}</div>
 <div class="tk tprob"><small>Problemas</small>${d.P.length ? d.P.slice(0, 4).map((q) => `<div>${q.ic || '⚠'} ${q.t}</div>`).join('') + (d.P.length > 4 ? `<div class="mu">y ${d.P.length - 4} más en 🔔 Avisos</div>` : '') : '<div class="pos">Todo en orden 👍</div>'}</div></div>`;
    const R = $('tbRes'); if (f || R._k !== html) { R._k = html; R.innerHTML = html; R.querySelectorAll('.tbIr').forEach((x) => { x.onclick = () => pestana('eco'); }); }
  }
  function alternar(v, k) {
    const t = tablero(); abierto = v == null ? !abierto : v; t.classList.toggle('oculto', !abierto);
    if (abierto) { pestana(k || tab || 'res'); t.classList.remove('anim'); void t.offsetWidth; t.classList.add('anim'); }
    else { const hp = $('panelHitos'); if (hp) hp.classList.remove('on'); const P = $('panelEco'), j = J(); if (j && j._eco0 && !P.classList.contains('oculto')) j._eco0(false); P.classList.add('oculto'); }
  }
  /* el botón/menú de Economía del juego abre esta pestaña en vez de otro panel */
  function enlazar() {
    const H0 = V3.Hitos; if (H0 && !H0._tb) { H0._tb = 1; H0._p0 = H0.panel; H0.panel = function () { if (abierto && tab === 'hit') alternar(false); else { abierto = true; tablero().classList.remove('oculto'); pestana('hit'); } }; }
    const j = J(); if (!j || j._eco0) return; j._eco0 = j.panelEco.bind(j);
    j.panelEco = function (ver) {
      const en = abierto && tab === 'eco';
      if (ver === undefined) ver = !en;
      if (ver) { if (en) return this._eco0(true); abierto = true; tablero().classList.remove('oculto'); pestana('eco'); tablero().classList.add('anim'); }
      else if (en) alternar(false);
    };
  }
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && abierto) { alternar(false); e.stopImmediatePropagation(); } }, true);
  setInterval(() => { enlazar(); if (!jugando()) { const b = $('salud'); if (b) b.style.display = 'none'; return; } const b = $('salud'); if (b) b.style.display = ''; muestrear(); boton(); pintar(); }, 700);
  V3.Tablero = { alternar, abierto: () => abierto };
})();
