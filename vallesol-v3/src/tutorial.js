/* Vallesol v3 — tutorial guiado. Un panel con pasos cortos que se marcan solos cuando la ciudad ya tiene lo pedido; una mano señala el botón que toca.
   El texto cambia según se juegue con el dedo o con ratón y teclado. Se puede cerrar y seguir después donde se dejó (Menú → Tutorial). */
(function () {
  'use strict';
  const V3 = window.V3, Ev = V3.Ev, $ = (id) => document.getElementById(id), LS = 'vs3_tuto', LP = 'vs3_tutoPaso', J = () => window.vallesol, cnt = (n) => Ev.cnt[n] || 0;
  const lee = (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, pon = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };
  /* con qué se está jugando ahora mismo: manda el último toque o clic */
  let ult = matchMedia('(pointer:coarse)').matches ? 'touch' : 'mouse'; addEventListener('pointerdown', (e) => { if (e.pointerType && (e.pointerType === 'touch') !== (ult === 'touch')) { ult = e.pointerType; setTimeout(() => { if (V3.Tutorial.activo) V3.Tutorial.pintar(); }, 700); /* después del clic: si no, se cambiaría el botón que se está pulsando */ } }, true);
  V3.dedo = () => ult === 'touch';
  const srv = (f) => J().servicios.items.some((i) => i.def && f(i.def)), panel = (id) => V3.NX.panel === id;
  /* paso: t título, x(dedo) texto, dib dibujo (con dedo se busca antes el que acaba en D), ruta botón que se señala, junto = marca un sitio al lado de la calle, ok = ya está hecho */
  const PASOS = [
    { t: 'Mira tu terreno', dib: 'camara', x: (d) => (d ? 'Mueve el mapa con <b>un dedo</b>. Con <b>dos dedos</b> acercas (separándolos), alejas (juntándolos) y giras (como una rueda). Las flechas <b>▲ ▼</b> de la derecha inclinan la vista.' : 'Mueve el mapa con <b>W A S D</b> o arrastrando con la rueda pulsada. Acerca con la <b>rueda</b> y gira con el botón derecho.'), ok: (c) => c.cam() },
    { t: 'Traza tu primera calle', dib: 'via', ruta: ['calles', 'Calles', 'via-calle'], x: (d) => 'Abre <b>Calles</b> y elige <b>Calle</b>. ' + (d ? 'Toca donde empieza y toca donde termina: verás un <b>✓</b> verde, tócalo para confirmar. Si te equivocas, toca <b>↩</b> (deshacer).' : 'Haz clic donde empieza y otro clic donde termina.') + ' Que sea larga: a los lados irá todo lo demás.', ok: () => J().calles.chains.some((c) => c.cls === 'via' && !c.fijo) },
    { t: 'Coloca el ayuntamiento', dib: 'servicio', ruta: '#nxPre', junto: 1, x: (d) => 'La ciudad te lo regala. Toca el botón del <b>regalo 🎁</b>, arriba a la izquierda, y luego ' + (d ? 'un sitio junto a la calle. Confirma con el <b>✓</b> verde.' : 'un sitio junto a la calle.'), ok: () => J().servicios.items.some((i) => i.id === 'ayuntamiento') },
    { t: 'Un sitio para vivir', dib: 'lotes', ruta: ['zonas', 'Vivienda', 'zn1_1'], junto: 1, x: (d) => 'Abre <b>Zonas → Vivienda</b> y elige <b>Casas</b>. ' + (d ? 'Toca al borde de la calle donde empieza la fila, toca donde termina y confirma con <b>✓</b>.' : 'Haz clic al borde de la calle donde empieza la fila y otro donde termina.') + ' Las casas se construyen solas.', ok: (c) => c.zona(1) },
    { t: 'Dales luz', dib: 'red', ruta: ['servicios', 'Energía', 'eolica'], junto: 1, x: () => 'Sin luz nadie se muda. Abre <b>Servicios → Energía</b> y pon una central junto a la calle. La corriente viaja por las calles.', ok: () => srv((q) => q.en) },
    { t: 'Dales agua', dib: 'red', ruta: ['servicios', 'Agua', 'torre'], junto: 1, x: () => (V3.Premios.tiene(J(), 'torre') ? 'Por el ayuntamiento ganaste una <b>torre de agua gratis</b>. Está en <b>Servicios → Agua</b>: ponla junto a la calle.' : 'Abre <b>Servicios → Agua</b> y pon una torre junto a la calle.') + ' La depuradora se abre a los 200 habitantes.', ok: () => srv((q) => q.ag) },
    { t: 'Deja pasar el tiempo', dib: 'tiempo', ruta: '#velBtns', x: (d) => (d ? 'Toca el botón <b>▷</b> de <b>velocidad</b>, arriba,' : 'Usa los botones de <b>velocidad</b> o las teclas <b>1, 2 y 3</b>') + ' y mira cómo llegan las obras y los primeros vecinos.', ok: () => J().sim.pop > 0 },
    { t: 'Tiendas', dib: 'lotes', ruta: ['zonas', 'Comercio', 'zn2_1'], junto: 1, x: () => 'Tus vecinos quieren comprar y trabajar cerca. En <b>Zonas → Comercio</b> marca otra fila junto a la calle.', ok: (c) => c.zona(2) },
    { t: 'Industria, un poco lejos', dib: 'lotes', ruta: ['zonas', 'Industria', 'zn3_1'], x: () => 'Da muchos empleos, pero ensucia y hace ruido. En <b>Zonas → Industria</b> marca una fila <b>lejos de las casas</b>.', ok: (c) => c.zona(3) },
    { t: 'Cuida a tu gente', dib: 'servicio', ruta: ['servicios', 'Seguridad', 'policia'], junto: 1, x: () => 'En <b>Servicios</b> hay policía, bomberos, escuela y consultorio. Al elegir uno el mapa se pinta: <b>verde</b> tiene servicio, <b>rojo</b> no. Pon uno.', ok: () => srv((q) => ['se', 'ed', 'sa'].includes(q.cat)) },
    { t: 'Revisa el dinero', dib: 'dinero', ruta: '#hDineroW', x: (d) => (d ? 'Toca el <b>dinero Ⓥ</b>, arriba a la izquierda.' : 'Haz clic en el <b>dinero</b>, arriba.') + ' Ahí cambias impuestos y presupuestos, y pides préstamos.', ok: () => panel('tablero') || cnt('eco') > 0 },
    { t: 'Mira los mapas', dib: 'vista', ruta: '#vistaBtn', x: (d) => (d ? 'Toca el botón de <b>capas ◇</b>, arriba a la derecha,' : 'Haz clic en <b>Mapas</b>, arriba,') + ' y elige uno: tráfico, luz, agua, ruido… Sirven para ver qué falta y dónde.', ok: () => panel('panelVistas') || cnt('vista') > 0 },
    { t: 'Escucha a tus consejeros', dib: '', ruta: '#consBtn', x: (d) => (d ? 'Toca la <b>campana 🔔</b>, arriba a la derecha.' : 'Haz clic en <b>Avisos</b>, arriba.') + ' Te dicen qué necesita la ciudad y te llevan al sitio.', ok: () => panel('consejo') },
    { t: '¡Listo, alcalde!', x: (d) => 'Ya sabes lo básico. ' + (d ? 'Toca (sin herramienta) cualquier <b>calle, cruce o edificio</b> para ver sus opciones.' : 'Haz clic en cualquier <b>calle, cruce o edificio</b> para ver sus opciones.') + ' Cuando uses una herramienta por primera vez te saldrá una <b>mini guía</b>; están todas en <b>☰ → Ayuda</b>. La partida se guarda sola cada tres minutos.', fin: true },
  ];
  const T = (V3.Tutorial = {
    i: -1, activo: false, b: {}, PASOS, estado() { return lee(LS); }, set(v) { pon(LS, v); }, pendiente() { return Math.min(+lee(LP) || 0, PASOS.length - 1); },
    iniciar() {
      this._cerrarOferta(); if (V3.Premios) V3.Premios.callar(); this.activo = true; J().setTool(null); V3.UI.cerrar(); this.ir(this.pendiente());
    },
    ir(i) {
      clearTimeout(this._st); this.i = Math.max(0, i); pon(LP, String(this.i)); const j = J(); this.b = { cx: j.camTarget.x, cz: j.camTarget.z, yaw: j.camYaw, dist: j.camDist }; for (const n of ['eco', 'vista']) Ev.cnt[n] = 0;
      this._quitarHi(); this._hecho = false; this.ya = !PASOS[this.i].fin && this._ok(); this.pintar(); if (PASOS[this.i].junto && !this.ya) this._marcaCalle(PASOS[this.i]);
    },
    sig() { if (PASOS[this.i].fin) this.cerrar(true); else this.ir(this.i + 1); },
    _ok() { const j = J(), b = this.b, p = PASOS[this.i], L = this.lotesZ(); try { return !!(p.ok && p.ok({ cam: () => Math.hypot(j.camTarget.x - b.cx, j.camTarget.z - b.cz) > 25 || Math.abs(j.camYaw - b.yaw) > 0.2 || Math.abs(j.camDist - b.dist) > 30, zona: (z) => L[z] > 0 })); } catch (e) { return false; } },
    pintar() {
      const p = PASOS[this.i], d = V3.dedo(), D = V3.Guia.DIB; let el = $('tuto'); if (!el) { el = document.createElement('div'); el.id = 'tuto'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
      el.className = (this.ya || this._hecho ? 'ok' : '') + (typeof p.ruta === 'string' ? ' arriba' : ''); el.innerHTML = `<div class="tcab"><span>Paso ${this.i + 1} de ${PASOS.length}</span><button class="tx" title="Cerrar el tutorial" aria-label="Cerrar el tutorial">${V3.Ico.li('x', 18)}</button></div><div class="tbar"><i style="width:${Math.round((this.i / (PASOS.length - 1)) * 100)}%"></i></div><h4>${p.t}</h4>${(d && D[p.dib + 'D']) || D[p.dib] || ''}<p>${p.x(d)}</p><div class="tpie">${this.i ? '<button class="tat">Atrás</button>' : ''}<button class="tsk${p.fin || this.ya ? ' p' : ''}">${p.fin ? 'Terminar' : this.ya ? 'Ya está, seguir' : 'Saltar'}</button></div>`;
      el.querySelector('.tx').onclick = () => this.cerrar(false); el.querySelector('.tsk').onclick = () => this.sig(); if (this.i) el.querySelector('.tat').onclick = () => this.ir(this.i - 1);
      if (p.ruta && !this.ya) V3.Guia.llevar(p.ruta, Infinity); else V3.Guia.soltar();
    },
    /* señala en el mapa un sitio libre junto a la calle del jugador */
    _marcaCalle(p) {
      const j = J(), cs = j.calles.chains.filter((c) => c.cls === 'via' && !c.fijo && c.pts.length > 2).reverse();
      for (const c of cs) for (const f of [0.35, 0.65, 0.2, 0.8, 0.5]) for (const s of [1, -1]) { const q = c.pts[(c.pts.length * f) | 0], d = (c.hw + 14) * s, x = q.x - q.tz * d, z = q.z + q.tx * d; if (!j.mundo.propia(x, z) || j.mundo.heightAt(x, z) < V3.CFG.WL + 0.5 || j.manz.parcelas.some((l) => l.zona && Math.hypot(l.cx - x, l.cz - z) < 18) || j.servicios.en(x, z, 14)) continue; V3.Guia.marca(x, z, 'Por aquí', 40); return; }
    },
    _quitarHi() { V3.Guia.soltar(); if (V3.Guia.mk) V3.Guia.mk.h = 0; },
    cerrar(completo) {
      this.activo = false; clearTimeout(this._st); this._quitarHi(); const el = $('tuto'); if (el) el.remove(); this.set(completo ? 'hecho' : 'saltado'); if (completo) { pon(LP, '0'); if (V3.Audio) V3.Audio.sfx('fin'); }
      J().aviso(completo ? '¡Tutorial completado!' : 'Puedes seguir el tutorial desde el Menú');
    },
    /* lotes dibujados por categoría (zonificar = dibujar lotes) */
    lotesZ() { const j = J(), o = { 1: 0, 2: 0, 3: 0 }; if (j && j.manz) for (const p of j.manz.parcelas) if (p.manual && p.zona) o[p.zona]++; return o; },
    /* se llama cada 300 ms */
    paso() {
      const j = J(); if (!this.activo || !j || !j.mundo || j.cargando) return; const p = PASOS[this.i], el = $('tuto'); if (!el) return;
      /* no tapa nada: se esconde bajo un panel, una tarjeta o una ficha que ocupe su sitio */
      { const v = (e) => e && e.getClientRects().length && !e.classList.contains('oculto') && e.getBoundingClientRect(), a = el.getBoundingClientRect(), tapa = [V3.NX.panel && $(V3.NX.panel), $('premioC'), $('inspector'), $('ficha'), $('nxMenu')].some((e) => { const r = v(e); return r && r.width && r.left < a.right && r.right > a.left && r.top < a.bottom && r.bottom > a.top && getComputedStyle(e).display !== 'none'; }); el.classList.toggle('tapado', tapa || $('hud').classList.contains('oculto')); /* ya está elegida la herramienta y el menú abierto tapa la explicación: se recoge solo */ const men = V3.NX.panel === 'fly' || ($('fly') && !$('fly').classList.contains('oculto')); if (tapa && men && J().tool && PASOS[this.i] && PASOS[this.i].ruta && !V3.Guia._objetivo()) { const t = performance.now(); if (!this._tp) this._tp = t; else if (t - this._tp > 900) { this._tp = 0; V3.NX.recoge(); } } else this._tp = 0; }
      if (p.fin || this._hecho || this.ya) return;
      if (this._ok()) { this._hecho = true; el.classList.add('ok'); V3.Guia.soltar(); if (V3.Audio) V3.Audio.sfx('paso'); this._st = setTimeout(() => { if (this.activo) this.ir(this.i + 1); }, 1500); }
    },
    /* oferta al empezar la primera ciudad */
    _oferta() {
      if ($('tutoOferta')) return; const n = this.pendiente(), el = document.createElement('div'); el.id = 'tutoOferta'; el.setAttribute('role', 'dialog');
      el.innerHTML = `<h4>${n ? '¿Seguimos con el tutorial?' : '¿Primera vez aquí?'}</h4><p>${n ? `Te quedaste en «${PASOS[n].t}».` : `Te guío para levantar tu primer barrio: ${PASOS.length - 1} pasos cortos.`}</p><div><button class="si">${n ? 'Seguir' : 'Empezar'}</button><button class="no">Ahora no</button></div>`;
      document.body.appendChild(el); el.querySelector('.si').onclick = () => this.iniciar(); el.querySelector('.no').onclick = () => { this._cerrarOferta(); this.set('saltado'); J().aviso('Lo tienes en Menú → Tutorial'); };
    },
    _cerrarOferta() { const e = $('tutoOferta'); if (e) e.remove(); },
    alternar() { if (this.activo) this.cerrar(false); else this.iniciar(); },
  });
  setInterval(() => {
    const j = J(), hud = $('hud'); if (j && j.mundo && !j.cargando && hud && !hud.classList.contains('oculto') && !T._visto) { T._visto = true; if (!T.estado() && !T.activo) setTimeout(() => { if (!T.activo && J().mundo) T._oferta(); }, 2500); }
    T.paso();
  }, 300);
})();
