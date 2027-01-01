/* Vallesol v3 — panel ⚖️ con catorce pestañas: alcalde (aprobación y elecciones), calendario, emergencias, invierno, leyes, distritos, correo e internet, turismo, crimen, cementerios, industria, vecinos, calles y tránsito. Mientras está abierto marca sobre el mapa los lugares de los que habla. */
(function () {
  'use strict';
  const V3 = window.V3, F = (n) => V3.fmtNum(Math.round(n)), $ = (i) => document.getElementById(i);
  const TABS = [['alcalde', '🗳️ Alcalde'], ['calendario', '📅 Calendario'], ['leyes', '📜 Leyes'], ['distritos', '🗺️ Distritos'], ['turismo', '🧳 Turismo'], ['crimen', '🚨 Crimen'], ['seguridad', '🚓 Seguridad'], ['muertes', '⚰️ Cementerios'], ['industria', '⛏️ Industria'], ['vecinos', '🤝 Vecinos'], ['calles', '🚧 Calles'], ['transito', '🚦 Tránsito'], ['correo', '📮 Correo e internet'], ['emerg', '🌪️ Emergencias'], ['invierno', '❄️ Invierno'], ['civico', '🎭 Vida cívica']];
  const plata = (v) => (Math.abs(v) < 0.5 ? '<span>gratis</span>' : v > 0 ? `<span class="pos">+Ⓥ ${F(v)}</span>` : `<span class="neg">−Ⓥ ${F(-v)}</span>`);
  const barras = (L, col) => { const mx = Math.max(...L.map((a) => a[1]), 1e-9); return L.map((a) => `<div class="gbF"><span>${a[0]}</span><em><u style="width:${Math.round(100 * a[1] / mx)}%;background:${col}"></u></em><b>${F(a[1])}</b></div>`).join(''); };
  const kpi = (L) => `<div class="gbK">${L.map((a) => `<div><b class="${a[2] || ''}">${a[0]}</b><small>${a[1]}</small></div>`).join('')}</div>`;
  const Gob = {
    TABS, tab: 'leyes', grupo: 'Todas', pines: [],
    abierto() { const e = $('panelGob'); return !!e && !e.classList.contains('oculto'); },
    abrir(j, tab) {
      let el = $('panelGob'); if (!el) { el = document.createElement('div'); el.id = 'panelGob'; el.className = 'oculto'; $('hud').appendChild(el); addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.abierto()) V3.UI.cerrar(); }); }
      if (!this.abierto()) { j.setTool(null); }
      this.j = j; this.tab = tab; el.classList.remove('oculto'); this._vista(tab === 'crimen' ? 'cri' : tab === 'industria' ? 'rec' : tab === 'calles' ? 'desg' : tab === 'transito' ? 'lim' : tab === 'correo' ? 'net' : tab === 'emerg' && j.servicios.items.some((i) => i.id === 'e_refugio') ? 'ref' : null); j.ambiente.mostrarDistritos(tab === 'distritos'); if (tab === 'vecinos') V3.Tratos.nombres(j).then(() => { if (this.abierto() && this.tab === 'vecinos') this.pintar(); }); this.pintar(); el.scrollTop = 0; if (!this._raf) this._mover();
    },
    cerrar() { if (!this.abierto()) return; $('panelGob').classList.add('oculto'); this._vista(null); if (this.j.ambiente && !(this.j.tool && this.j.tool.k === 'distrito')) this.j.ambiente.mostrarDistritos(false); this._pines([]); },
    /* crimen pinta los edificios e industria los recursos del terreno; al salir deja la vista que había */
    _vista(si) {
      const S = this.j && this.j.servicios; if (!S || !S.G && !S.res) return; if (si === (this._puso || null)) return; if (si === 'rec') V3.Ind.ver = null;
      if (!this._puso) this._antes = S.vista || null; if (si) S.vista = si; else if (S.vista === this._puso) S.vista = this._antes; this._puso = si; S._vistaMalla(); const b = $('vistaBtn'); if (b) b.classList.toggle('on', !!S.vista);
    },
    /* lo llama servicios.calcular al terminar las cuentas */
    refrescar() { if (this.abierto() && !(document.activeElement && ['INPUT', 'SELECT'].includes(document.activeElement.tagName) && $('panelGob').contains(document.activeElement))) this.pintar(); },
    pintar() {
      const el = $('panelGob'), j = this.j, y = el.scrollTop; el.classList.toggle('ancho', this.tab === 'leyes' || (this.tab === 'distritos' && j.ambiente.dist.size > 0));
      el.innerHTML = `<h3>Ciudad<button class="x" title="Cerrar">✕</button></h3><div class="gbT">${[['res', 'Resumen'], ['eco', 'Dinero'], ['hit', 'Premios']].map((t) => `<button class="pest" data-tb="${t[0]}">${t[1]}</button>`).join('')}${TABS.map((t) => `<button class="pest${t[0] === this.tab ? ' on' : ''}" data-t="${t[0]}">${V3.Ico.limpio(t[1])}</button>`).join('')}</div>` + this['_' + this.tab](j);
      el.scrollTop = y; { const t = el.querySelector('.gbT'), on = t.querySelector('.on'); if (on) t.scrollLeft = on.offsetLeft - t.offsetLeft - 60; } el.querySelector('.x').onclick = () => V3.UI.cerrar();
      el.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => this.abrir(j, b.dataset.t); });
      if (V3.NX) V3.NX.pestanas(el.querySelector('.gbT'));
      el.querySelectorAll('[data-tb]').forEach((b) => { b.onclick = () => { V3.UI.cerrar(); V3.Tablero.alternar(true, b.dataset.tb); }; });
      el.querySelectorAll('[data-g]').forEach((b) => { b.onclick = () => { this.grupo = b.dataset.g; this.pintar(); }; });
      el.querySelectorAll('[data-ley]').forEach((b) => { b.onclick = () => { const S = j.sim, o = b.dataset.ley; V3.Ord.poner(S, o, !V3.Ord.activa(S, o)); S._demanda(); j.servicios.calcular(S.pop, S.empleos); /* calcular vuelve a pintar este panel */ if (!$('panelEco').classList.contains('oculto')) j.panelEco(true); }; });
      el.querySelectorAll('[data-ir]').forEach((b) => { b.onclick = () => { const [x, z] = b.dataset.ir.split(',').map(Number); j.irA(x, z); if (b.dataset.pon) this._poner(j, b.dataset.pon); }; });
      el.querySelectorAll('[data-pon]:not([data-ir])').forEach((b) => { b.onclick = () => this._poner(j, b.dataset.pon); });
      el.querySelectorAll('[data-of]').forEach((b) => { b.onclick = () => { if (V3.Tratos.aceptar(j, b.dataset.of)) j.servicios.calcular(j.sim.pop, j.sim.empleos); this.pintar(); }; });
      el.querySelectorAll('[data-rom]').forEach((b) => { b.onclick = () => { if (this._seguro !== b.dataset.rom) { this._seguro = b.dataset.rom; setTimeout(() => { this._seguro = null; }, 6000); this.pintar(); return; } this._seguro = null; V3.Tratos.romper(j, +b.dataset.rom); j.servicios.calcular(j.sim.pop, j.sim.empleos); this.pintar(); }; });
      el.querySelectorAll('[data-asf]').forEach((b) => { b.onclick = () => { const c = V3.Calzada, ch = j.calles.chains.find((q) => q.id === +b.dataset.asf); if (ch && c.reasfaltar(j, ch, true)) { j.servicios.calcular(j.sim.pop, j.sim.empleos); j.servicios._vistaMalla(); } }; });
      el.querySelectorAll('[data-nor]').forEach((b) => { b.onclick = () => { const it = V3.UI.menu.flatMap((m) => m.subs || []).flatMap((s) => s.items).find((q) => q.id === b.dataset.nor), no = V3.Desbloqueo.bloqueo(j, it); if (no) { j.aviso(no); return; } V3.UI.cerrar(); j.setTool(it.tool); if (V3.UI._chip) V3.UI._chip(it); j.aviso(it.nombre + ': toca una calle'); }; });
      el.querySelectorAll('[data-tar]').forEach((b) => { b.onclick = () => { const [i, t] = b.dataset.tar.split(',').map(Number), p = (j.calles.peajes || [])[i]; if (!p) return; if (t) V3.Calzada.tarifa(j, p, t); else V3.Calzada.quitarPeaje(j, p); j.servicios.calcular(j.sim.pop, j.sim.empleos); this.pintar(); }; });
      if (this.tab === 'distritos') V3.Distr.enlazar(j, this, el); if (this.tab === 'alcalde') V3.Elec.enlazar(j, this, el); if (this.tab === 'civico') V3.Civ.enlazar(j, this, el); if (this.tab === 'emerg') V3.Des.enlazar(j, this, el); if (this.tab === 'invierno') V3.Inv.enlazar(j, this, el); if (this.tab === 'calendario') V3.Cal.enlazar(j, this, el); el.querySelectorAll('[data-red]').forEach((b) => { b.onclick = () => { this._vista(b.dataset.red); this.pintar(); }; });
      el.querySelectorAll('[data-ren]').forEach((b) => { b.onclick = () => { const t = V3.Tratos.L[+b.dataset.ren]; if (t) t.a = !t.a; this.pintar(); }; });
    },
    /* cierra el panel y deja la herramienta lista; si está bloqueada por un hito, lo dice */
    _poner(j, id) {
      const d = V3.Servicios.DEFS.find((q) => q.id === id), it = d && V3.Servicios.items(d.cat).find((q) => q.id === id); if (!it) return; const no = V3.Desbloqueo.bloqueo(j, it); if (no) { j.aviso(no); return; }
      V3.UI.cerrar(); j.setTool(it.tool); if (V3.UI._chip) V3.UI._chip(it); j.aviso('Toca junto a una calle para colocar: ' + d.n.toLowerCase());
    },
    _civico(j) { return V3.Civ.panel(j, this); },
    _muertes(j) {
      const M = V3.Muertes, r = M.res; if (!r || !(j.sim.pop > 0)) { this._pines([]); return '<p class="gbA">Todavía no vive nadie aquí.</p>'; }
      const cs = j.servicios.items.filter((i) => i.def.cob === 'fun'), B = r.fuera ? [] : M.barrios(j), dec = (v) => (v < 10 ? (Math.round(v * 10) / 10).toLocaleString('es') : F(v));
      this._pines([...cs.slice(0, 8).map((i) => ({ x: i.x, z: i.z, h: 14, t: i.def.tumbas ? `${i.def.ic} ${Math.round(100 * (i.tum || 0) / M.tumbas(i))} % lleno` : `${i.def.ic} ${dec(i.dia || 0)} al día`, mal: M.lleno(i) })), ...B.slice(0, 3).filter((b) => b.mu >= 2).map((b) => ({ x: b.x, z: b.z, h: 26, t: `<b>${b.nom}</b> · ${F(b.mu)} esperan`, mal: true }))]);
      let h = kpi([[dec(r.dia), 'fallecen al día'], [F(r.espera), 'esperan', r.pena > 0.25 ? 'neg' : 'pos'], [r.tumbas ? F(Math.max(0, r.tumbas - r.ocup)) : '0', 'tumbas libres', r.tumbas && r.ocup < r.tumbas * 0.9 ? '' : r.fuera ? '' : 'neg']]);
      const tot = r.dia || 1, L = [['Edad', r.causas[0]], ['Sin médico cerca', r.causas[1]], ['Aire contaminado', r.causas[2]]].map((a) => [a[0], 100 * a[1] / tot]).filter((a) => a[1] >= 0.5), mx = Math.max(...L.map((a) => a[1]), 1);
      h += `<h4>De qué mueren</h4>${L.map((a) => `<div class="gbF"><span>${a[0]}</span><em><u style="width:${Math.round(100 * a[1] / mx)}%;background:#b9b6d8"></u></em><b>${Math.round(a[1])} %</b></div>`).join('')}`;
      if (cs.length) h += `<h4>Lugares</h4>${cs.slice(0, 8).map((i) => { const o = i.def.tumbas ? Math.round(100 * (i.tum || 0) / M.tumbas(i)) : 0; return `<button class="gbB" data-ir="${i.x.toFixed(0)},${i.z.toFixed(0)}"><span>${i.def.ic} ${i.def.n}</span><small>${i.def.tumbas ? F(i.tum || 0) + ' de ' + F(M.tumbas(i)) + ' tumbas' : dec(i.dia || 0) + ' de ' + i.def.crem + ' al día'}</small><b class="${o > 90 ? 'neg' : ''}">${i.def.tumbas ? o + ' %' : ''}</b></button>`; }).join('')}`;
      if (r.gasto >= 1) h += `<div class="gbR"><span>${F(r.vec)} al día se entierran en otro municipio</span>${plata(-r.gasto)}</div>`;
      if (B.length) h += `<h4>Dónde esperan</h4>${B.map((b) => `<button class="gbB" data-ir="${b.x.toFixed(0)},${b.z.toFixed(0)}"><span>${b.nom}</span><small></small><b class="${b.mu >= 3 ? 'neg' : ''}">${F(b.mu)}</b></button>`).join('')}`;
      const quedan = r.tumbas - r.ocup, entra = cs.reduce((a, i) => a + (i.def.tumbas ? i.dia || 0 : 0), 0);
      h += `<p class="gbA">${r.fuera ? (j.sim.pop < M.DESDE ? 'Es un pueblo pequeño: los entierros se hacen en el municipio vecino. Desde ' + M.DESDE + ' habitantes hará falta un cementerio.' : 'Los entierros se hacen fuera y los pagas uno a uno. Con un cementerio o un crematorio propios dejas de depender de otros.') : !r.propio ? 'Sin cementerio los difuntos esperan días en casa: baja la felicidad y el valor de los barrios.' : r.pena > 0.25 ? 'Hay barrios a los que no llega ningún carro fúnebre. Pon otro cementerio cerca o añade cochera y carros desde Inspeccionar.' : entra > 0.1 && quedan < entra * 30 ? 'Quedan tumbas para unos ' + F(Math.max(0, quedan / entra)) + ' días. Añade nichos o un crematorio, que además vacía tumbas viejas.' : 'Todo atendido. Más médicos y aire limpio alargan la vida; nacimientos y mudanzas reemplazan a quien muere.'}</p>`;
      const p = B[0] || null, at = p ? ` data-ir="${p.x.toFixed(0)},${p.z.toFixed(0)}"` : ''; h += `<button class="gbP" data-pon="cementerio"${at}>Colocar un cementerio${p ? ' aquí' : ''}</button>`; if (r.propio) h += `<button class="gbP seg" data-pon="crematorio"${at}>Colocar un crematorio</button>`;
      return h;
    },
    _industria(j) {
      const I = V3.Ind, r = I.res, its = j.servicios.items.filter((i) => i.def.ind); this._pines(its.slice(0, 14).map((i) => ({ x: i.x, z: i.z, h: 22, t: `${i.def.ic} ${i.def.ind.g === 'ex' ? 'rinde ' + Math.round(100 * (i.rin || 0)) + ' %' : F(i.hace || 0) + ' al día'}`, mal: i.def.ind.g === 'ex' && (i.rin || 0) < 0.2 })));
      const ley = `<div class="gbLy">${Object.values(I.RECURSO).map((q) => `<span><i style="background:rgb(${q.col.map((v) => Math.round(v * 255)).join()})"></i>${q.n}</span>`).join('')}</div>`;
      let h = r ? kpi([[F(r.emp), 'empleos'], ['+Ⓥ ' + F(r.ing), 'ventas al día', 'pos'], [(r.ing - r.ga - r.mant >= 0 ? '+Ⓥ ' : '−Ⓥ ') + F(Math.abs(r.ing - r.ga - r.mant)), 'queda al día', r.ing - r.ga - r.mant >= 0 ? 'pos' : 'neg']]) : '<p class="gbA">El mapa muestra lo que hay en el terreno. Saca la materia prima, conviértela en una fábrica y vende el producto.</p>'; h += ley;
      I.CADENA.forEach((c, k) => {
        const q = r ? r.cad[k] : null, R = I.RECURSO[c.rec], ex = V3.Servicios.DEFS.find((d) => d.id === c.ex), fa = V3.Servicios.DEFS.find((d) => d.id === c.fa), hay = q && (q.nE || q.nF);
        h += `<div class="gbC"><b>${R.ic} ${c.mat} <i>→</i> ${c.ip} ${c.pro}</b>`;
        if (hay) { h += `<div class="gbR"><span>${q.nE ? 'Sacas ' + F(q.mat) + ' al día' : 'No sacas ' + c.mat.toLowerCase()}</span><span>${q.nF ? 'usas ' + F(q.usa) : ''}</span></div>`; if (q.imp >= 1) h += `<div class="gbR"><span>Importas ${F(q.imp)}</span>${plata(-q.ga)}</div>`; if (q.pro >= 1) h += `<div class="gbR"><span>Vendes ${F(q.loc)} en la ciudad y ${F(q.ex)} fuera</span>${plata(q.loc * c.pp + q.ex * c.pp * r.exp)}</div>`; if (q.sobra >= 1) h += `<div class="gbR"><span>Vendes ${F(q.sobra)} sin procesar</span>${plata(q.sobra * c.pm * r.exp)}</div>`; }
        h += `<div class="gbBs"><button class="gbP seg" data-pon="${c.ex}">${ex.ic} ${ex.n}</button><button class="gbP seg" data-pon="${c.fa}">${fa.ic} ${fa.n}</button></div></div>`;
      });
      if (r) h += `<p class="gbA">Fuera te pagan el ${Math.round(100 * r.exp)} % del precio. Sube con carreteras y trenes a los mapas vecinos, un puerto y una estación de carga.</p>`; return h;
    },
    _vecinos(j) {
      const X = V3.Tratos, r = X.res || { ing: 0, gasto: 0 }, TI = X.TIPO, L = X.L, lados = Object.keys(X.LADO).filter((l) => X.existe(j, l)); if (!lados.length) { this._pines([]); return '<p class="gbA">Este mapa no tiene vecinos en la región.</p>'; }
      this._pines(lados.map((l) => { const s = X.salida(j, l), n = L.filter((t) => t.l === l).length; return s ? { x: s.x, z: s.z, h: 16, t: `<b>${X.nombre(l)}</b>${n ? ' · ' + n + (n > 1 ? ' tratos' : ' trato') : ''}` } : null; }).filter(Boolean));
      const cant = (t) => `${F(t.q)} ${TI[t.k].u}`, por = (t) => plata((t.v ? 1 : -1) * t.q * t.p); let h = kpi([[L.length, L.length === 1 ? 'trato' : 'tratos'], ['+Ⓥ ' + F(r.ing), 'vendes al día', r.ing >= 1 ? 'pos' : ''], ['−Ⓥ ' + F(r.gasto), 'compras al día', r.gasto >= 1 ? 'neg' : '']]);
      for (const l of lados) {
        const s = X.salida(j, l, 1), re = Math.round(X.rel[l]); h += `<div class="gbC"><b>${X.nombre(l)}${X.nom[l] ? ` <small>${X.LADO[l][0]}</small>` : ''}</b><div class="gbF"><span>Relación</span><em><u style="width:${re}%;background:${re < 30 ? '#e8705f' : re < 60 ? '#e0c13a' : '#6fd99a'}"></u></em><b>${re}</b></div><div class="gbVe">${V3.Vecindad.linea(j, l)}</div>`;
        L.forEach((t, i) => { if (t.l !== l) return; const mal = (t.v || t.sin) && t.sirve != null && t.sirve < t.q * 0.95, d = Math.max(0, Math.ceil((t.fin - j.sim.fecha) / 200)); h += `<div class="gbO on"><span>${TI[t.k].ic} ${t.v ? TI[t.k].ven : TI[t.k].com}<small>${cant(t)} al día · ${t.a ? 'se renueva en ' + d + ' días' : 'acaba en ' + d + ' días'}</small>${mal ? `<small class="neg">${t.sin ? 'La carretera ya no llega' : 'Solo entregas ' + F(t.sirve)}: se anula en ${Math.max(0, 3 - (t.f || 0)).toLocaleString('es', { maximumFractionDigits: 1 })} días</small>` : ''}</span><span class="de">${por(t)}</span><span class="bt"><button data-ren="${i}">${t.a ? 'No renovar' : 'Renovar'}</button><button data-rom="${i}"${this._seguro === String(i) ? ' class="neg"' : ''}>${this._seguro === String(i) ? '¿Pagar Ⓥ ' + F(X.multa(t)) + '?' : 'Romper'}</button></span></div>`; });
        if (!s) h += '<p class="gbA">Lleva una carretera, autopista o vía de tren hasta el borde del mapa por este lado para hacer tratos.</p>';
        else { const O = X.ofertas(j, l); h += O.map((o) => { const rs = j.servicios.res, q = rs && rs[o.k], sob = q ? q.prod - q.dem : 0, no = o.v && sob < o.q; return `<div class="gbO"><span>${TI[o.k].ic} ${o.v ? TI[o.k].ven : TI[o.k].com}<small>${cant(o)} al día · ${no ? `<i class="neg">te sobran ${F(Math.max(0, sob))}</i>` : !o.v && sob >= 0 ? 'hoy no te falta' : 'oferta por ' + Math.max(1, Math.ceil(o.hasta)) + ' días'}</small></span><span class="de">${por(o)}<button class="si" data-of="${o.id}"${no ? ' disabled' : ''}>Aceptar</button></span></div>`; }).join('') || (L.some((t) => t.l === l) ? '' : '<p class="gbA">Hoy no ofrecen nada. Vuelve en unos días.</p>'); }
        h += '</div>';
      }
      return h + `<p class="gbA">Los tratos duran ${X.DIAS} días y salen más baratos que comprar a la red general. Solo vendes lo que te sobra: si no llega lo prometido durante 3 días, el vecino lo anula y pagas una multa.</p>`;
    },
    _calles(j) {
      const C = V3.Calzada, r = C.res; if (!r || !(j.sim.pop > 0)) { this._pines([]); return '<p class="gbA">Cuando haya vecinos y autos verás aquí cómo están las calles y dónde chocan.</p>'; }
      const T = j.servicios.items.filter((i) => i.id === 'taller'), A = C.peores(4), B = C.rotas(4), dec = (v) => (v < 10 ? (Math.round(v * 10) / 10).toLocaleString('es') : F(v)), ir = (ch) => { const m = C.medio(ch); return `data-ir="${m.x.toFixed(0)},${m.z.toFixed(0)}"`; };
      this._pines([...A.slice(0, 3).map((ch) => ({ ...C.medio(ch), h: 12, t: `💥 <b>${C.nombre(j, ch)}</b>`, mal: true })), ...T.slice(0, 6).map((i) => ({ x: i.x, z: i.z, h: 14, t: `🚧 ${F(i.capO || 0)} m al día` }))].map((p) => ({ x: p.x, z: p.z, h: p.h, t: p.t, mal: p.mal })));
      let h = kpi([[dec(r.acc), 'accidentes al día', r.acc / j.sim.pop * 10000 > 7 ? 'neg' : ''], [dec(r.her), 'heridos al día'], [Math.round(100 * r.malo) + ' %', 'calles rotas', r.malo > 0.15 ? 'neg' : r.malo < 0.05 ? 'pos' : '']]);
      const tot = r.ca.reduce((a, b) => a + b, 0) || 1, L = [['Descuidos y velocidad', r.ca[0]], ['Baches', r.ca[1]], ['Atascos', r.ca[2]], ['Cruces sin semáforo', r.ca[3]], ['Lluvia y nieve', r.ca[4]]].map((a) => [a[0], 100 * a[1] / tot]).filter((a) => a[1] >= 1);
      h += `<h4>Por qué chocan (%)</h4>${barras(L, '#e8905f')}`; if (A.length) h += `<h4>Dónde hay más choques</h4>${A.map((ch) => `<button class="gbB" ${ir(ch)}><span>${C.nombre(j, ch)}</span><small>límite ${ch.vl || C.nominal(ch)}</small><b class="neg">${ch.ac >= 0.1 ? dec(ch.ac) + ' al día' : dec(ch.ac * 30) + ' al mes'}</b></button>`).join('')}`;
      if (B.length) h += `<h4>Las calles más rotas</h4>${B.map((ch) => `<div class="gbO"><span>${C.nombre(j, ch)}<small>${C.estado(ch.ds)} · ${F(ch.len)} m</small></span><span class="bt"><button ${ir(ch)}>Ver</button><button class="si" data-asf="${ch.id}">Ⓥ ${F(C.costoAsf(ch))}</button></span></div>`).join('')}`;
      if (T.length) h += `<h4>Talleres</h4>${T.slice(0, 6).map((i) => `<button class="gbB" data-ir="${i.x.toFixed(0)},${i.z.toFixed(0)}"><span>🚧 ${F(i.capO || 0)} m al día</span><small>${i.va ? 'va a ' + C.nombre(j, i.va) : 'sin trabajo'}</small><b>${Math.round(100 * (i.usoO || 0))} %</b></button>`).join('')}`;
      h += `<p class="gbA">${!T.length ? 'Sin taller las calles con más tráfico acaban con baches: los autos van más lentos y hay más accidentes.' : r.pide > r.hecho * 6 ? 'Los talleres no dan abasto. Añade camiones desde Inspeccionar o pon otro taller.' : 'Los talleres mantienen las calles. El presupuesto de calles en 📊 Economía también cuenta.'}</p>`; const p = B[0] && B[0].cls === 'via' ? B[0] : null;
      return h + `<button class="gbP" data-pon="taller"${p ? ' ' + ir(p) : ''}>Colocar un taller de calles</button><button class="gbP seg" data-nor="reasfaltar">Reasfaltar a mano</button>`;
    },
    _transito(j) {
      const C = V3.Calzada, r = C.res, P = j.calles.peajes || [], tr = j.transporte; this._pines(P.slice(0, 14).filter((p) => p.ch).map((p) => ({ x: p.x, z: p.z, h: 14, t: `🛂 +Ⓥ ${F(p.ing || 0)} al día` })));
      const n1 = (v) => (Math.round(v * 10) / 10).toLocaleString('es'); let h = kpi([[r && r.viajes ? Math.round(r.kmh) : '0', 'km/h de media'], ['+Ⓥ ' + F(r ? r.ing : 0), 'peajes al día', r && r.ing >= 1 ? 'pos' : ''], [n1(r ? r.busKm : 0), 'km de carril bus']]);
      h += `<h4>Límite de velocidad</h4><div class="gbLv">${C.LIMITES.map((v) => `<button data-nor="nv${v}" title="Límite de ${v} km/h"><i>${v}</i></button>`).join('')}<button data-nor="nv0" class="q">Quitar</button></div><p class="gbA">Más lento: menos accidentes y ruido. Más rápido: viajes cortos y choques más graves.</p>`;
      const nb = tr.lineas.filter((l) => (l.tipo || 'bus') === 'bus'), pr = tr.prioBus(); h += `<h4>Carril bus</h4>${nb.length ? nb.slice(0, 5).map((l) => `<div class="gbF"><span>🚌 ${l.nombre || 'Autobús'}</span><em><u style="width:${Math.round(100 * (l.prio || 0))}%;background:#d8705a"></u></em><b>${Math.round(100 * (l.prio || 0))} %</b></div>`).join('') : ''}<p class="gbA">${nb.length ? (pr > 1.005 ? 'Los autobuses llevan ' + Math.round((pr - 1) * 100) + ' % más viajeros gracias a sus carriles.' : 'Ninguna línea va por carril propio. Con él llevarían hasta 40 % más viajeros.') : 'Primero crea una línea de autobús; después dale su propio carril.'}</p><button class="gbP seg" data-nor="carrilbus">🚌 Pintar carril bus</button>`;
      h += `<h4>Peajes</h4>${P.map((p, i) => (p.ch ? `<div class="gbO on"><span>${C.nombre(j, p.ch)}<small>${F(p.au || 0)} autos al día</small></span><span class="de"><span class="pos">+Ⓥ ${F(p.ing || 0)}</span></span><span class="bt">${[1, 2, 3].map((t) => `<button data-tar="${i},${t}" class="${p.t === t ? 'si' : ''}">${C.TARIFA[t].n}</button>`).join('')}<button data-tar="${i},0">Quitar</button></span></div>` : '')).join('')}${P.length ? '' : '<p class="gbA">Un peaje en un puente o una autopista da dinero y manda parte de los autos por otras calles.</p>'}<button class="gbP seg" data-nor="peaje">🛂 Poner un peaje</button>`; return h;
    },
    _alcalde(j) { return V3.Elec.panel(j, this); },
    _emerg(j) { return V3.Des.panel(j, this); },
    _calendario(j) { return V3.Cal.panel(j, this); },
    _invierno(j) { return V3.Inv.panel(j, this); },
    _distritos(j) { return V3.Distr.panel(j, this); },
    _correo(j) {
      const C = V3.Com, r = C.res; if (!r || !(j.sim.pop > 0)) { this._pines([]); return '<p class="gbA">Todavía no vive nadie aquí.</p>'; }
      const v = j.servicios.vista === 'cor' ? 'cor' : 'net', its = j.servicios.items.filter((i) => i.def.cob === v), B = (v === 'cor' ? r.fuera : r.netF) ? [] : C.barrios(j, v), d1 = (x) => (Math.round(x * 10) / 10).toLocaleString('es');
      this._pines([...its.slice(0, 10).map((i) => ({ x: i.x, z: i.z, h: i.id === 'c_antena' ? 52 : 16, t: `${i.def.ic} ${Math.round(100 * (i.usado || 0) / Math.max(1, i.cap || 1))} % ocupado`, mal: i.usado > i.cap * 1.05 })), ...B.slice(0, 3).map((b) => ({ x: b.x, z: b.z, h: 28, t: `<b>${b.nom}</b> · ${Math.round(100 * b.v)} %`, mal: b.v < 0.4 }))]);
      let h = kpi([[F(r.dia), 'envíos al día'], [r.dias < 0.95 ? 'menos de 1' : d1(r.dias), 'días tarda el correo', r.dias > 3 && !r.fuera ? 'neg' : r.dias < 1.5 ? 'pos' : ''], [r.netF ? 'de fuera' : Math.round(100 * r.net) + ' %', 'con internet', r.netF ? '' : r.net < 0.4 ? 'neg' : r.net > 0.7 ? 'pos' : '']]);
      if (r.ing >= 1) h += `<h4>Lo que deja al día</h4><div class="gbR"><span>Sellos y paquetes</span>${plata(r.sellos)}</div><div class="gbR"><span>Cuotas de ${F(r.usu)} usuarios</span>${plata(r.cuotas)}</div><div class="gbR"><span>Tiendas y oficinas venden más</span>${plata(r.ventas)}</div>`;
      h += `<h4>En el mapa</h4><div class="gbT sub"><button class="pest${v === 'net' ? ' on' : ''}" data-red="net">📡 Internet</button><button class="pest${v === 'cor' ? ' on' : ''}" data-red="cor">📮 Correo</button></div>`;
      if (its.length) h += its.slice(0, 7).map((i) => `<button class="gbB" data-ir="${i.x.toFixed(0)},${i.z.toFixed(0)}"><span>${i.def.ic} ${i.def.n}</span><small>${F(i.usado || 0)} de ${F(i.cap || 0)}</small><b class="${i.usado > i.cap ? 'neg' : ''}">${Math.round(100 * (i.usado || 0) / Math.max(1, i.cap || 1))} %</b></button>`).join('');
      if (B.length) h += `<h4>Barrios con peor ${v === 'net' ? 'internet' : 'correo'}</h4>${B.map((b) => `<button class="gbB" data-ir="${b.x.toFixed(0)},${b.z.toFixed(0)}"><span>${b.nom}</span><small></small><b class="${b.v < 0.4 ? 'neg' : ''}">${Math.round(100 * b.v)} %</b></button>`).join('')}`;
      h += `<p class="gbA">${v === 'cor' ? (r.fuera ? 'El correo lo trae el municipio vecino y tarda unos 3 días. Con una oficina propia llega antes y cobras los sellos.' : !r.propio ? 'Sin oficina el correo tarda más de una semana.' : r.dias > 3 ? 'Hay barrios sin cartero: añade furgonetas y una cochera desde Inspeccionar o pon otra oficina.' : 'El correo llega a tiempo. Un centro de clasificación hace que cada oficina atienda a la mitad más de gente.') : (r.netF ? 'El internet viene de la región. Con una red propia cobras las cuotas y las tiendas venden más.' : !r.red ? 'Sin internet las oficinas grandes prefieren otra ciudad.' : r.net < 0.6 ? 'Faltan barrios por conectar: la fibra llega más lejos que las antenas.' : 'Buena conexión: atrae oficinas de alta densidad.')}</p>`;
      const p = B[0], at = p ? ` data-ir="${p.x.toFixed(0)},${p.z.toFixed(0)}"` : ''; return h + `<div class="gbBs"><button class="gbP" data-pon="${v === 'cor' ? 'c_correo' : 'c_antena'}"${at}>${v === 'cor' ? '📮 Oficina' : '📡 Antena'}${p ? ' aquí' : ''}</button><button class="gbP seg" data-pon="${v === 'cor' ? 'c_centro' : 'c_fibra'}"${at}>${v === 'cor' ? '📦 Centro' : '🌐 Fibra'}</button></div>`;
    },
    _leyes(j) {
      const O = V3.Ord, S = j.sim, pop = S.pop || 0, q = O.cuentas(S, pop), r = j.servicios.res, gr = ['Todas', ...new Set(O.LISTA.map((o) => o.g))]; this._pines([]); if (!gr.includes(this.grupo)) this.grupo = 'Todas';
      const pas = O.activa(S, 'pasaje') ? O._pasajes(j) : 0, n = (S.ord || []).length, L = O.LISTA.filter((o) => this.grupo === 'Todas' || o.g === this.grupo);
      return `<div class="gbT sub">${gr.map((g) => `<button class="pest${g === this.grupo ? ' on' : ''}" data-g="${g}">${g}</button>`).join('')}</div><div class="gbL">` + L.map((o) => { const on = O.activa(S, o.id); return `<button class="ley${on ? ' on' : ''}" data-ley="${o.id}" aria-pressed="${on}"><span class="ic">${o.ic}</span><span><b>${o.n}</b><small>${o.d}</small><small class="pr">${o.id === 'pasaje' ? (r && r.pasajesPleno ? plata(-O._pasajes(j)) + ' al día' : 'sin transporte público todavía') : plata(-o.c * pop) + ' al día'}</small></span><i class="sw"></i></button>`; }).join('') + `</div><div class="gbTot"><span>${n === 0 ? 'Ninguna ley activa' : n === 1 ? '1 ley activa' : n + ' leyes activas'}</span><b>${n ? plata(q.ingreso - q.gasto - pas) + ' al día' : ''}</b></div>`;
    },
    _turismo(j) {
      const t = V3.Turismo.res, dia = t ? t.vis - t.noche : 0; if (!t || t.vis < 1) { this._pines([]); return `<p class="gbA">${V3.Turismo.consejo(j)}</p>`; }
      const top = t.top.filter((a) => a[1] >= 0.5); if (t.otros >= 1) top.push(['Otros', t.otros]);
      const H = j.servicios.items.filter((i) => i.id === 'n_hotel' && i.abierto !== false), oc = t.camas ? t.noche / t.camas : 0;
      this._pines([...t.top.filter((a) => a[2]).map((a) => ({ x: a[2].x, z: a[2].z, h: 16, t: a[0] })), ...H.slice(0, 8).map((i) => ({ x: i.x, z: i.z, h: 24, t: `🏨 Hotel · ${Math.round(oc * 100)} % lleno` }))]);
      return kpi([[F(t.vis), 'visitantes al día'], [t.camas ? Math.round(100 * oc) + ' %' : '0', t.camas ? 'hoteles llenos' : 'hoteles'], ['+Ⓥ ' + F(t.ing), 'al día', 'pos']]) + `<h4>Qué vienen a ver (visitantes al día)</h4>${barras(top, 'var(--ac)')}<h4>Cuánto dejan</h4><div class="gbR"><span>${F(dia)} vienen por el día</span>${plata(dia * V3.Turismo.DIA)}</div><div class="gbR"><span>${F(t.noche)} duermen en hotel</span>${plata(t.noche * V3.Turismo.NOCHE)}</div><p class="gbA">${V3.Turismo.consejo(j)}</p>`;
    },
    /* policía, bomberos y ambulancias: unidades libres, incidentes en curso y cuánto tardan en llegar */
    _seguridad(j) {
      const Sg = V3.Seg, S = j.servicios, mv = j.vida ? j.vida.movs : [], T = [['pol', '🚓', 'Policía'], ['bom', '🚒', 'Bomberos'], ['amb', '🚑', 'Ambulancias']], est = S.items.filter((i) => { const v = S.vehDe(i); return v && i.veh > 0 && ['pol', 'bom', 'amb'].includes(v.t); });
      const fuera = (i) => mv.filter((m) => m.it === i && m.tipo !== 'ronda' && !m.dead).length, st = Sg.st, medio = st.n ? Math.round(st.suma / st.n) : 0;
      this._pines(Sg.inc.slice(0, 8).map((n) => ({ x: n.x, z: n.z, h: 18, t: `${n.ic} ${n.txt}`, mal: 1 })));
      let h = kpi(T.map(([k, ic, nm]) => { const E = est.filter((i) => S.vehDe(i).t === k), tot = E.reduce((a, i) => a + i.veh, 0), fu = E.reduce((a, i) => a + Math.min(i.veh, fuera(i)), 0); return [`${ic} ${tot - fu}/${tot}`, nm + ' libres', !tot ? 'neg' : fu >= tot ? 'neg' : 'pos']; }));
      h += kpi([[Sg.inc.length, 'incidentes ahora', Sg.inc.length > 3 ? 'neg' : ''], [st.n ? medio + ' s' : '—', 'tardan en llegar'], [st.ok + ' / ' + (st.ok + st.perd), 'atendidos', st.perd > st.ok ? 'neg' : 'pos']]);
      for (const [k, ic, nm] of T) if (!Sg.hay(j, k)) h += `<p class="gbA">${ic} No hay ${nm.toLowerCase()} en la ciudad: nadie acude a sus incidentes.</p>`;
      h += '<h4>Incidentes en curso</h4>' + (Sg.inc.length ? Sg.inc.slice(0, 10).map((n) => { const ll = n.u.filter((u) => u.llego != null).length, e = n.u.length ? `${ll}/${n.u.length} llegaron` : n.falta ? 'sin ' + Sg.NOM[n.falta] : 'esperando unidad'; return `<button class="gbB" data-ir="${Math.round(n.x)},${Math.round(n.z)}"><span>${n.ic} ${n.txt}</span><small>${e}${n.lleg != null ? ' · llegó en ' + Math.round(n.lleg) + ' s' : ''}</small><b class="${n.falta || n.t > 60 && n.lleg == null ? 'neg' : ''}">${Math.round(n.t)} s</b></button>`; }).join('') : '<p class="gbA">Todo tranquilo: no hay incidentes.</p>');
      h += '<h4>Estaciones</h4>' + (est.length ? est.map((i) => { const v = S.vehDe(i), f = Math.min(i.veh, fuera(i)); return `<button class="gbB" data-ir="${Math.round(i.x)},${Math.round(i.z)}"><span>${T.find((q) => q[0] === v.t)[1]} ${i.def.n}</span><small>${i.veh - f} de ${i.veh} unidades en la base</small><b class="${f >= i.veh ? 'neg' : ''}">${f ? f + ' fuera' : 'libre'}</b></button>`; }).join('') : '<p class="gbA">Construye una comisaría, una estación de bomberos o un hospital desde Servicios.</p>');
      return h;
    },
    _crimen(j) {
      const C = V3.Crimen, r = C.res; if (!r || !r.indice) { this._pines([]); return '<p class="gbA">Todavía no hay crimen: llega cuando la ciudad pasa de 100 habitantes.</p>'; }
      const B = C.barrios(j), p = B[0]; this._pines(B.slice(0, 3).map((b) => ({ x: b.x, z: b.z, h: 30, t: `<b>${b.nom}</b> · crimen ${C.nivel(b.v)}`, mal: b.v >= 0.4 })));
      let h = kpi([[Math.round(100 * r.indice), `de 100, ${C.nivel(r.indice)}`, r.indice >= 0.4 ? 'neg' : r.indice < 0.2 ? 'pos' : ''], [F(r.delitos), 'delitos al día'], [F(r.resueltos), 'resueltos']]) + `<div class="gbE"><span>Bajo</span><i></i><span>Alto</span></div><h4>Delitos al día</h4>${barras([['Robos', r.tipos[0]], ['Vandalismo', r.tipos[1]], ['Asaltos', r.tipos[2]], ['Incendios provocados', r.tipos[3]]], '#e8705f')}`;
      h += `<div class="gbR"><span>Presos</span><b class="${r.llena > 0 ? 'neg' : ''}">${r.celdas ? F(r.presos) + ' de ' + F(r.celdas) + ' celdas' : 'no hay celdas'}</b></div>`;
      if (r.llena > 0) h += '<p class="gbA">Las celdas están llenas y sueltan a parte de los detenidos. Añade el módulo Cárcel a una comisaría desde Inspeccionar.</p>';
      h += `<h4>Barrios con más crimen</h4>${B.slice(0, 5).map((b) => `<button class="gbB" data-ir="${b.x.toFixed(0)},${b.z.toFixed(0)}"><span>${b.nom}</span><small>${F(b.d)} al día</small><b class="${b.v >= 0.4 ? 'neg' : ''}">${Math.round(100 * b.v)}</b></button>`).join('')}`;
      if (p) { const po = p.ca.find((q) => q[0] === C.CAUSAS[0]); h += `<h4>Por qué pasa en ${p.nom}</h4>${p.ca.slice(0, 5).map((q) => `<div class="gbR"><span>${q[0]}</span><b class="${q[1] > 0 ? 'neg' : 'pos'}">${q[1] > 0 ? '+' : '−'}${Math.round(Math.abs(q[1]) * 100)}</b></div>`).join('')}`; if (po && po[1] > 0.1) h += `<button class="gbP" data-pon="policia" data-ir="${p.x.toFixed(0)},${p.z.toFixed(0)}">Colocar una comisaría aquí</button>`; }
      return h;
    },
    _pines(L) {
      let c = $('gbPines'); if (!c) { if (!L.length) return; c = document.createElement('div'); c.id = 'gbPines'; document.body.appendChild(c); }
      const f = L.map((p) => p.t + p.x + p.z).join('|'); if (f === this._fp) return; this._fp = f; c.innerHTML = L.map((p) => `<div class="${p.mal ? 'mal' : ''}">${p.t}</div>`).join(''); this.pines = L.map((p, i) => ({ ...p, y: this.j.mundo.heightAt(p.x, p.z) + p.h, e: c.children[i] }));
    },
    _mover() {
      if (!this.abierto() || !this.j.mundo) { this._raf = 0; return; } this._raf = requestAnimationFrame(() => this._mover()); if (!this.pines.length) return; const v = this._v || (this._v = this.j.camTarget.clone());
      const pr = $('panelGob').getBoundingClientRect(), usados = []; for (const p of this.pines) {
        v.set(p.x, p.y, p.z).project(this.j.cam); const x = (v.x * 0.5 + 0.5) * innerWidth, y = (-v.y * 0.5 + 0.5) * innerHeight, w = p.w || (p.w = p.e.offsetWidth || 120);
        const ok = v.z < 1 && y > 60 && y < innerHeight - 20 && x > 0 && x < innerWidth && !(x - w / 2 < pr.right && x + w / 2 > pr.left && y > pr.top && y - 34 < pr.bottom) && !usados.some((u) => Math.abs(u[0] - x) < (u[2] + w) / 2 + 4 && Math.abs(u[1] - y) < 34); /* las que se pisan o caen bajo el panel no se dibujan */
        p.e.style.visibility = ok ? '' : 'hidden'; if (ok) { usados.push([x, y, w]); p.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; }
      }
    },
  };
  V3.Gob = Gob;
})();
