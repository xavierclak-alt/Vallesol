/* Vallesol v3 — interfaz: barra con siete categorías abajo y, encima, una tira con lo que se puede construir. Al elegir, la tira se recoge y queda una pastilla
   con la herramienta; «Cambiar» abre sus opciones (calles y lotes se cambian tocando su dibujo). Lo que se toca en el mapa sale en una ficha corta sobre la barra.
   Los demás paneles (mapas, avisos, ciudad, menú) son de otros módulos: el CSS los pone a flotar y aquí se cuida que solo haya uno abierto. */
(function () {
  'use strict';
  const V3 = window.V3, $ = (id) => document.getElementById(id), Ic = V3.Ico, li = Ic.li;
  const J = () => window.vallesol, jugando = () => { const j = J(); return !!(j && j.mundo && !j.cargando && j.sim && $('hud') && !$('hud').classList.contains('oculto')); };
  const F = (n) => V3.fmtNum(Math.round(n)), mk = (id, clase, html, padre) => { const d = document.createElement('div'); d.id = id; d.className = clase || ''; d.innerHTML = html || ''; (padre || $('hud')).appendChild(d); return d; };
  const quita = (id) => { const e = $(id); if (e) e.classList.remove('on'); }, oculta = (id) => { const e = $(id); if (e) e.classList.add('oculto'); }, equis = (s) => { const b = document.querySelector(s); if (b) b.click(); };
  /* paneles que flotan sobre el mapa: cómo se cierra cada uno */
  const PANELES = { panelDis: () => V3.Disenador.cerrar(), panelGob: () => V3.Gob.cerrar(), panelVistas: () => V3.Vistas.cerrar(), consejo: () => V3.Consejeros.cerrar(), tablero: () => V3.Tablero.alternar(false), inspector: () => quita('inspector'), panelTraf: () => equis('#panelTraf h3 button') || oculta('panelTraf'), panelVecinos: () => quita('panelVecinos'), panelNombres: () => equis('#panelNombres .x'), panelCiud: () => equis('#panelCiud .x'), panelDemanda: () => equis('#panelDemanda .x'), panelEtapas: () => equis('#panelEtapas .x'), panelSubte: () => { const t = J().transporte; if (t.vista === 'subte') t.setVista('subte'); }, lineasP: () => equis('#lineasP .x'), calidad: () => { const e = $('calidad'); if (e) e.remove(); }, audioPanel: () => oculta('audioPanel'), ayuda: () => { const e = $('ayuda'); if (e) e.remove(); }, nxMenu: () => oculta('nxMenu') };
  const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none' && e.childNodes.length > 0;
  const seg = (L, act, d) => `<div class="nxSeg">${L.map(([v, t, tit]) => `<button data-${d}="${v}" class="${String(v) === String(act) ? 'on' : ''}"${tit ? ` title="${tit}" aria-label="${tit}"` : ''}>${t}</button>`).join('')}</div>`;
  const fila = (t, c) => `<div class="nxF"><span>${t}</span>${c}</div>`, paso = (v, d) => `<div class="nxPaso"><button data-${d}="-1" aria-label="Menos">${li('men', 18)}</button><b>${v}</b><button data-${d}="1" aria-label="Más">${li('mas', 18)}</button></div>`;
  const chips = (L, act, d) => `<div class="nxCh">${L.map(([v, t]) => `<button data-${d}="${v}" class="${String(v) === String(act) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const deSel = (id, act) => chips([...$(id).options].map((o) => [o.value, o.textContent.replace(/^(Autom.tic[oa]|Automático)$/, 'Auto')]), act != null ? act : $(id).value, 'sel="' + id + '" data-v');
  const COB = { Seguridad: 'pol', Salud: 'sal', 'Educación': 'edu', Parques: 'par', Cultura: 'cul', Gobierno: 'gob', Cementerios: 'fun', 'Correo e internet': 'cor', Emergencias: 'ref' }, RED = { 'Energía': 'en', Agua: 'ag', Basura: 'ba' };

  const NX = (V3.NX = {
    parte: 'C', parteL: 'edificio', it: null, panel: null, _zu: 'Vivienda',
    init(j) {
      if (this.j) return; this.j = j; j.unionVia = 'centro'; j.tamPincel = 0;
      mk('nxAlm', 'oculto').appendChild($('reglasZona')); const fly = $('fly'); mk('nxOp', '', '', fly); mk('ficha', '', '', fly); fly.insertBefore($('flyBus'), $('nivel2'));
      const X = document.createElement('button'); X.id = 'nxX'; X.onclick = () => this.cerrar(); document.body.appendChild(X);
      const L = document.createElement('button'); L.id = 'nxLupa'; L.innerHTML = li('mira', 20); L.title = 'Buscar'; L.onclick = () => { fly.classList.toggle('busca'); if (fly.classList.contains('busca')) $('flyBus').focus(); else { $('flyBus').value = ''; $('flyBus').oninput({ target: $('flyBus') }); } }; fly.appendChild(L);
      /* ciudad, dinero, hora y velocidad */
      mk('nxInfo', '', `<button id="nxCara" title="Cómo va la ciudad"></button><button id="nxCiu" title="La ciudad"><b></b><small></small></button><button id="nxDin" title="Dinero"><b></b><small></small></button><button id="nxPre" class="oculto" title="Regalos por colocar" aria-label="Regalos por colocar">${li('regalo', 24)}<i></i></button>`);
      [['0', 'pausa'], ['1', 'play'], ['2', 'rapido'], ['4', 'max']].forEach(([v, k]) => { const b = document.querySelector(`#velBtns [data-v="${v}"]`); if (b) b.innerHTML = li(k, 18); });
      $('nxCara').onclick = $('nxCiu').onclick = () => this.ciudad('res'); $('nxDin').onclick = () => this.ciudad('eco'); $('nxPre').onclick = () => V3.Premios.boton(j);
      mk('nxTop', '', `<div id="nxRel"><button id="nxHora" title="Calendario"><b></b><small></small></button></div><button data-g="vel" title="Pausa o seguir"></button><button data-g="mapas" title="Mapas">${li('capa', 22)}</button><button data-g="avisos" title="Avisos">${li('avi', 22)}<i class="nxN"></i></button><button data-g="menu" title="Menú">${li('menu', 22)}</button>`).onclick = (e) => { const b = e.target.closest('[data-g]'); if (b) this.global(b.dataset.g); };
      $('nxRel').appendChild($('velBtns')); $('nxHora').onclick = (e) => { e.stopPropagation(); this.calendario(); }; mk('nxPil', 'oculto').onclick = (e) => { const b = e.target.closest('button'); if (!b) { if (e.target.classList.contains('mues')) V3.Muestra.grande($('nxMu') ? null : this._mu); return; } const d = b.dataset; if (d.modo) j.setModoVia(d.modo); else if (d.niv) j.setNivel(+d.niv); else if (d.snp != null) this._iman(+d.snp); else if (d.forma) this.forma(d.forma); else if (d.q === 'x') this.cerrar(); else this.abreTira(d.q === 'op'); };
      const rueda = (e) => { const q = e.currentTarget; if (q.scrollWidth > q.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { q.scrollLeft += e.deltaY; e.preventDefault(); } }; this.rueda = (e) => e.addEventListener('wheel', rueda, { passive: false }); this.rueda($('nivel3')); this.rueda($('nxOp'));
      /* elegir una tarjeta o empezar a construir en el mapa recoge la tira */
      fly.addEventListener('click', (e) => { if (e.target.closest('.tile.card:not(.bloq)')) setTimeout(() => this.recoge(), 0); }, true); j.renderer.domElement.addEventListener('pointerdown', () => this.recoge());
      const u = document.createElement('button'); u.id = 'nxUndo'; u.title = V3.dedo() ? 'Deshacer' : 'Deshacer (Ctrl+Z)'; u.innerHTML = li('un', 22); u.onclick = () => j._atrasToque(); $('hud').appendChild(u);
      mk('nxDemC', '', '<div class="nxDem" title="Qué pide la ciudad"></div>').onclick = () => this.ciudad('res');
      mk('nxSi', 'oculto', `<button data-s="no" aria-label="Cancelar">${li('x', 26)}</button><button data-s="si" aria-label="Construir">${li('ok', 26)}</button>`).onclick = (e) => { const b = e.target.closest('[data-s]'); if (b) this.sino(b.dataset.s === 'si'); };
      mk('nxFin', 'oculto', '').onclick = () => { j._finToque(); };
      mk('nxCam', '', `<button data-c="1" title="Ver más desde arriba">${li('arriba', 20)}</button><button data-c="-1" title="Ver más de lado">${li('abajo', 20)}</button><button data-y="1" title="Girar el mapa a la izquierda" aria-label="Girar el mapa a la izquierda">⟲</button><button data-y="-1" title="Girar el mapa a la derecha" aria-label="Girar el mapa a la derecha">⟳</button><button data-pk="1" class="oculto" title="Girar el elemento del parque" aria-label="Girar el elemento del parque">↻</button>`).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.c) j.camPitch = V3.clamp(j.camPitch + 0.15 * +b.dataset.c, 0.25, 1.45); else if (b.dataset.y) j.camYaw += (Math.PI / 8) * +b.dataset.y; else if (b.dataset.pk && j.servicios) { j.servicios._pkRot = (j.servicios._pkRot || 0) + Math.PI / 4; j.servicios.parqueFantasma(j.hoverPt); } };
      setInterval(() => { const b = document.querySelector('#nxCam [data-pk]'); if (b) b.classList.toggle('oculto', !(j.tool && j.tool.k === 'parque' && j.tool.m === 'elem')); }, 300);
      document.body.insertAdjacentHTML('beforeend', '<svg id="nxGiros" aria-hidden="true"></svg>');
      const st = j.setTool; j.setTool = function (t) { const r = st.apply(this, arguments); if (!t) V3.UI.soltar(); NX.alHerramienta(); return r; };
      for (const m of ['setCarriles', 'setNivel', 'setModoVia']) { const f = j[m]; j[m] = function () { const r = f.apply(this, arguments); NX.pintaOp(); return r; }; }
      { const p = j._previewMulti, q = j._hideGhost; j._previewMulti = function (h) { const x = p.apply(this, arguments), P = this.viaPts, n = P.length; NX.giros(n && P[n - 1], n && h && this._snapPt(h)); return x; }; j._hideGhost = function () { NX.giros(); return q.apply(this, arguments); }; }
      fly.addEventListener('click', (e) => this._clic(e)); this._tactil();
      const mq = matchMedia('(max-width:760px),(max-height:520px)'), tel = () => document.body.classList.toggle('nx-tel', mq.matches); mq.addEventListener('change', tel); tel(); document.body.classList.toggle('nx-dedo', matchMedia('(pointer:coarse)').matches);
      setInterval(() => { const tr = !!((j.viaPts && j.viaPts.length) || (j.lotePts && j.lotePts.length)); if (tr !== this._tr) { this._tr = tr; document.body.classList.toggle('trazando', tr); } }, 80); setInterval(() => this._uno(), 120); setInterval(() => this._info(), 300);
      addEventListener('keydown', (e) => { if (e.key !== 'Escape' || /INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName || '')) return; if (this.pend) { this.sino(false); return; } if (!j.tool && this.panel) this.cerrar(); });
    },
    /* ---------- tira y pastilla ---------- */
    recoge() { const j = this.j, f = $('fly'); if (!j.tool || f.classList.contains('oculto') || f.classList.contains('rec')) return; f.classList.add('rec'); f.classList.remove('op', 'busca'); V3.UI.tip(null); const n = $('nivel3'), a = n.querySelector('.act'); if (a) n.scrollLeft = a.offsetLeft - n.offsetLeft - 90; this.pastilla(); this._uno(); },
    /* compacta y con herramienta en mano, la tira acompaña: no cuenta como panel abierto */
    get acompana() { return this.recogida() && !!this.j.tool; },
    abreTira(op) { const f = $('fly'), j = this.j, U = V3.UI; if (!U.cat) return; V3.Muestra.grande(null); f.classList.toggle('op', !!op); f.classList.toggle('lt', !!op && !!j.tool && j.tool.k === 'lote'); f.classList.remove('rec', 'busca'); if (op) { $('flyTit').textContent = this._nombre(j.tool); this.pintaOp(); } else { const a = $('nivel3').querySelector('.act'); if (a) $('nivel3').scrollLeft = a.offsetLeft - 120; } this.pastilla(); this._uno(); },
    /* ---------- zonas ---------- */
    misBarrios() { return [...document.querySelectorAll('#rzMis button:not([data-g])')].map((b) => b.textContent); },
    /* una tarjeta de zonas: tamaño, barrio ya hecho, barrio propio o copiar; deja todos los ajustes puestos */
    lote(it) {
      const j = this.j, pre = (d) => { const b = document.querySelector(`#rzPre [data-i="${d - 1}"]`); if (b) b.click(); $('rzPmin').value = $('rzPmax').value = 0; if (it.dens) j._tamano(it.tool.tipo + '_' + it.dens); };
      if (it.estilo) j._estilo(V3.ESTILOS_MANZANA.find((q) => q.id === it.estilo)); else if (it.dens) { j.setTool(it.tool); pre(it.dens); } else if (it.mio != null) { j.setTool(it.tool); pre(1); document.querySelectorAll('#rzMis button:not([data-g])')[it.mio].click(); } else if (it.gota) { j.setTool(it.tool); $('rzGota').click(); } else return false;
      if (j.tool) j._cursor(); this.pintaOp(); this._mu = it; V3.Muestra.grande(it); return true;
    },
    recogida() { return $('fly').classList.contains('rec'); },
    _nombre(t) { const tp = t && t.k === 'via' && V3.TIPOS_VIA[t.tipo], b = tp && V3.TIPOS_VIA[t.base]; if (tp) return (b || tp).nombre; const it = this.it; return (it && it.nombre) || (t && t.k === 'lote' && t.nombre) || { mover: 'Mover', gota: 'Copiar del mapa', demoler: 'Demoler', lote: 'Lotes' }[t && t.k] || 'Herramienta'; },
    _iman(v) { const j = this.j; if (j.snapPaso) j._snapUlt = j.snapPaso; j.snapPaso = v | 0; const sa = $('snapAng'); if (sa) sa.value = String(j.snapPaso); j.aviso(j.snapPaso ? 'Imán de ángulo: ' + j.snapPaso + '°' : 'Imán de ángulo desactivado'); if (j.viaPts.length && j.hoverPt) j._previewMulti(j.hoverPt); this.pintaOp(); },
    /* calles que se pueden trazar: las tres de siempre, las del jugador y el resto */
    _tipos() {
      const P = V3.PERFILES, mias = Object.values(P).filter((p) => p.custom).concat((this.j.perfilesCustom || []).filter((p) => /^mz-/.test(p.id) && P[p.id]).map((p) => ({ ...P[p.id], nombre: p.nombre }))), otras = Object.values(P).filter((p) => !p.derivado && !p.custom && !['calle', 'avenida', 'callejon'].includes(p.id));
      return [[P.calle, 'Calle', '2 carriles'], [P.avenida, 'Avenida', '4 carriles'], [P.callejon, 'Callejón', 'Servicio'], ...mias.map((p) => [p, p.nombre, 'Mis calles']), ...otras.map((p) => [p, p.nombre, Math.round(p.ancho) + ' m'])];
    },
    /* barra de vías: sigue a la vista mientras se traza: trazo, altura, imán y cruces */
    _barraVia(t, tp, im, d) {
      const j = this.j, mo = j.viaModo, nv = j.nivelVia | 0, esc = (x) => { const i = document.createElement('i'); i.textContent = x; return i.innerHTML.replace(/"/g, '&quot;'); };
      const bt = (k, i, n, tit) => `<button data-modo="${k}" class="vB${mo === k ? ' on' : ''}" aria-pressed="${mo === k}" title="${tit}">${li(i, 20)}<span>${n}</span></button>`, niv = (v, i, n) => `<button data-niv="${v}" class="vP" aria-label="${n}" title="${n}"${v < -1 || v > 3 ? ' disabled' : ''}>${li(i, 18)}</button>`;
      return `<div class="vN">${im ? `<span class="im">${im}</span>` : ''}<p><b>${esc(this._nombre(t))}</b>${d ? `<small>${d}</small>` : ''}</p></div>`
        + (V3.UI.cat ? `<button data-q="op" class="vM" title="Carriles, aceras, árboles y ajustes">${li('lapiz', 18)}<span>Carriles y aceras</span></button>` + `<button data-q="cat" class="cam">${li('lapiz', 18)}Cambiar</button>` : '') + `<button data-q="x" class="q" title="Dejar" aria-label="Dejar">${li('x', 20)}</button>`
        + '<div class="vO"><div>' + bt('recta', 'rec', 'Recta', 'Un clic donde empieza y otro donde acaba') + bt('curva', 'cur', 'Curva', 'Tres clics: inicio, hacia dónde dobla y final') + bt('continua', 'con', 'Continua', 'Cada clic añade un tramo. Esc termina') + bt('grid', 'gri', 'Cuadrícula', 'Tres clics para una cuadrícula de manzanas')
        + `</div><div class="vA">${niv(nv - 1, 'men', V3.dedo() ? 'Bajar' : 'Bajar (Av Pág)')}<p><b>${nv < 0 ? 'Túnel' : nv ? '+' + nv : 'A nivel'}</b><small>Altura</small></p>${niv(nv + 1, 'mas', V3.dedo() ? 'Subir' : 'Subir (Re Pág)')}</div><div><button data-snp="${j.snapPaso ? 0 : (j._snapUlt || 15)}" class="vB${j.snapPaso ? ' on' : ''}" aria-pressed="${!!j.snapPaso}" title="Imán de ángulo (tecla G)"><b>${j.snapPaso ? j.snapPaso + '°' : 'No'}</b><span>Imán</span></button></div>`
        + '</div>';
    },
    /* qué se está construyendo, cuánto cuesta y dos botones: cambiarlo o dejarlo */
    pastilla() {
      const e = $('nxPil'), j = this.j, t = j.tool, U = V3.UI, ver = !!t && (!U.cat || this.recogida()) && !(V3.Disenador && V3.Disenador.on); e.classList.toggle('oculto', !ver); if (!ver) { e._t = ''; if (!t || t.k !== 'lote') V3.Muestra.grande(null); return; }
      const it = this.it, tp = t.k === 'via' && V3.TIPOS_VIA[t.tipo], card = it && [...$('nivel3').querySelectorAll('.tile')].find((x) => x.dataset.id === it.id); let im = '', d = '', op = false, met = '';
      if (tp && tp.franjas) { im = Ic.calle(tp); d = (tp.carriles ? tp.carriles + (tp.carriles === 1 ? ' carril · ' : ' carriles · ') : '') + 'Ⓥ' + Math.round(tp.costo) + ' por metro'; op = true; }
      else if (t.k === 'lote') { op = t.m !== 'quitar'; if (t.m === 'editar' || t.m === 'quitar') d = 'Toca un lote'; else { d = 'Densidad ' + ['', 'baja', 'media', 'alta'][+$('rzDens').value || 1]; met = seg([['hilera', 'Varios'], ['rect', 'Uno'], ['cuadra', 'Cuadra'], ['poly', 'Puntos']], t.m === 'hilera' && $('rzLlenar').value === 'toda' ? 'cuadra' : t.m, 'forma'); } }
      else if (t.k === 'terreno' || t.k === 'flora') { d = 'Pincel de ' + (j.tamPincel || (t.k === 'terreno' ? 26 : 28)) + ' m'; op = true; }
      else if (t.k === 'servicio') { const s = V3.Servicios.DEFS.find((q) => q.id === t.s); d = s && s.costo ? (V3.Premios.tiene(j, s.id) ? 'Regalo: gratis' : V3.fmtMoney(s.costo)) : ''; op = !!($('ficha') && $('ficha').classList.contains('on')); }
      if (!im && card) im = card.querySelector('.ph').innerHTML; const bt = (q, i, n) => `<button data-q="${q}"${n ? q === 'cat' ? ' class="cam"' : '' : ' class="q" title="Dejar" aria-label="Dejar"'}>${li(i, n ? 18 : 20)}${n || ''}</button>`, n = document.createElement('i'); n.textContent = this._nombre(t);
      const h = (im ? `<span class="im">${im}</span>` : '') + `<p><b>${n.innerHTML}</b>${d ? `<small>${d}</small>` : ''}</p>` + met + (U.cat ? t.k === 'servicio' ? (op ? bt('op', 'graf', 'Datos') : '') + bt('cat', 'lapiz', 'Cambiar') : (op ? bt('op', 'lapiz', 'Ajustes') : bt('cat', 'lapiz', 'Cambiar')) : '') + bt('x', 'x'); e.classList.toggle('via', !!tp); const w = tp ? this._barraVia(t, tp, im, d) : h;
      if (e._t !== w) { let o = e.querySelector('.vO'); const x = o ? o.scrollLeft : 0; e._t = w; e.innerHTML = w; o = e.querySelector('.vO'); if (o) { this.rueda(o); o.scrollLeft = x; } }
    },
    /* ficha corta de lo tocado: nombre, lo esencial y sus botones; el resto queda en «Más datos» */
    fichaCorta(el, edf) {
      const V = {}; el.querySelectorAll('table tr').forEach((tr) => { V[tr.cells[0].textContent] = tr.cells[1].textContent.trim(); }); const L = [], a = (k, t) => { if (V[k] && L.length < 3) L.push(t(V[k])); }, igual = (v) => v;
      if (edf) { a('Pisos', (v) => { const n = Math.max(1, Math.round(parseFloat(v))); return n + (n === 1 ? ' piso' : ' pisos'); }); a('Habitantes', (v) => v + ' habitantes'); a('Empleos', (v) => v + ' empleos'); a('Valor del suelo', (v) => 'valor ' + ({ rico: 'alto', medio: 'medio', pobre: 'bajo' }[v.split('· ')[1]] || v)); }
      else { a('No se construye', igual); a('Viaje', igual); a('Velocidad', igual); a('Carriles', (v) => v + (v === '1' ? ' carril' : ' carriles')); a('Ancho', (v) => v + ' de ancho'); a('Largo del tramo', (v) => v + ' de largo'); a('Pisos', (v) => v + ' pisos'); a('Habitantes', (v) => v + ' habitantes'); a('Empleos', (v) => v + ' empleos'); a('Mantenimiento', (v) => 'cuesta ' + v); a('Ocupación', (v) => 'ocupación ' + v); a('Zona', igual); a('Área', igual); a('Estado', igual); }
      const m = document.createElement('div'), p = document.createElement('p'), b = document.createElement('b'), s = document.createElement('small'), bt = (i, t, f) => { const q = document.createElement('button'); q.innerHTML = (i ? li(i, 18) : '') + t; q.onclick = f; m.appendChild(q); }; m.className = 'insMin'; b.textContent = edf && V.Edificio ? V.Edificio : Ic.limpio(el.querySelector('h4').textContent).trim(); s.textContent = L.join(' · '); p.append(b, s); m.appendChild(p);
      if (edf) for (const [k, i, t] of [['mover', 'mv', 'Mover'], ['disenar', 'lapiz', 'Diseñar'], ['demoler', 'bo', 'Demoler']]) bt(i, t, () => this.accionEdif(k, edf));
      if (Object.keys(V).length > 2 || edf) bt('', 'Más datos', () => { el.classList.add('mas'); this._pos(); }); el.appendChild(m); setTimeout(() => this._pos(), 0);
    },
    /* la ✕ va en la esquina de lo que esté abierto; --sob dice hasta dónde sube lo de abajo, para que los avisos no lo tapen */
    _pos() {
      for (const e of [...['nivel2', 'nivel3', 'nxGr', 'nxOp', 'panelDis'].map($), ...document.querySelectorAll('#nxPil .vO')]) { if (e) e.classList.toggle('sigue', e.scrollWidth - e.clientWidth - e.scrollLeft > 12); }
      const X = $('nxX'), e = this.panel && $(this.panel), q = e && vis(e) && e.getBoundingClientRect(); if (q) { const t = Math.round(q.right - 50) + 'px', u = Math.round(q.top + (q.height < 66 ? (q.height - 42) / 2 : 8)) + 'px'; if (X.style.left !== t) X.style.left = t; if (X.style.top !== u) X.style.top = u; }
      { const f = $('fly'); f.classList.toggle('col', V3.Diseno.columna); const h = this.recogida() && vis(f) && !V3.Diseno.columna ? f.offsetHeight + 8 : 0; if (h !== this._fh) { this._fh = h; document.body.style.setProperty('--fh', h + 'px'); } }
      let y = innerHeight; for (const id of ['riel', 'fly', 'nxPil', 'inspector']) { const o = $(id); if (V3.Diseno.columna && (id === 'riel' || id === 'fly')) continue; if (o && vis(o) && !(id === 'inspector' && o.classList.contains('mas'))) y = Math.min(y, o.getBoundingClientRect().top); } const v = Math.round(innerHeight - y); if (v !== this.sob) { this.sob = v; document.body.style.setProperty('--sob', v + 'px'); }
    },
    global(k) {
      const j = this.j; if (k === 'vel') { j.setVel(j.vel ? 0 : 1); return; } const id = { mapas: 'panelVistas', avisos: 'consejo', menu: 'nxMenu' }[k]; if (this.panel === id) { this.cerrar(); return; } j.setTool(null); this.soloFly();
      if (k === 'mapas') V3.Vistas.alternar(j); else if (k === 'avisos') V3.Consejeros.abrir(); else this.menu(); this._uno();
    },
    /* muchas pestañas: se ven las primeras y «Más» enseña el resto */
    pestanas(t) {
      if (!t) return; let b = t.querySelector('.nxM'); if (!b) { b = document.createElement('button'); b.className = 'pest nxM'; b.onclick = (e) => { e.stopPropagation(); this.todas = !this.todas; document.querySelectorAll('.gbT,#tbTabs').forEach((x) => this.pestanas(x)); }; t.appendChild(b); }
      [...t.children].forEach((x, i) => { if (x !== b) x.style.display = this.todas || i < 7 || x.classList.contains('on') ? '' : 'none'; }); b.textContent = this.todas ? 'Menos' : 'Más temas';
    },
    /* los paneles de otros módulos traen emojis: el que va solo se cambia por su icono y el que acompaña a un texto sobra */
    _limpia() {
      const M = { '⚡': 'rayo', '💧': 'gota', '🚰': 'gota', '🗑': 'bas', '💼': 'caja', '🙂': 'gente', '😊': 'gente', '👪': 'gente', '👥': 'gente', '🏠': 'hogar', '🚓': 'escudo', '👮': 'escudo', '🚒': 'fuego', '🔥': 'fuego', '🏥': 'cruz', '🎓': 'libro', '📖': 'libro', '🌳': 'arbol', '🚗': 'auto', '🚌': 'bus', '🚇': 'metro', '⚠': 'avi', '🔔': 'avi', '⚖': 'ley', '📊': 'graf', '💰': 'caja', '🏆': 'copa', '🔒': 'cand', '🎲': 'dado', '🌪': 'nube', '🌊': 'gota', '⏱': 'lista', '✉': 'caja', '📡': 'onda', '📷': 'foto', '📍': 'mira', '🔊': 'onda', '⚙': 'graf' }, E = /[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D]/gu, SI = /[\p{L}\p{N}]/u;
      const una = (n) => { const t = n.nodeValue; if (!t || !/\p{Extended_Pictographic}/u.test(t) || n._nx === t) return; const p = n.parentNode; if (!p || p.closest('svg,option,select,textarea,input')) { if (p && p.tagName === 'OPTION') n.nodeValue = Ic.limpio(t); return; } n._nx = t; if (SI.test(t)) { n.nodeValue = t.replace(E, '').replace(/^\s+/, n.previousSibling ? ' ' : ''); return; } const k = M[[...t.trim()][0]]; if (k) { const s = document.createElement('span'); s.className = 'nxE'; s.innerHTML = li(k, 17); n.replaceWith(s); } else if (p.childNodes.length === 1 && !/BUTTON|TD/.test(p.tagName) && p.nextElementSibling) p.style.display = 'none'; };
      const todo = (r) => { if (r.nodeType === 3) { una(r); return; } if (r.nodeType !== 1) return; const w = document.createTreeWalker(r, 4), L = []; while (w.nextNode()) L.push(w.currentNode); L.forEach(una); };
      const DENTRO = Object.keys(PANELES).filter((k) => k !== 'panelDis').concat(['fly', 'pantallas', 'panelCiud', 'elecRes', 'mjEn', 'autoV', 'aviso', 'tip', 'costo', 'tuto', 'tutoOferta', 'mini', 'premioC', 'globo', 'reglasZona']).map((k) => '#' + k).join(','), o = new MutationObserver((R) => { for (const r of R) { r.addedNodes.forEach((n) => { if (n.nodeType === 1 && n.matches(DENTRO)) todo(n); }); const t = r.target.nodeType === 3 ? r.target.parentNode : r.target; if (!t || !t.closest || !t.closest(DENTRO)) continue; if (r.type === 'characterData') una(r.target); else r.addedNodes.forEach(todo); } });
      o.observe(document.body, { childList: true, subtree: true, characterData: true });
    },
    calendario() { const G = V3.Gob; if (this.panel === 'panelGob' && G.tab === 'calendario') { this.cerrar(); return; } this.j.setTool(null); this.soloFly(); V3.Cal.pag = 0; G.abrir(this.j, 'calendario'); this._uno(); },
    ciudad(t) { const T = $('tablero'); if (this.panel === 'tablero' && T.dataset.tab === t) { this.cerrar(); return; } this.j.setTool(null); this.soloFly(); V3.Tablero.alternar(true, t); this._uno(); },
    menu() {
      const j = this.j, M = $('nxMenu') || mk('nxMenu', 'oculto'), dios = V3.UI.modo === 'dios', b = (k, ic, n, d) => `<button data-m="${k}">${li(ic, 20)}<span>${n}${d ? `<small>${d}</small>` : ''}</span></button>`;
      M.innerHTML = '<h3>Menú</h3><div class="nxL">' + b('partida', 'guarda', 'Partida', 'Guardar, exportar, abrir y salir') + b('foto', 'foto', 'Modo foto') + b('auto', 'ojo', 'Paseo automático') + b('manejar', 'auto', 'Manejar') + b('seguir', 'gente', 'Seguir a un ciudadano') + b('gota', 'gotero', 'Copiar del mapa', 'Una calle, un lote o un servicio')
        + '</div><h4>Ciudad</h4><div class="nxL">' + b('calen', 'lista', 'Calendario', V3.Cal.corto(j)) + b('vecinos', 'brujula', 'Ciudades vecinas') + b('hitos', 'copa', 'Premios y desastres') + b('dios', 'sol', dios ? 'Volver a ser alcalde' : 'Modo dios', dios ? '' : 'Paisaje, desastres y hora del día') + '</div><h4>Ajustes</h4><div class="nxL">' + b('diseno', 'lapiz', 'Diseño de pantalla', V3.Diseno.nombre) + b('audio', 'onda', 'Sonido y música') + b('calidad', 'graf', 'Calidad gráfica') + b('lineas', 'gri', 'Líneas del terreno') + (document.documentElement.requestFullscreen ? b('pantalla', 'max', 'Pantalla completa') : '') + (V3.Actu.hay() ? b('actu', 'recarga', 'Actualizar la app', V3.Actu.texto()) : '') + b('cred', 'gente', 'Créditos', 'Música, sonidos y dibujos') + b('tuto', 'libro', 'Tutorial', V3.Tutorial.activo ? 'En marcha: toca para cerrarlo' : V3.Tutorial.pendiente() ? 'Seguir donde lo dejaste' : 'Tu primer barrio, paso a paso') + b('ayuda', 'ayuda', 'Ayuda', V3.dedo() ? 'Cómo se juega y mini guías' : 'Teclas y mini guías') + '</div>';
      M.classList.remove('oculto'); M.onclick = (e) => { const q = e.target.closest('[data-m]'); if (!q) return; const k = q.dataset.m, U = V3.UI, abre = (id, s) => { const c = U.menu.find((x) => x.id === id || x.id === 'd_' + id); U.clicCat(c); if (s) U.clicSub(c.subs.find((x) => x.nombre === s), $('nivel2').children[c.subs.findIndex((x) => x.nombre === s)]); }, bot = (id) => { const x = $(id); if (x) x.click(); };
        if (k === 'diseno') { V3.Diseno.lista(M); return; }
        oculta('nxMenu');
        if (k === 'actu') V3.Actu.abrir(); else if (k === 'cred') V3.Creditos.abrir(); else if (k === 'partida') $('menuBtn').click(); else if (k === 'foto') V3.Foto.abrir(j); else if (k === 'auto') V3.Auto.abrir(j); else if (k === 'manejar') abre('explorar', 'Manejar'); else if (k === 'seguir') abre('explorar', 'Vecinos');
        else if (k === 'inspeccionar') j.setTool({ k: 'inspeccionar' }); else if (k === 'gota') this.gota(); else if (k === 'calen') this.calendario(); else if (k === 'vecinos') bot('vecBtn'); else if (k === 'hitos') bot('hitBtn'); else if (k === 'dios') U.modoDios(!dios);
        else if (k === 'audio') bot('audioBtn'); else if (k === 'calidad') bot('calBtn'); else if (k === 'lineas') bot('lineasBtn'); else if (k === 'tuto') V3.Tutorial.alternar(); else if (k === 'ayuda') bot('ayudaBtn'); else if (k === 'pantalla') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); } };
    },
    gota() { this.j.setTool({ k: 'gota' }); this.j.aviso('Toca una calle, un lote o un servicio para copiarlo'); },
    /* deja sin abrir la tira antes de enseñar otro panel */
    soloFly() { const f = $('fly'); if (!f.classList.contains('oculto')) V3.UI.cerrar(); },
    cerrar() { const j = this.j; if (this.panel && this.panel !== 'fly') PANELES[this.panel](); else { j.setTool(null); V3.UI.cerrar(); } this._uno(); },
    /* un solo panel a la vez: el último que se abre cierra al anterior */
    _uno() {
      const abiertos = Object.keys(PANELES).filter((id) => vis($(id))), fly = vis($('fly')) && !this.acompana, hay = abiertos.concat(fly ? ['fly'] : []); let nuevo = null;
      for (const id of hay) if (!(this._av || []).includes(id)) nuevo = id; if (!nuevo) nuevo = hay.includes(this.panel) ? this.panel : hay[0] || null;
      if (nuevo && hay.length > 1) for (const id of hay) if (id !== nuevo) { if (id === 'fly') { $('fly').classList.add('oculto'); V3.UI.cat = V3.UI.sub = null; document.querySelectorAll('#riel .cir').forEach((e) => e.classList.remove('act')); } else PANELES[id](); }
      if (nuevo !== 'inspector') { if (this.j._selM) this.j._marcaSel(null); if ($('inspector')) $('inspector').classList.remove('mas'); }
      this._av = nuevo ? [nuevo] : []; if (this.panel === nuevo && this._b) { this._pos(); return; } this._b = 1; this.panel = nuevo; const b = document.body.classList; b.toggle('nx-col', !!nuevo); b.toggle('nx-pan', !!nuevo && nuevo !== 'fly');
      $('nxX').innerHTML = li('x', 20); $('nxX').title = 'Cerrar'; this._pos();
      for (const [k, id] of [['mapas', 'panelVistas'], ['avisos', 'consejo'], ['menu', 'nxMenu']]) document.querySelectorAll(`[data-g="${k}"]`).forEach((e) => e.classList.toggle('on', nuevo === id));
    },
    _info() {
      const on = jugando(); document.body.classList.toggle('nx-on', on); if (!on) return; const j = this.j, S = j.sim, r = j.servicios.res, P = j.servicios.problemas || [], g = P.some((q) => (q.g || 1) >= 2) ? 2 : P.length ? 1 : 0, bal = r ? r.ingreso - r.mant : 0;
      const pon = (e, t) => { if (e && e._t !== t) { e._t = t; e.innerHTML = t; } }, q = (s) => document.querySelector(s);
      pon($('nxCara'), `<svg width="38" height="38" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="${['#ffc83d', '#ffb03d', '#ff7a66'][g]}"/><path d="M10 13v1M22 13v1M9 ${['19c3 5 11 5 14 0', '21c4 1 10 1 14 0', '23c3-5 11-5 14 0'][g]}" stroke="#3a2a02" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg>`);
      { const n = V3.Premios.lista(j).reduce((a, q) => a + q[1], 0); $('nxPre').classList.toggle('oculto', !n); pon(q('#nxPre i'), String(n)); } const nom = document.createElement('i'); nom.textContent = $('hCiudad').textContent; pon(q('#nxCiu b'), nom.innerHTML); pon(q('#nxCiu small'), F(S.pop) + ' habitantes'); pon(q('#nxDin b'), S.ilimitado ? 'Ⓥ∞' : 'Ⓥ' + V3.fmtNum(S.dinero)); pon(q('#nxDin small'), `<span class="${bal < 0 ? 'neg' : ''}">${bal < 0 ? '−' : '+'}Ⓥ${F(Math.abs(bal))} al día</span>`); pon(q('#nxHora b'), $('hHora').textContent); pon(q('#nxHora small'), V3.Cal.corto(j));
      const n = ($('consBtn') && $('consBtn').dataset.n) || ''; document.querySelectorAll('.nxN').forEach((e) => { pon(e, String(n)); e.style.display = n ? '' : 'none'; }); pon(q('#nxTop [data-g=vel]'), li(j.vel ? 'pausa' : 'play', 22));
      const D = S.demanda; if (D) pon(q('.nxDem'), [[1, 'Vivienda', '#d2603f'], [2, 'Comercio', '#3f86d8'], [3, 'Industria', '#e0b02c']].map(([z, t, c]) => `<div><span>${t}</span><u><i style="width:${Math.round(100 * V3.clamp(Math.max(...D[z]) / 0.6, 0, 1))}%;background:${c}"></i></u></div>`).join(''));
      this.pastilla(); if (V3.UI.cat && V3.UI.cat.id === 'servicios') this._cobertura();
      const f = $('nxFin'), t = j.tool, nt = t && ((t.k === 'via' && j.viaPts.length && ['continua', 'curva'].includes(j.viaModo)) ? 'Terminar calle' : t.k === 'bus' && j.transporte.cur && j.transporte.cur.paradas.length > 1 ? 'Terminar línea' : t.k === 'lote' && t.m === 'poly' && j.lotePts.length >= 3 ? 'Cerrar lote' : ''); f.classList.toggle('oculto', !nt || !!this.pend); if (nt) pon(f, li('ok', 20) + nt);
    },
    /* ---------- categorías ---------- */
    abreCat(c) { $('fly').classList.remove('busca', 'rec', 'op'); $('fly').dataset.cat = c.id; this.it = null; const j = this.j; if (j.tool) { this._mudo = 1; j.setTool(null); this._mudo = 0; } this.pintaOp(); },
    /* en Servicios se abre lo que más falta */
    primera(c) { if (c.id === 'zonas') { const t = this._zt; let u = this._zu; if (t && t.k === 'lote') u = t.m === 'editar' || t.m === 'quitar' ? 'Editar' : t.tipoN === 10 ? 'Oficinas' : t.tipoN > 3 && t.tipoN < 10 ? 'Mixto' : ['', 'Vivienda', 'Comercio', 'Industria'][t.zona || 1]; this._zt = null; return Math.max(0, c.subs.findIndex((s) => s.nombre === u)); } if (c.id !== 'servicios' || !this.j.sim || !this.j.sim.pop) return 0; let k = 0, b = 101; c.subs.forEach((s, i) => { const p = this._pct(s.nombre); if (p != null && p < b) { b = p; k = i; } }); return k; },
    _pct(n) { const r = this.j.servicios && this.j.servicios.res; if (!r) return null; if (COB[n]) { const v = r.cob && r.cob[COB[n]]; return v == null ? null : v; } const q = r[RED[n]]; return !q || q.dem < 0.01 ? null : Math.min(100, Math.round(100 * q.prod / q.dem)); },
    _cobertura() { const c = V3.UI.cat; [...$('nivel2').children].forEach((e, i) => { const p = c.subs[i] && this._pct(c.subs[i].nombre); let u = e.querySelector('u'); if (p == null) { if (u) u.remove(); return; } if (!u) { u = document.createElement('u'); e.appendChild(u); } const col = p >= 80 ? '#4fc27a' : p >= 50 ? '#ffc83d' : '#ff7a66', t = p + ' %'; if (u.textContent !== t) { u.textContent = t; u.style.color = col; } }); },
    /* Parques y Educación tienen varias partes (parque libre, campus…): van en una segunda fila, solo cuando toca */
    _grupo(s) {
      const g = $('nxGr') || mk('nxGr', 'nxCh', '', $('fly')), c = V3.UI.cat, n = s.grupo || s.nombre, L = c ? c.subs.filter((x) => x.grupo === n) : []; if (g.nextElementSibling !== $('nivel3')) $('fly').insertBefore(g, $('nivel3')); g.style.display = L.length ? '' : 'none'; if (!L.length) return;
      const T = [c.subs.find((x) => x.nombre === n), ...L]; g.innerHTML = T.map((x, i) => `<button class="${x === s ? 'on' : ''}">${i ? x.nombre.replace(/^Caminos de .*/, 'Caminos').replace(/^Edificios /, '').replace(/^Servicios y agua/, 'Agua y servicios').replace(/ del campus$/, '') : n === 'Parques' ? 'Ya hechos' : 'Escuelas'}</button>`).join('');
      g.onclick = (e) => { const i = [...g.children].indexOf(e.target.closest('button')); if (i >= 0) V3.UI.clicSub(T[i]); };
    },
    sub(s) { const j = this.j; this._grupo(s); if (V3.UI.modo === 'dios') return; if (s.nombre === 'Calles' && !(j.tool && j.tool.k === 'via')) this.usa(this._via || 'calle'); else { if (s.uso) this._zu = s.nombre; if (V3.UI.cat && V3.UI.cat.id === 'zonas' && j.tool) { this._mudo = 1; j.setTool(null); this._mudo = 0; this.it = null; const q = $('riel').children[V3.UI.menu.indexOf(V3.UI.cat)]; if (q) q.classList.add('act'); } this.pintaOp(); } if (V3.UI.cat && V3.UI.cat.id === 'servicios') this._cobertura(); },
    precio(it) { const s = it.tool && it.tool.k === 'servicio' && V3.Servicios.DEFS.find((d) => d.id === it.tool.s); return s && s.costo ? `<small>${V3.Premios.tiene(J(), s.id) ? 'Regalo: gratis' : V3.fmtMoney(s.costo)}</small>` : ''; },
    elegido(it) { this.it = it; },
    alHerramienta() {
      const j = this.j, t = j.tool; if (this._mudo) return; this._soltar(true); if (!t) { this.it = null; this.pintaOp(); setTimeout(() => { if (!j.tool && this.recogida() && V3.UI.cat) V3.UI.cerrar(); this.pastilla(); }, 0); return; }
      if (t.k === 'via') { this._via = t.tipo; if (!V3.UI.cat || V3.UI.cat.id !== 'calles') { if (t.tipo !== 'rail' && t.tipo !== 'malecon' && !(V3.UI.cat && V3.UI.cat.id === 'paisaje')) { const c = V3.UI.menu.find((x) => x.id === 'calles'); if (c && V3.UI.cat !== c && !this._abr) { this._abr = 1; V3.UI.clicCat(c); this._abr = 0; j.setTool(t); this.recoge(); return; } } } else if (V3.UI.sub && V3.UI.sub.nombre === 'Calles') V3.UI._tarjetas(V3.UI.sub.items); }
      else if (t.k === 'lote' && !V3.UI.cat && !this._abr) { this._abr = 1; const c = V3.UI.menu.find((x) => x.id === 'zonas'); if (c) { this._zt = t; V3.UI.clicCat(c); this._abr = 0; j.setTool(t); this.recoge(); return; } this._abr = 0; }
      this.pintaOp();
    },
    usa(tipo) { const tp = V3.TIPOS_VIA[tipo] || V3.resolverPerfil(tipo) && V3.TIPOS_VIA[tipo]; if (!tp) return; this.it = null; this.j.setTool({ k: 'via', tipo }); },
    /* ---------- calles: las tres de siempre, las del jugador y el resto ---------- */
    lista(items) {
      const U = V3.UI, n3 = $('nivel3'); if (!U.sub || U.sub.nombre !== 'Calles' || items !== U.sub.items) return false; U._items = items;
      const t = this.j.tool, act = t && t.k === 'via' ? t.base || t.tipo : '', f = (p, n, d) => { const e = document.createElement('div'); e.className = 'tile card' + (act === p.id ? ' act' : ''); e.dataset.id = 'via-' + p.id; e.innerHTML = `<div class="ph">${Ic.calle(p)}</div><div class="nm"><span></span><small>${d}</small></div>`; e.querySelector('span').textContent = n; e.onclick = () => this.usa(p.id); n3.appendChild(e); };
      n3.innerHTML = ''; this._tipos().forEach((q) => f(...q)); return true;
    },
    /* ---------- opciones de lo elegido ---------- */
    pintaOp() {
      const O = $('nxOp'); if (!O || this._mudo) return; const j = this.j, t = j.tool, alm = $('nxAlm'); O.querySelectorAll('.nxGuest').forEach((e) => [...e.children].forEach((x) => alm.appendChild(x)));
      const it = this.it; let h = '';
      if (t && t.k === 'via' && V3.TIPOS_VIA[t.tipo]) h = this._via_(t); else if (t && t.k === 'lote') h = this._zona(t);
      else if (t && (t.k === 'terreno' || t.k === 'flora')) { const v = j.tamPincel || (t.k === 'terreno' ? 26 : 28); h = fila('Tamaño', paso(v + ' m', 'pin')); }
      if (!h || (t && (t.k === 'terreno' || t.k === 'flora'))) h = (it && it.desc && t && t.k !== 'servicio' ? `<p class="nxDes">${it.desc}</p>` : '') + h;
      O.classList.toggle('lote', !!t && t.k === 'lote'); O.innerHTML = h; { const q = O.querySelector('.lzT .on'); if (q) q.parentNode.scrollLeft = q.offsetLeft - 90; }
      this.pastilla(); if (t && t.k === 'via') { const a = document.querySelector('.ajus'); if (a) { const g = O.querySelector('.nxGuest'); if (g) { a.open = !!this._aj; a.ontoggle = () => { this._aj = a.open; }; g.appendChild(a); } } } 
    },
    _via_(t) {
      const j = this.j, tp = V3.TIPOS_VIA[t.tipo], mo = j.viaModo, est = [['recta', 'rec', 'Recta'], ['curva', 'cur', 'Curva'], ['continua', 'con', 'Continua'], ['grid', 'gri', 'Cuadrícula']], her = [['rotonda', 'rot', 'Rotonda'], ['mover', 'mv', 'Mover cruce'], ['isleta', 'dem', 'Isleta'], ['semaforo', 'sem', 'Semáforo']];
      let h = seg(est.map(([k, i, n]) => [k, li(i, 20), n]), mo, 'modo'); const op = tp.franjas && V3.MEDIDA.leer(tp); this.op = op;
      if (tp.franjas) h += Ic.corte(tp, op ? this.parte : '') + `<p class="nxPie2">${tp.medida ? tp.nombre + ' · ' : ''}${tp.ancho.toFixed(1)} m de ancho · Ⓥ${Math.round(tp.costo)} por metro</p>`;
      if (op) { const p = this.parte, s = op[p]; h += seg([['L', 'Izquierda'], ['C', 'Carriles'], ['R', 'Derecha']], p, 'parte');
        if (p === 'C') { const dos = op.nb && op.nf; h += fila(dos ? 'Carriles por sentido' : 'Carriles', paso(op.nb || op.nf, 'carr')) + fila('En el centro', seg([[0, 'Nada'], [1, 'Isleta'], [2, 'Tranvía']], op.ce, 'ce')) + fila('Un solo sentido', `<button class="nxSw${dos ? '' : ' on'}" data-uno="1" role="switch" aria-checked="${!dos}" aria-label="Un solo sentido"><i></i></button>`); }
        else h += fila('Acera', seg([[0, 'No'], [1, 'Normal'], [2, 'Ancha'], [3, 'Paseo']], s.ac, 'ac')) + fila('Parqueo', seg([[0, 'No'], [1, 'En línea'], [2, 'En ángulo']], s.pk, 'pk')) + fila('Árboles', `<button class="nxSw${s.ar ? ' on' : ''}" data-ar="1" role="switch" aria-checked="${!!s.ar}" aria-label="Árboles"><i></i></button>`) + fila('Ciclovía', `<button class="nxSw${s.ci ? ' on' : ''}" data-ci="1" role="switch" aria-checked="${!!s.ci}" aria-label="Ciclovía"><i></i></button>`) + '<button class="nxB2" data-igual="1">Poner igual el otro lado</button>'; }
      h += '<h5>Altura</h5>' + seg([[-1, 'Túnel'], [0, 'A nivel'], [1, '+1'], [2, '+2'], [3, '+3']], j.nivelVia | 0, 'niv');
      h += fila('Imán de ángulo' + (j.snapPaso ? ' · ' + j.snapPaso + '°' : ''), `<button class="nxSw${j.snapPaso ? ' on' : ''}" data-snp="${j.snapPaso ? 0 : (j._snapUlt || 15)}" role="switch" aria-checked="${!!j.snapPaso}" aria-label="Imán de ángulo (tecla G)"><i></i></button>`);
      if (tp.cls === 'via' && !(j.nivelVia | 0)) h += `<h5>Unión con una avenida</h5><div class="nxU"><button data-un="centro" class="${j.unionVia !== 'lado' ? 'on' : ''}">${Ic.union(1, 92)}Al centro</button><button data-un="lado" class="${j.unionVia === 'lado' ? 'on' : ''}">${Ic.union(0, 92)}Un carril</button></div>`;
      return h + '<p class="nxNota">Rotonda, isleta, semáforo y mover cruce: toca el cruce con 🔎 Inspeccionar.</p><div class="nxGuest"></div>' + (tp.medida && !(j.perfilesCustom || []).some((p) => p.id === tp.id) ? '<button class="nxB2" data-guarda="1">Guardar en Mis calles</button>' : '') + '<button class="nxB3" data-gota="1">Copiar una calle del mapa</button>';
    },
    /* ajustes de los lotes: apartados arriba, el dibujo a la izquierda (también se toca) y a la derecha solo lo del apartado abierto */
    _zona(t) {
      const j = this.j, v = (id) => +$(id).value | 0, p = this.parteL, mn = v('rzPmin'), dens = v('rzDens') || 1, pal = document.querySelector('#rzPal .act'), sw = [...document.querySelectorAll('#rzPal button')], hil = t.m === 'hilera', toda = $('rzLlenar').value === 'toda', ed = t.m === 'editar', zona = t.zona || v('rzZona') || 1; if (t.m === 'quitar') return '<p class="nxDes">Toca un lote para borrarlo con su edificio.</p>';
      const col = pal && +pal.dataset.i ? '#' + [0, V3.PAL.c_f0e3c4, V3.PAL.c_e8c9a0, V3.PAL.c_d9b9a6, V3.PAL.c_efd9d0, V3.PAL.c_f4f0e6, V3.PAL.c_dfe6d0, V3.PAL.c_a9cdee, V3.PAL.c_8d98a6, V3.PAL.c_b3392e][+pal.dataset.i].toString(16).padStart(6, '0') : ['#c1705a', '#c1705a', '#9db7cc', '#d3b25a'][zona], cam = (n, c) => `<div class="lzF"><span>${n}</span>${c}</div>`, corta = (id, N) => seg([...$(id).options].map((o, i) => [o.value, N[i]]), $(id).value, 'sel="' + id + '" data-v');
      let c = '';
      if (p === 'edificio') c = (ed ? cam('Uso', corta('rzZona', $('rzZona').options.length > 3 ? ['El que tiene', 'Vivienda', 'Comercio', 'Industria'] : ['Vivienda', 'Comercio', 'Industria'])) : '') + cam('Densidad', seg([[1, 'Baja'], [2, 'Media'], [3, 'Alta']], dens, 'sel="rzDens" data-v')) + cam('Pisos', paso(mn || 'Auto', 'pisos')) + cam('Ingreso', seg([[0, 'Auto'], [1, 'Bajo'], [2, 'Medio'], [3, 'Alto']], v('rzSocio'), 'ing')) + cam('Color', '<div class="nxCol2">' + sw.map((b) => `<button data-pal="${b.dataset.i}" class="${b.classList.contains('act') ? 'on' : ''}" style="${+b.dataset.i ? b.getAttribute('style') : ''}" aria-label="Color ${b.dataset.i}">${+b.dataset.i ? '' : 'A'}</button>`).join('') + '</div>');
      else if (p === 'terreno') c = cam('Distancia a la calle', corta('rzRetr', ['Auto', '3 m', '6 m', '10 m'])) + cam('El edificio ocupa', corta('rzHuella', ['Todo', '70 %', '50 %', '35 %'])) + cam('Árboles', corta('rzVerde', ['Auto', 'Ninguno', 'Jardín', 'Muchos']));
      else if (p === 'parqueo') c = cam('Dónde se parquea', corta('rzParq', ['Auto', 'Sin parqueo', 'Al aire libre', 'Subterráneo']));
      else if (p === 'mezcla') { const s = v('rzSec'), N = ['Ninguno', 'Vivienda', t.tipoN === 11 ? 'Comercio' : 'Comercio', 'Industria']; c = cam('Segundo uso', seg([0, 1, 2, 3].filter((k) => k !== zona).map((k) => [k, N[k]]), s === zona ? 0 : s, 'sel="rzSec" data-v')) + (s && s !== zona ? cam('Cuánto ocupa', corta('rzPct', ['25 %', '40 %', '50 %', '65 %'])) : '<p class="nxDes">Por ejemplo, tiendas abajo y apartamentos arriba.</p>'); }
      else c = hil ? cam('Ancho de cada lote', paso(v('rzAncho') + ' m', 'anc')) + (toda ? '<p class="nxDes">Con «Cuadra» el fondo se reparte solo.</p>' : cam('Fondo', seg([['media', 'Llenar la cuadra'], ['fijo', 'Fijo']], $('rzLlenar').value, 'sel="rzLlenar" data-v')) + ($('rzLlenar').value === 'fijo' ? cam('Metros de fondo', paso(v('rzFondo') + ' m', 'fon')) : '')) : `<p class="nxDes">${ed ? 'El lote conserva sus medidas.' : 'La medida la das tú al dibujar el lote en el mapa.'}</p>`;
      const mio = this.it && this.it.mio != null; return '<div class="lzT">' + [['edificio', 'Edificio'], ['terreno', 'Terreno'], ['parqueo', 'Parqueo'], ['mezcla', 'Segundo uso'], ['medidas', 'Medidas']].map(([k, n]) => `<button data-pl="${k}" class="${p === k ? 'on' : ''}">${n}</button>`).join('') + '</div><div class="lzD">' + Ic.corteLote({ pisos: v('rzPmax') || mn || [2, 2, 4, 8][dens], verde: v('rzVerde'), parq: v('rzParq'), huella: [1, .7, .5, .35][v('rzHuella')], col }, p)
        + `<div class="lzB">${V3.Disenador && !ed ? `<button class="nxB1" data-dis="1">${li('lapiz', 18)}Diseñar a mano</button>` : ''}<button class="nxB2" data-lz="${mio ? 'borra' : 'guarda'}">${li(mio ? 'bas' : 'guarda', 18)}${mio ? 'Borrar barrio' : 'Guardar'}</button></div></div><div class="lzO">` + c + '<button class="lzA" data-lz="aplica">Aplicar a los lotes que aún están vacíos</button></div>';
    },
    forma(f) { const j = this.j; if (f !== 'cuadra' && $('rzLlenar').value === 'toda') $('rzLlenar').value = 'media'; if (f === 'cuadra') $('rzLlenar').value = 'toda'; j.setTool({ k: 'lote', forma: f === 'cuadra' ? 'hilera' : f }); },
    _clic(e) {
      const b = e.target.closest('button,.pz,summary'); if (!b || !$('fly').contains(b) || b.closest('#reglasZona')) { if (b && b.closest('#reglasZona')) setTimeout(() => this.pintaOp(), 0); return; } const d = b.dataset, j = this.j, t = j.tool; if (b.tagName === 'SUMMARY') { if (b.parentNode.className === 'nxMas') this._mz = !b.parentNode.open; return; }
      if (d.p) { if (t && t.k === 'via') { if (this.op) this.parte = d.p; } else this.parteL = d.p === 'jardin' || d.p === 'patio' ? 'terreno' : d.p; return this.pintaOp(); }
      if (d.modo) { j.setModoVia(d.modo); return; } if (d.parte) { this.parte = d.parte; return this.pintaOp(); } if (d.pl) { this.parteL = d.pl; return this.pintaOp(); }
      if (d.snp != null) return this._iman(+d.snp);
      if (d.niv) { j.setNivel(+d.niv); return; } if (d.un) { j.unionVia = d.un; if (j.viaPts.length && j.hoverPt) j._previewMulti(j.hoverPt); return this.pintaOp(); } if (d.gota) { this.gota(); this.recoge(); return; }
      if (d.guarda) { const n = (j.perfilesCustom = j.perfilesCustom || []).length + 1, tp = V3.TIPOS_VIA[t.tipo]; j.perfilesCustom.push({ id: tp.id, nombre: tp.nombre }); j.aviso('Guardada en Mis calles (' + n + ')'); V3.UI._tarjetas(V3.UI.sub.items); return this.pintaOp(); }
      const o = this.op; if (o && t && t.k === 'via' && (d.carr || d.ce || d.uno || d.ac || d.pk || d.ar || d.ci || d.igual)) { const s = o[this.parte];
        if (d.carr) { const n = V3.clamp((o.nb || o.nf) + +d.carr, 1, 4); if (o.nb) o.nb = n; if (o.nf) o.nf = n; } else if (d.ce) { o.ce = +d.ce; if (o.ce && !(o.nb && o.nf)) o.nb = o.nf = Math.max(1, Math.round((o.nb + o.nf) / 2)); } else if (d.uno) { if (o.nb && o.nf) { o.nb = Math.min(4, o.nb + o.nf); o.nf = 0; o.ce = 0; } else o.nb = o.nf = Math.max(1, Math.round((o.nb + o.nf) / 2)); }
        else if (d.ac) s.ac = +d.ac; else if (d.pk) s.pk = +d.pk; else if (d.ar) s.ar = 1 - s.ar; else if (d.ci) s.ci = 1 - s.ci; else if (d.igual) o[this.parte === 'L' ? 'R' : 'L'] = { ...s };
        this.usa(V3.MEDIDA.crear(o)); return; }
      const cambia = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('change', { bubbles: true })); if (j.tool && j.tool.k === 'lote') j._cursor(); this.pintaOp(); };
      if (d.sel) return cambia(d.sel, d.v); if (d.pisos) { const n = V3.clamp((+$('rzPmin').value || 0) + +d.pisos, 0, 60); $('rzPmax').value = n; return cambia('rzPmin', n); } if (d.anc) return cambia('rzAncho', V3.clamp((+$('rzAncho').value || 14) + 2 * +d.anc, 4, 120)); if (d.fon) return cambia('rzFondo', V3.clamp((+$('rzFondo').value || 24) + 2 * +d.fon, 8, 120));
      if (d.ing) { const q = document.querySelector(`#rzIng [data-i="${d.ing}"]`); if (q) q.click(); return this.pintaOp(); } if (d.pal) { const q = document.querySelector(`#rzPal [data-i="${d.pal}"]`); if (q) q.click(); return this.pintaOp(); }
      if (d.lz) { if (d.lz === 'aplica') j._aplicarPendientes(); else if (d.lz === 'guarda') { const n = this.misBarrios().length; document.querySelector('#rzMis [data-g]').click(); if (this.misBarrios().length !== n) j.aviso('Guardado. Está al final de cada uso, en «Míos»'); } else { const b2 = document.querySelectorAll('#rzMis button:not([data-g])')[this.it.mio]; if (b2) b2.dispatchEvent(new MouseEvent('contextmenu', { cancelable: true })); this.it = null; j.aviso('Barrio borrado'); } V3.UI._tarjetas(V3.UI.sub.items); return this.pintaOp(); }
      if (d.dis) { V3.Disenador.abrir(); return; } if (d.pin) { j.tamPincel = V3.clamp((j.tamPincel || (t && t.k === 'terreno' ? 26 : 28)) + 6 * +d.pin, 8, 116); j._cursor(); return this.pintaOp(); }
    },
    /* botones de la ficha de un edificio */
    accionEdif(a, l) {
      const j = this.j; quita('inspector'); if (a === 'mover') { j.setTool({ k: 'mover', m: 'mover' }); j.aviso('Toca el edificio y luego el sitio nuevo'); } else if (a === 'demoler') { j._pincelIni(); j._pin = j._foto(0); j._pin.n = 'demolición'; j._pin.din = j.sim.gastado || 0; j._pin.v = j.calles.version; j._apuntar(l); j.edificios.demoler(l); j.edificios.dirtyOverlay = true; j._pincelFin(); j.aviso('Edificio demolido. Se puede deshacer'); } else if (a === 'disenar' && V3.Disenador) V3.Disenador.abrir(l);
    },
    /* ---------- dedo: lo que se coloca espera con ✗ y ✓ al lado; con ratón, un clic construye ---------- */
    _tactil() {
      const j = this.j, vc = j._viaClick, lc = j._loteClick, ta = j._toolApply, tv = j._trazarVia, si = (f, h) => { this.pend = { f, h }; this._sino(); };
      j._viaClick = function (h) { if (!this._tactil || !h || NX._ya || !this.viaPts.length || !['recta', 'curva'].includes(this.viaModo) || (this.viaModo === 'curva' && this.viaPts.length < 2)) return vc.call(this, h); si(() => vc.call(this, NX.pend0.h), h); this._previewMulti(h); };
      if (tv) j._trazarVia = function (a, b) { if (!this._tactil || NX._ya) return tv.apply(this, arguments); this.viaPts = [a]; const p = { ...b }; setTimeout(() => { this.viaPts = [a]; this.dragVia = null; si(() => vc.call(this, NX.pend0.h), p); this._previewMulti(p); }, 0); };
      j._loteClick = function (h) { const t = this.tool, n = t.m === 'hilera' && !this._entera() ? 1 : t.m === 'rect' ? 2 : -1; if (!this._tactil || NX._ya || this._cuentagotas || this.lotePts.length !== n) return lc.call(this, h); si(() => lc.call(this, NX.pend0.h), h); this.hoverPt = h; this._cursor(); };
      { const SP = V3.Servicios.prototype, pc = SP.parqueClic; if (!pc._tact) { SP.parqueClic = function (h) { const J = this.j; if (!J._tactil || NX._ya || !h) return pc.call(this, h); si(() => pc.call(this, NX.pend0.h), { x: h.x, z: h.z }); J.hoverPt = h; J._cursor(); }; SP.parqueClic._tact = 1; } } /* parques: con el dedo, el punto espera ✓/✗ como en calles y lotes */
      j._toolApply = function (h, first) { if (!this._tactil || NX._ya || !first || this.tool.k !== 'servicio') return ta.call(this, h, first); si(() => ta.call(this, NX.pend0.h, true), { ...h }); this.hoverPt = h; this._cursor(); };
    },
    _sino() { const p = this.pend, e = $('nxSi'); if (!p) { e.classList.add('oculto'); return; } const j = this.j, v = new THREE.Vector3(p.h.x, j.mundo.heightAt(p.h.x, p.h.z), p.h.z).project(j.cam); e.classList.remove('oculto'); e.style.left = V3.clamp((v.x * .5 + .5) * innerWidth, 80, innerWidth - 80) + 'px'; e.style.top = V3.clamp((.5 - v.y * .5) * innerHeight + 34, 70, innerHeight - (this.sob || 62) - 66) + 'px'; requestAnimationFrame(() => { if (this.pend) this._sino(); }); },
    sino(ok) { const p = this.pend, j = this.j; if (!p) return; this.pend = null; this._sino(); if (ok) { this.pend0 = p; this._ya = 1; try { p.f(); } finally { this._ya = 0; } } else if (j.tool && j.tool.k === 'via') j._viaFin(); else if (j.tool && j.tool.k === 'lote') { j.lotePts = []; j.hoverPt = null; j._cursor(); } else { j.hoverPt = null; if (j.servicios) j.servicios.ocultarFantasma(); } },
    _soltar() { if (this.pend) { this.pend = null; this._sino(); } },
    /* flechas de los giros que permite la unión elegida, mientras se traza */
    giros(a, b) {
      const S = $('nxGiros'), j = this.j; let h = ''; const C = j.calles, tp = V3.TIPOS_VIA[j.tool && j.tool.tipo];
      if (a && b && tp && tp.cls === 'via' && !(j.nivelVia | 0)) for (const [p, o] of [[a, b], [b, a]]) { const s = C.segNear(p.x, p.z, 'via', 16, 0); if (!s) continue; const T = V3.TIPOS_VIA[s.seg.tipo]; if (!T.franjas || !T.franjas.some((f) => f.t === 'mediana')) continue;
        const A = C.nodes.get(s.seg.a), B = C.nodes.get(s.seg.b), L = Math.hypot(B.x - A.x, B.z - A.z) || 1; let tx = (B.x - A.x) / L, tz = (B.z - A.z) / L, dx = o.x - s.q.x, dz = o.z - s.q.z; const lo = -dx * tz + dz * tx > 0 ? 1 : -1; const nx = -tz * lo, nz = tx * lo; if (Math.abs(dx * tx + dz * tz) > .85 * Math.hypot(dx, dz)) continue;
        /* se circula por la derecha: el lado cercano corre hacia u = tx·lo */
        const ux = -tx * lo, uz = -tz * lo, W = T.hwCalz, P = (u, n) => { const x = s.q.x + ux * u + nx * n, z = s.q.z + uz * u + nz * n, v = new THREE.Vector3(x, j.mundo.heightAt(x, z) + .6, z).project(j.cam); return ((v.x * .5 + .5) * innerWidth).toFixed(1) + ' ' + ((.5 - v.y * .5) * innerHeight).toFixed(1); }, c = W * .55, r = tp.hwCalz * .5;
        const cur = (q, col) => `<path d="M${q[0]}Q${q[1]} ${q[2]}" class="b"/><path d="M${q[0]}Q${q[1]} ${q[2]}" stroke="${col}" marker-end="url(#fl${col === '#fff' ? 1 : 0})"/>`;
        h += cur([P(r, W + 14), P(r, c), P(r + 26, c)], '#ffc83d') + cur([P(-r - 26, c), P(-r, c), P(-r, W + 14)], '#fff'); if (j.unionVia !== 'lado') h += cur([P(r, W + 14), P(r * .6, -c), P(-28, -c)], '#ffc83d') + cur([P(30, -c), P(-r, -c), P(-r, W + 14)], '#fff'); }
      S.innerHTML = h ? '<defs>' + ['#ffc83d', '#fff'].map((c, i) => `<marker id="fl${i}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0l10 5L0 10z" fill="${c}"/></marker>`).join('') + '</defs>' + h : '';
    },
  });
  V3.NX.PANELES = PANELES; V3.NX._limpia();
})();
