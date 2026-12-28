/* Vallesol v3 — tutorial guiado. Panel con pasos que se marcan solos cuando el jugador hace lo pedido (se lee el estado del juego y
   los eventos de V3.Ev), resalta el botón del menú que toca y puede saltarse o repetirse desde el botón 📖 de la barra superior. */
(function () {
  'use strict';
  const V3 = window.V3, Ev = V3.Ev, $ = (id) => document.getElementById(id), LS = 'vs3_tuto';
  const J = () => window.vallesol;
  const cnt = (n) => Ev.cnt[n] || 0;
  /* cada paso: titulo, texto, resalta (id de categoría del riel o selector), listo(ctx) donde ctx.b = contadores al empezar */
  const PASOS = [
    { t: 'Mueve la cámara', dib: 'camara', x: 'Usa <b>W A S D</b> o las flechas para desplazarte, <b>Q / E</b> para girar y la <b>rueda</b> para acercar o alejar. Con el botón derecho orbitas.', ok: (c) => c.cam() },
    { t: 'Elige una calle', dib: 'via', ruta: ['transporte', 'Calles', null], x: 'Abajo está la barra para construir. Abre <b>Calles</b> y escoge un tipo de calle. Ya hay autopista y tren de la región cruzando el mapa.', hi: 'transporte', ok: () => J().tool && J().tool.k === 'via' },
    { t: 'Traza tu primera calle', dib: 'via', x: 'Haz clic para poner nodos y <b>doble clic</b> (o Esc) para terminar. Junto a una autopista o en terreno plano es más barato. <b>Ctrl+Z</b> deshace.', ok: (c) => cnt('via') > c.b.via },
    { t: 'Coloca tu ayuntamiento', dib: 'servicio', ruta: '#nxPre', junto: 1, x: 'La ciudad te lo regala. Toca el <b>regalo</b> de arriba y luego un sitio junto a tu calle. Cada hito que cumplas trae otro edificio gratis.', ok: () => J().servicios.items.some((i) => i.id === 'ayuntamiento') },
    { t: 'Zona residencial', dib: 'lotes', ruta: ['zonas', 'Vivienda', 'zn1_1'], junto: 1, x: 'Primero traza una calle: no hay parcelas hechas, los lotes los dibujas tú. Abre <b>Zonas → Vivienda</b> y elige <b>Casas</b>. Haz clic al inicio y al final del frente, junto a la calle: aparece una franja de lotes. En <b>Cambiar</b> ajustas pisos, terreno, parqueo y medidas. Las casas crecen según la demanda (barras de Vivienda, Comercio e Industria).', hi: 'zonas', ok: (c) => c.zona(1) },
    { t: 'Zona comercial', dib: 'lotes', ruta: ['zonas', 'Comercio', 'zn2_1'], junto: 1, x: 'Ahora <b>Zonas → Comercio</b> (o <b>Oficinas</b> para torres, que piden buen valor del suelo) y marca otra franja. Las tiendas dan empleos y servicios a tus vecinos.', hi: 'zonas', ok: (c) => c.zona(2) },
    { t: 'Zona industrial', dib: 'lotes', ruta: ['zonas', 'Industria', 'zn3_1'], junto: 1, x: 'Y <b>Zonas → Industria</b> (granjas, naves, fábricas); con «Puntos» dibujas un lote de cualquier forma. En <b>Mixto</b> (tiendas con vivienda, taller con casa…) se combinan dos usos en un mismo lote. Contamina: mantenla lejos de las casas.', hi: 'zonas', ok: (c) => c.zona(3) },
    { t: 'Energía', dib: 'red', ruta: ['publicos', 'Energía', 'eolica'], junto: 1, x: 'Sin luz nada crece. Abre <b>Servicios → Energía</b> y coloca una central junto a una calle conectada.', hi: 'publicos', ok: (c) => c.srv('en') },
    { t: 'Agua', dib: 'red', ruta: ['publicos', 'Agua', 'torre'], junto: 1, x: 'En <b>Servicios → Agua</b> coloca una torre o una bomba. Cuando el agua se use, necesitarás también una depuradora.', hi: 'publicos', ok: (c) => c.srv('ag') },
    { t: 'Deja crecer la ciudad', dib: 'tiempo', ruta: '#velBtns', x: 'Sube la velocidad con los botones de velocidad (o teclas 1, 2, 3; Espacio pausa) y mira cómo aparecen obras con grúa y los primeros habitantes. Con la cámara cerca oirás martillos, autos y pájaros.', ok: () => J().sim && J().sim.pop > 0 },
    { t: 'Revisa el dinero', dib: 'dinero', ruta: '#hDineroW', x: 'Toca el <b>Ⓥ</b> de arriba: impuestos, tarifas, presupuestos, préstamos y problemas por resolver.', ok: () => cnt('eco') > 0 },
    { t: 'Vista de cobertura', dib: 'vista', ruta: '#vistaBtn', x: 'Pulsa <b>V</b> (o toca <b>Mapas</b>) para ver cobertura de servicios, redes de energía y agua, tráfico, contaminación y ruido.', ok: () => cnt('vista') > 0 },
    { t: 'Servicios a la ciudad', dib: 'servicio', ruta: ['ciudad', 'Seguridad', 'policia'], junto: 1, x: 'Coloca algo de <b>Servicios</b>: policía, bomberos, escuela o clínica. Al elegirlo verás su ficha y el mapa se pinta: <b>verde</b> tiene servicio, <b>rojo</b> no. Ponlo cerca de lo rojo.', hi: 'ciudad', ok: (c) => c.srv('se') || c.srv('ed') || c.srv('sa') || c.srv('pa') },
    { t: 'Negocios', dib: 'negocio', ruta: ['comercios', 'De barrio', 'n_tienda'], junto: 1, x: 'Gasolineras, bares, supermercados y centros comerciales tienen su propio terreno. Abre <b>Edificios</b>, mira el color de la <b>demanda</b> y elige un sitio: la ficha te dice cuántos clientes tendría.', ok: (c) => c.srv('co') },
    { t: 'Tus consejeros', dib: '', ruta: '#consBtn', x: 'Siete consejeros vigilan la ciudad. Toca <b>Avisos</b>: cada uno dice qué hace falta, te lo muestra en el mapa y te abre el menú correcto. Si algo es urgente te avisan solos.', ok: () => { const e = $('consejo'); return !!e && e.classList.contains('on'); } },
    { t: 'Listo, alcalde', x: 'Ya sabes lo básico. <b>?</b> abre la ayuda, <b>M</b> silencia el sonido, en <b>Menú</b> ajustas el sonido y repites este tutorial. Se guarda sola cada tres minutos.', fin: true },
  ];
  const T = (V3.Tutorial = {
    i: -1, activo: false, b: {}, estado() { try { return localStorage.getItem(LS) || ''; } catch (e) { return ''; } }, set(v) { try { localStorage.setItem(LS, v); } catch (e) {} },
    iniciar() {
      this.activo = true; this.i = -1; this._cerrarOferta(); this.sig(true);
    },
    base() {
      const j = J(), srv0 = (j.servicios && j.servicios.items ? j.servicios.items.length : 0);
      this.b = { via: cnt('via'), zona: {}, cx: j.camTarget.x, cz: j.camTarget.z, yaw: j.camYaw, dist: j.camDist, srv: srv0 };
      this.z = { 1: 0, 2: 0, 3: 0 }; this.s = {}; this._lz = this.lotesZ(); this._sc = cnt('servicio');
    },
    sig(primero) {
      if (!primero && this.i >= 0 && PASOS[this.i].fin) { this.cerrar(true); return; }
      this.i++; this.base(); this._quitarHi(); this._hecho = false; this.pintar();
    },
    ctx() {
      const j = J(), b = this.b;
      return { b, cam: () => Math.hypot(j.camTarget.x - b.cx, j.camTarget.z - b.cz) > 25 || Math.abs(j.camYaw - b.yaw) > 0.2 || Math.abs(j.camDist - b.dist) > 30, zona: (z) => !!this.z[z], srv: (cat) => !!this.s[cat] };
    },
    pintar() {
      const p = PASOS[this.i]; let el = $('tuto'); if (!el) { el = document.createElement('div'); el.id = 'tuto'; document.body.appendChild(el); }
      el.className = ''; el.innerHTML = `<div class="tcab"><span>Tutorial · ${this.i + 1}/${PASOS.length}</span><button class="tx" title="Cerrar tutorial">×</button></div><div class="tbar"><i style="width:${Math.round((this.i / (PASOS.length - 1)) * 100)}%"></i></div><h4>${p.t}</h4>${(V3.Guia && V3.Guia.DIB[p.dib]) || ''}<p>${p.x}</p><div class="tpie"><button class="tsk">${p.fin ? 'Terminar' : 'Saltar paso'}</button></div>`;
      el.querySelector('.tx').onclick = () => this.cerrar(false); el.querySelector('.tsk').onclick = () => { if (PASOS[this.i].fin) this.cerrar(true); else { if (V3.Audio) V3.Audio.sfx('clic'); this.sig(); } };
      if (V3.Guia) { if (p.ruta) V3.Guia.llevar(p.ruta, Infinity); else V3.Guia.soltar(); if (p.junto) this._marcaCalle(p); }
    },
    /* señala en el mapa un sitio junto a la calle del jugador */
    _marcaCalle(p) { const j = J(), cs = j.calles.chains.filter((c) => c.cls === 'via' && !c.fijo && c.pts.length > 2); if (!cs.length) return; const c = cs[cs.length - 1], q = c.pts[(c.pts.length * (0.3 + 0.4 * Math.random())) | 0], d = c.hw + 14; V3.Guia.marca(q.x - q.tz * d, q.z + q.tx * d, p.t, 30); },
    _hi(id) {
      this._quitarHi(); if (!id || !V3.UI || !V3.UI.menu) return; const idx = V3.UI.menu.indexOf(V3.UI.catDe(typeof id === 'string' ? [id, (PASOS[this.i].ruta || [])[1]] : id)), r = $('riel');
      if (idx >= 0 && r && r.children[idx]) { r.children[idx].classList.add('tuto-hi'); this._hiEl = r.children[idx]; }
    },
    _quitarHi() { if (V3.Guia) V3.Guia.soltar(); if (this._hiEl) this._hiEl.classList.remove('tuto-hi'); this._hiEl = null; },
    cerrar(completo) {
      this.activo = false; this._quitarHi(); const el = $('tuto'); if (el) el.remove(); this.set(completo ? 'hecho' : 'saltado');
      if (completo) { if (V3.Audio) V3.Audio.sfx('fin'); const j = J(); if (j && j.aviso) j.aviso('¡Tutorial completado!'); } else { const j = J(); if (j && j.aviso) j.aviso('Tutorial cerrado. Está en Menú'); }
    },
    /* lotes dibujados por categoría (zonificar = dibujar lotes) */
    lotesZ() { const j = J(), o = { 1: 0, 2: 0, 3: 0 }; if (j && j.manz) for (const p of j.manz.parcelas) if (p.manual && p.zona) o[p.zona]++; return o; },
    paso() {
      /* se llama cada 300 ms */
      const j = J(); if (!this.activo || !j || !j.mundo || j.cargando) return; const p = PASOS[this.i]; if (!p || p.fin || this._hecho) return;
      /* acumuladores que necesitan el estado en el momento de la acción */
      { const lz = this.lotesZ(); for (const z of [1, 2, 3]) if (lz[z] > (this._lz ? this._lz[z] : 0)) this.z[z] = 1; this._lz = lz; }
      if (cnt('servicio') !== this._sc) { this._sc = cnt('servicio'); const it = j.servicios.items[j.servicios.items.length - 1]; if (it && it.def) this.s[it.def.cat] = 1; }
      let ok = false; try { ok = p.ok(this.ctx()); } catch (e) { ok = false; }
      if (ok) { this._hecho = true; const el = $('tuto'); if (el) el.classList.add('ok'); if (V3.Audio) V3.Audio.sfx('paso'); setTimeout(() => { if (this.activo) this.sig(); }, 1300); }
    },
    /* oferta al empezar la primera ciudad */
    _oferta() {
      if ($('tutoOferta')) return; const el = document.createElement('div'); el.id = 'tutoOferta';
      el.innerHTML = '<h4>¿Primera vez aquí?</h4><p>Te guío paso a paso: calles, zonas, energía, agua y servicios. Son unos 10 minutos y puedes saltarlo.</p><div><button class="si">Empezar tutorial</button><button class="no">Ahora no</button></div>';
      document.body.appendChild(el); el.querySelector('.si').onclick = () => { this.iniciar(); }; el.querySelector('.no').onclick = () => { this._cerrarOferta(); this.set('saltado'); const j = J(); if (j && j.aviso) j.aviso('Puedes abrirlo con el botón 📖'); };
    },
    _cerrarOferta() { const e = $('tutoOferta'); if (e) e.remove(); },
    ui() {
      const bar = $('barraSup'); if (!bar || $('tutoBtn')) return; const b = document.createElement('button'); b.id = 'tutoBtn'; b.textContent = '📖'; b.title = 'Tutorial guiado'; b.style.cssText = 'background:none;border:1px solid transparent;color:#cfe3e8;border-radius:8px;cursor:pointer;font-size:14px;padding:0 5px';
      b.onclick = () => { if (this.activo) this.cerrar(false); else this.iniciar(); }; bar.insertBefore(b, $('ayudaBtn') || null);
    },
  });
  const f = () => {
    const j = J(), hud = $('hud');
    if (!$('tutoBtn') && $('barraSup')) T.ui();
    if (j && j.mundo && !j.cargando && !$('premioC') && hud && !hud.classList.contains('oculto') && !T._visto) { T._visto = true; if (!T.estado() && !T.activo) setTimeout(() => { if (!T.activo && J().mundo) T._oferta(); }, 2500); }
    T.paso();
  };
  setInterval(f, 300);
})();
