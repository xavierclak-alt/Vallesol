/* Vallesol v3 — controlador: escena, cámara, entrada, herramientas, bucle. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, { WL } = V3.CFG, $ = (id) => document.getElementById(id);

  let SZ = V3.CFG.SZ; V3.CFG.on.push(() => { SZ = V3.CFG.SZ; });
  /* diagnóstico de WebGL: dice en pantalla por qué no hay 3D (desactivado, sin GPU, contexto perdido) */
  V3.diagGL = () => { const o = { ok: false, soft: false, render: '', razon: '' }; try { const c = document.createElement('canvas'); const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'); if (!gl) { o.razon = 'El navegador no creó un contexto WebGL. Suele ser por una política de empresa, aceleración por hardware desactivada, o un controlador de vídeo bloqueado.'; return o; } o.ok = true; const ext = gl.getExtension('WEBGL_debug_renderer_info'); o.render = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''; o.soft = /swiftshader|llvmpipe|software|basic render/i.test(o.render); } catch (e) { o.razon = 'Error al probar WebGL: ' + (e && e.message); } return o; };
  V3.avisoGL = (titulo, causa, fatal) => { let el = document.getElementById('avisoGL'); if (!el) { el = document.createElement('div'); el.id = 'avisoGL'; document.body.appendChild(el); } el.className = fatal ? 'fatal' : ''; el.innerHTML = '<b>' + titulo + '</b><p>' + causa + '</p>' + (fatal ? '<p>Qué probar: en Chrome o Edge, Configuración &gt; Sistema &gt; «Usar aceleración por hardware» activada; abre <code>chrome://gpu</code> y comprueba que WebGL no diga «Disabled»; actualiza el controlador de vídeo; o prueba otro navegador. En un equipo de empresa, pide a TI que permita WebGL.</p>' : '<button id="avisoX">Entendido</button>'); const b = el.querySelector('#avisoX'); if (b) b.onclick = () => el.remove(); };
  class Juego {
    constructor() {
      const cv = $('lienzo');
      try { this.renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, stencil: true }); } catch (e) { V3.avisoGL('No se pudo iniciar el motor 3D', (e && e.message) || 'WebGL no disponible.', true); throw e; }
      cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.cargando = true; V3.avisoGL('Se perdió el contexto 3D', 'El navegador o el controlador de vídeo cerró WebGL (memoria de vídeo agotada, cambio de GPU o suspensión). Intento recuperarlo solo; si no vuelve, recarga la página (la partida se autoguarda).', false); });
      cv.addEventListener('webglcontextrestored', () => { const el = document.getElementById('avisoGL'); if (el) el.remove(); this.cargando = false; V3.Seguro.recupera(this, 'Se perdió el vídeo'); V3.avisoGL('Contexto 3D recuperado', 'Si ves algo raro, recarga la página.', false); });
      this.renderer.setPixelRatio(Math.min(2, devicePixelRatio)); this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = 1; /* sombras suavizadas (PCF); el paquete no exporta la constante y con undefined salían a cuadros */ this.renderer.outputColorSpace = T.SRGBColorSpace; this.renderer.toneMapping = 4; /* ACESFilmic: el bundle no exporta la constante */ this.renderer.toneMappingExposure = 1.05;
      this.scene = new T.Scene(); this.scene.background = new T.Color(V3.PAL.c_b4c6d4); this.scene.fog = new T.Fog(V3.PAL.c_b4c6d4, 2600, 14000);
      this.cam = new T.PerspectiveCamera(32, innerWidth / innerHeight, 3, 30000);
      this.hemi = new T.HemisphereLight(0xb2cae4, V3.PAL.c_4a4234, 0.8); this.scene.add(this.hemi);
      this.sun = new T.DirectionalLight(V3.PAL.c_ffe6c4, 2.1); this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.7;
      const sc = this.sun.shadow.camera; sc.left = -SZ * 0.6; sc.right = SZ * 0.6; sc.top = SZ * 0.6; sc.bottom = -SZ * 0.6; sc.near = 50; sc.far = 2600;
      this.scene.add(this.sun); this.scene.add(this.sun.target); this.cielo = new V3.Cielo(this.scene); V3.Calidad.aplicar(this);
      this.modoDios = false; this.parDist = 96; this._parRef = null; this._gridG = null; this.hora = 14; this.horaCongelada = false; this.tool = null; this.perfilesCustom = []; this.nivelVia = 0;
      this.estiloZona = 0; this.lotePts = [];

      this.viaPts = []; this.viaModo = 'recta'; this.shift = false; this.altVia = 6.5; this.puVia = 'viga'; this.planoVia = false; this.viaPlanoY = null; this.mov = null; this.snapPaso = 15;
      $('altVia').addEventListener('input', (e) => { this.altVia = Math.max(this.nivelVia > 0 ? 5 : 1, Math.min(40, +e.target.value || 6.5)); if (this.nivelVia > 0 && +e.target.value < 5) e.target.value = this.altVia; /* luz libre mínima bajo un elevado */ if (this.viaPts.length && this.hoverPt) this._previewMulti(this.hoverPt); });
      $('parDist').addEventListener('change', (e) => { this.parDist = +e.target.value | 0; if (this.tool) this._cursor(); });
      $('planoVia').addEventListener('change', (e) => { this.planoVia = e.target.checked; });
      { const sa = $('snapAng'); sa.value = String(this.snapPaso); sa.addEventListener('change', (e) => { this.snapPaso = +e.target.value | 0; this.aviso(this.snapPaso ? 'Snap de ángulo: ' + this.snapPaso + '° (tecla G para activar/desactivar)' : 'Snap de ángulo desactivado'); if (this.viaPts.length && this.hoverPt) this._previewMulti(this.hoverPt); if (V3.NX && V3.NX.pintaOp) V3.NX.pintaOp(); /* el panel de vía de la interfaz nueva muestra el imán: se repinta también con la tecla G */ });
        addEventListener('keydown', (e) => { if (e.key.toLowerCase() !== 'g' || e.repeat || e.ctrlKey || e.metaKey || !this.tool || this.tool.k !== 'via') return; this._snapUlt = this.snapPaso ? this.snapPaso : (this._snapUlt || 15); this.snapPaso = this.snapPaso ? 0 : this._snapUlt; sa.value = String(this.snapPaso); sa.dispatchEvent(new Event('change')); }); }
      this.icEsc = 0.6; this.icRot = null; this._icBarra(); addEventListener('keydown', (e) => { if (!this.tool || this.tool.k !== 'inter' || (e.key !== '[' && e.key !== ']')) return; this._icTam(e.key === ']' ? 1 : -1); return; const L = [0.4, 0.5, 0.6, 0.8, 1], i = Math.max(0, L.indexOf(this.icEsc)) + (e.key === ']' ? 1 : -1); this.icEsc = L[Math.max(0, Math.min(L.length - 1, i))]; this.aviso('Tamaño del intercambio: ' + Math.round(this.icEsc * 100) + '%'); this._interPrev(); });
      $('puVia').innerHTML = V3.PUENTES_ORDEN.map((k) => `<option value="${k}">${V3.PUENTES[k].icon} ${V3.PUENTES[k].nombre}</option>`).join('');
      $('puVia').addEventListener('change', (e) => { this.puVia = e.target.value; const pi = V3.PUENTES[this.puVia]; if (pi) this.aviso(pi.nombre + ': ' + pi.desc + ' (aplica a puentes sobre agua y a vías elevadas)'); if (this.viaPts.length && this.hoverPt) this._previewMulti(this.hoverPt); });
      document.querySelectorAll('#nivelVia button[data-c]').forEach((b) => b.addEventListener('click', () => this.setCarriles(+b.dataset.c)));
      document.querySelectorAll('#nivelVia button[data-n]').forEach((b) => b.addEventListener('click', () => this.setNivel(+b.dataset.n)));
      document.querySelectorAll('#nivelVia button[data-m]').forEach((b) => b.addEventListener('click', () => this.setModoVia(b.dataset.m)));
      addEventListener('keydown', (e) => { if (e.key === 'Shift') this.shift = true; if (!this.tool || this.tool.k !== 'via') return; if (e.key === 'Escape' || e.key === 'Enter') { if (e.key === 'Escape' && this.viaPts.length > 1) { this._escCancel = true; this._viaAtras(); return; } if (e.key === 'Escape' && (this.viaPts.length || this.dragVia)) this._escCancel = true; this._viaFin(); } });
      addEventListener('keyup', (e) => { if (e.key === 'Shift') this.shift = false; });
      addEventListener('keydown', (e) => { if (!this.tool || this.tool.k !== 'via') return; if (e.key === 'PageUp') { this.setNivel(this.nivelVia + 1); e.preventDefault(); } else if (e.key === 'PageDown') { this.setNivel(this.nivelVia - 1); e.preventDefault(); } });
      { const v = document.createElement('div'); v.id = 'vineta'; document.body.appendChild(v); } this._camInit(); this._input(); addEventListener('resize', () => this._resize()); this._resize();
      this._t0 = performance.now(); this.vel = 1; if ($('btnTraf')) $('btnTraf').onclick = () => this.transporte && this.transporte.corredores.panel(); if ($('calBtn')) $('calBtn').onclick = () => V3.Calidad.panel(this); { const bs = $('barraSup'); if (bs && !$('vecBtn')) { const b = document.createElement('button'); b.id = 'vecBtn'; b.title = 'Mapas vecinos y conexiones'; b.textContent = '🧭'; b.style.cssText = $('calBtn') ? $('calBtn').style.cssText : ''; b.onclick = () => this.vecinos && this.vecinos.panel(); bs.insertBefore(b, $('calBtn') || null); } } { const bs = $('barraSup'); if (bs && !$('hitBtn')) { const b = document.createElement('button'); b.id = 'hitBtn'; b.title = 'Hitos y desastres'; b.textContent = '🏆'; b.style.cssText = $('calBtn') ? $('calBtn').style.cssText : ''; b.onclick = () => V3.Hitos.panel(this); bs.insertBefore(b, $('calBtn') || null); } } document.querySelectorAll('#velBtns button').forEach((b) => { b.onclick = () => this.setVel(+b.dataset.v); }); $('hDineroW').onclick = () => this.panelEco(); if ($('vistaBtn')) $('vistaBtn').onclick = () => (V3.Vistas ? V3.Vistas.alternar(this) : this.vistaCobertura()); if ($('ayudaBtn')) $('ayudaBtn').onclick = () => this.ayuda(); if ($('lineasBtn')) $('lineasBtn').onclick = () => this.setLineas((this.lineasModo || 0) + 1); if ($('lineasSel')) $('lineasSel').onchange = () => this.setLineas(+$('lineasSel').value);
      $('barraInf').addEventListener('click', (e) => { if (e.target.closest('.btnDet')) { this._hudDet = !this._hudDet; this._hud(); } }); V3.Inicio.bindJuego(this); this.loop();
    }
    aviso(t) { const e = $('aviso'); e.textContent = t; e.classList.add('on'); clearTimeout(this._av); this._av = setTimeout(() => e.classList.remove('on'), 2600); }
    /* ---------- cámara orbital con desplazamiento ---------- */
    _camInit() { this.camTarget = new T.Vector3(SZ / 2, 0, SZ / 2); this.camDist = 620; this.camYaw = 0.6; this.camPitch = 0.92; }
    _updateCam() {
      const p = this.camPitch, d = this.camDist;
      this.cam.position.set(this.camTarget.x + Math.sin(this.camYaw) * Math.cos(p) * d, this.camTarget.y + Math.sin(p) * d, this.camTarget.z + Math.cos(this.camYaw) * Math.cos(p) * d);
      this.cam.lookAt(this.camTarget);
    }
    _resize() { const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.renderer.setSize(w, h); }
    _pan(dx, dy) { const cv = this.renderer.domElement, wpp = 2 * this.camDist * Math.tan(this.cam.fov * Math.PI / 360) / (cv.clientHeight || innerHeight), sy = Math.sin(this.camYaw), cy = Math.cos(this.camYaw), fv = 1 / Math.max(0.4, Math.sin(this.camPitch)); /* el mapa sigue al dedo / puntero */
      this.camTarget.x += (-dx * cy - dy * sy * fv) * wpp; this.camTarget.z += (dx * sy - dy * cy * fv) * wpp; this._clampTarget(); }
    _zoomEn(f, p) { const d0 = this.camDist, d1 = V3.clamp(d0 * f, V3.Foto.on ? 14 : 70, this._maxDist()), h = this._pick(p) || (this.regVista && this.regVista.hay ? this.regVista.punto(p) : null); if (h && d1 < d0) { const k = (1 - d1 / d0) * 0.8; this.camTarget.x += (h.x - this.camTarget.x) * k; this.camTarget.z += (h.z - this.camTarget.z) * k; this._clampTarget(); } this.camDist = d1; }
    /* equivalentes táctiles del clic derecho / Esc / Enter */
    _atrasToque() { const t = this.tool; if (!t) return; if (t.k === 'via' && (this.viaPts.length || this.dragVia)) this._viaAtras(); else if (t.k === 'parque') this.servicios.parqueAtras(); else if (t.k === 'lote' && this.lotePts.length) { this.lotePts.pop(); this._cursor(); } else if (t.k === 'bus' && this.transporte && this.transporte.cur) this.transporte.atras(); else this.deshacer(); }
    _finToque() { const t = this.tool; if (!t) return; if (t.k === 'inter') { if (this._icPend) { const h = this._icPend; this._icPend = null; this._interHacer(h); } else this.aviso('Toca el mapa para elegir dónde va el intercambio'); } else if (t.k === 'parque') this.servicios.parqueFin(); else if (t.k === 'via') this._viaFin(); else if (t.k === 'bus' && this.transporte) this.transporte.terminar(); else if (t.k === 'lote' && t.m === 'poly' && this.lotePts.length >= 3) this._loteCerrar(); else if (t.k === 'lote') { this.lotePts = []; this._cursor(); } }
    _botonesToque() {
      if (this._btnT || !(('ontouchstart' in window) || navigator.maxTouchPoints > 0)) return; const d = document.createElement('div'); d.id = 'toque'; this._btnT = d;
      d.innerHTML = '<button data-a="atras" title="Quitar último punto / deshacer">↩</button><button data-a="fin" title="Terminar el trazo">✓</button><button data-a="salir" title="Soltar herramienta">✕</button><button data-a="up" title="Inclinar la cámara hacia arriba">⤒</button><button data-a="down" title="Inclinar la cámara hacia abajo">⤓</button><button data-a="rotl" title="Girar">⟲</button><button data-a="rotr" title="Girar">⟳</button><button data-a="fs" title="Pantalla completa">⛶</button>';
      document.body.appendChild(d); setInterval(() => { const h = document.getElementById('hud'); d.style.display = h && !h.classList.contains('oculto') ? '' : 'none'; }, 400);
      d.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !this.mundo) return; const a = b.dataset.a;
        if (a === 'atras') this._atrasToque(); else if (a === 'fin') this._finToque(); else if (a === 'salir') { this.setTool(null); V3.UI.cerrar(); }
        else if (a === 'up') this.camPitch = V3.clamp(this.camPitch + 0.15, 0.25, 1.45); else if (a === 'down') this.camPitch = V3.clamp(this.camPitch - 0.15, 0.25, 1.45);
        else if (a === 'rotl') this.camYaw += Math.PI / 8; else if (a === 'rotr') this.camYaw -= Math.PI / 8;
        else if (a === 'fs') { const el = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().then(() => { try { screen.orientation.lock('landscape'); } catch (_) {} }).catch(() => {}); } });
    }
    _input() {
      this._botonesToque();
      const cv = this.renderer.domElement; this.mouse = new T.Vector2(); this.ray = new T.Raycaster();
      let drag = null, moved = 0, last = null;
      const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      cv.addEventListener('contextmenu', (e) => e.preventDefault());
      /* ---- táctil: 1 dedo = herramienta (o desplazar si no hay), 2 dedos = pellizco zoom + giro + desplazar ---- */
      const toques = new Map(); let gest = null;
      const par = () => { const [a, b] = [...toques.values()]; return { cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1, ang: Math.atan2(b.y - a.y, b.x - a.x) }; };
      cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); const p = pos(e); last = p; moved = 0;
        if (e.pointerType === 'touch') { toques.set(e.pointerId, p); this._tactil = true;
          if (toques.size === 2) { if (drag && drag.mode === 'tool') { if (this.tool) this.tool._a = null; this._pincelFin(); } drag = { mode: 'gesto' }; gest = par(); return; }
          if (toques.size > 2) return; }
        if (e.pointerType === 'touch' && this.tool) { this.hoverPt = this._pick(p); this._toolHover(); }
        if (e.button === 2 || e.button === 1 || (e.button === 0 && !this.tool)) { drag = { mode: e.shiftKey || e.button === 1 || (e.pointerType === 'touch' && e.button === 0) ? 'pan' : 'orbit' }; }
        else if (e.button === 0 && this.tool) { drag = { mode: 'tool' }; this._toolDown(p); } });
      cv.addEventListener('pointermove', (e) => { const p = pos(e);
        if (e.pointerType === 'touch') { if (!toques.has(e.pointerId)) return; toques.set(e.pointerId, p);
          if (toques.size >= 2) { if (toques.size === 2 && gest) { const g = par(); this._zoomEn(gest.d / g.d, { x: g.cx, y: g.cy }); let da = g.ang - gest.ang; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; this.camYaw -= da; this._pan(g.cx - gest.cx, g.cy - gest.cy); gest = g; } return; } }
        this.hoverPt = this._pick(p); if (this.tool) this._toolHover(); if (!drag) return; const dx = p.x - last.x, dy = p.y - last.y; moved += Math.abs(dx) + Math.abs(dy);
        if (drag.mode === 'orbit') { this.camYaw -= dx * 0.005; this.camPitch = V3.clamp(this.camPitch - dy * 0.005, V3.Foto.on ? 0.02 : 0.25, 1.45); }
        else if (drag.mode === 'pan') this._pan(dx, dy);
        else if (drag.mode === 'tool') this._toolDrag(p);
        last = p; });
      cv.addEventListener('pointerleave', () => { if (this.cur) this.cur.visible = false; });
      cv.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') { const estaba = toques.size; toques.delete(e.pointerId); if (estaba >= 2) { gest = null; if (toques.size === 1) { drag = { mode: 'pan' }; last = [...toques.values()][0]; moved = 99; } else drag = null; return; } } if (e.button === 2 && moved < 6 && this.tool && this.tool.k === 'via' && (this.viaPts.length || this.dragVia)) this._viaAtras(); if (e.button === 2 && moved < 6 && this.tool && this.tool.k === 'bus' && this.transporte && this.transporte.cur) this.transporte.atras(); if (e.button === 2 && moved < 6 && this.tool && this.tool.k === 'parque') this.servicios.parqueAtras(); if (e.button === 2 && moved < 6 && this.tool && this.tool.k === 'lote' && this.lotePts.length) { this.lotePts.pop(); this._cursor(); } if (drag && drag.mode === 'tool') this._toolUp(pos(e), moved < 6); else if (drag && moved < (e.pointerType === 'touch' ? 12 : 6) && !this.tool && e.button === 0) this._selecciona(pos(e)); this._pincelFin(); drag = null; });
      cv.addEventListener('pointercancel', (e) => { if (e && e.pointerId !== undefined) toques.delete(e.pointerId); gest = null; this._pincelFin(); drag = null; });
      cv.addEventListener('wheel', (e) => { e.preventDefault(); this._zoomEn(1 + Math.sign(e.deltaY) * 0.12, pos(e)); }, { passive: false });
      this.keys = {};
      /* ratón de 4+ botones: atrás (3) = Esc / cancelar, adelante (4) = deshacer. Se bloquea la navegación del navegador */
      { const lado = (e) => { if (e.button !== 3 && e.button !== 4) return false; e.preventDefault(); e.stopPropagation(); return true; };
        addEventListener('mousedown', lado, true); addEventListener('pointerdown', lado, true); addEventListener('auxclick', lado, true); addEventListener('click', lado, true);
        const accion = (e) => { if (!lado(e)) return; const tg = e.target; if (tg && /INPUT|TEXTAREA|SELECT/.test(tg.tagName || '')) return;
          const ev = e.button === 3 ? new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }) : new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true }); window.dispatchEvent(ev); };
        addEventListener('mouseup', accion, true); addEventListener('pointerup', (e) => { lado(e); }, true);
        /* en Android (y en Chrome con el botón de atrás) el botón lateral llega como «retroceder en el historial» o como la tecla Atrás: se trata como Esc */
        window.vallesolEsc = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        window.vallesolDeshacer = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true }));
        try { history.pushState({ v3: 1 }, ''); addEventListener('popstate', () => { history.pushState({ v3: 1 }, ''); window.vallesolEsc(); }); } catch (_) {}
        addEventListener('keydown', (e) => { if (e.key === 'BrowserBack') { e.preventDefault(); window.vallesolEsc(); } else if (e.key === 'BrowserForward') { e.preventDefault(); window.vallesolDeshacer(); } }, true); }
      const mov = { w: 1, s: 1, a: 1, d: 1, q: 1, e: 1, arrowup: 1, arrowdown: 1, arrowleft: 1, arrowright: 1 };
      addEventListener('blur', () => { this.keys = {}; this.shift = false; });
      addEventListener('keyup', (e) => { delete this.keys[e.key.toLowerCase()]; });
      addEventListener('keydown', (e) => {
        const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return;
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (this.mundo && !this.cargando) this.deshacer(); return; }
        if (e.key === '?' || (e.key === 'F1')) { e.preventDefault(); this.ayuda(); return; }
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const k = e.key.toLowerCase();
        if (mov[k]) { this.keys[k] = true; if (k.startsWith('arrow')) e.preventDefault(); }
        if (k === 'escape') { if (this.tool && this.tool.k === 'bus' && this.transporte && this.transporte.cur && this.transporte.cur.paradas.length) this.transporte.atras(); else if (this._escCancel) this._escCancel = false; else { this.setTool(null); V3.UI.cerrar(); } }
        if (k === 'enter' && this.tool && this.tool.k === 'bus' && this.transporte) this.transporte.terminar();
        if (k === 'n' && !e.repeat && !e.ctrlKey && !e.metaKey && this.nombres && !this.cargando && !/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) { this.nombres.alternar(); }
        if ((k === 'x' || k === 't') && !e.repeat && this.transporte && !this.cargando) this.transporte.setVista(k === 'x' ? 'subte' : 'transporte'); if (k === 'v' && !e.repeat && this.mundo && !this.cargando) this.vistaCobertura(); if (k === 'n' && !e.repeat && !e.ctrlKey && !e.metaKey && this.mundo && !this.cargando && V3.IATrafico) V3.IATrafico.alterna(this); if (k === 'l' && !e.repeat && this.mundo && !this.cargando) this.setLineas((this.lineasModo || 0) + 1);
        if (!e.repeat && this.mundo && !this.cargando) { if (k === ' ') { this.setVel(this.vel === 0 ? (this._velPrev || 1) : 0); e.preventDefault(); } else if (k === '1') this.setVel(1); else if (k === '2') this.setVel(2); else if (k === '3') this.setVel(4); }
      });
    }
    vistaCobertura() { const k = this.servicios.vistaSiguiente(), N = { tr: 'Tráfico (verde = fluido, rojo = atasco)', cont: 'Contaminación (marrón = más contaminado)', ruido: 'Ruido (violeta = más ruidoso)', pol: 'Policía', bom: 'Bomberos', edu: 'Educación', sal: 'Salud', par: 'Parques', cul: 'Cultura', gob: 'Gobierno', fun: 'Servicio funerario', rec: 'Recursos del terreno (amarillo = tierra fértil, verde = bosque, rojizo = mineral, morado = petróleo)', en: 'Red de energía (verde = abastecida, rojo = falta)', ag: 'Red de agua (verde = abastecida, rojo = falta)', al: 'Red de alcantarillado (verde = tratada, rojo = falta)', val: 'Valor del suelo (verde = alto, rojo = bajo)', cri: 'Crimen (verde = bajo, rojo = alto)', soc: 'Movilidad social de los barrios (verde = alta: escuelas, salud y empleo)' }; const b = $('vistaBtn'); if (b) b.classList.toggle('on', !!k); this.aviso(k ? ((N[k].startsWith('Red') || N[k].startsWith('Valor') || N[k].startsWith('Movilidad') || N[k].startsWith('Tráfico') || N[k].startsWith('Contam') || N[k].startsWith('Ruido') || N[k].startsWith('Crimen') || N[k].startsWith('Recursos')) ? N[k] : 'Cobertura de ' + N[k].toLowerCase()) + ' (V para cambiar)' : 'Vista de cobertura apagada'); }
    /* ---------- obras que se pueden deshacer ----------
       _foto() antes de tocar nada; _obraLista(nombre, foto) al acabar: guarda la red de calles, el relieve que cambió, los lotes quitados y los edificios derribados */
    _foto(coste) { this._derr = []; this.manz.retirados = []; return { c: this.calles.toSave(), H: this.mundo.H.slice(), k: coste || 0, d: this._derr }; }
    _obraLista(nombre, f) {
      const H = this.mundo.H, h = []; for (let i = 0; i < H.length; i++) if (H[i] !== f.H[i]) h.push(i, f.H[i], H[i]); f.H = null; f.h = h; f.p = this.manz.retirados; this._derr = null; f.n0 = nombre;
      this._undoPush(nombre, () => { this._volver(f); this.sim.gasto(-f.k); /* devuelve lo que costó, sin tocar lo ganado después */ });
    }
    /* igual que _obraLista para una obra que coloca un servicio o un parque: al deshacer, primero se quita y luego vuelven terreno, lotes y edificios */
    _obraServicio(nombre, f, it) { this._obraLista(nombre, f); const u = this.undo[this.undo.length - 1], v = u.fn, S = this.servicios; u.fn = () => { if (!S.items.includes(it)) return; S.demoler(it); v(); }; }
    /* apunta un edificio antes de derribarlo para poder levantarlo de nuevo */
    _apuntar(l) { if (this._derr && l.parcelas) this._derr.push({ f: this._ficha(l), z: l.parcelas.map((p) => ({ p, zona: l.zona, dens: l.dens, estilo: l.estilo | 0, reg: l.reg | 0 })) }); }
    _volver(f) {
      if (f.n0 === 'apariencia') for (const d of f.d) { const l = d.z[0].p.lote; if (l) this.edificios.demoler(l); d.z[0].p.pers = d.f.q || null; }
      else { this.mundo.volver(f.h); this.calles.fromSave(f.c); this.manz.recalc(); }
      for (const d of f.d) for (const q of d.z) if (q.p.estado === 'vacio') { q.p.zona = q.zona; q.p.dens = q.dens; q.p.estilo = q.estilo; q.p.reg = q.reg; }
      this.manz.reponer(f.p.concat(...f.d.map((d) => d.z.map((q) => q.p)))); for (const d of f.d) for (const q of d.z) if (q.p.estado === 'vacio') this.manz._unificar(q.p, (q.zona << 2) | q.dens, (q.reg << 2) | q.estilo);
      if (f.d.length) this._restaurarEdificios(f.d.map((d) => d.f)); if (f.h.length) this.arboles.refreshHeights(); this.edificios.dirtyOverlay = true;
    }
    /* trazo continuo con el pincel de terreno o de demoler: todo el arrastre se deshace de una vez */
    _pincelIni() { const k = this.tool && this.tool.k; if (k === 'terreno' || k === 'demoler') { this._pin = this._foto(0); this._pin.din = this.sim.gastado || 0; this._pin.n = k === 'terreno' ? 'terreno' : 'demolición'; this._pin.v = this.calles.version; this._pin.hv = this.mundo.turno; } }
    _pincelFin() { const f = this._pin; if (!f) return; this._pin = null; if (this._terrenoSucio) { this._terrenoSucio = false; this.alCambiarTerreno(); } if (f.n === 'terreno' ? this.mundo.turno === f.hv : !f.d.length && !f.seg) { this._derr = null; return; } f.k = f.gasto || 0; this._obraLista(f.n, f); }
    _undoPush(n, fn) { (this.undo || (this.undo = [])).push({ n, fn }); if (this.undo.length > 25) this.undo.shift(); }
    deshacer() { const u = this.undo && this.undo.pop(); if (!u) { this.aviso('Nada que deshacer'); return; } try { u.fn(); this.aviso('Deshecho: ' + u.n); } catch (e) { console.error('[Vallesol] deshacer', e); this.aviso('No se pudo deshacer'); } if (this.servicios) this.servicios.calcular(this.sim.pop, this.sim.empleos); }
    ayuda() {
      let el = $('ayuda'); if (el) { el.remove(); return; } el = document.createElement('div'); el.id = 'ayuda';
const tec = (L) => '<dl>' + L.map(([k, t]) => `<dt>${k.split(' ').map((q) => `<kbd>${q}</kbd>`).join('')}</dt><dd>${t}</dd>`).join('') + '</dl>', sec = (t, h, o) => `<details${o ? ' open' : ''}><summary>${t}</summary>${h}</details>`, dedo = V3.dedo();
      el.innerHTML = '<button class="x">×</button><h3>Ayuda</h3>'
        + sec('Mover la cámara', dedo ? '<p>Toca un edificio, una calle o un servicio para seleccionarlo. Un dedo mueve el mapa. Con dos dedos acercas, alejas y giras.</p>' : tec([['Clic', 'Seleccionar lo que toques'], ['W A S D', 'Mover'], ['Q E', 'Girar'], ['Rueda', 'Acercar y alejar'], ['Arrastrar', 'Agarrar el mapa'], ['Clic\u00a0der.', 'Girar e inclinar'], ['Mayús', 'Ir más rápido']]), 1)
        + sec('Construir', '<p>Elige una categoría en la barra de abajo, luego lo que quieras construir y toca el mapa. «Cambiar» abre sus opciones.</p>' + (dedo ? '<p>Cuando traces una calle, el botón verde la construye y la equis la cancela.</p>' : tec([['Clic', 'Construir o poner un punto'], ['Clic\u00a0der.', 'Quitar el último punto'], ['Esc', 'Soltar la herramienta'], ['Ctrl+Z', 'Deshacer'], ['Mayús', 'Trazar cada 15 grados'], ['B', 'Cómo se marcan los lotes']])), 1)
        + (dedo ? '' : sec('Tiempo y vistas', tec([['Espacio', 'Pausa'], ['1 2 3', 'Velocidad'], ['V', 'Mapas de datos'], ['T', 'Rutas de transporte'], ['X', 'Bajo tierra'], ['L', 'Líneas del terreno'], ['M', 'Silenciar']])))
        + sec('Lotes y edificios', '<p>En Zonas eliges el uso y marcas lotes junto a la calle. Los edificios salen solos cuando hay demanda, que ves en las barras de la esquina.</p><p>Con «Diseñar un lote» le das las medidas y armas el edificio tú.</p><p>Necesitan luz, agua y alcantarillado, que viajan por las calles. Los servicios llegan por distancia de calle y tienen un cupo.</p>')
        + sec('Dinero', '<p>Toca el dinero, arriba, para cambiar impuestos, tarifas y presupuestos, o pedir un préstamo.</p>')
        + sec('Transporte', '<p>Autobús: paradas en la acera. Tranvía: calles con su carril. Metro: entradas en la acera y túnel. Tren: estaciones junto a la vía.</p>')
        + sec('Mini guías de cada herramienta', V3.Minis.ayuda());
      document.body.appendChild(el); V3.Minis.enlaza(el); el.querySelector('.x').onclick = () => el.remove();
    }
    /* iconos de alerta flotando sobre los edificios con problemas (solo los cercanos a la cámara) */
    _alertas(dt) {
      this._alT = (this._alT || 0) + dt; if (this._alT < 1) return; this._alT = 0;
      if (!this._alM) { this._alM = new T.Group(); this.scene.add(this._alM); this._alTex = {}; this._alSp = []; }
      const tex = (ic) => this._alTex[ic] || (this._alTex[ic] = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = 'rgba(20,30,40,.85)'; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.font = '36px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ic, 32, 35); const t = new T.CanvasTexture(c); return t; })());
      const lista = [], c = this.camTarget; if (this.camDist < 1100) for (const l of this.edificios.lotes.values()) { if (!l.info || (l.estado !== 'listo' && l.estado !== 'abandonado')) continue; const d = Math.hypot(l.cx - c.x, l.cz - c.z); if (d > 650) continue; let ic = null; if (l.fuego) ic = '🔥'; else if (l.estado === 'abandonado') ic = '🚫'; else if (l.srv && l.srv.luz < 0.5) ic = '⚡'; else if (l.srv && l.srv.agua < 0.5) ic = '💧'; if (ic) lista.push([d, l, ic]); }
      lista.sort((a, b) => a[0] - b[0]); const n = Math.min(60, lista.length);
      while (this._alSp.length < n) { const s = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false })); s.renderOrder = 40; this._alM.add(s); this._alSp.push(s); }
      this._alSp.forEach((s, i) => { if (i >= n) { s.visible = false; return; } const [, l, ic] = lista[i]; s.visible = true; s.material.map = tex(ic); s.material.needsUpdate = true; const h = (l.info.h || 8) + 7; s.position.set(l.cx, (l.y0 != null ? l.y0 : this.mundo.heightAt(l.cx, l.cz)) + h, l.cz); const k = Math.max(7, this.camDist * 0.025); s.scale.set(k, k, 1); });
    }
    /* líneas del terreno: 0 = ocultas, 1 = curvas de nivel, 2 = cuadrícula de 32 m, 3 = ambas */
    setLineas(n) {
      this.lineasModo = ((n % 4) + 4) % 4; const N = ['Líneas del terreno ocultas', 'Curvas de nivel (cada 4 m, más gruesas cada 20 m)', 'Cuadrícula de 32 m', 'Curvas de nivel y cuadrícula'][this.lineasModo];
      const b = $('lineasBtn'); if (b) b.classList.toggle('on', this.lineasModo > 0); const s = $('lineasSel'); if (s) s.value = String(this.lineasModo); this.aviso(N + ' (L para cambiar)'); this._lineasVer = -1; this._lineas();
    }
    _lineas() {
      if (this._lnM) { this.scene.remove(this._lnM); this._lnM.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); this._lnM = null; }
      if (!this.lineasModo || !this.mundo) return; const mu = this.mundo, CS = V3.CFG.CS, n = V3.CFG.CELLS, g = new T.Group(), WL = V3.CFG.WL, L = 0.5;
      const mk = (pos, col, op) => { const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); const l = new T.LineSegments(ge, new T.LineBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false })); l.frustumCulled = false; l.renderOrder = 3; g.add(l); };
      if (this.lineasModo & 1) { const fine = [], gruesa = [], H = (i, j) => mu.heightAt(i * CS, j * CS), step = 4;
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const h = [H(i, j), H(i + 1, j), H(i + 1, j + 1), H(i, j + 1)], lo = Math.min(...h), hi = Math.max(...h); if (hi < WL) continue; const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
          for (let lv = Math.ceil(lo / step) * step; lv <= hi; lv += step) { if (lv <= WL + 0.2) continue; const pts = []; for (let e = 0; e < 4; e++) { const a = h[e], b = h[(e + 1) % 4]; if ((a - lv) * (b - lv) < 0) { const t = (lv - a) / (b - a), p = c[e], q = c[(e + 1) % 4]; pts.push([(p[0] + (q[0] - p[0]) * t) * CS, (p[1] + (q[1] - p[1]) * t) * CS]); } }
            const dst = Math.abs(lv % 20) < 1e-6 ? gruesa : fine; for (let k = 0; k + 1 < pts.length; k += 2) dst.push(pts[k][0], lv + L, pts[k][1], pts[k + 1][0], lv + L, pts[k + 1][1]); } }
        if (fine.length) mk(fine, V3.PAL.c_ffd37a, 0.55); if (gruesa.length) mk(gruesa, V3.PAL.c_ffb03a, 0.95); }
      if (this.lineasModo & 2) { const pos = [], S = V3.CFG.SZ, st = 32, sub = 8; for (let a = 0; a <= S; a += st) for (let b = 0; b < S; b += sub) { const b1 = Math.min(S, b + sub); pos.push(a, mu.heightAt(a, b) + L, b, a, mu.heightAt(a, b1) + L, b1, b, mu.heightAt(b, a) + L, a, b1, mu.heightAt(b1, a) + L, a); } mk(pos, V3.PAL.c_ffffff, 0.3); }
      this._lnM = g; this.scene.add(g); this._lineasVer = mu.ver;
    }
    irA(x, z) { this.camTarget.set(x, this.mundo.heightAt(V3.clamp(x, 0, SZ), V3.clamp(z, 0, SZ)), z); this._clampTarget(); this.camDist = Math.min(this.camDist, 320); }
    setVel(v) { if (v === 0 && this.vel) this._velPrev = this.vel; this.vel = v; document.querySelectorAll('#velBtns button').forEach((b) => b.classList.toggle('on', +b.dataset.v === v)); this.aviso(v === 0 ? 'Pausa' : 'Velocidad x' + v); }
    panelEco(ver) { if (this.servicios && !this.servicios.presupuesto) this.servicios.presupuesto = { se: 1, ed: 1, sa: 1, pa: 1, cu: 1, go: 1, ba: 1, cl: 1, tr: 1 };
      const P = $('panelEco'); if (ver === undefined) ver = P.classList.contains('oculto'); P.classList.toggle('oculto', !ver); if (!ver) return; if (this.transporte && !$('panelTraf').classList.contains('oculto')) this.transporte.corredores.panel(false);
      const f = V3.fmtNum, S = this.servicios, sim = this.sim, NZ = { 1: ['🏠', 'Residencial'], 2: ['🏬', 'Comercial'], 3: ['🏭', 'Industrial'] }, NL = ['Baja Ⓥ', 'Media ⓋⓋ', 'Alta ⓋⓋⓋ'];
      if (!P.querySelector('#peTabla')) { /* los deslizadores se crean una sola vez para que se puedan arrastrar */
        P.innerHTML = `<h3>Economía <button id="peX">✕</button></h3><div class="peImp"><b>Impuestos por zona y nivel</b>` + [1, 2, 3].map((z) => `<div class="peFila"><span>${NZ[z][0]} ${NZ[z][1]}</span>` + [0, 1, 2].map((i) => `<label title="${NL[i]}"><small>${NL[i]}</small><input type="range" min="0" max="20" step="1" value="${sim.impuestos[z][i]}" data-z="${z}" data-i="${i}"><output>${sim.impuestos[z][i]}%</output></label>`).join('') + `</div>`).join('') + `<p class="peAyuda">Impuestos altos frenan la demanda de ese nivel; bajos la animan pero recaudan menos.</p></div><div class="peImp"><b>Presupuesto por servicio</b>` + [['se', '👮 Seguridad'], ['ed', '🎓 Educación'], ['sa', '🏥 Salud'], ['pa', '🌳 Parques'], ['cu', '🎭 Cultura'], ['go', '🏛️ Gobierno'], ['ba', '🗑️ Basura'], ['cl', '🛣️ Calles'], ['tr', '🚌 Autobuses']].map((q) => `<div class="peFila"><span>${q[1]}</span><label><input type="range" min="50" max="150" step="5" value="${Math.round((this.servicios.presupuesto[q[0]] == null ? 1 : this.servicios.presupuesto[q[0]]) * 100)}" data-p="${q[0]}"><output>${Math.round((this.servicios.presupuesto[q[0]] == null ? 1 : this.servicios.presupuesto[q[0]]) * 100)}%</output></label></div>`).join('') + `<p class="peAyuda">Más presupuesto = más capacidad y mantenimiento; menos = servicio saturado antes. La luz y el agua también bajan su eficiencia.</p></div><div class="peImp"><b>Tarifas (% del precio base)</b>` + [['en', '⚡ Energía'], ['ag', '💧 Agua'], ['ba', '🗑️ Basura'], ['pk', '🅿️ Parqueo']].map((q) => `<div class="peFila"><span>${q[1]}</span><label><input type="range" min="50" max="200" step="10" value="${(this.servicios.tarifas || {})[q[0]] || 100}" data-t="${q[0]}"><output>${(this.servicios.tarifas || {})[q[0]] || 100}%</output></label></div>`).join('') + `<p class="peAyuda">Tarifas altas dan más ingresos pero bajan la felicidad.</p></div><div class="peImp"><b>Felicidad <span id="peFelV"></span></b><div id="peFel"></div></div><div class="peImp"><b>Distritos y políticas</b><div id="peDist"></div></div><div class="peImp"><b>Préstamos</b><div id="peDeuda"></div></div><div class="peImp"><b>Historial</b><canvas id="peHist" width="300" height="100"></canvas></div><div class="peImp"><b>Problemas</b><div id="peProb"></div></div><div id="peTabla"></div>`;
        P.querySelectorAll('input[data-p]').forEach((r) => { r.oninput = () => { this.servicios.presupuesto[r.dataset.p] = +r.value / 100; r.nextElementSibling.textContent = r.value + '%'; this.servicios.calcular(sim.pop, sim.empleos); this.panelEco(true); }; });
        P.querySelectorAll('input[data-t]').forEach((r) => { r.oninput = () => { this.servicios.tarifas[r.dataset.t] = +r.value; r.nextElementSibling.textContent = r.value + '%'; this.servicios.calcular(sim.pop, sim.empleos); this.panelEco(true); }; });
        P.querySelectorAll('input[data-z]').forEach((r) => { r.oninput = () => { sim.impuestos[+r.dataset.z][+r.dataset.i] = +r.value; r.nextElementSibling.textContent = r.value + '%'; sim._demanda(); this.panelEco(true); }; });
        $('peX').onclick = () => this.panelEco(false);
      }
      const res = S.res, cat = {}; for (const it of S.items) { const k = it.def.cat; (cat[k] = cat[k] || { n: 0, m: 0 }); cat[k].n++; cat[k].m += S.mantDe(it); }
      const NM = { en: 'Energía', ag: 'Agua', al: 'Alcantarillado', ba: 'Basura', se: 'Seguridad', ed: 'Educación', sa: 'Salud', pa: 'Parques', un: 'Únicos', co: 'Negocios', cu: 'Cultura', go: 'Gobierno', tp: 'Puertos', fu: 'Cementerios', in: 'Industria especializada', cl: 'Talleres de calles', cm: 'Correo e internet', em: 'Emergencias' };
      sim.ingreso(); const bal = res.ingreso - res.mant, dias = bal < 0 ? Math.floor(sim.dinero / -bal) : null;
      { const am = this.ambiente, ids = [...new Set(am.dist.values())].sort(), dd = $('peDist'); dd.innerHTML = ids.map((id) => { const n = Object.keys(am.politicas(id)).filter((k) => am.politicas(id)[k]).length; return `<div class="prob"><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${V3.Distr.color(id)}"></i> ${V3.Distr.nombre(this, id).replace(/[<>&]/g, '')}</span><span>${n === 1 ? '1 política' : n + ' políticas'}</span></div>`; }).join('') + '<div class="prob"><span>Políticas, nombres y servicios propios</span><button>Abrir</button></div>'; dd.querySelector('button').onclick = () => { this.panelEco(false); V3.Gob.abrir(this, 'distritos'); }; }
      { const fe = S.felicidad == null ? 50 : S.felicidad; $('peFelV').textContent = (fe >= 65 ? '😀 ' : fe >= 40 ? '😐 ' : '😠 ') + fe + '%'; $('peFel').innerHTML = (S.felCausas || []).map((q) => `<div class="prob"><span>${q[0]}</span><span class="${q[1] < 0 ? 'neg' : 'pos'}">${q[1] > 0 ? '+' : ''}${q[1]}</span></div>`).join('') || '<p class="peAyuda">Sin causas notables.</p>'; if (S.movilidad != null) $('peFel').innerHTML += `<div class="prob"><span>Movilidad social</span><span>${Math.round(S.movilidad * 100)}%</span></div><p class="peAyuda">Sube con escuelas, salud y empleo. Cuando es alta, la gente pide vivienda de densidad media y alta, y los barrios mejoran antes.</p>`;
        const dd = $('peDeuda'); dd.innerHTML = sim.deudas.map((q, i) => `<div class="prob"><span>Debes Ⓥ ${f(Math.round(q.r))} (cuota Ⓥ ${f(Math.round(q.p / 120 + q.r * 0.0015))}/día)</span><button data-pg="${i}">Pagar</button></div>`).join('') + `<div class="prob"><span>Pedir prestado</span><span>` + [50000, 150000, 400000].map((n) => `<button data-pd="${n}">${f(n / 1000)}k</button>`).join(' ') + `</span></div>`;
        dd.querySelectorAll('button[data-pd]').forEach((b) => { b.onclick = () => { sim.pedir(+b.dataset.pd); this.servicios.calcular(sim.pop, sim.empleos); this.panelEco(true); }; }); dd.querySelectorAll('button[data-pg]').forEach((b) => { b.onclick = () => { sim.pagar(+b.dataset.pg); this.servicios.calcular(sim.pop, sim.empleos); this.panelEco(true); }; });
        const cv = $('peHist'), cx = cv.getContext('2d'), H = sim.hist; cx.clearRect(0, 0, 300, 100); cx.fillStyle = '#0b1a22'; cx.fillRect(0, 0, 300, 100); if (H.length > 1) { const lin = (k, col) => { let lo = Infinity, hi = -Infinity; for (const q of H) { lo = Math.min(lo, q[k]); hi = Math.max(hi, q[k]); } if (hi - lo < 1) hi = lo + 1; cx.strokeStyle = col; cx.beginPath(); H.forEach((q, i) => { const x = 4 + i / (H.length - 1) * 292, y = 94 - (q[k] - lo) / (hi - lo) * 86; i ? cx.lineTo(x, y) : cx.moveTo(x, y); }); cx.stroke(); }; lin(0, '#f2c14e'); lin(1, '#4ad06a'); lin(3, '#e04a9a'); cx.fillStyle = '#cfe3e8'; cx.font = '10px sans-serif'; cx.fillText('Ⓥ dinero', 6, 10); cx.fillStyle = '#4ad06a'; cx.fillText('población', 60, 10); cx.fillStyle = '#e04a9a'; cx.fillText('felicidad', 124, 10); } }
      { const pr = S.problemas || [], d = $('peProb'); d.innerHTML = pr.length ? pr.map((q, i) => `<div class="prob g${q.g}"><span>${q.ic} ${q.t}</span>${q.x != null ? `<button data-i="${i}">${q.traf ? 'aliviar' : 'ir'}</button>` : ''}</div>`).join('') : '<p class="peAyuda">Sin problemas por ahora.</p>'; d.querySelectorAll('button').forEach((b) => { b.onclick = () => { const q = pr[+b.dataset.i]; this.irA(q.x, q.z); if (q.traf) this.transporte.corredores.panel(true); }; }); }
      $('peTabla').innerHTML = `<table>` + (res.negocios && res.negocios.n ? `<tr><td>🛍️ ${res.negocios.n} negocios${res.negocios.cerrados ? ' (' + res.negocios.cerrados + ' cerrados)' : ''}: impuestos</td><td>+Ⓥ ${f(Math.round(res.negocios.ing))}</td></tr>` : '') + (res.merc ? `<tr><td>📦 Mercancías: producción ${f(Math.round(res.merc.prod))} / consumo ${f(Math.round(res.merc.dem))}</td><td class="${res.merc.ing >= 0 ? '' : 'neg'}">${res.merc.ing >= 0 ? '+' : '−'}Ⓥ ${f(Math.abs(Math.round(res.merc.ing)))}</td></tr>` : '') + (res.ind ? `<tr><td>⛏️ Industria especializada: ventas</td><td>+Ⓥ ${f(Math.round(res.ind.ing))}</td></tr>` + (res.ind.ga >= 1 ? `<tr><td>⛏️ Materia prima importada</td><td class="neg">−Ⓥ ${f(Math.round(res.ind.ga))}</td></tr>` : '') : '') + (res.tratos && res.tratos.ing >= 1 ? `<tr><td>🤝 Ventas a ciudades vecinas</td><td>+Ⓥ ${f(Math.round(res.tratos.ing))}</td></tr>` : '') + (res.tratos && res.tratos.gasto >= 1 ? `<tr><td>🤝 Compras a ciudades vecinas</td><td class="neg">−Ⓥ ${f(Math.round(res.tratos.gasto))}</td></tr>` : '') + (res.com && res.com.ing >= 1 ? `<tr><td>📮 Correo e internet</td><td>+Ⓥ ${f(Math.round(res.com.ing))}</td></tr>` : '') + (Math.abs(res.disI || 0) >= 1 ? `<tr><td>Impuestos propios de los distritos</td><td class="${res.disI >= 0 ? '' : 'neg'}">${res.disI >= 0 ? '+' : '−'}Ⓥ ${f(Math.abs(Math.round(res.disI)))}</td></tr>` : '') + (res.mue && res.mue.gasto >= 1 ? `<tr><td>⚰️ Entierros en otro municipio</td><td class="neg">−Ⓥ ${f(Math.round(res.mue.gasto))}</td></tr>` : '') + (res.peaje && res.peaje.n ? `<tr><td>🛂 Peajes</td><td class="${res.peaje.ing >= res.peaje.mant ? '' : 'neg'}">${res.peaje.ing >= res.peaje.mant ? '+' : '−'}Ⓥ ${f(Math.abs(Math.round(res.peaje.ing - res.peaje.mant)))}</td></tr>` : '') + (res.ordG ? `<tr><td>Leyes</td><td class="neg">−Ⓥ ${f(Math.round(res.ordG))}</td></tr>` : '') + (res.ordI ? `<tr><td>Leyes (multas y casinos)</td><td>+Ⓥ ${f(Math.round(res.ordI))}</td></tr>` : '') + (Math.abs(res.eleI || 0) >= 1 ? `<tr><td>🗳️ ${res.eleI > 0 ? 'Apoyo tras las elecciones' : 'Retenido por el concejo'}</td><td class="${res.eleI > 0 ? 'pos' : 'neg'}">${res.eleI > 0 ? '+' : '−'}Ⓥ ${f(Math.round(Math.abs(res.eleI)))}</td></tr>` : '') + (res.tur && res.tur.ing >= 1 ? `<tr><td>🧳 Turismo: ${f(Math.round(res.tur.vis))} visitantes</td><td>+Ⓥ ${f(Math.round(res.tur.ing))}</td></tr>` : '') + (res.mantPol ? `<tr><td>Políticas de distrito</td><td class="neg">−Ⓥ ${f(Math.round(res.mantPol))}</td></tr>` : '') + (res.ingTar ? `<tr><td>Tarifas (luz, agua, basura, parqueo)</td><td>+Ⓥ ${f(Math.round(res.ingTar))}</td></tr>` : '') + (res.deuda ? `<tr><td>Cuotas de préstamos</td><td class="neg">−Ⓥ ${f(Math.round(res.deuda))}</td></tr>` : '') + (sim.ingresoDet || []).filter((d) => d[2] > 0.05).map((d) => `<tr><td>${NZ[d[0]][0]} ${NL[d[1]]}</td><td>+Ⓥ ${f(Math.round(d[2]))}</td></tr>`).join('') + Object.keys(cat).map((k) => `<tr><td>${NM[k] || k} (${cat[k].n})</td><td class="neg">−Ⓥ ${f(cat[k].m)}</td></tr>`).join('') + (res.mantCalles ? `<tr><td>Calles (mantenimiento)</td><td class="neg">−Ⓥ ${f(Math.round(res.mantCalles))}</td></tr>` : '') + (res.mantTr ? `<tr><td>Transporte público (${(this.transporte.lineas.length)} líneas)</td><td class="neg">−Ⓥ ${f(Math.round(res.mantTr))}</td></tr>` : '') + (res.ingTr ? `<tr><td>Pasajes de transporte</td><td>+Ⓥ ${f(Math.round(res.ingTr))}</td></tr>` : '') + (res.hogares ? `<tr><td>Hogares pobres / medios / ricos</td><td>${f(res.hogares[0])} / ${f(res.hogares[1])} / ${f(res.hogares[2])}</td></tr>` : '') + `<tr class="tot"><td>Balance diario</td><td class="${bal >= 0 ? '' : 'neg'}">${bal >= 0 ? '+' : '−'}Ⓥ ${f(Math.abs(bal))}</td></tr></table><p>${dias === null ? 'La ciudad gana dinero.' : 'Con este ritmo el dinero alcanza para ' + dias + ' días.'}</p>`;
    }
    /* valor del suelo: los barrios con servicios y sin cortes de energía o agua son más ricos y se construyen con más cuidado */
    _valorSuelo(x, z) {
      const sv = this.servicios, cob = sv.cobertura(x, z), r = sv.res; let n = 0; for (const k in cob) if (cob[k] && !/^(cor|net|fun|ref|cal|qn)$/.test(k)) n++;
      const lo = sv.srvLocal(x, z); let v = 0.45 + 0.11 * n; v -= 0.2 * (1 - lo.luz) + 0.15 * (1 - lo.agua) + 0.08 * (1 - lo.alc); if (this.sim.pop > 150) { if (sv.items.some((i) => i.def.cob === 'pol') ? !cob.pol : true) v -= 0.07; if (sv.items.some((i) => i.def.cob === 'sal') ? !cob.sal : true) v -= 0.05; }
      return Math.max(0, Math.min(1, v));
    }
    /* límites de la cámara: solo puede alejarse de las parcelas compradas un margen; así el jugador no se pierde */
    _caja() { const P = V3.CFG.PSZ, m = 260; if (!this.mundo || !this.comp || !this.comp.size) return null; if (this.regVista && this.regVista.hay) { const RN = V3.CFG.RN; return { x0: -this.sx * P, x1: (RN - this.sx) * P, z0: -this.sy * P, z1: (RN - this.sy) * P }; } /* con más ciudades en la región se recorre entera */ let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const s of this.comp) { const [a, b] = s.split(',').map(Number); a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); } return { x0: a0 * P - m, x1: (a1 + 1) * P + m, z0: b0 * P - m, z1: (b1 + 1) * P + m }; }
    _maxDist() { const c = this._caja(); if (!c) return 7000; return V3.clamp(1100 + 1.5 * Math.max(c.x1 - c.x0, c.z1 - c.z0), 1800, this.regVista && this.regVista.hay ? 10000 : 7000); }
    _clampTarget() { const c = this._caja(), lo = c ? c.x0 : -200, hi = c ? c.x1 : SZ + 200, loz = c ? c.z0 : -200, hiz = c ? c.z1 : SZ + 200; this.camTarget.x = V3.clamp(this.camTarget.x, lo, hi); this.camTarget.z = V3.clamp(this.camTarget.z, loz, hiz); this.camDist = Math.min(this.camDist, this._maxDist()); { const hv = this.regVista ? this.regVista.altura(this.camTarget.x, this.camTarget.z) : null; if (hv != null) { this.camTarget.y = hv; return; } } this.camTarget.y = this.mundo ? this.mundo.heightAt(V3.clamp(this.camTarget.x, 0, SZ), V3.clamp(this.camTarget.z, 0, SZ)) : 0; }
    _pick(p) { if (!this.mundo) return null; this.mouse.set((p.x / innerWidth) * 2 - 1, -(p.y / innerHeight) * 2 + 1); this.ray.setFromCamera(this.mouse, this.cam); return this.mundo.rayHit(this.ray.ray.origin, this.ray.ray.direction); }

    /* ---------- herramientas ---------- */
    /* vista previa de demolición: rojo = edificio o servicio que caerá, ámbar = tramos de calle que se quitarán */
    _previewDemoler(t, h) {
      if (this._dpm) this._dpm.visible = false; if (!t || !h || (t.k !== 'demoler' && t.k !== 'destruir') || !this.mundo) return;
      const md = t.k === 'destruir' ? 'todo' : (t.m || 'todo'), todo = md === 'todo', x = h.x, z = h.z, pos = [], col = [], idx = [], mu = this.mundo;
      const poly = (pts, c) => { const b = pos.length / 3; for (const p of pts) { pos.push(p[0], mu.heightAt(p[0], p[1]) + 1.4, p[1]); col.push(c[0], c[1], c[2], 0.55); } for (let i = 1; i + 1 < pts.length; i++) idx.push(b, b + i, b + i + 1); };
      const sv = (todo || md === 'edificio') ? this.servicios.en(x, z, 0.5) : null;
      const mo = sv && !V3.inObb(sv, x, z, 0.5) ? this.servicios.enMod(x, z, 0.5) : null; if (mo) poly(V3.obbCorners(mo, 0), [1, 0.25, 0.2]); /* un módulo se quita solo; el edificio principal arrastra los suyos */
      else if (sv) for (const o of [sv, ...sv.mods]) poly(V3.obbCorners(o, 0), [1, 0.25, 0.2]);
      else { const l = (todo || md === 'edificio') ? this._loteEn(x, z) : null; if (l && l.poly && V3.insidePoly(l.poly, x, z)) poly(l.poly, [1, 0.25, 0.2]);
        if (todo || md === 'calle') { const C = this.calles; for (const s of C.segs.values()) { const a = C.nodes.get(s.a), b = C.nodes.get(s.b), hw = V3.TIPOS_VIA[s.tipo] ? V3.TIPOS_VIA[s.tipo].hw : 4; if (V3.ptSeg(x, z, a.x, a.z, b.x, b.z).d >= 9 + hw) continue; const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, nx = -dz / L * hw, nz = dx / L * hw; poly([[a.x - nx, a.z - nz], [a.x + nx, a.z + nz], [b.x + nx, b.z + nz], [b.x - nx, b.z - nz]], [1, 0.7, 0.15]); } } }
      if (!idx.length) return;
      if (!this._dpm) { this._dpm = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, fog: false })); this._dpm.renderOrder = 29; this._dpm.frustumCulled = false; this.scene.add(this._dpm); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 4)); g.setIndex(idx); this._dpm.geometry.dispose(); this._dpm.geometry = g; this._dpm.visible = true;
    }
    /* ---------- lotes a mano y reglas de lote ---------- */
    _regCode(zona) { const g = (id) => +($(id) ? $(id).value : 0) | 0; return g('rzPisos') | (g('rzParq') << 2) | (g('rzVerde') << 4) | (g('rzRetr') << 6) | (g('rzHuella') << 8) | (this._mezcla(zona) << 10) | (this._pisosLim() << 14); }
    /* pisos mínimo y máximo del panel (0 = automático): 7 bits cada uno, bits 14-27 del código de reglas */
    _pisosLim() { const a = Math.max(0, Math.min(99, +($('rzPmin') ? $('rzPmin').value : 0) | 0)); let b = Math.max(0, Math.min(99, +($('rzPmax') ? $('rzPmax').value : 0) | 0)); if (a && b && b < a) b = a; return a | (b << 7); }
    /* uso secundario (1-3) y proporción: bits 10-13 del código de reglas; 0 si no hay mezcla o es el mismo uso */
    _mezcla(zona) { const t = this.tool, z = zona || (t && t.zona) || 0, sec = $('rzSec') ? +$('rzSec').value | 0 : 0; if (!t || t.k !== 'lote' || !sec || (sec === z && !(z === 1 && t.tipoN === 11))) return 0; return sec | ((+$('rzPct').value | 0) << 2); }
    _estZona(zona) { return (($('rzSocio') ? +$('rzSocio').value : 0) & 3) | (this._regCode(zona) << 2); }
    /* preajustes de densidad, nivel de ingreso con color y paleta de colores del edificio (se aplican a lo que zonifiques) */
    _panelLote() {
      const set = (id, v) => { const e = $(id); if (e) e.value = v; };
      const PRE = [['Baja', { rzDens: 1, rzPisos: 1, rzParq: 2, rzVerde: 3, rzRetr: 2, rzHuella: 2 }], ['Media', { rzDens: 2, rzPisos: 0, rzParq: 2, rzVerde: 2, rzRetr: 0, rzHuella: 0 }], ['Alta', { rzDens: 3, rzPisos: 3, rzParq: 3, rzVerde: 1, rzRetr: 0, rzHuella: 0 }]];
      $('rzGota').onclick = () => { this._cuentagotas = !this._cuentagotas; $('rzGota').classList.toggle('act', this._cuentagotas); if (this._cuentagotas) this.aviso('Haz clic en un lote para copiar sus ajustes'); };
      /* estilos de manzana (manzanasestilo.js): rellenan todo el panel y fijan el estilo de arquitectura de los lotes que se creen */
      V3.movLote = null; V3.tpLote = null; V3.medLote = null; this._estAct = null;
      const estB = () => $('rzEst').querySelectorAll('button'), limpiaEst = () => { V3.medLote = null; V3.sueltoLote = false; V3.movLote = null; V3.sinHilera = false; V3.tpLote = null; this._estAct = null; estB().forEach((x) => x.classList.remove('act')); $('rzEstD').textContent = ''; };
      /* solo se muestran los estilos del uso que se está zonificando (residencial, comercial u oficinas, industrial) */
      this._pintaEst = (t) => { const z = (t && t.zona) || 1, L = V3.barriosDe((q) => (q.z || 1) === z), act = this._estAct; $('rzEst').innerHTML = L.map((q) => `<button type="button" data-id="${q.id}" class="${act === q.id ? 'act' : ''}" title="${q.d}">${q.ic} ${q.n}</button>`).join('');
        estB().forEach((b) => b.onclick = () => this._estilo(V3.ESTILOS_MANZANA.find((q) => q.id === b.dataset.id)));
        const q0 = V3.ESTILOS_MANZANA.find((q) => q.id === act); $('rzEstD').textContent = q0 && (q0.z || 1) === z ? q0.d + (q0.mov ? ' · Arquitectura: ' + V3.MOV[q0.mov].n : '') : ''; };
      this._estilo = (q) => { this.setTool({ k: 'lote', tipo: q.t });
        set('rzDens', q.dd); set('rzPisos', q.pi); set('rzParq', q.pa); set('rzVerde', q.ve); set('rzRetr', q.re); set('rzHuella', q.hu); set('rzSocio', q.so); set('rzPmin', q.mn); set('rzPmax', q.mx); set('rzAncho', q.an); set('rzFondo', q.fo); set('rzLlenar', q.ll); $('rzLlenar').dispatchEvent(new Event('change', { bubbles: true })); if (q.sec != null) { set('rzSec', q.sec); set('rzPct', q.pct); }
        $('rzIng').querySelectorAll('button').forEach((x) => x.classList.toggle('act', x.dataset.i === String(q.so)));
        $('rzPre').querySelectorAll('button').forEach((x) => x.classList.remove('act')); this._estAct = q.id; V3.movLote = q.mov; V3.sinHilera = !!q.nh; V3.tpLote = q.tp || null; V3.medLote = V3.medPers(q); V3.sueltoLote = !!q.su; this._pintaEst(this.tool);
        $('reglasZona').dispatchEvent(new Event('change')); this.aviso(q.n + ': ahora crea lotes con Varios lotes o Un lote'); };
      /* tamaño suelto (manzanasestilo.js TAMANOS): pone sus medidas sin fijar arquitectura */
      this._tamano = (k) => { const q = V3.TAMANOS[k]; if (!q) return; for (const [id, v] of [['rzRetr', q.re], ['rzHuella', q.hu], ['rzPmin', q.mn], ['rzPmax', q.mx], ['rzAncho', q.an], ['rzFondo', q.fo], ['rzLlenar', q.ll]]) set(id, v); $('rzLlenar').dispatchEvent(new Event('change', { bubbles: true })); V3.medLote = V3.medPers(q); $('reglasZona').dispatchEvent(new Event('change')); };
      this._pintaEst(this.tool);
      $('rzPre').innerHTML = PRE.map((q, i) => `<button type="button" data-i="${i}" title="${['Casas con jardín, pocos pisos','Edificios medianos, mezcla de usos','Torres y mucha gente'][i]}">${q[0]}</button>`).join('');
      $('rzPre').querySelectorAll('button').forEach((b) => b.onclick = () => { limpiaEst(); const q = PRE[+b.dataset.i][1]; for (const k in q) set(k, q[k]); $('rzPre').querySelectorAll('button').forEach((x) => x.classList.toggle('act', x === b)); $('reglasZona').dispatchEvent(new Event('change')); });
      const ING = [['Auto', '#7d8b93'], ['Económico', '#d9823b'], ['Estándar', '#4aa3d8'], ['Lujoso', '#a05ad8']];
      $('rzIng').innerHTML = ING.map((q, i) => `<button type="button" title="${['El juego decide según el entorno','Viviendas y locales sencillos, más baratos','Nivel medio','Acabados de lujo, valor del suelo alto'][i]}" class="ing${i ? '' : ' act'}" data-i="${i}" style="border-left-color:${q[1]}">${q[0]}</button>`).join('');
      $('rzIng').querySelectorAll('button').forEach((b) => b.onclick = () => { set('rzSocio', b.dataset.i); $('rzIng').querySelectorAll('button').forEach((x) => x.classList.toggle('act', x === b)); $('reglasZona').dispatchEvent(new Event('change')); });
      const PAL = [null, V3.PAL.c_f0e3c4, V3.PAL.c_e8c9a0, V3.PAL.c_d9b9a6, V3.PAL.c_efd9d0, V3.PAL.c_f4f0e6, V3.PAL.c_dfe6d0, V3.PAL.c_a9cdee, V3.PAL.c_8d98a6, V3.PAL.c_b3392e];
      $('rzPal').innerHTML = PAL.map((c, i) => c == null ? `<button type="button" class="act" data-i="0">Auto</button>` : `<button type="button" class="sw" data-i="${i}" style="background:#${c.toString(16).padStart(6, '0')}"></button>`).join('');
      $('rzPal').querySelectorAll('button').forEach((b) => b.onclick = () => { V3.paletaLote = PAL[+b.dataset.i]; $('rzPal').querySelectorAll('button').forEach((x) => x.classList.toggle('act', x === b)); });
      V3.paletaLote = null;
      /* barras de diseño, paisajismo y parqueo (como el panel del video) */
      const barras = () => { const g = (id) => +($(id).value) | 0, n = {
        rzBarD: [g('rzDens') / 3 * 0.5 + (g('rzPisos') ? g('rzPisos') / 3 * 0.5 : 0.25)], rzBarP: [[0.5, 0.1, 0.5, 0.9][g('rzVerde')]], rzBarK: [[0.5, 0, 0.45, 1][g('rzParq')]] };
        for (const k in n) if ($(k)) $(k).firstChild.style.width = Math.round(Math.max(0.04, Math.min(1, n[k][0])) * 100) + '%'; };
      $('reglasZona').addEventListener('change', barras); $('rzPre').addEventListener('click', () => setTimeout(barras, 0)); barras();
      document.addEventListener('pointermove', (e) => { this._ptr = [e.clientX, e.clientY]; });
      /* preajustes propios: se guardan en el navegador */
      const IDS = ['rzDens', 'rzPisos', 'rzParq', 'rzVerde', 'rzRetr', 'rzHuella', 'rzSocio'], KEY = 'vallesol3.preajustes';
      const leer = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
      const pinta = () => { const L = leer(); $('rzMis').innerHTML = L.map((q, i) => `<button type="button" data-i="${i}" title="Clic derecho: borrar">${q.n}</button>`).join('') + '<button type="button" data-g="1" title="Guardar los ajustes actuales">＋ Guardar</button>';
        $('rzMis').querySelectorAll('button').forEach((b) => { if (b.dataset.g) b.onclick = () => { const n = (prompt('Nombre del preajuste') || '').trim().slice(0, 14); if (!n) return; const q = { n }; for (const k of IDS) q[k] = $(k).value; const A = leer().filter((x) => x.n !== n); A.push(q); localStorage.setItem(KEY, JSON.stringify(A.slice(-8))); pinta(); }; else { b.onclick = () => { const q = leer()[+b.dataset.i]; if (!q) return; for (const k of IDS) set(k, q[k]); $('rzIng').querySelectorAll('button').forEach((x) => x.classList.toggle('act', x.dataset.i === String(q.rzSocio))); $('reglasZona').dispatchEvent(new Event('change')); }; b.oncontextmenu = (e) => { e.preventDefault(); const A = leer(); A.splice(+b.dataset.i, 1); localStorage.setItem(KEY, JSON.stringify(A)); pinta(); }; } }); };
      pinta();
    }
    _mostrarReglas(t) {
      const el = $('reglasZona'); if (!el) return; const on = !!t && t.k === 'lote' && t.m !== 'quitar';
      if (!el._ini) { el._ini = 1; this._panelLote(); const fill = (id, arr) => { $(id).innerHTML = arr.map((a, i) => `<option value="${i}">${Array.isArray(a) ? a[0] : a}</option>`).join(''); }; fill('rzPisos', V3.REGLAS.pisos); fill('rzParq', V3.REGLAS.parqueo); fill('rzVerde', V3.REGLAS.verde); fill('rzRetr', V3.REGLAS.retr); fill('rzHuella', V3.REGLAS.huella); fill('rzSocio', V3.REGLAS.socio); if ($('rzAplicar')) $('rzAplicar').onclick = () => this._aplicarPendientes(); fill('rzSec', V3.REGLAS.sec); fill('rzPct', V3.REGLAS.mezcla); $('rzPct').value = 1; el.addEventListener('change', () => { if (this.tool && this.tool.k === 'lote') this._cursor(); }); addEventListener('keydown', (e) => { if (!this.tool || this.tool.k !== 'lote') return; if (e.key === 'Escape') { this.lotePts = []; this._cursor(); } else if (e.key === 'Enter' && this.tool.m === 'poly' && this.lotePts.length >= 3) this._loteCerrar(); }); }
      el.classList.toggle('oculto', !on); if (on && this._pintaEst) this._pintaEst(t); { const sz = $('rzZona'), ed = !!t && t.k === 'lote' && t.m === 'editar'; let o0 = sz.querySelector('option[value="0"]'); if (ed && !o0) { o0 = document.createElement('option'); o0.value = '0'; o0.textContent = 'Mantener el uso del lote'; sz.insertBefore(o0, sz.firstChild); } if (ed) { if (this._edPrev !== 1) sz.value = '0'; } else { if (o0) { if (sz.value === '0') sz.value = '1'; o0.remove(); } } this._edPrev = ed ? 1 : 0; } $('rzTipo').classList.toggle('oculto', !(t && t.k === 'lote' && t.m !== 'quitar')); $('rzZonaL').classList.toggle('oculto', !!(t && t.zona)); $('rzAnchoL').classList.toggle('oculto', !(t && t.k === 'lote' && t.m === 'hilera')); { const v = !(t && t.k === 'lote' && t.m === 'hilera'), ll = $('rzLlenar'); $('rzLlenarL').classList.toggle('oculto', v); $('rzFondoL').classList.toggle('oculto', v || ll.value !== 'fijo'); if (!ll._ini) { ll._ini = 1; ll.addEventListener('change', () => { $('rzFondoL').classList.toggle('oculto', ll.value !== 'fijo'); this.lotePts = []; if (this.tool) this._mostrarReglas(this.tool); }); } } $('rzAplicar').classList.toggle('oculto', !on); $('rzMixL').classList.toggle('oculto', !(t && t.k === 'lote' && t.m !== 'quitar') || t.tipoN === 11);
      $('rzAyuda').textContent = t && t.k === 'lote' ? (t.nombre ? t.nombre + ' · ' : '') + ({ rect: 'Clic en dos puntos junto a la calle (el frente) y un tercero para el fondo. Clic derecho: deshacer.', hilera: this._entera(t) ? 'Un clic dentro de una manzana cerrada por calles la reparte entera en lotes, con sus esquinas.' : 'Clic al inicio y al final del frente, junto a la calle: se crea una franja de lotes. Con «Llenar cuadra» el fondo llega hasta la mitad de la manzana y los extremos se ajustan a la esquina.', poly: 'Clic en cada esquina; Enter o clic en el primer punto cierra. Un lado debe dar a la calle.' }[t.m] || '') : 'Las reglas valen para lo que zonifiques a partir de ahora y para parcelas aún vacías.';
      this._rzBase = $('rzAyuda').textContent; $('rzAyuda').textContent = this._rzBase ? '💡 ' + this._rzBase : ''; $('rzAyuda').classList.remove('mal'); $('rzAyuda').style.display = this._rzBase ? '' : 'none';
    }
    /* contornos del lote(s) según los puntos puestos y el cursor (h) */
    _entera(t) { t = t || this.tool; return !!t && t.k === 'lote' && t.m === 'hilera' && $('rzLlenar').value === 'toda'; }
    /* la manzana bajo el cursor, repartida entera. Se guarda la última: mover el ratón dentro de ella no la recalcula */
    _manzanaPolys(h) {
      const M = this.manz, w = V3.clamp(+$('rzAncho').value || 14, 4, 120), k = M.version + ':' + this.calles.version + ':' + w, c = this._mzC; if (c && c.k === k && c.C && V3.insidePoly(c.C, h.x, h.z)) return c.L;
      const C = M.contornoEn(h.x, h.z), ocupados = C ? M._cerca(h.x, h.z, 420).filter((p) => p.estado !== 'vacio' && V3.insidePoly(C, p.cx, p.cz)) : [], L = C && M.repartirManzana(C, () => w, ocupados.map((p) => p.poly)); /* lo ya construido se respeta: los lotes nuevos se ajustan a su alrededor */
      this._mzC = { k, C, L: L ? L.filter((p) => !ocupados.some((q) => M._solapan(p.poly, q.poly) || M._solapan(q.poly, p.poly))).map((p) => p.poly.map((q) => [q[0], q[1]])) : [] }; return this._mzC.L;
    }
    _lotePolys(h) {
      if (this._entera()) { const q = h || this.lotePts[0]; return q ? this._manzanaPolys(q) : []; }
      const t = this.tool, need = t.m === 'poly' ? 99 : t.m === 'hilera' ? 2 : 3, pts = this.lotePts.slice(); if (h && pts.length < need) pts.push({ x: h.x, z: h.z });
      if (t.m === 'poly') return pts.length >= 3 ? [pts.map((q) => [q.x, q.z])] : [];
      if (pts.length < need) return [];
      const A = pts[0], B = pts[1], L = Math.hypot(B.x - A.x, B.z - A.z); if (L < 4) return [];
      const tx = (B.x - A.x) / L, tz = (B.z - A.z) / L; let nx = -tz, nz = tx, d;
      if (t.m === 'hilera') { /* la franja crece hacia el lado contrario a la calle más cercana */
        d = V3.clamp(+$('rzFondo').value || 24, 8, 120); const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, c = this.calles.cercano(mx, mz, 30, (ch) => V3.TIPOS_VIA[ch.tipo].lotes);
        if (c && (mx - c.p.x) * nx + (mz - c.p.z) * nz < 0) { nx = -nx; nz = -nz; }
      } else { const C = pts[2]; d = (C.x - A.x) * nx + (C.z - A.z) * nz; if (d < 0) { nx = -nx; nz = -nz; d = -d; } d = V3.clamp(d, 6, 130); }
      const n = t.m === 'hilera' ? Math.max(1, Math.round(L / V3.clamp(+$('rzAncho').value || 14, 4, 120))) : 1, out = [], llenar = t.m === 'hilera' && $('rzLlenar').value === 'media', d0 = d;
      for (let i = 0; i < n; i++) { const u0 = L * i / n, u1 = L * (i + 1) / n; if (llenar || t.m === 'hilera') d = this._fondoCuadra(A.x + tx * (u0 + u1) / 2, A.z + tz * (u0 + u1) / 2, nx, nz, llenar ? 0 : d0); out.push([[A.x + tx * u0, A.z + tz * u0], [A.x + tx * u1, A.z + tz * u1], [A.x + tx * u1 + nx * d, A.z + tz * u1 + nz * d], [A.x + tx * u0 + nx * d, A.z + tz * u0 + nz * d]]); }
      return out;
    }
    /* fondo que llena la cuadra: hasta la mitad si enfrente hay otra calle, o hasta topar con otro lote, el agua o un servicio (12-42 m) */
    _fondoCuadra(x, z, nx, nz, lim) { /* lim: fondo fijo pedido; se acorta solo si antes hay otra calle, un lote o agua */
      const M = this.manz, G = V3.CFG.SZ / V3.Manzanas.RC, cerca = M._cerca(x + nx * 40, z + nz * 40, lim ? 170 : 110).filter((p) => p.zona);
      const dos = lim && lim <= 36; /* lotes de vivienda: si la manzana no da para dos filas con ese fondo, cada una toma la mitad */
      for (let d = 3; d < (dos ? lim * 2 : lim || 90); d += 1) { const px = x + nx * d, pz = z + nz * d, i = (px / V3.Manzanas.RC) | 0, j = (pz / V3.Manzanas.RC) | 0, m = i < 0 || j < 0 || i >= G || j >= G ? 3 : M.mask ? M.mask[j * G + i] : 0;
        if (m && lim) { if (dos && m === 1 && d >= 24) return Math.min(lim, d / 2 - 0.2); return Math.min(lim, Math.max(12, d - 1.5)); } if (m) return V3.clamp(m === 1 ? d / 2 - 0.2 : d - 1.5, 12, 42); if (d > 6 && cerca.some((p) => V3.insidePoly(p.poly, px, pz))) return Math.min(lim || 42, Math.max(10, d - 1.1)); }
      return lim || 34;
    }
    _lotePreview(dashL, h, T) { this._loteInfo = ''; const mal = this._lotePreview0(dashL, h, T), inf = $('rzInfo'); this._tipLote(mal); if (inf) { const q = this._loteInfo || ''; if (inf.textContent !== q) inf.textContent = q; inf.style.display = q ? '' : 'none'; } const el = $('rzAyuda'); if (el && this._rzBase != null) { const txt = mal ? '⚠ ' + mal : this._rzBase ? '💡 ' + this._rzBase : ''; if (el.textContent !== txt) el.textContent = txt; el.classList.toggle('mal', !!mal); el.style.display = txt ? '' : 'none'; } }
    _lotePreview0(dashL, h, T) {
      if (this._entera()) { const L = h ? this._lotePolys(h) : [], c = new T.Color(V3.PAL.c_fff2a8); for (const P of L) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; dashL(a[0], a[1], b[0], b[1], c, 0.4, 5, 3.4); } return h && !L.length ? 'Pon el cursor dentro de una manzana cerrada por calles y con terreno libre' : ''; }
      if (h && this.tool.m !== 'editar') h = this._loteSnap(h, this.lotePts.length);
      const t = this.tool, ok = new T.Color(V3.PAL.c_fff2a8), mal = new T.Color(V3.PAL.c_ff6a5a), pts = this.lotePts;
      for (const q of pts) dashL(q.x - 0.01, q.z, q.x + 0.01, q.z + 0.01, ok, 1.2, 1, 1);
      const polys = h ? this._lotePolys(h) : [];
      if (!polys.length) { const P = pts.concat(h ? [{ x: h.x, z: h.z }] : []); for (let i = 0; i + 1 < P.length; i++) dashL(P[i].x, P[i].z, P[i + 1].x, P[i + 1].z, ok, 0.35, 5, 3); if (t.m === 'poly' && P.length > 2) dashL(P[P.length - 1].x, P[P.length - 1].z, P[0].x, P[0].z, ok, 0.25, 6, 2); return ''; }
      let mal1 = '', nOk = 0, area = 0, dim = null; for (const poly of polys) { const r = this.manz._parcelaManual(poly); if (r.p) { nOk++; let s = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; s += a[0] * b[1] - b[0] * a[1]; } area += Math.abs(s) / 2; if (!dim && poly.length === 4) dim = [Math.hypot(poly[1][0] - poly[0][0], poly[1][1] - poly[0][1]), Math.hypot(poly[2][0] - poly[1][0], poly[2][1] - poly[1][1])]; } if (r.p) this._fantasmaLote(r.p, poly); if (!r.p && !mal1) mal1 = r.motivo; this._loteMotivo = r.p ? '' : r.motivo; const c = r.p ? ok : mal; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; dashL(a[0], a[1], b[0], b[1], c, 0.4, 5, 3.4); } }
      this._loteInfo = nOk ? nOk + (nOk === 1 ? ' lote' : ' lotes') + (dim ? ' · ' + dim[0].toFixed(0) + ' × ' + dim[1].toFixed(0) + ' m' : '') + ' · ' + Math.round(area).toLocaleString('es') + ' m²' : '';
      return mal1;
    }
    /* estadísticas junto al cursor mientras dibujas lotes */
    _tipLote(mal) {
      let el = $('rzTip'); if (!el) { el = document.createElement('div'); el.id = 'rzTip'; document.body.appendChild(el); }
      const I = this._loteInfo, n = I ? parseInt(I) : 0, pt = this._ptr;
      if (!I || !pt || !this.tool || this.tool.k !== 'lote') { el.style.display = 'none'; return; }
      const ar = +String((I.match(/([\d.,]+) m²/) || [0, '0'])[1]).replace(/[.,]/g, ''), g = (id) => +($(id).value) | 0, pisos = [2, 1.5, 3.5, 6][g('rzPisos')], dens = +$('rzDens').value || 1;
      const viv = Math.round(ar * 0.4 * pisos / 90 * (0.6 + dens * 0.3)), plazas = [Math.round(viv * 0.8), 0, viv, viv][g('rzParq')], arb = Math.round(ar / 160 * [1, 0, 1.4, 2.4][g('rzVerde')]);
      el.innerHTML = `<div>🏘️ ${n}</div><div>🏠 ${viv}</div><div>🅿️ ${plazas}</div><div>🌳 ${arb}</div>`;
      el.style.display = 'block'; el.style.left = pt[0] + 18 + 'px'; el.style.top = pt[1] + 14 + 'px';
    }
    /* vista previa del edificio dentro de cada lote válido: huella blanca, parqueo gris y árboles verdes, distintos en cada lote */
    _fantasmaLote(p, poly) {
      const mb = this._mbPrev, f = p.front; if (!mb || !f || f.length < 2) return;
      const a = f[0], b = f[f.length - 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 6) return;
      const ux = dx / L, uz = dz / L; let nx = -uz, nz = ux; if ((p.cx - a[0]) * nx + (p.cz - a[1]) * nz < 0) { nx = -nx; nz = -nz; }
      let dmax = 0; for (const q of poly) dmax = Math.max(dmax, (q[0] - a[0]) * nx + (q[1] - a[1]) * nz); if (dmax < 8) return;
      const R = V3.rng(Math.round(p.cx * 7 + p.cz * 13)), H = this.mundo, P = (u, d) => [a[0] + ux * u + nx * d, a[1] + uz * u + nz * d], Y = (q) => H.heightAt(q[0], q[1]) + 0.55;
      const quad = (u0, u1, d0, d1, c) => { const A = P(u0, d0), B = P(u1, d0), C = P(u1, d1), D = P(u0, d1); if (![A, B, C, D].every((q) => V3.insidePoly(poly, q[0], q[1]))) return false; mb.quad([A[0], Y(A), A[1]], [B[0], Y(B), B[1]], [C[0], Y(C), C[1]], [D[0], Y(D), D[1]], c, 1, 1); return true; };
      const w = Math.min(L - 5, 8 + R() * 6), u0 = 2.5 + R() * Math.max(0, L - w - 5), d0 = Math.min(7, dmax * 0.3), d1 = d0 + Math.min(11, (dmax - d0) * 0.55), blanco = new T.Color(0.93, 0.93, 0.9);
      quad(u0 + w * 0.15, u0 + w * 0.15 + Math.min(4, w * 0.3), 1.5, 5.6, new T.Color(0.45, 0.46, 0.5)); /* parqueo */
      if (quad(u0, u0 + w, d0, d1, blanco) && R() < 0.7) { const ww = w * (0.35 + R() * 0.25), left = R() < 0.5; quad(left ? u0 : u0 + w - ww, left ? u0 + ww : u0 + w, d1, d1 + 3 + R() * 3, blanco); } /* ala en L */
      for (let k = 0; k < 3; k++) { const q = P(1.5 + R() * (L - 3), Math.min(dmax - 2, d1 + 3 + R() * 6)), r = 1 + R() * 0.8; if (!V3.insidePoly(poly, q[0], q[1])) continue; const g = new T.Color(0.35 + R() * 0.15, 0.7 + R() * 0.15, 0.3), s = (i) => [q[0] + Math.cos(i * 0.785) * r, 0, q[1] + Math.sin(i * 0.785) * r]; for (let i = 0; i < 8; i++) { const A = s(i), B = s(i + 1); mb.quad([q[0], Y(q) + 0.02, q[1]], [A[0], Y([A[0], A[2]]) + 0.02, A[2]], [B[0], Y([B[0], B[2]]) + 0.02, B[2]], [q[0], Y(q) + 0.02, q[1]], g, 1, 1); } }
    }
    /* imán: a los vértices de lotes vecinos y de los puntos ya puestos (3 m) y al borde de la acera (7 m, solo para los puntos del frente) */
    _loteSnap(h, idx) {
      const t = this.tool; let best = null, bd = 3;
      const cand = []; for (const q of this.lotePts) cand.push([q.x, q.z]); for (const r of this.manz.manuales) for (const q of r.poly) cand.push(q);
      for (const q of cand) { const d = Math.hypot(q[0] - h.x, q[1] - h.z); if (d < bd) { bd = d; best = q; } }
      if (best) return { x: best[0], z: best[1], y: this.mundo.heightAt(best[0], best[1]) };
      if ((t.m === 'poly' || idx < 2) && this.calles) { const e = this._esquinaCerca(h); if (e) return { x: e[0], z: e[1], y: this.mundo.heightAt(e[0], e[1]) }; }
      if ((t.m === 'poly' || idx < 2) && this.calles) { const c = this.calles.cercano(h.x, h.z, 10, (ch) => V3.TIPOS_VIA[ch.tipo].lotes); if (c && c.borde < 7 && c.borde > -1) { const off = c.ch.hw + ((c.ch.tp && c.ch.tp.aceraPropia) ? 0.8 : 2.8) + 1.0, dx = h.x - c.p.x, dz = h.z - c.p.z, L = Math.hypot(dx, dz) || 1, x = c.p.x + dx / L * off, z = c.p.z + dz / L * off; return { x, z, y: this.mundo.heightAt(x, z) }; } }
      return h;
    }
    /* esquina de manzana a menos de 9 m: donde se cruzan los bordes de acera de dos calles. Con ella los lotes de los extremos cierran la cuadra */
    _esquinaCerca(h) {
      const S = [], F = (ch) => V3.TIPOS_VIA[ch.tipo].lotes; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, c = this.calles.cercano(h.x + Math.cos(a) * 11, h.z + Math.sin(a) * 11, 22, F); if (!c) continue; const t = [c.p.tx, c.p.tz], off = c.ch.hw + (c.ch.tp && c.ch.tp.aceraPropia ? 0.8 : 2.8) + 0.5, n = [-t[1], t[0]], sg = Math.sign((h.x - c.p.x) * n[0] + (h.z - c.p.z) * n[1]) || 1, p = [c.p.x + n[0] * off * sg, c.p.z + n[1] * off * sg]; if (!S.some((s) => Math.abs(s.t[0] * t[1] - s.t[1] * t[0]) < 0.3)) S.push({ p, t }); }
      if (S.length < 2) return null; const [a, b] = S, den = a.t[0] * b.t[1] - a.t[1] * b.t[0], u = ((b.p[0] - a.p[0]) * b.t[1] - (b.p[1] - a.p[1]) * b.t[0]) / den, q = [a.p[0] + a.t[0] * u, a.p[1] + a.t[1] * u]; return Math.hypot(q[0] - h.x, q[1] - h.z) < 9 ? q : null;
    }
    _loteClick(h) {
      const t = this.tool; if (!this.mundo.propia(h.x, h.z)) { this.aviso('Terreno sin comprar: usa «Comprar terreno»'); return; }
      if (this._entera()) { this.lotePts = [{ x: h.x, z: h.z }]; if (!this._lotePolys(null).length) { this.lotePts = []; this.aviso('Haz clic dentro de una manzana cerrada por calles y con terreno libre'); return; } this._loteCerrar(); this.lotePts = []; this._cursor(); return; }
      if (this._cuentagotas) { /* cuentagotas: copia los ajustes del lote donde haces clic al panel */
        const p0 = this.manz.parcelaEn(h.x, h.z); this._cuentagotas = false; const bt = $('rzGota'); if (bt) bt.classList.remove('act');
        if (!p0 || !p0.zona) { this.aviso('Ahí no hay un lote zonificado'); return; }
        const r = p0.reg | 0, set = (id, v) => { if ($(id)) $(id).value = v; };
        set('rzDens', p0.dens || 1); set('rzPisos', r & 3); set('rzParq', (r >> 2) & 3); set('rzVerde', (r >> 4) & 3); set('rzRetr', (r >> 6) & 3); set('rzHuella', (r >> 8) & 3); set('rzSocio', p0.estilo & 3);
        $('rzIng').querySelectorAll('button').forEach((x) => x.classList.toggle('act', +x.dataset.i === (p0.estilo & 3))); this.aviso('Ajustes copiados del lote'); this._cursor(); return; }
      if (t.m !== 'quitar' && t.m !== 'editar') h = this._loteSnap(h, this.lotePts.length);
      if (t.m === 'quitar') { /* derriba el edificio (si lo hay), borra el lote a mano o quita la zona de una parcela clásica */
        const p0 = this.manz.parcelaEn(h.x, h.z); if (!p0) { this.aviso('Aquí no hay ningún lote'); return; }
        this._quitarZona(h.x, h.z, 0, [p0]);
        if (p0.manual) { const r = this.manz.quitarLote(h.x, h.z); if (!r.n) { this.aviso(r.motivo); return; } }
        this.edificios.dirtyOverlay = true; this.aviso('Lote quitado'); return; }
      if (t.m === 'editar') { /* aplica las reglas del panel al lote bajo el cursor; si tenía edificio, se reconstruye */
        const p0 = this.manz.parcelaEn(h.x, h.z); if (!p0 || !p0.zona) { this.aviso('Haz clic dentro de un lote ya zonificado'); return; }
        const zona = +$('rzZona').value || p0.zona; if (p0.lote || p0.estado !== 'vacio') this._quitarZona(h.x, h.z, 0, [p0]);
        const ch = this.manz.pintarParcelas([p0], zona, +$('rzDens').value, this._estZona(zona)); this.edificios.dirtyOverlay = true; for (const p of ch) { const P = p.poly; this.arboles.removeIf((tx, tz, o) => o === 0 && V3.insidePoly(P, tx, tz)); } this.aviso('Lote actualizado'); return; }
      const pts = this.lotePts;
      if (t.m === 'poly') { if (pts.length >= 3 && Math.hypot(h.x - pts[0].x, h.z - pts[0].z) < 4) { this._loteCerrar(); return; } pts.push({ x: h.x, z: h.z }); }
      else { pts.push({ x: h.x, z: h.z }); if (pts.length === (t.m === 'hilera' ? 2 : 3)) { this._loteCerrar(); return; } }
      this._cursor();
    }
    _loteCerrar() {
      const polys = this._lotePolys(null), t = this.tool; if (!polys.length) return;
      let n = 0, motivo = '', cambiadas = []; const zona = t.zona || +$('rzZona').value, dens = +$('rzDens').value, est = this._estZona();
      for (const poly of polys) { const r = this.manz.añadirLotes([poly], zona, dens, est); if (r.n) { n += r.n; cambiadas = cambiadas.concat(r.cambiadas); } else if (!motivo) motivo = r.motivo || 'No se pudo crear el lote'; }
      if (!n) { this.aviso(motivo); if (t.m !== 'poly') this.lotePts.pop(); this._cursor(); return; }
      this.lotePts = []; this.edificios.dirtyOverlay = true; this.needCost = true;
      /* despeja los árboles naturales dentro de cada lote nuevo y a 3 m de su borde (las copas son grandes) */
      const dEdge = (P, x, z) => { let m = 1e9; for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], dx = B[0] - A[0], dz = B[1] - A[1], L2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - A[0]) * dx + (z - A[1]) * dz) / L2)); m = Math.min(m, Math.hypot(x - A[0] - u * dx, z - A[1] - u * dz)); } return m; };
      const ok = cambiadas.filter((q) => q.manual && q.estado === 'vacio').map((q) => q.poly); /* solo los lotes nuevos: recorrer todos los lotes del mapa por cada clic era lentísimo en ciudades grandes */
      this.arboles.removeIf((tx, tz, o, s) => o === 0 && ok.some((P) => V3.insidePoly(P, tx, tz) || dEdge(P, tx, tz) < 6 * s)); this.arboles.dirty = true;
      this.aviso(n === 1 ? 'Lote creado' : n + ' lotes creados' + (n < polys.length ? ' (' + (polys.length - n) + ' no valían: ' + motivo.toLowerCase() + ')' : '')); this._cursor();
    }
    /* aplica los ajustes actuales del panel a todos los lotes marcados que aún no tienen edificio */
    _aplicarPendientes() {
      const M = this.manz, ch = []; let n = 0; for (const p of M.parcelas) if (p.zona && p.estado === 'vacio') { M._pintarParcela(p, p.zona, +$('rzDens').value || 1, this._estZona(p.zona), ch); n++; }
      this.edificios.dirtyOverlay = true; this.aviso(n ? n + ' lotes pendientes actualizados con los ajustes del panel' : 'No hay lotes pendientes (marcados y sin edificio)');
    }
    setNivel(n) { this.nivelVia = Math.max(-1, Math.min(3, n | 0)); if (this.nivelVia) { this.altVia = this.nivelVia > 0 ? 6.5 : 9; $('altVia').value = this.altVia; } $('altVia').disabled = !this.nivelVia; $('planoVia').disabled = !!this.nivelVia; if (this.nivelVia) { this.planoVia = false; $('planoVia').checked = false; } document.querySelectorAll('#nivelVia button[data-n]').forEach((b) => b.classList.toggle('act', +b.dataset.n === this.nivelVia)); if (this.dragVia && this.dragVia.b) this._previewVia(); else if (this.viaPts.length && this.hoverPt) this._previewMulti(this.hoverPt); }
    /* carriles 2/4/6/8: cambia el perfil de la herramienta por uno derivado con el mismo estilo (aceras, parqueo, ciclovía, mediana) */
    setCarriles(n) {
      if (!this.tool || this.tool.k !== 'via') return; const base = this.tool.base || this.tool.tipo, id = V3.perfilCarriles(base, n);
      this.tool = Object.assign({}, this.tool, { tipo: id, base }); this._marcaCarriles(); this._viaFin();
      const tp = V3.TIPOS_VIA[id]; this.aviso(tp.nombre + ' · ancho ' + (tp.hw * 2).toFixed(1) + ' m');
    }
    _marcaCarriles() {
      const g = $('carrilesVia'), t = this.tool; if (!g) return; const tp = t && t.k === 'via' ? V3.TIPOS_VIA[t.tipo] : null, ok = !!tp && tp.cls === 'via' && tp.carriles > 0 && !!tp.franjas;
      g.classList.toggle('oculto', !ok); if (ok) { const uno = !!tp.unico || !tp.carrilesB.length || !tp.carrilesF.length; g.querySelectorAll('button[data-c]').forEach((b) => { const c = +b.dataset.c; b.classList.toggle('oculto', uno ? c > 4 : c === 1 || c === 3); b.classList.toggle('act', c === tp.carriles); }); } /* un sentido: 1 a 4 carriles; dos sentidos: 2, 4, 6 u 8 */
    }
    /* rotonda: clic en el centro y otro clic (o arrastrar) para el radio */
    _rotondaOpts() { return { nivel: this.nivelVia | 0, alt: this.altVia, plano: false, pu: this.puVia }; }
    _rotondaPrev(c, h) {
      const R = Math.hypot(h.x - c.x, h.z - c.z), plan = this.calles.planRotonda(c.x, c.z, R, this.tool.tipo, this._rotondaOpts()); this._ghost(plan, h);
      const el = $('costo'); el.classList.remove('oculto'); const ok = plan.ok && this.sim.puede(plan.costo);
      el.textContent = plan.ok ? 'Rotonda · radio ' + Math.round(R) + ' m · ' + V3.fmtMoney(plan.costo) : (plan.razon || 'No válido'); el.classList.toggle('mal', !ok);
      if (this._lastScreen) { el.style.left = this._lastScreen.x + 'px'; el.style.top = this._lastScreen.y + 'px'; }
    }
    /* con la herramienta de rotonda, un clic sobre un cruce lo convierte; arrastrar desde él sigue eligiendo el radio a mano */
    _cruceEn(h) { const n = h && !(this.nivelVia | 0) ? this.calles.nodeAt(h.x, h.z, 'via', 12) : null; return n && n.segs.size >= 3 ? n : null; }
    _convertirPrev(h) {
      const n = this._cruceEn(h), el = $('costo'); if (!n) { if (this._convV) { this._convV = null; this._hideGhost(); el.classList.add('oculto'); } return; }
      const v = this.calles.version + '/' + n.id; if (this._convV !== v) { this._convV = v; this._convP = this.calles.planConvertir(n.id); this._convD = this._derribarPorVia(this._convP, true); this._ghost(this._convP, { x: n.x, z: n.z, y: this.mundo.heightAt(n.x, n.z) }); }
      const plan = this._convP; el.classList.remove('oculto'); el.textContent = plan.ok ? 'Clic: convertir en rotonda · radio ' + plan.R + ' m · ' + V3.fmtMoney(plan.costo) + (this._convD > 0 ? ' · derriba ' + this._convD + (this._convD === 1 ? ' edificio' : ' edificios') : '') : (plan.razon || 'No válido'); el.classList.toggle('mal', !plan.ok || this._convD < 0 || !this.sim.puede(plan.costo));
      if (this._lastScreen) { el.style.left = this._lastScreen.x + 'px'; el.style.top = this._lastScreen.y + 'px'; }
    }
    _rotondaHacer(c, R, tipo) {
      const t = tipo || this.tool.tipo, o = this._rotondaOpts(), plan = this.calles.planRotonda(c.x, c.z, R, t, o);
      if (!plan.ok) { this.aviso(plan.razon || 'No se puede hacer la rotonda ahí'); return; }
      if (!this.sim.puede(plan.costo)) { this.aviso('No tienes Ⓥ suficiente'); return; }
      if (this._derribarPorVia(plan, true) < 0) return;
      const foto = this._foto(plan.costo); this.sim.gasto(plan.costo); this._derribarPorVia(plan);
      this.calles.hacerRotonda(c.x, c.z, R, t, o); this.manz.recalc(); this.edificios.dirtyOverlay = true;
      this._obraLista('rotonda', foto);
      this.aviso(tipo ? 'Cruce convertido en rotonda' : 'Rotonda construida: traza las calles hasta su anillo para conectarlas');
    }
    /* mover un cruce: arrastra el nodo; las calles unidas lo siguen */
    /* intercambios de autopista */
    _icTam(d) { const L = [0.4, 0.5, 0.6, 0.8, 1], i = Math.max(0, L.indexOf(this.icEsc)) + d; this.icEsc = L[Math.max(0, Math.min(L.length - 1, i))]; if (this._icPend) this.hoverPt = this._icPend; this._interPrev(); }
    _icGiro(d) { const a = this.icRot == null ? (this._ultAng || 0) : this.icRot; this.icRot = a + d * Math.PI / 12; if (this._icPend) this.hoverPt = this._icPend; this._interPrev(); }
    _icBarra() {
      if (this._icB) return; const d = document.createElement('div'); d.id = 'icBarra'; this._icB = d;
      d.innerHTML = '<button data-a="g-" title="Girar a la izquierda (R)">⟲</button><button data-a="g+" title="Girar a la derecha (T)">⟳</button><button data-a="auto" title="Alinear sola con una autopista cercana">Auto</button><button data-a="t-" title="Más pequeño ([)">−</button><span id="icTam">60%</span><button data-a="t+" title="Más grande (])">+</button><button data-a="ok" class="ok" title="Construir aquí">✓ Construir</button>';
      document.body.appendChild(d);
      d.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
        if (a === 'g-') this._icGiro(-1); else if (a === 'g+') this._icGiro(1); else if (a === 'auto') { this.icRot = null; if (this._icPend) this.hoverPt = this._icPend; this._interPrev(); }
        else if (a === 't-') this._icTam(-1); else if (a === 't+') this._icTam(1);
        else if (a === 'ok') { const h = this._icPend || this.hoverPt; if (h && this.tool && this.tool.k === 'inter') { this._icPend = null; this._interHacer(h); } else this.aviso('Toca el mapa para elegir dónde va el intercambio'); } });
      addEventListener('keydown', (e) => { if (!this.tool || this.tool.k !== 'inter') return; if (e.key === 'r' || e.key === 'R') this._icGiro(-1); else if (e.key === 't' || e.key === 'T') this._icGiro(1); });
      setInterval(() => { const on = !!(this.tool && this.tool.k === 'inter'); d.style.display = on ? 'flex' : 'none'; if (on) { const t = document.getElementById('icTam'); if (t) t.textContent = Math.round((this.icEsc || 0.6) * 100) + '%'; } else this._icPend = null; }, 250);
    }
    _interPrev() {
      const h = this.hoverPt, el = $('costo'); if (!h) return; const plan = this.calles.planIntercambio(this.tool.tipo, h.x, h.z, this.icEsc, this.icRot); const tt = this.tool.tipo; if (plan.ang != null) this._ultAng = plan.ang; this.tool.tipo = 'rampa'; this._ghost(plan, h); this.tool.tipo = tt;
      el.classList.remove('oculto'); const ok = plan.ok && this.sim.puede(plan.costo); el.textContent = plan.ok ? V3.INTERCAMBIOS[tt].nombre + ' · ' + Math.round((this.icEsc || 0.6) * 100) + '% · ' + (plan.libre ? (plan.alineado ? 'se alinea con tu autopista' : 'giro ' + Math.round(((plan.ang * 180 / Math.PI) % 360 + 360) % 360) + '°') : 'sobre la autopista') + ' · ' + V3.fmtMoney(plan.costo) : plan.razon; el.classList.toggle('mal', !ok);
      if (this._lastScreen) { el.style.left = this._lastScreen.x + 'px'; el.style.top = this._lastScreen.y + 'px'; }
    }
    _interHacer(h) {
      const plan = this.calles.planIntercambio(this.tool.tipo, h.x, h.z, this.icEsc, this.icRot); if (!plan.ok) { this.aviso(plan.razon); return; }
      if (!this.sim.puede(plan.costo)) { this.aviso('No tienes Ⓥ suficiente'); return; }
      if (this._derribarPorVia(plan, true) < 0) return;
      const snap = { c: this.calles.toSave(), d: this.sim.dinero }; this.sim.gasto(plan.costo); this._derribarPorVia(plan);
      this.calles.hacerIntercambio(plan); this.manz.recalc(); this.edificios.dirtyOverlay = true; this._hideGhost(); $('costo').classList.add('oculto');
      this._undoPush('intercambio', () => { this.calles.fromSave(snap.c); this.calles.rebuild(); this.manz.recalc(); this.sim.dinero = snap.d; this.edificios.dirtyOverlay = true; });
      this.aviso(plan.conectados ? 'Intercambio construido y conectado a ' + plan.conectados + ' vía' + (plan.conectados > 1 ? 's' : '') + '.' : 'Intercambio construido. Acércalo a una autopista o calle abierta para que se conecte solo, o prolonga sus extremos.');
    }
    /* isleta del cruce: clic para cerrarla (cada calle se une solo a los carriles de su lado) o abrirla (se puede doblar a los dos lados) */
    _semaforoHacer(pl) { const foto = this._foto(pl.costo); this.sim.gasto(pl.costo); this.calles.semaforo(pl.nid, true); this._obraLista('semáforo', foto); this.aviso('Semáforo puesto'); }
    /* herramienta 🚦: clic en un cruce para poner o quitar el semáforo */
    _semaforoClic(h) {
      const C = this.calles, n = C.nodeAt(h.x, h.z, 'via', 14); if (!n || n.segs.size < 3) { this.aviso('Haz clic en un cruce'); return; }
      if (n.sem === 1) { const foto = this._foto(0); C.semaforo(n.id, false); this._obraLista('semáforo', foto); this.aviso(C.semNodes.has(n.id) ? 'Este cruce lleva semáforo porque llega una avenida (4 o más carriles) o un tranvía' : 'Semáforo quitado: vuelve a ser cruce con altos'); return; }
      const pl = C.planSemaforo(n.id); if (!pl.ok) { this.aviso(pl.razon); return; } if (!this.sim.puede(pl.costo)) { this.aviso('No tienes Ⓥ suficiente'); return; } this._semaforoHacer(pl);
    }
    _isletaClic(h) {
      const C = this.calles, n = C.nodeAt(h.x, h.z, 'via', 16), E = n && C.ejeIsleta(n); if (!E) { this.aviso('Haz clic en un cruce de una avenida con isleta en el medio'); return; }
      const foto = this._foto(0), cerr = C.isletas.has(n.id); n.isl = cerr ? 1 : 2; C.rebuild(); this._obraLista('isleta', foto);
      this.aviso(cerr ? 'Isleta abierta: se puede doblar hacia los dos lados' : 'Isleta cerrada: cada calle se une solo a los carriles de su lado');
    }
    _moverIni(h) {
      const C = this.calles, n = C.nodeAt(h.x, h.z, 'via', 10) || C.nodeAt(h.x, h.z, 'rail', 10) || C.nodeAt(h.x, h.z, 'auto', 10);
      if (!n) { this.aviso('Haz clic sobre un cruce o un extremo de calle para moverlo'); this.mov = null; return; }
      this.mov = { n, plan: null };
    }
    _moverArr(h) {
      if (!this.mov) return; const plan = this.calles.planMover(this.mov.n.id, h.x, h.z); this.mov.plan = plan;
      const sg = this.calles.segs.get([...this.mov.n.segs][0]), tt = this.tool.tipo; this.tool.tipo = sg.tipo; this._ghost(plan, h); this.tool.tipo = tt;
      const el = $('costo'); el.classList.remove('oculto'); const ok = plan.ok && this.sim.puede(plan.costo);
      el.textContent = plan.ok ? 'Mover cruce · ' + V3.fmtMoney(plan.costo) : (plan.razon || 'No válido'); el.classList.toggle('mal', !ok);
      if (this._lastScreen) { el.style.left = this._lastScreen.x + 'px'; el.style.top = this._lastScreen.y + 'px'; }
    }
    _moverFin() {
      const m = this.mov; this.mov = null; this._hideGhost(); $('costo').classList.add('oculto'); if (!m || !m.plan) return;
      const plan = m.plan; if (!plan.ok) { this.aviso(plan.razon || 'No se puede mover ahí'); return; }
      if (!this.sim.puede(plan.costo)) { this.aviso('No tienes Ⓥ suficiente'); return; }
      if (this._derribarPorVia(plan, true) < 0) return;
      const foto = this._foto(plan.costo); this.sim.gasto(plan.costo); this._derribarPorVia(plan);
      this.calles.mover(plan); this.manz.recalc(); this.edificios.dirtyOverlay = true;
      this._obraLista('mover', foto);
    }
    setModoVia(mo) { this.viaModo = mo; this._viaFin(); document.querySelectorAll('#nivelVia button[data-m]').forEach((b) => b.classList.toggle('act', b.dataset.m === mo)); }
    /* deshacer por paso: quita el último punto pendiente; si no queda ninguno, cancela el trazo */
    _viaAtras() { if (this.viaPts.length > 1) { this.viaPts.pop(); this._hideGhost(); $('costo').classList.add('oculto'); this.aviso('Punto quitado'); } else this._viaFin(); this._cursor(); }
    _viaFin() { this._parRef = null; this._gridG = null; this.viaPlanoY = null; this.viaPts = []; this.dragVia = null; this._hideGhost(); $('costo').classList.add('oculto'); this._cursor(); }
    setTool(t) { this._cuentagotas = false; if (this.calles && this.calles.mostrarPuntosBorde) this.calles.mostrarPuntosBorde(!!t && t.k === 'lote'); if ($('rzGota')) $('rzGota').classList.remove('act'); if (this._dpm) this._dpm.visible = false; if (this.ambiente) this.ambiente.mostrarDistritos(!!(t && t.k === 'distrito')); if (this.tool && this.tool.k === 'bus' && !(t && t.k === 'bus' && t.tipo === this.tool.tipo) && this.transporte) this.transporte.terminar(); const t0 = t; if (t && t.k === 'lote' && (t.forma || t.tipo)) { /* la forma y el tipo de zona se eligen por separado y se recuerdan */ const pend = t.tipo ? V3.TIPOS_ZONA[t.tipo] : null; if (t.forma) this._forma = t.forma; if (t.tipo) this._tipo = t.tipo; const Z = V3.TIPOS_ZONA[this._tipo || 1], fm = this._forma || 'hilera'; t = { k: 'lote', m: fm, zona: Z.zona, tipoN: this._tipo || 1, nombre: Z.n }; this._mezclaPend = pend; if (pend && !t0.forma) { this.aviso(Z.n + ': haz clic al inicio y al final del frente junto a la calle y se crea una franja de lotes.'); const e = $('rzDens'); if (e && Z.dens) e.value = Z.dens; } }
      if (this.servicios && this.servicios.parqueReset) this.servicios.parqueReset(); this.tool = t; this._marcaCarriles(); this.mov = null; this.lotePts = []; this._mostrarReglas(t); if (this._mezclaPend && $('rzSec')) { $('rzSec').value = this._mezclaPend.sec; if (this._mezclaPend.sec) $('rzPct').value = this._mezclaPend.pct; this._mezclaPend = null; } { const v = !!(t && t.k === 'lote'); if (this.edificios && this.edificios.verParcelas !== v) { this.edificios.verParcelas = v; this.edificios.dirtyOverlay = true; } } const nv = $('nivelVia'); if (nv) nv.classList.toggle('oculto', !(t && t.k === 'via')); this.dragVia = null; this.viaPts = []; if (this.cur) this.cur.visible = !!t && !!this.hoverPt; if (this.servicios && !(t && (t.k === 'servicio' || t.k === 'modulo'))) this.servicios.ocultarFantasma(); if (t) this._cursor(); else if (this.anillos) this.anillos.visible = false; $('costo').classList.add('oculto'); this._hideGhost(); if (!t) document.querySelectorAll('#nivel3 .tile,#riel .cir,#nivel2 .cir').forEach((e) => e.classList.remove('act')); }
    _toolDown(p) { const h = this._pick(p); if (!h) { V3.Horizonte.tocar(p); return; } this.tool._a = h; this.tool._lastPaint = null; if (this.tool.k === 'parque') { this.servicios.parqueDown(h); return; } if (this.tool.k === 'lote') return;
      if (this.tool.k === 'via') { if (this.viaModo === 'mover') { this._moverIni(h); return; } if (this.viaModo === 'isleta') { this._isletaClic(h); return; } if (this.viaModo === 'semaforo') { this._semaforoClic(h); return; } if (!this.viaPts.length) this.dragVia = { a: h }; } else { this._pincelIni(); this._toolApply(h, true); } }
    _toolDrag(p) { const h = this._pick(p); if (!h) return; const t = this.tool; if (t.k === 'parque') { this.servicios.parqueDrag(h); return; } if (t.k === 'lote') return;
      if (t.k === 'via' && this.viaModo === 'mover') { if (this.mov) this._moverArr(h); return; } if (t.k === 'via' && (this.viaModo === 'isleta' || this.viaModo === 'semaforo')) return;
      if (t.k === 'via' && this.dragVia) { this.dragVia.b = h; this._previewVia(); }
      else this._toolApply(h, false); }
    _toolHover() { if (this.tool && this.tool.k === 'inter') this._interPrev(); if (this.tool && this.tool.k === 'via' && this.viaPts.length && this.hoverPt) this._previewMulti(this.hoverPt); else if (this.tool && this.tool.k === 'via' && this.viaModo === 'rotonda' && !this.dragVia) this._convertirPrev(this.hoverPt); this._cursor(); }
    /* puntero visible: anillo con cruz pegado al terreno, del tamaño del pincel o del ancho de la vía */
    _cursor() {
      const t = this.tool; let h = this.hoverPt; const esVia = !!t && t.k === 'via';
      if (V3.Mover && V3.Mover.cursor(this, t, h)) return;
      if (this.servicios) { if (t && t.k === 'servicio' && h) { if (this.cur) this.cur.visible = false; if (this.anillos) this.anillos.visible = false; this.servicios.mostrarFantasma(h, this.servicios.def(t.s)); return; } if (t && t.k === 'parque') { if (this.cur) this.cur.visible = false; if (this.anillos) this.anillos.visible = false; if (h) this.servicios.parqueFantasma(h); else this.servicios.ocultarFantasma(); return; } if (t && t.k === 'modulo' && h) { if (this.cur) this.cur.visible = false; if (this.anillos) this.anillos.visible = false; this.servicios.mostrarFantasmaMod(h, t); return; } this.servicios.ocultarFantasma(); }
      if (this.anillos && !esVia) this.anillos.visible = false;
      if (esVia) this._anillosNodos();
      const sn = esVia && h ? this._snapNodo(h) : null; if (sn) h = { x: sn.x, z: sn.z, y: this.mundo.heightAt(sn.x, sn.z) };
      if (!this.cur) { this.cur = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthTest: false, side: T.DoubleSide })); this.cur.renderOrder = 30; this.cur.frustumCulled = false; this.scene.add(this.cur); }
      this._previewDemoler(t, h);
      if (!t || !h) { this.cur.visible = false; return; }
      let r = 6, c = new T.Color(V3.PAL.c_7fe0d3);
      if (t.k === 'via') { const tp = V3.TIPOS_VIA[t.tipo]; r = Math.max(4, (tp ? tp.hw : 3) + 1.5); if (sn) { r *= 1.25; c = new T.Color(V3.PAL.c_bfeaff); } if (this.viaPts.length && this._viaOk === false) c = new T.Color(V3.PAL.c_ff6a5a); }
      else if (t.k === 'distrito') { r = 40; c = new T.Color(t.n ? V3.Ambiente.DCOL[(t.n - 1) % 6] : V3.PAL.c_ff8a7a); } else if (t.k === 'terreno') r = this.tamPincel || 26; else if (t.k === 'flora') r = (this.tamPincel || 28) / 2;
      else if (t.k === 'demoler' || t.k === 'destruir') { r = t.m === 'edificio' ? 5 : 9; c = new T.Color(V3.PAL.c_ff6a5a); }
      else if (t.k === 'lote') { r = 1.8; c = new T.Color(t.m === 'quitar' ? V3.PAL.c_ff8a7a : t.zona === 1 ? V3.PAL.c_9cff7a : t.zona === 2 ? V3.PAL.c_7cc0ff : t.zona === 3 ? V3.PAL.c_ffd966 : V3.PAL.c_fff2a8); }
      else if (t.k === 'inter') { r = 14; c = new T.Color(V3.PAL.c_c9a0ff); }
      else if (t.k === 'inspeccionar') { r = 3.5; c = new T.Color(V3.PAL.c_9fd8ff); }
      else if (t.k === 'nombrar') { r = 4; c = new T.Color(V3.PAL.c_ffe08a); }
      const mb = new V3.MB(), N = 40, w = Math.max(0.35, r * 0.06), m = this.mundo, y = (x, z) => m.heightAt(x, z) + 0.7;
      for (let i = 0; i < N; i++) { const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2; const P = (a, rr) => [h.x + Math.cos(a) * rr, 0, h.z + Math.sin(a) * rr]; const q = (a, rr) => { const v = P(a, rr); v[1] = y(v[0], v[2]); return v; }; mb.quad(q(a0, r - w), q(a1, r - w), q(a1, r), q(a0, r), c, 1, 1); }
      const k = Math.min(r * 0.45, 6), cw = w * 0.9; const seg = (x0, z0, x1, z1) => { const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, nx = -dz / l * cw, nz = dx / l * cw, n = 6; for (let i = 0; i < n; i++) { const f0 = i / n, f1 = (i + 1) / n, ax = x0 + dx * f0, az = z0 + dz * f0, bx = x0 + dx * f1, bz = z0 + dz * f1; mb.quad([ax - nx, y(ax, az), az - nz], [bx - nx, y(bx, bz), bz - nz], [bx + nx, y(bx, bz), bz + nz], [ax + nx, y(ax, az), az + nz], c, 1, 1); } };
      seg(h.x - k, h.z, h.x + k, h.z); seg(h.x, h.z - k, h.x, h.z + k);
      const vp = t.k === 'via' ? (this.viaPts.length ? this.viaPts : (this.dragVia && this.dragVia.a ? [this.dragVia.a] : [])) : [];
      if (vp.length) {
        const a = vp[vp.length - 1], g = new T.Color(V3.PAL.c_ffe27a), disc = (x, z, rr) => { const M = 20; for (let i = 0; i < M; i++) { const a0 = i / M * 6.2832, a1 = (i + 1) / M * 6.2832, V = (an) => [x + Math.cos(an) * rr, y(x + Math.cos(an) * rr, z + Math.sin(an) * rr), z + Math.sin(an) * rr]; mb.quad([x, y(x, z), z], V(a0), V(a1), [x, y(x, z), z], g, 1, 1); } };
        for (let q = 0; q < vp.length - 1; q++) disc(vp[q].x, vp[q].z, this.viaModo === 'curva' && q === 1 ? 1.6 : 2.2);
        disc(a.x, a.z, this.viaModo === 'curva' && vp.length === 2 ? 1.8 : 3.2); disc(h.x, h.z, 2.2);
        const dx = h.x - a.x, dz = h.z - a.z, L = Math.hypot(dx, dz);
        if (L > 6) { const ux = dx / L, uz = dz / L, gw = 0.3, step = 5; for (let d = 3.2; d < L - 2.2; d += step) { const d1 = Math.min(d + step * 0.55, L - 2.2), ax = a.x + ux * d, az = a.z + uz * d, bx = a.x + ux * d1, bz = a.z + uz * d1, nx = -uz * gw, nz = ux * gw; mb.quad([ax - nx, y(ax, az) + 0.1, az - nz], [bx - nx, y(bx, bz) + 0.1, bz - nz], [bx + nx, y(bx, bz) + 0.1, bz + nz], [ax + nx, y(ax, az) + 0.1, az + nz], g, 1, 1); } }
      }
      if (esVia && this.viaPts.length) { /* guías de ángulo desde el último nodo: continuación y perpendicular a las vías que llegan ahí */
        const A = this.viaPts[this.viaPts.length - 1], gs = this._guias(A), gc = new T.Color(V3.PAL.c_6ec6ff), ga = new T.Color(V3.PAL.c_eaf7ff);
        for (const g of gs) { const act = this._guiaAct && Math.abs(this._guiaAct.dx * g.dx + this._guiaAct.dz * g.dz) > 0.9998 && this._guiaAct.dx * g.dx + this._guiaAct.dz * g.dz > 0, col = act ? ga : gc, gw = act ? 0.36 : 0.2, LL = 90;
          for (let d = 4; d < LL; d += 6) { const ax = A.x + g.dx * d, az = A.z + g.dz * d, bx = A.x + g.dx * (d + 3.2), bz = A.z + g.dz * (d + 3.2), nx = -g.dz * gw, nz = g.dx * gw; mb.quad([ax - nx, y(ax, az), az - nz], [bx - nx, y(bx, bz), bz - nz], [bx + nx, y(bx, bz), bz + nz], [ax + nx, y(ax, az), az + nz], col, 1, 1); } }
      }
      const dashL = (x0, z0, x1, z1, c, gw, st, on) => { const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); if (L < 1) return; const ux = dx / L, uz = dz / L, nx = -uz * gw, nz = ux * gw; for (let d = 0; d < L; d += st) { const d1 = Math.min(d + on, L), ax = x0 + ux * d, az = z0 + uz * d, bx = x0 + ux * d1, bz = z0 + uz * d1; mb.quad([ax - nx, y(ax, az) + 0.1, az - nz], [bx - nx, y(bx, bz) + 0.1, bz - nz], [bx + nx, y(bx, bz) + 0.1, bz + nz], [ax + nx, y(ax, az) + 0.1, az + nz], c, 1, 1); } };
      if (esVia && this.viaModo === 'grid' && this.viaPts.length === 2 && this._gridG) for (const [a, b] of this._gridG.lines) dashL(a.x, a.z, b.x, b.z, new T.Color(V3.PAL.c_8ff0a4), 0.4, 8, 5);
      if (esVia && !this.viaPts.length && this.parDist && t.tipo !== 'rail' && this.viaModo !== 'grid' && this.hoverPt) { const p = this._paralela(this.hoverPt, 16); if (p) { const D = this.parDist; dashL(p.a.x + p.nx * D - p.ux * 30, p.a.z + p.nz * D - p.uz * 30, p.b.x + p.nx * D + p.ux * 30, p.b.z + p.nz * D + p.uz * 30, new T.Color(p.cost < 8 ? V3.PAL.c_ffe27a : V3.PAL.c_b89f4a), 0.35, 9, 5); } }
      this._mbPrev = mb;       if (t.k === 'lote' && t.m !== 'quitar') this._lotePreview(dashL, h, T);
      this.cur.geometry.dispose(); this.cur.geometry = mb.geometry(); this.cur.visible = true;
    }
    _anguloTxt(a, h) { return (this._imanAct ? '🧲 ' + this._imanAct + ' · ' : '') + this._anguloTxt0(a, h) + (this.snapPaso || this.shift ? '🧲 ' + (this.shift && !this.snapPaso ? 15 : this.snapPaso) + '° · ' : ''); }
    _anguloTxt0(a, h) { const gs = this._guias(a); if (!gs.length) return ''; const dx = h.x - a.x, dz = h.z - a.z, L = Math.hypot(dx, dz) || 1; let best = 180; for (const g of gs) best = Math.min(best, Math.acos(Math.max(-1, Math.min(1, (dx * g.dx + dz * g.dz) / L))) * 180 / Math.PI); const n = this.calles.nodeAt(a.x, a.z, 'via', 3); let ang = null; if (n) { for (const sid of n.segs) { const s = this.calles.segs.get(sid), o = this.calles.nodes.get(s.a === n.id ? s.b : s.a), ex = o.x - n.x, ez = o.z - n.z, d = Math.acos(Math.max(-1, Math.min(1, (dx * ex + dz * ez) / (L * (Math.hypot(ex, ez) || 1))))) * 180 / Math.PI; ang = ang == null ? d : Math.min(ang, d); } } return ang == null ? '' : Math.round(ang) + '° · '; }
    /* nodo más cercano al puntero (imán de 9 m, como el plan) */
    _snapNodo(h) {
      const rail = !!this.tool && this.tool.tipo === 'rail', C = this.calles;
      const n = rail ? C.nodeAt(h.x, h.z, 'rail', 9) : (C.nodeAt(h.x, h.z, 'via', 9) || C.nodeAt(h.x, h.z, 'auto', 9) || C.nodeAt(h.x, h.z, 'rail', 9));
      if (n) return Object.assign(n, { _im: 'cruce' });
      const s = C.segNear(h.x, h.z, rail ? 'rail' : 'via', 7, this.nivelVia | 0); /* también a cualquier punto de una calle: intersección en T */
      if (s && s.q.t > 0.04 && s.q.t < 0.96) return { x: s.q.x, z: s.q.z, seg: s.seg.id, _im: 'calle' };
      if (!rail && !(this.nivelVia | 0)) { const a = C.nodeAt(h.x, h.z, 'auto', 16); if (a) return Object.assign(a, { _im: 'autopista' }); const e = C.segNear(h.x, h.z, 'auto', 3, 0); if (e) return { x: e.q.x, z: e.q.z, seg: e.seg.id, _im: 'autopista' }; } /* enlace con la autopista */
      return null;
    }
    /* punto ya ajustado: nodo/calle > línea paralela a una calle (distancia de manzana) */
    _snapPt(h) {
      if (!h) return h; this._imanAct = null;
      const n = this._snapNodo(h); if (n) { this._imanAct = n._im; return { x: n.x, z: n.z, y: this.mundo.heightAt(n.x, n.z), snap: true, seg: n.seg }; }
      if (!this.viaPts.length && this.parDist && this.tool && this.tool.tipo !== 'rail' && this.viaModo !== 'grid') { const p = this._paralela(h, 8); if (p) { this._imanAct = 'paralela'; return { x: p.x, z: p.z, y: this.mundo.heightAt(p.x, p.z), snap: true, par: p }; } }
      return h;
    }
    _paralela(h, tol) {
      const D = this.parDist; if (!D) return null; let best = null;
      for (const s of this.calles.segs.values()) {
        if (V3.TIPOS_VIA[s.tipo].cls !== 'via' || (s.nivel | 0) !== (this.nivelVia | 0)) continue;
        const a = this.calles.nodes.get(s.a), b = this.calles.nodes.get(s.b), dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz); if (L < 20) continue;
        const ux = dx / L, uz = dz / L, nx = -uz, nz = ux, al = (h.x - a.x) * ux + (h.z - a.z) * uz, pr = (h.x - a.x) * nx + (h.z - a.z) * nz;
        if (al < -30 || al > L + 30) continue; const cost = Math.abs(Math.abs(pr) - D); if (cost > tol) continue;
        if (!best || cost < best.cost) { const sd = pr >= 0 ? 1 : -1; best = { cost, x: a.x + ux * al + nx * sd * D, z: a.z + uz * al + nz * sd * D, ux, uz, nx: nx * sd, nz: nz * sd, a, b, L }; }
      }
      return best;
    }
    /* cuadrícula: rectángulo A-B (ancho) + largo, partido en manzanas de ~parDist m */
    _gridLines(P, h) {
      if (P.length < 2) return null;
      const A = P[0], B = P[1], wx = B.x - A.x, wz = B.z - A.z, W = Math.hypot(wx, wz); if (W < 20) return null;
      const ux = wx / W, uz = wz / W, nx = -uz, nz = ux, pr = (h.x - A.x) * nx + (h.z - A.z) * nz, Lg = Math.abs(pr); if (Lg < 20) return null;
      const sd = pr >= 0 ? 1 : -1, bk = this.parDist || 96, nu = Math.max(1, Math.round(W / bk)), nv = Math.max(1, Math.round(Lg / bk)), lines = [];
      const pt = (u, v) => { const x = A.x + ux * u + nx * sd * v, z = A.z + uz * u + nz * sd * v; return { x, z, y: this.mundo.heightAt(x, z) }; };
      for (let j = 0; j <= nv; j++) lines.push([pt(0, Lg * j / nv), pt(W, Lg * j / nv)]);
      for (let i = 0; i <= nu; i++) lines.push([pt(W * i / nu, 0), pt(W * i / nu, Lg)]);
      return { lines, W, Lg, nu, nv, bk };
    }
    _grid(P) {
      const g = this._gridLines([P[0], P[1]], P[2]); if (!g) { this.aviso('Cuadrícula demasiado pequeña'); return; }
      const foto = this._foto(0); let ok = 0; for (const [a, b] of g.lines) { const c = this._trazarMulti([a, b], true); if (c) { ok++; foto.k += c; } }
      this.calles.rebuild(); this.manz.recalc(); if (ok) this._obraLista('cuadrícula', foto); else this._derr = null; this.edificios.dirtyOverlay = true; this.aviso(ok + ' de ' + g.lines.length + ' calles de la cuadrícula trazadas');
    }
    /* círculos en todos los nodos mientras la herramienta de vías está activa (como CS1) */
    _anillosNodos() {
      if (!this.anillos) { this.anillos = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, depthTest: false, side: T.DoubleSide })); this.anillos.renderOrder = 25; this.anillos.frustumCulled = false; this.scene.add(this.anillos); this._ringVer = -1; }
      this.anillos.visible = true; if (this._ringVer === this.calles.version) return; this._ringVer = this.calles.version;
      const mb = new V3.MB(), c = new T.Color(V3.PAL.c_6ec6ff), m = this.mundo, N = 18;
      for (const n of this.calles.nodes.values()) {
        /* solo extremos y cruces; los nodos de paso de una curva (2 tramos iguales) no llevan aro, y tampoco los de puentes o túneles */
        const L = [...n.segs].map((sid) => this.calles.segs.get(sid)).filter(Boolean); if (!L.length) continue;
        if (L.every((q) => (q.nivel | 0) !== 0)) continue;
        if (L.length === 2 && L[0].tipo === L[1].tipo && !n.sem && !n.isl) continue; if (this.calles.entradas && this.calles.entradas.has(n.id)) continue;
        let hw = 2; for (const q of L) hw = Math.max(hw, V3.TIPOS_VIA[q.tipo].hw);
        const r = L.length >= 3 ? hw + 1.2 : Math.max(2.2, hw * 0.55), w = 0.28;
        for (let i = 0; i < N; i++) { const a0 = i / N * 6.2832, a1 = (i + 1) / N * 6.2832, Q = (a, rr) => { const x = n.x + Math.cos(a) * rr, z = n.z + Math.sin(a) * rr; return [x, m.heightAt(x, z) + 0.9, z]; }; mb.quad(Q(a0, r - w), Q(a1, r - w), Q(a1, r), Q(a0, r), c, 1, 1); }
      }
      this.anillos.geometry.dispose(); this.anillos.geometry = mb.empty ? new T.BufferGeometry() : mb.geometry();
    }
    /* direcciones guía en el punto A: continuación y perpendiculares de las vías que llegan a ese nodo */
    _guias(A) {
      const out = [], add = (dx, dz) => { const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; for (const g of out) if (g.dx * dx + g.dz * dz > 0.9986) return; out.push({ dx, dz }); };
      const n = this.calles.nodeAt(A.x, A.z, 'via', 3);
      if (n) for (const sid of n.segs) { const s = this.calles.segs.get(sid), o = this.calles.nodes.get(s.a === n.id ? s.b : s.a), dx = o.x - n.x, dz = o.z - n.z; add(dx, dz); add(-dx, -dz); add(-dz, dx); add(dz, -dx); }
      else { const s = this.calles.segNear(A.x, A.z, 'via', 1.5); if (s) { const a = this.calles.nodes.get(s.seg.a), b = this.calles.nodes.get(s.seg.b), dx = b.x - a.x, dz = b.z - a.z; add(-dz, dx); add(dz, -dx); } }
      if (this._parRef && this.viaPts.length && A === this.viaPts[0]) { add(this._parRef.ux, this._parRef.uz); add(-this._parRef.ux, -this._parRef.uz); }
      return out;
    }
    _toolUp(p, click) { const h = this._pick(p) || this.hoverPt; const t = this.tool; if (!t) return;
      if (t.k === 'perfil') { if (click && h) V3.PerfilVia.clic(h); return; }
      if (t.k === 'lote') { if (click && h) this._loteClick(h); return; } if (t.k === 'disenar') { if (click && h) V3.Disenador.toca(h); return; }
      if (t.k === 'parque') { if (this.servicios.parqueUp(click, h)) return; if (click && h) this.servicios.parqueClic(h); return; }
      if (t.k === 'via') {
        if (this.viaModo === 'isleta' || this.viaModo === 'semaforo') return;
        if (this.viaModo === 'mover') { if (this.mov) { if (this.mov.plan) this._moverFin(); else this.mov = null; } return; }
        if (!click && this.viaModo === 'rotonda' && this.dragVia && this.dragVia.a && !this.viaPts.length) { const hb = h || this.dragVia.b; if (hb) this._rotondaHacer(this.dragVia.a, Math.hypot(hb.x - this.dragVia.a.x, hb.z - this.dragVia.a.z)); this._viaFin(); return; }
        if (!click && this.dragVia && this.dragVia.a && !this.viaPts.length) { const hb = h || this.dragVia.b; let b = hb ? this._snapPt(hb) : null; if (b && !b.snap) b = this._ajustar(hb, this.dragVia.a); if (b) this._trazarVia(this.dragVia.a, b); this._viaFin(); return; } /* arrastre: recta de A a B como antes */
        this.dragVia = null; if (click && h) this._viaClick(h);
      }
    }
    /* ajusta el punto a pasos de 15° respecto al último nodo (Mayús) */
    _ajustar(h, o) {
      if (!h) return h;
      const P = this.viaPts; this._guiaAct = null; if (!P.length && !o) return h;
      const a = o || P[P.length - 1]; let dx = h.x - a.x, dz = h.z - a.z, L = Math.hypot(dx, dz); if (L < 1) return h;
      if (this.shift || this.snapPaso) { /* snap de grados: pasos fijos medidos desde la calle de la que sale (o desde el este si no hay) */
        const st = (this.snapPaso && !this.shift ? this.snapPaso : 15) * Math.PI / 180, gs = this._guias(a), ref = gs.length ? Math.atan2(gs[0].dz, gs[0].dx) : 0, an = ref + Math.round((Math.atan2(dz, dx) - ref) / st) * st; this._snapOn = true; const x = a.x + Math.cos(an) * L, z = a.z + Math.sin(an) * L; return { x, z, y: this.mundo.heightAt(x, z) }; }
      let best = null, bd = 0.1; /* ~6° de imán a las guías */
      for (const g of this._guias(a)) { const c = (dx * g.dx + dz * g.dz) / L; if (c > 0 && 1 - c < bd * bd / 2 + 1e-9 && Math.sqrt(2 * (1 - c)) < bd) { bd = Math.sqrt(2 * (1 - c)); best = g; } }
      if (best) { const d = dx * best.dx + dz * best.dz, x = a.x + best.dx * d, z = a.z + best.dz * d; this._guiaAct = best; return { x, z, y: this.mundo.heightAt(x, z) }; }
      return h;
    }
    _viaClick(h0) {
      if (!h0) return;
      const P = this.viaPts, mo = this.viaModo, cr = mo === 'rotonda' && !P.length ? this._cruceEn(h0) : null;
      if (cr) { const pl = this.calles.planConvertir(cr.id); this._convV = null; if (pl.ok) this._rotondaHacer({ x: pl.x, z: pl.z }, pl.R, pl.tipo); else this.aviso(pl.razon || 'No se puede convertir ese cruce'); this._viaFin(); return; }
      const sp = this._snapPt(h0), h = sp.snap ? sp : this._ajustar(h0);
      if (!P.length) { this._parRef = h.par ? { ux: h.par.ux, uz: h.par.uz } : null; P.push(h); this.viaPlanoY = Math.round(this.mundo.heightAt(h.x, h.z) * 10) / 10; return; }
      const last = P[P.length - 1];
      if (Math.hypot(h.x - last.x, h.z - last.z) < 4) { /* a menos de 4 m: solo un doble clic rápido termina; un toque suelto se ignora y no borra el trazo */
        const t = performance.now(), rapido = this._tViaClic && t - this._tViaClic < 400; this._tViaClic = t;
        if (rapido) { this._viaFin(); } else this.aviso('Muy cerca del último punto. Para terminar: Intro, ✓ o doble clic'); return; }
      this._tViaClic = performance.now();
      if (mo === 'rotonda') { this._rotondaHacer(P[0], Math.hypot(h.x - P[0].x, h.z - P[0].z)); this._viaFin(); return; }
      if (mo === 'grid') { P.push(h); if (P.length === 3) { this._grid(P); this._viaFin(); } return; }
      if (mo === 'curva' && P.length === 1) { P.push(h); return; }
      if (mo === 'curva') { this._trazarMulti(this._curva(P[0], P[1], h)); this.viaPts = [h]; }
      else { this._trazarMulti([last, h]); if (mo === 'recta') this._viaFin(); else this.viaPts = [h]; }
      this._hideGhost(); $('costo').classList.add('oculto');
    }
    /* curva de Bézier cuadrática A-C-B partida en nodos cada ~30 m */
    _curva(A, C, B) { const L = Math.hypot(C.x - A.x, C.z - A.z) + Math.hypot(B.x - C.x, B.z - C.z), n = Math.max(2, Math.min(40, Math.ceil(L / 30))), out = []; for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; const x = u * u * A.x + 2 * u * t * C.x + t * t * B.x, z = u * u * A.z + 2 * u * t * C.z + t * t * B.z; out.push({ x, z, y: this.mundo.heightAt(x, z) }); } return out; }
    _planPts(pts) { pts = this._aEscuadra(pts);
      const tipo = this.tool.tipo, nivel = this.nivelVia | 0, res = { ok: true, razon: '', piezas: [], costo: 0, nivel, puente: false };
      for (let i = 0; i < pts.length - 1; i++) { const pl = this.calles.plan(pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z, tipo, { nivel, alt: this.altVia, plano: this.planoVia, planoY: this.viaPlanoY, pu: this.puVia }); if (!pl.ok) { if (pl.razon === 'Muy corto' || pl.razon === 'Ya existe' || pl.razon === 'Mismo punto') continue; res.ok = false; res.razon = pl.razon; res.piezas.push(...pl.piezas); continue; } res.piezas.push(...pl.piezas); res.costo += pl.costo; res.puente = res.puente || pl.puente; }
      if (!res.piezas.length && res.ok) { res.ok = false; res.razon = 'Muy corto'; }
      return res;
    }
    _previewMulti(h0) {
      const P = this.viaPts, mo = this.viaModo, sp = this._snapPt(h0), h = sp.snap ? sp : this._ajustar(h0); if (!P.length || !h || !P[P.length - 1]) return;
      if (mo === 'rotonda') { this._rotondaPrev(P[0], h); return; }
      if (mo === 'grid') { const g = this._gridLines(P, h); this._gridG = g; const c = $('costo'); c.classList.remove('oculto'); const tp = V3.TIPOS_VIA[this.tool.tipo]; let tot = 0; if (g) for (const [a, b] of g.lines) tot += Math.hypot(b.x - a.x, b.z - a.z) * (tp ? tp.costo : 5); c.textContent = g ? g.nu * g.nv + ' manzanas de ~' + g.bk + ' m · ' + g.lines.length + ' calles · ' + V3.fmtMoney(tot) : (P.length === 1 ? 'Ancho: ' + Math.round(Math.hypot(h.x - P[0].x, h.z - P[0].z)) + ' m · clic para fijar y luego el largo' : 'Ajusta el largo'); c.classList.toggle('mal', !!g && !this.sim.puede(tot)); c.style.left = this._lastScreen.x + 'px'; c.style.top = this._lastScreen.y + 'px'; return; }
      const pts = (mo === 'curva' && P.length === 2) ? this._curva(P[0], P[1], h) : [P[P.length - 1], h];
      if (pts.some((q) => !q || q.x === undefined)) return;
      const plan = this._planPts(pts); this._viaOk = plan.ok; this._ghost(plan, h);
      const c = $('costo'); c.classList.remove('oculto'); const ok = plan.ok && this.sim.puede(plan.costo), a = P[P.length - 1];
      c.textContent = plan.ok ? Math.round(Math.hypot(h.x - a.x, h.z - a.z)) + ' m · ' + this._anguloTxt(a, h) + (() => { const L = Math.hypot(h.x - a.x, h.z - a.z), m = this.mundo; return L > 6 && m ? '↗ ' + (Math.abs(m.heightAt(h.x, h.z) - m.heightAt(a.x, a.z)) / L * 100).toFixed(1) + ' % · ' : ''; })() + V3.fmtMoney(plan.costo) + (plan.puente ? ' · puente' : plan.nivel > 0 ? ' · elevada ' + this.altVia + ' m' : plan.nivel < 0 ? ' · túnel ' + this.altVia + ' m' : (plan.plano != null ? ' · nivel ' + plan.plano.toFixed(1) + ' m' : '')) : (plan.razon || 'No válido'); c.classList.toggle('mal', !ok);
      if (this._lastScreen) { c.style.left = this._lastScreen.x + 'px'; c.style.top = this._lastScreen.y + 'px'; }
    }
    /* trazar una calle a nivel de suelo derriba los edificios que quedan bajo su calzada */
    _derribarPorVia(pl, dry) {
      if (!pl || !pl.ok || (pl.nivel | 0) !== 0 || pl.puente || !pl.piezas) return 0;
      const tp = V3.TIPOS_VIA[pl.tipo]; if (!tp || tp.cls === 'rail') return 0; const hw = tp.hw + 1.2; let n = 0;
      const toca = (l, PZ) => {
        const P = l.poly, pts = [[l.cx, l.cz]]; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L / 3)); for (let s = 0; s < k; s++) pts.push([a[0] + (b[0] - a[0]) * s / k, a[1] + (b[1] - a[1]) * s / k]); }
        for (const pz of PZ) for (const q of pts) if (V3.ptSeg(q[0], q[1], pz.a.x, pz.a.z, pz.b.x, pz.b.z).d < hw) return true; return false; };
      /* un tramo que solo cambia una calle que ya existe no derriba nada: los edificios ya están junto a ella y, si el ancho nuevo no cabe, el plan se rechaza antes (calles.ensancheBloq) */
      const nuevas = pl.piezas.filter((pz) => !this.calles.hwViejo(pz.a, pz.b)); if (!nuevas.length) return 0;
      const lista = [...this.edificios.lotes.values()].filter((l) => toca(l, nuevas));
      const esp = lista.find((l) => l.especial || (l.info && l.info.especial)); /* servicios (luz, agua, policía…) no se derriban: la calle no se puede trazar encima */
      if (esp) { if (dry !== 'callado') this.aviso('No se puede trazar: hay un edificio de servicio en el camino' + (esp.nombre ? ' (' + esp.nombre + ')' : '')); return -1; }
      if (dry) return lista.length;
      for (const l of lista) { this._apuntar(l); this.edificios.demoler(l); n++; }
      if (n) { this.aviso(n === 1 ? 'La calle derribó 1 edificio' : 'La calle derribó ' + n + ' edificios'); this.edificios.dirtyOverlay = true; }
      return n;
    }
    /* una calle que cruzaría la vía del tren en diagonal se endereza sola: la cruza a escuadra y vuelve a su rumbo (MUTCD: 60-90°) */
    _aEscuadra(pts) {
      const tp = V3.TIPOS_VIA[this.tool.tipo], C = this.calles; if (!tp || tp.cls !== 'via' || (this.nivelVia | 0)) return pts; const R = [...C.segs.values()].filter((s) => V3.TIPOS_VIA[s.tipo].cls === 'rail' && !(s.nivel | 0)); if (!R.length) return pts; const out = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const A = pts[i - 1], B = pts[i], dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz) || 1, X = [];
        for (const s of R) { const a = C.nodes.get(s.a), b = C.nodes.get(s.b), ex = b.x - a.x, ez = b.z - a.z, l = Math.hypot(ex, ez) || 1, den = dx * ez - dz * ex, sn = Math.abs(den) / L / l; if (sn < 0.2 || sn > 0.86) continue; const t = ((a.x - A.x) * ez - (a.z - A.z) * ex) / den, u = ((a.x - A.x) * dz - (a.z - A.z) * dx) / den; if (u < 0 || u > 1 || t * L < 45 || (1 - t) * L < 45) continue; let nx = -ez / l, nz = ex / l; if (nx * dx + nz * dz < 0) { nx = -nx; nz = -nz; } X.push({ t, x: A.x + dx * t, z: A.z + dz * t, nx, nz }); }
        X.sort((p, q) => p.t - q.t); let u = -1; for (const q of X) { if (u >= 0 && (q.t - u) * L < 60) continue; u = q.t; out.push({ x: q.x - q.nx * 17, z: q.z - q.nz * 17 }, { x: q.x + q.nx * 17, z: q.z + q.nz * 17 }); } out.push(B);
      }
      return out;
    }
    _trazarMulti(pts, sinRecalc) { pts = this._aEscuadra(pts);
      const plan = this._planPts(pts);
      if (!plan.ok) { if (!sinRecalc) this.aviso(plan.razon || 'No se puede trazar ahí'); return false; }
      if (!this.sim.puede(plan.costo)) { this.aviso('No tienes Ⓥ suficiente'); return false; }
      const pls = []; for (let i = 0; i < pts.length - 1; i++) pls.push(this.calles.plan(pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z, this.tool.tipo, { nivel: this.nivelVia | 0, alt: this.altVia, plano: this.planoVia, planoY: this.viaPlanoY, pu: this.puVia }));
      if (pls.some((q) => q.alineado) && !sinRecalc) this.aviso('Alineado con la calle de enfrente: cruce de cuatro brazos');
      for (const pl of pls) if (this._derribarPorVia(pl, true) < 0) return false;
      const foto = sinRecalc ? null : this._foto(plan.costo); this.sim.gasto(plan.costo); /* la cuadrícula lleva su propia foto */
      for (let i = 0; i < pts.length - 1; i++) { const pl = this.calles.plan(pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z, this.tool.tipo, { nivel: this.nivelVia | 0, alt: this.altVia, plano: this.planoVia, planoY: this.viaPlanoY, pu: this.puVia }); if (pl.ok) { this._derribarPorVia(pl); this.calles.aplicar(pl, { diferir: true }); } }
      if (sinRecalc) return plan.costo || 1; this.calles.rebuild(); this.manz.recalc(); this.edificios.dirtyOverlay = true; this._unir(pts); this._obraLista('calle', foto);
      return true;
    }
    /* cómo se une la calle nueva a una avenida con isleta: al centro (se abre: todos los giros) o a un solo carril (sigue cerrada: solo a la derecha). Se elige al trazar, en la columna de Calles */
    _unir(pts) {
      const C = this.calles, tp = V3.TIPOS_VIA[this.tool && this.tool.tipo], m = this.unionVia === 'lado' ? 2 : 1; if (!tp || tp.cls !== 'via' || (this.nivelVia | 0)) return; let n = 0;
      for (const N of C.nodes.values()) { if (N.isl || N.segs.size < 3) continue; let d = 1e9; for (let i = 0; i + 1 < pts.length; i++) d = Math.min(d, V3.ptSeg(N.x, N.z, pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z).d); if (d > 9) continue; const E = C.ejeIsleta(N); if (!E || !E.otros.length) continue; const a = E.eje[0], b = pts[pts.length - 1], q = pts[0], L = Math.hypot(b.x - q.x, b.z - q.z) || 1; if (Math.abs(((b.x - q.x) * a.dx + (b.z - q.z) * a.dz) / L) > 0.85) continue; /* la que se trazó es la propia avenida */ N.isl = m; n++; }
      if (n) C.rebuild();
    }
    /* sombrillas: solo en arena seca, casi plana y sin amontonarse */
    _sitioSombrilla(x, z) {
      const m = this.mundo, h = m.heightAt(x, z), a = this.arboles; if (!m.inside(x, z, 2) || !m.propia(x, z) || h < WL + 0.35 || h > WL + 2.4 || m.slopeAt(x, z) > 0.22 || this.calles.holgura(x, z) < 5 || this.servicios.en(x, z, 3)) return false;
      const p = this.manz.parcelaEn(x, z); if (p && p.estado !== 'vacio') return false;
      for (let i = 0; i < a.x.length; i++) if (Math.abs(a.x[i] - x) < 5.5 && Math.abs(a.z[i] - z) < 5.5) return false;
      return true;
    }
    /* un árbol no se planta sobre calles ni aceras, edificios, servicios, agua ni terreno sin comprar */
    _sitioArbol(x, z) {
      if (!this.mundo.inside(x, z, 2) || !this.mundo.propia(x, z)) return false;
      if (this.mundo.heightAt(x, z) < WL + 0.8 || this.calles.holgura(x, z) < 2.5 || this.servicios.en(x, z, 3)) return false;
      const p = this.manz.parcelaEn(x, z); if (p && p.estado !== 'vacio') return false;
      for (const l of this.edificios.lotes.values()) if (Math.abs(l.cx - x) < 60 && Math.abs(l.cz - z) < 60 && V3.insidePoly(l.poly, x, z)) return false;
      return true;
    }
    _toolApply(h, first) {
      const t = this.tool, x = h.x, z = h.z;
      if ((t.k === 'terreno' || t.k === 'flora' || t.k === 'demoler' || t.k === 'destruir') && !this.mundo.propia(x, z)) { if (first) this.aviso('Terreno sin comprar: usa «Comprar terreno»'); return; }
      if (t.k === 'terreno') { if (!this.sim.puede(6)) { this.aviso('No tienes Ⓥ suficiente'); return; } this.mundo.edit(t.m, x, z, this.tamPincel || 26, (t.m === 'level' ? 1 : 0.7), first ? (this._lvlY = this.mundo.heightAt(x, z)) : this._lvlY); this._terrenoSucio = true; this.needCost = true; this.sim.gasto(6); if (this._pin) this._pin.gasto = (this._pin.gasto || 0) + 6; }
      else if (t.k === 'flora') { if (t.m === 'talar') this.arboles.removeInCircle(x, z, (this.tamPincel || 28) / 2, false); else if (t.m === 'sombrilla') { let hay = false; for (let i = 0; i < 5; i++) { const tx = x + (Math.random() - 0.5) * 24, tz = z + (Math.random() - 0.5) * 24; if (!this._sitioSombrilla(tx, tz)) continue; hay = true; if (!this.sim.puede(4)) { this.aviso('No tienes Ⓥ suficiente'); break; } this.sim.gasto(4); this.arboles.add(tx, tz, 7 + ((Math.random() * 3) | 0), 0.95 + Math.random() * 0.1, 0); } if (first && !hay) this.aviso('Las sombrillas van sobre la arena, cerca del agua'); } else for (let i = 0, w = (this.tamPincel || 28) * 0.8, n = Math.max(1, Math.min(14, Math.round((w / 22) ** 2 * 3))); i < n; i++) { const tx = x + (Math.random() - 0.5) * w, tz = z + (Math.random() - 0.5) * w; if (this._sitioArbol(tx, tz)) this.arboles.add(tx, tz, t.kind == null ? V3.Flora.jardin(Math.random()) : t.kind, 0.8 + Math.random() * 0.4, 0); } this.arboles.dirty = true; }
      else if (t.k === 'demoler' || t.k === 'destruir') {
        const md = t.k === 'destruir' ? 'todo' : (t.m || 'todo'), todo = md === 'todo';
        const sv = (todo || md === 'edificio') ? this.servicios.en(x, z, 0.5) : null; if (sv) { if (first) { const mo = V3.inObb(sv, x, z, 0.5) ? null : this.servicios.enMod(x, z, 0.5); if (mo) this.servicios.quitarMod(mo); else { const spec = this.servicios.toSave()[this.servicios.items.indexOf(sv)], S0 = this.servicios; S0.demoler(sv); if (spec) this._undoPush('demoler ' + sv.def.n, () => { const sitio = { x: spec.x, z: spec.z, rot: spec.r || 0, w: sv.w, d: sv.d }, mv = S0._motivo(sitio, sv.def); if (/^(Choca|Hay una calle|Solo se)/.test(mv)) { this.aviso('No se pudo restaurar ' + sv.def.n + ': ' + mv.toLowerCase()); return; } if (sitio.derriba) this._quitarZona(0, 0, 0, sitio.derriba.parcelas); /* lo que creció encima se quita, igual que al construir */ const n0 = S0.items.length; S0.fromSave([spec]); S0.j.manz.recalc(); S0.j.edificios.dirtyOverlay = true; if (S0.items.length === n0) this.aviso('No se pudo restaurar: el sitio está ocupado'); }); } if (this.servicios.vista) this.servicios._vistaMalla(); } this.edificios.dirtyOverlay = true; return; } /* un servicio se demuele entero y solo con la herramienta de demoler */
        if ((todo || md === 'calle') && first && this.transporte.demolerParada(x, z, 8)) return;
        if (todo || md === 'calle') { if (this.calles.demoler(x, z, 9)) { const q = this.manz.retirados; this.manz.recalc(); if (this._pin) { this._pin.seg = true; this.manz.retirados = (q || []).concat(this.manz.retirados); } } } /* al quitar una calle, las parcelas se redimensionan */
        if (todo || md === 'edificio') { const l = this._loteEn(x, z); if (l) { this._apuntar(l); this.edificios.demoler(l); } }
        if (md === 'zona' || t.k === 'destruir') this._quitarZona(x, z, 10);
        if (md === 'arbol') { this.arboles.removeInCircle(x, z, 10, false); this.arboles.dirty = true; }
        this.edificios.dirtyOverlay = true; this._terrenoSucio = true;
      }
      else if (t.k === 'mover') { V3.Mover.clic(this, h, first); }
      else if (t.k === 'inspeccionar') { if (first) { const cr = V3.Cruce.en(this, x, z); if (cr) V3.Cruce.abrir(this, cr); else this._inspeccionar(x, z); } }
      else if (t.k === 'gota') { if (first) this._gota(h); }
      else if (t.k === 'nombrar') { if (first && this.nombres) this.nombres.panel(x, z); }
      else if (t.k === 'inter') { if (first) { if (this._tactil) { this.hoverPt = h; this._icPend = h; this._interPrev(); this.aviso('Ajusta con ⟲ ⟳ − + y pulsa ✓ para construir'); } else this._interHacer(h); } }
      else if (t.k === 'bus') { if (first) this.transporte.clic(x, z, t.tipo, t.modo); }
      else if (t.k === 'ciudadano') { if (first) { V3.Ciud.clic(this, x, z); if (V3.Ciud.p) setTimeout(() => { if (this.tool && this.tool.k === 'ciudadano') this.setTool(null); }, 0); } }
      else if (t.k === 'manejar') { if (first) V3.Manejo.clic(this, t.v, x, z); }
      else if (t.k === 'desastre') { if (first) V3.Des.clic(this, t.t, x, z); }
      else if (t.k === 'norma') V3.Calzada.clic(this, x, z, t, first);
      else if (t.k === 'distrito') { this.ambiente.pintar(x, z, 40, t.n); }
      else if (t.k === 'modulo') { if (first) { const sv = t.it, n0 = sv.mods.length; if (this.servicios.colocarMod(sv, t.m, h) && this.servicios.vista) this.servicios._vistaMalla(); const d = this.servicios.planMod(sv).find((q) => q.id === t.m); if (sv.mods.length > n0 && sv.mods.filter((q) => q.id === t.m).length >= d.max) this.setTool({ k: 'inspeccionar' }); this._inspeccionar(sv.x, sv.z); } }
      else if (t.k === 'servicio') { if (first) { this.servicios.colocar(x, z, t.s); if (this.servicios.vista) this.servicios._vistaMalla(); } }
    }
    /* quita la zona bajo el pincel (o de una lista de parcelas): derriba los edificios que la usan y deja las parcelas libres y sin zona */
    _quitarZona(x, z, r, lista) {
      const ed = this.edificios, M = this.manz, lotes = new Set();
      if (lista) { for (const p of lista) if (p.lote) lotes.add(p.lote); }
      else for (const l of ed.lotes.values()) { if (V3.insidePoly(l.poly, x, z) || l.parcelas.some((p) => Math.hypot(p.cx - x, p.cz - z) <= r + 4)) lotes.add(l); }
      const ps = new Set(lista || []); for (const l of lotes) for (const p of l.parcelas) ps.add(p);
      for (const l of lotes) { this._apuntar(l); ed.demoler(l); }
      if (lista) M.pintarParcelas(lista, 0, 0, 0); else M.pintar(x, z, r, 0, 0, 0);
      for (const p of ps) { M._pintarParcela(p, 0, 0, 0, []); p.zona = 0; p.dens = 0; p.estado = 'vacio'; p.motivo = null; if (p.sinAcceso && p.motivo === 'cubierta por un edificio vecino') p.sinAcceso = false; }
      for (const q of M.parcelas) if (q.sinAcceso && q.motivo === 'cubierta por un edificio vecino' && q.estado === 'vacio') { /* los rellenos que tapaba el edificio vuelven a ser terreno libre */ q.sinAcceso = false; q.motivo = null; }
      ed.dirtyOverlay = true; this._terrenoSucio = true;
      return lotes.size;
    }
    _loteEn(x, z) { let best = null, bd = 1e9; for (const l of this.edificios.lotes.values()) { if (V3.insidePoly(l.poly, x, z)) return l; const d = Math.hypot(l.cx - x, l.cz - z); if (d < bd && d < 6) { bd = d; best = l; } } return best; }
    /* cuentagotas general: copia lo que haya bajo el clic (servicio, lote zonificado o vía) y deja lista la herramienta para pegarlo */
    _gota(h) {
      const x = h.x, z = h.z, sv = this.servicios.en(x, z, 0.5);
      if (sv && sv.def) { this.setTool({ k: 'servicio', s: sv.def.id }); if (V3.UI && V3.UI._chip) V3.UI._chip({ icon: sv.def.ic || '💧', nombre: sv.def.n }); this.aviso('Copiado: ' + sv.def.n + '. Haz clic para colocar otro igual'); return; }
      const p0 = this.manz.parcelaEn(x, z);
      if (p0 && p0.zona) {
        const r = p0.reg | 0, set = (id, v) => { if ($(id)) $(id).value = v; };
        this.setTool({ k: 'lote', m: 'editar' }); set('rzZona', p0.zona); set('rzDens', p0.dens || 1); set('rzPisos', r & 3); set('rzParq', (r >> 2) & 3); set('rzVerde', (r >> 4) & 3); set('rzRetr', (r >> 6) & 3); set('rzHuella', (r >> 8) & 3); set('rzSocio', p0.estilo & 3);
        if ($('rzIng')) $('rzIng').querySelectorAll('button').forEach((q) => q.classList.toggle('act', +q.dataset.i === (p0.estilo & 3)));
        if (V3.UI && V3.UI._chip) V3.UI._chip({ icon: '✏️', nombre: 'Editar lote' }); this.aviso('Ajustes del lote copiados. Haz clic en otros lotes para pegarlos'); return; }
      const c = this.calles.cercano(x, z, 14, (ch) => ch.cls === 'via');
      if (c) { const ch = c.ch, niv = ch.nivel | 0; this.setTool({ k: 'via', tipo: ch.tipo }); this.setNivel(niv); if (V3.UI && V3.UI._chip) V3.UI._chip({ icon: '🛣️', nombre: (V3.PERFILES[ch.tipo] && V3.PERFILES[ch.tipo].n) || 'Vía' }); this.aviso('Vía copiada: traza para dibujar otra igual'); return; }
      this.aviso('Ahí no hay nada que copiar (servicio, lote o vía)');
    }
    /* sin herramienta elegida, un clic o un toque selecciona lo que haya debajo; en terreno vacío se quita la selección */
    _selecciona(p) { /* un cruce o una rotonda abre su ficha de opciones */
      if (V3.Foto.on || (V3.Manejo && V3.Manejo.on)) return; const h = this._pick(p), RV = this.regVista;
      if (RV && RV.tocar(p)) { V3.Horizonte.tocar({ x: -9, y: -9 }); return; } if (RV) V3.Horizonte.tocar(p); if (!h) return;
      const cr = V3.Cruce.en(this, h.x, h.z); if (cr) { V3.Cruce.abrir(this, cr); return; } V3.Cruce.q = null; if ($('inspector')) $('inspector').classList.remove('mas');
      const c = this.calles.cercano(h.x, h.z, 30), hay = this.servicios.en(h.x, h.z, 0.5) || this._loteEn(h.x, h.z) || (c && c.borde < 1) || this.manz.parcelaEn(h.x, h.z), el = $('inspector');
      if (hay) this._inspeccionar(h.x, h.z); else if (el) el.classList.remove('on');
    }
    /* contorno amarillo de lo seleccionado: el lote, el servicio o el tramo de calle; se quita al cerrar la ficha */
    _marcaSel(P, abierta) {
      if (this.servicios) this.servicios.quitaTiempo();
      if (this._selM) { this.scene.remove(this._selM); this._selM.geometry.dispose(); this._selM = null; } if (!P || P.length < 2) return;
      const mb = new V3.MB(), m = this.mundo, c = new T.Color(V3.PAL.c_ffc83d), w = 0.55, n = P.length;
      for (let i = 0; i < (abierta ? n - 1 : n); i++) { const a = P[i], b = P[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) continue; const nx = -dz / L * w, nz = dx / L * w, k = Math.max(1, Math.ceil(L / 6)), y = (q, x, z) => (q[2] != null ? q[2] : m.heightAt(x, z)) + 0.8;
        for (let s = 0; s < k; s++) { const ax = a[0] + dx * s / k, az = a[1] + dz * s / k, bx = a[0] + dx * (s + 1) / k, bz = a[1] + dz * (s + 1) / k, ya = y(a, ax, az), yb = y(b, bx, bz); mb.quad([ax - nx, ya, az - nz], [bx - nx, yb, bz - nz], [bx + nx, yb, bz + nz], [ax + nx, ya, az + nz], c, 1, 1); } }
      this._selM = new T.Mesh(mb.geometry(), new T.MeshBasicMaterial({ color: V3.PAL.c_ffc83d, transparent: true, opacity: 0.95, depthTest: false, side: T.DoubleSide })); this._selM.renderOrder = 29; this._selM.frustumCulled = false; this.scene.add(this._selM);
    }
    _inspeccionar(x, z) {
      const ZN = { 1: 'Residencial', 2: 'Comercial', 3: 'Industrial' }, DN = { 1: 'baja', 2: 'media', 3: 'alta' }, esc = (s) => String(s).replace(/[<>&]/g, ''), F = (n) => Math.round(n).toLocaleString('es'), fila = (a, b) => '<tr><td>' + a + '</td><td>' + b + '</td></tr>';
      let h = '', cab = '';
      const l = this._loteEn(x, z), _sn = l && V3.Sentir && V3.Sentir.tocar(this, l), p = this.manz.parcelaEn(x, z), c = this.calles.cercano(x, z, 30), m = this.mundo;
      const sobreVia = c && c.borde < 1, edf = l && l.info && !sobreVia && l.estado === 'listo' && !l.especial && l.zona !== 3 && !this.servicios.en(x, z, 0.5) ? l : null;
      const sv = this.servicios.en(x, z, 0.5), SV = V3.Servicios;
      const au = this.trafico && sobreVia ? this.trafico.autoEn(x, z) : null;
      if (au) { if (V3.IATrafico) V3.IATrafico.sel(au); const v = au.viaje, sitio = (e) => !e ? 'esta calle' : e.l ? (V3.TIPO_NOMBRE && V3.TIPO_NOMBRE[e.l.info.tipo]) || ZN[e.l.zona] || 'un edificio' : 'la región'; cab = V3.Veh.L[au.kind].ic + ' ' + V3.Veh.L[au.kind].n; h += fila('Velocidad', Math.round(au.v * 3.6) + ' km/h'); if (V3.IATrafico) h += fila('Ahora', V3.IATrafico.motivo(this.trafico, au)); if (v) h += fila('Viaje', esc(v.m)) + fila('Sale de', esc(sitio(v.o))) + fila('Va a', esc(sitio(v.d)) + ' <a href="#" onclick="vallesol.irA(' + v.d.x.toFixed(0) + ',' + v.d.z.toFixed(0) + ');return false">ver</a>') + (v.ruta ? fila('Le quedan', Math.max(0, v.ruta.length - v.i) + ' cruces') : ''); }
      else if (sv && !sobreVia) {
        const d = sv.def, r = this.servicios.res; cab = d.ic + ' ' + d.n; h += d.neg ? this.servicios.negFilas(sv, fila) : fila('Mantenimiento', 'Ⓥ ' + F(this.servicios.mantDe(sv)) + '/día'); const fp = this.servicios.fprod(sv), mt = this.servicios.mod(sv);
        if (d.en) h += fila('Produce', F(d.en * fp * V3.Plantas.k(this.servicios, sv)) + ' MW' + (d.quema || d.hidro || d.geo ? ' de ' + F(d.en * fp) : '')) + V3.Plantas.filas(this.servicios, sv, fila) + fila('Red eléctrica', F(r.en.prod) + ' MW de ' + F(r.en.dem) + ' MW que pide la ciudad'); if (d.ag) h += fila('Suministra', F(d.ag * fp) + ' m³/día') + fila('Red de agua', F(r.ag.prod) + ' de ' + F(r.ag.dem) + ' m³/día'); if (d.al) h += fila('Trata', F(d.al * fp) + ' m³/día') + fila('Alcantarillado', F(r.al.prod) + ' de ' + F(r.al.dem) + ' m³/día'); if (d.ba) h += fila('Recoge', F(d.ba * fp) + ' kg/día') + fila('Basura', F(r.ba.prod) + ' de ' + F(r.ba.dem) + ' kg/día');
        if (d.bat) h += fila('Carga', F(sv.carga || 0) + ' de ' + F(d.bat.cap * fp) + ' MWh') + fila('Ahora', (sv.fl || 0) > 0 ? 'entrega ' + F(sv.fl) + ' MW' : (sv.fl || 0) < 0 ? 'carga ' + F(-sv.fl) + ' MW' : 'en espera');
        if (d.ind) h += V3.Ind.filas(sv, fila); if (d.cob === 'fun') h += V3.Muertes.filas(sv, fila); if (d.cat === 'em') h += V3.Des.filas(sv, fila); if (d.id === 'v_calor' || d.id === 'v_nieve') h += V3.Inv.filas(sv, fila, this); if (d.cob === 'cor' || d.cob === 'net') h += V3.Com.filas(sv, fila); if (d.id === 'taller') h += V3.Calzada.filasTaller(this, sv, fila);
        if (d.cob) { h += fila('Llega en', V3.Alcance.texto(d, this.servicios.minDe(sv))) + fila('Recorre', '~' + V3.Alcance.lejos(d, this.servicios.minDe(sv)) + ' de calle') + (mt.cal ? fila('Calidad', '+' + Math.round(mt.cal * 100) + ' %') : '') + fila(SV.COB[d.cob] + ' en la ciudad', (r.cob[d.cob] == null ? '—' : r.cob[d.cob] + '%')) + V3.Distr.fila(this, sv, fila); if (sv.cap != null) { const oc = sv.cap > 0 ? Math.round(100 * sv.usado / sv.cap) : 0, ef = sv.ef || { luz: 1, agua: 1, pres: 1 }; h += fila('Ocupación', `<span class="barra"><i style="width:${Math.min(100, oc)}%;background:${oc > 100 ? '#e0553a' : oc > 80 ? '#e0c13a' : '#4ad06a'}"></i></span> ${F(sv.usado)} / ${F(sv.cap)} (${oc}%)`) + fila('Eficiencia', 'luz ' + Math.round(ef.luz * 100) + '% · agua ' + Math.round(ef.agua * 100) + '% · presupuesto ' + Math.round(ef.pres * 100) + '%'); } }
      } else if (l && l.info && !sobreVia) {
        const i = l.info, zn = i.zona === 3 && i.dens === 1 ? 'Agrícola' : ZN[i.zona]; cab = '🏢 Edificio';
        if (l.pie > 0.01 && i.pop) h += fila('Van a pie al trabajo', Math.round(l.pie * 100) + ' % de los vecinos'); else if (l.piet > 0.01 && i.emp) h += fila('Empleados que llegan a pie', Math.round(l.piet * 100) + ' %');
        h += fila('Zona', zn + ' · densidad ' + DN[i.dens]) + (V3.TIPO_NOMBRE[i.tipo] ? fila('Edificio', V3.TIPO_NOMBRE[i.tipo]) : '') + (i.mov ? fila('Arquitectura', i.mov) : '') + (i.mezcla ? fila('Uso mixto', (ZN[i.zona] || '') + ' ' + Math.round((1 - i.mezcla.pct) * 100) + ' % + ' + (ZN[i.mezcla.z] || '') + ' ' + Math.round(i.mezcla.pct * 100) + ' %') + (V3.mezclaEfectos(i).t.map((x) => fila('Efecto', esc(x))).join('')) : '') + (i.tipo ? fila('Tipo', esc(i.tipo)) : '') + fila('Pisos', i.pisos) + fila('Altura', (i.h || 0).toFixed(1) + ' m') + fila('Parcela', F(l.area) + ' m²');
        { const sr = l.srv || this.servicios.srvEn(l.cx, l.cz); for (const k of Object.keys(SV.COB)) if (sr[k] !== undefined && (this.servicios.items.some((s) => s.def.cob === k))) h += fila(SV.COB[k], Math.round(sr[k] * 100) + '%'); if (l.srv) h += fila('Energía / agua / alcantarillado', Math.round(l.srv.luz * 100) + '% / ' + Math.round(l.srv.agua * 100) + '% / ' + Math.round(l.srv.alc * 100) + '%'); }
        if (i.pop) h += fila('Habitantes', F(i.pop)) + (V3.Etapas ? V3.Etapas.filas(l, fila) : ''); if (i.emp) h += fila('Empleos', F(i.emp)); h += fila('Puertas', i.puertas || 0);
        const pl = (i.plazas || []).length; if (pl || i.parking) h += fila('Plazas de parqueo', pl || esc(i.parking)); if (l.estado === 'obra') h += fila('Estado', 'En construcción' + (V3.Obras ? ' · ' + V3.Obras.fase(l) : '')); if (l.estado === 'abandonado') h += fila('Estado', l.quiebra ? 'Cerró por falta de clientes' : 'Abandonado (sin servicios suficientes)'); if (l.estado === 'listo' && l.gan != null) h += fila('Negocio', (l.gan >= 0 ? 'Gana Ⓥ' : 'Pierde Ⓥ') + F(Math.abs(l.gan)) + '/mes'); if (l.vivo != null) h += fila('Valor del suelo', Math.round(l.vivo * 100) + ' / 100' + (l.vivo >= 0.6 ? ' · rico' : l.vivo >= 0.4 ? ' · medio' : ' · pobre'));
      } else if (sobreVia) {
        const ch = c.ch; cab = '🛣️ ' + esc(ch.tp.nombre || ch.tipo);
        h += (this.nombres ? this.nombres.filas(x, z, fila) : '') + fila('Ancho', (ch.tp.hw * 2).toFixed(1) + ' m') + fila('Carriles', ch.tp.carriles || 0) + fila('Largo del tramo', F(ch.len) + ' m') + fila('Altura', c.p.y.toFixed(1) + ' m') + fila('Nivel', ch.nivel > 0 ? 'elevada' : ch.nivel < 0 ? 'túnel' : c.p.bridge ? 'puente' : 'suelo') + (c.p.bridge && V3.PUENTES[ch.pu] ? fila('Tipo de puente', V3.PUENTES[ch.pu].nombre) : '');
        if (ch.tp.estac && ch.tp.estac.length) h += fila('Parqueo', 'sí'); if (ch.reg) h += fila('Origen', 'regional'); h += V3.Calzada.filasVia(this, c, fila);
      } else if (p && p.zona) {
        cab = p.sinAcceso || p.motivo ? '▦ Parcela sin construir' : '▦ Parcela zonificada'; if (p.motivo) h += fila('No se construye', esc(p.motivo)); if (p.relleno) h += fila('Tipo', 'Parcela de relleno'); { const rg = p.reg | 0, pa = (rg >> 14) & 127, pb = (rg >> 21) & 127; if (pa || pb) h += fila('Pisos del lote', (pa ? pa : 'sin mín.') + ' a ' + (pb ? pb : 'sin máx.')); } { const sc = ((p.reg | 0) >> 10) & 3; if (sc && sc !== p.zona) h += fila('Uso mixto', 'con ' + ZN[sc] + ' ' + Math.round(V3.REGLAS.mezcla[((p.reg | 0) >> 12) & 3][1] * 100) + ' % del área'); } h += fila('Zona', (p.zona === 3 && p.dens === 1 ? 'Agrícola' : ZN[p.zona]) + ' · densidad ' + DN[p.dens]) + fila('Área', F(p.area) + ' m²') + fila('Frente', F(p.frente || 0) + ' m') + fila('Estado', p.estado === 'vacio' ? 'vacía, esperando crecer' : p.estado) + fila('Acceso a calle', p.sinAcceso ? 'no' : 'sí');
      } else if (p) {
        cab = '▢ Parcela sin zonificar'; if (p.motivo) h += fila('No se construye', esc(p.motivo)); if (p.relleno) h += fila('Tipo', 'Parcela de relleno'); h += fila('Área', F(p.area) + ' m²') + fila('Frente', F(p.frente || 0) + ' m') + fila('Acceso a calle', p.sinAcceso ? 'no' : 'sí');
      } else {
        const y = m.heightAt(x, z), sl = Math.hypot(m.heightAt(x + 8, z) - m.heightAt(x - 8, z), m.heightAt(x, z + 8) - m.heightAt(x, z - 8)) / 16, agua = y < m.WL;
        cab = agua ? '🌊 Agua' : '⛰️ Terreno'; h += fila('Altura', y.toFixed(1) + ' m') + fila('Pendiente', Math.round(Math.atan(sl) * 180 / Math.PI) + '°');
      }
      if (sv && !sobreVia) { this._marcaSel(sv.pw || V3.obbCorners(sv, 0.6)); if (sv.def.cob) this.servicios.pintaTiempo(this.servicios._alcance(sv)); }
      else if (sobreVia) { const S = c.ch.pts, hw = c.ch.tp.hw; const L = [], D = []; if (S) S.forEach((p1, i) => { const a1 = S[Math.max(0, i - 1)], b1 = S[Math.min(S.length - 1, i + 1)], dx = b1.x - a1.x, dz = b1.z - a1.z, l1 = Math.hypot(dx, dz) || 1; L.push([p1.x - dz / l1 * hw, p1.z + dx / l1 * hw, p1.y]); D.unshift([p1.x + dz / l1 * hw, p1.z - dx / l1 * hw, p1.y]); }); this._marcaSel(L.concat(D)); }
      else this._marcaSel(l && l.poly || p && p.poly || null);
      let el = document.getElementById('inspector'); if (!el) { el = document.createElement('div'); el.id = 'inspector'; document.body.appendChild(el); }
      el.innerHTML = '<button class="x" title="Cerrar">×</button><h4>' + cab + '</h4><table>' + h + '</table>' + (sv && !sobreVia ? V3.Regional.panel(sv) + this.servicios.panelMods(sv) : '') + (edf ? '<button class="gbP seg" id="insCiud">👤 Conocer a ' + (edf.info.pop > 0 ? 'un vecino' : 'alguien que trabaja aquí') + '</button>' + '<div class="insAcc"><button data-ac="mover">' + V3.Ico.li('mv') + 'Mover</button><button data-ac="disenar">' + V3.Ico.li('lapiz') + 'Diseñar</button><button data-ac="demoler">' + V3.Ico.li('bo') + 'Demoler</button></div>' + this._panelEstilo(edf) : '') + '<small>x ' + Math.round(x) + ' · z ' + Math.round(z) + '</small>'; V3.NX.fichaCorta(el, edf); el.classList.add('on'); if (edf) { this._ligarEstilo(el, edf); el.querySelectorAll('[data-ac]').forEach((b) => { b.onclick = () => V3.NX.accionEdif(b.dataset.ac, edf); }); $('insCiud').onclick = () => { el.classList.remove('on'); this.setTool(null); V3.Ciud.clic(this, edf.cx, edf.cz); }; }
      el.querySelector('.x').onclick = () => el.classList.remove('on'); if (sv && !sobreVia) { V3.Regional.ligar(el, this, sv); const ref = () => { const y = el.scrollTop; this._inspeccionar(sv.x, sv.z); el.scrollTop = y; }; el.querySelectorAll('.mod').forEach((b) => { b.onclick = () => { this.setTool({ k: 'modulo', it: sv, m: b.dataset.m }); ref(); }; }); el.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { this.servicios.vehiculo(sv, +b.dataset.v); ref(); }; }); }
    }
    /* ---------- apariencia de un edificio: arquitectura, techo, fachada, colores y cerca ---------- */
    _panelEstilo(l) {
      const q = V3.persDe(l) || {}, sel = (k, t, o) => '<label>' + t + '<select data-e="' + k + '"><option value="">Automático</option>' + Object.entries(o).map(([v, n]) => '<option value="' + v + '"' + (String(q[k]) === v ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>', hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
      const mu = (k, t, L) => '<div class="edCol"><span>' + t + '</span><button data-c="' + k + '" data-v="" class="' + (q[k] == null ? 'act' : '') + '" title="Automático">A</button>' + L.map((n) => '<button data-c="' + k + '" data-v="' + n + '" class="' + (q[k] === n ? 'act' : '') + '" style="background:' + hex(n) + '" title="' + hex(n) + '"></button>').join('') + '</div>', M = {}; for (const k in V3.MOV) M[k] = V3.MOV[k].n;
      return '<details class="edEst"' + (this._edAb ? ' open' : '') + '><summary>Apariencia</summary>' + sel('m', 'Arquitectura', M) + sel('c', 'Techo', V3.TECHOS) + sel('f', 'Fachada', V3.FACHADAS) + (l.dens === 1 ? sel('v', 'Cerca', { 1: 'Con cerca', 0: 'Sin cerca' }) : '')
        + mu('p', 'Pintura', [V3.PAL.c_f4f0e6, V3.PAL.c_e9d3a8, V3.PAL.c_e0b080, V3.PAL.c_c98468, V3.PAL.c_a85a48, V3.PAL.c_b9c8a8, V3.PAL.c_8fb0a0, V3.PAL.c_a9c4d8, V3.PAL.c_7a8ea8, V3.PAL.c_c9c5bd, V3.PAL.c_6e6a66]) + mu('t', 'Tejado', [V3.PAL.c_a85a40, V3.PAL.c_8a3a30, V3.PAL.c_6a4a3a, V3.PAL.c_3d4a52, V3.PAL.c_5a6a5a, V3.PAL.c_4f8a86, V3.PAL.c_8d8f93])
        + '<div class="edBot"><button data-a="cuadra" title="Edificios del mismo uso a menos de 90 m">Aplicar a la cuadra</button><button data-a="quitar">Volver a automático</button></div></details>';
    }
    _ligarEstilo(el, l) {
      const caja = el.querySelector('.edEst'); if (!caja) return; caja.ontoggle = () => { this._edAb = caja.open; }; const q0 = V3.persDe(l) || {}, x = l.cx, z = l.cz;
      const pon = (q) => { const f = this._foto(0), y = el.scrollTop; for (const k of Object.keys(q)) if (q[k] == null || q[k] === '') delete q[k]; this.aplicarEstilo([l], q); this._obraLista('apariencia', f); this._inspeccionar(x, z); el.scrollTop = y; };
      caja.querySelectorAll('select').forEach((s) => { s.onchange = () => pon({ ...q0, [s.dataset.e]: s.value === '' ? null : s.dataset.e === 'v' ? +s.value : s.value }); });
      caja.querySelectorAll('button[data-c]').forEach((b) => { b.onclick = () => pon({ ...q0, [b.dataset.c]: b.dataset.v === '' ? null : +b.dataset.v }); });
      caja.querySelector('[data-a=quitar]').onclick = () => pon({});
      caja.querySelector('[data-a=cuadra]').onclick = () => { const L = [...this.edificios.lotes.values()].filter((o) => o !== l && o.estado === 'listo' && !o.especial && o.zona === l.zona && Math.hypot(o.cx - x, o.cz - z) < 90), f = this._foto(0); const n = this.aplicarEstilo(L, q0); this._obraLista('apariencia', f); this.aviso(n + (n === 1 ? ' edificio cambiado' : ' edificios cambiados')); };
    }
    /* rehace los edificios con esa apariencia; si alguno no puede levantarse así, recupera la que tenía */
    aplicarEstilo(L, q) {
      let n = 0; const tiene = Object.keys(q).length > 0; for (const l of L) { const f = this._ficha(l), p = l.parcelas[0]; this._apuntar(l); this.edificios.demoler(l); p.pers = tiene ? { ...q } : null; const N0 = this.edificios.lotes.size; this._restaurarEdificios([{ ...f, q: tiene ? { ...q } : undefined }]); if (this.edificios.lotes.size > N0) n++; else { p.pers = f.q || null; this._restaurarEdificios([f]); } }
      this.edificios.dirtyOverlay = true; return n;
    }
    alCambiarTerreno() { const q = this.manz.retirados; this.calles.rebuild(); this.manz.recalc(); this.manz.retirados = (q || []).concat(this.manz.retirados); this.edificios.dirtyOverlay = true; this.arboles.refreshHeights(); }
    _previewVia() {
      const d = this.dragVia; if (!d.a || !d.b) return;
      if (this.viaModo !== 'rotonda') { const sb = this._snapPt(d.b); d.b = sb.snap ? sb : this._ajustar(d.b, d.a); }
      if (this.viaModo === 'rotonda') { this._rotondaPrev(d.a, d.b); return; }
      const plan = this.calles.plan(d.a.x, d.a.z, d.b.x, d.b.z, this.tool.tipo, { nivel: this.nivelVia | 0, alt: this.altVia, plano: this.planoVia, planoY: this.viaPlanoY, pu: this.puVia });
      this._ghost(plan, d.b);
      const c = $('costo'); c.classList.remove('oculto'); const ok = plan.ok && this.sim.puede(plan.costo);
      c.textContent = plan.ok ? Math.round(Math.hypot(d.b.x - d.a.x, d.b.z - d.a.z)) + ' m · ' + V3.fmtMoney(plan.costo) + (plan.puente ? ' · puente' : plan.nivel > 0 ? ' · elevada ' + this.altVia + ' m' : plan.nivel < 0 ? ' · túnel ' + this.altVia + ' m' : (plan.plano != null ? ' · nivel ' + plan.plano.toFixed(1) + ' m' : '')) : (plan.razon || 'No válido'); c.classList.toggle('mal', !ok);
      if (this._lastScreen) { c.style.left = this._lastScreen.x + 'px'; c.style.top = this._lastScreen.y + 'px'; }
    }
    _trazarVia(a, b) {
      const plan = this.calles.plan(a.x, a.z, b.x, b.z, this.tool.tipo, { nivel: this.nivelVia | 0, alt: this.altVia, plano: this.planoVia, planoY: this.viaPlanoY, pu: this.puVia });
      if (!plan.ok) { this.aviso(plan.razon || 'No se puede trazar ahí'); return; }
      if (!this.sim.puede(plan.costo)) { this.aviso('No tienes Ⓥ suficiente'); return; }
      if (this._derribarPorVia(plan, true) < 0) return; const foto = this._foto(plan.costo); this.sim.gasto(plan.costo); this._derribarPorVia(plan); this.calles.aplicar(plan); this.manz.recalc(); this.edificios.dirtyOverlay = true; this._obraLista('calle', foto);
    }
    _ghost(plan, b) {
      if (!this.ghost) { this.ghost = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: V3.PAL.c_ffffff, transparent: true, opacity: 0.4, depthTest: false, side: T.DoubleSide })); this.ghost.renderOrder = 20; this.ghost.frustumCulled = false; this.scene.add(this.ghost); }
      const mb = new V3.MB(), tp = V3.TIPOS_VIA[plan.fantasma || (/^anillo/.test(plan.tipo) ? plan.tipo : this.tool.tipo)], col = plan.ok ? new T.Color(V3.PAL.c_7fe0d3) : new T.Color(V3.PAL.c_ff6a5a);
      for (const pz of plan.piezas) { const a = pz.a, c = pz.b, dx = c.x - a.x, dz = c.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l * tp.hw, nz = dx / l * tp.hw, y = this.mundo.heightAt((a.x + c.x) / 2, (a.z + c.z) / 2) + 0.5 + (plan.nivel > 0 ? 6.5 : plan.nivel < 0 ? -0.4 : 0); mb.quad([a.x - nx, y, a.z - nz], [c.x - nx, y, c.z - nz], [c.x + nx, y, c.z + nz], [a.x + nx, y, a.z + nz], col, 1, 1); }
      if (plan.piezas.length) { const e0 = plan.piezas[0].a, e1 = plan.piezas[plan.piezas.length - 1].b; for (const e of [e0, e1]) { const M = 18, y = this.mundo.heightAt(e.x, e.z) + 0.5 + (plan.nivel > 0 ? 0 : plan.nivel < 0 ? -0.4 : 0); for (let i = 0; i < M; i++) { const a0 = i / M * 6.2832, a1 = (i + 1) / M * 6.2832; mb.quad([e.x, y, e.z], [e.x + Math.cos(a0) * tp.hw, y, e.z + Math.sin(a0) * tp.hw], [e.x + Math.cos(a1) * tp.hw, y, e.z + Math.sin(a1) * tp.hw], [e.x, y, e.z], col, 1, 1); } } }
      this.ghost.geometry.dispose(); this.ghost.geometry = mb.empty ? new T.BufferGeometry() : mb.geometry(); this.ghost.material.color = col;
      const v = new T.Vector3(b.x, b.y, b.z).project(this.cam); this._lastScreen = { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight };
    }
    _hideGhost() { if (this.ghost) this.ghost.geometry.dispose(), this.ghost.geometry = new T.BufferGeometry(); }

    /* ---------- cargar / guardar ---------- */
    _capaCarga(nombre) {
      document.querySelectorAll('.capaCarga').forEach((e) => e.remove());
      const el = document.createElement('div'); el.className = 'capaCarga';
      el.innerHTML = `<div class="cc"><h2></h2><div class="ccBar"><i></i></div><p class="ccTxt">Preparando…</p><div class="ccErr"></div></div>`;
      el.querySelector('h2').textContent = nombre; document.body.appendChild(el);
      const bar = el.querySelector('i'), txt = el.querySelector('.ccTxt');
      return {
        async paso(t, f) { txt.textContent = t; bar.style.width = Math.round(100 * f) + '%'; await new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 80); }); },
        fin() { el.remove(); },
        error: (e) => { txt.textContent = 'No se pudo cargar'; bar.style.background = '#d0554a'; const E = el.querySelector('.ccErr'); E.innerHTML = '<pre></pre><button class="btn p">Volver al inicio</button>'; E.querySelector('pre').textContent = String((e && e.message) || e); E.querySelector('button').onclick = () => { el.remove(); $('hud').classList.add('oculto'); V3.Inicio.portada(); }; },
      };
    }
    async cargarCiudad(d) { V3.azar.semilla((((d && d.reg && d.reg.seed) | 0) + 7) >>> 0);
      this.cargando = true; const L = this._capaCarga(d.nombre || 'Valletrópolis');
      try { await this._cargarCiudad(d, L); L.fin(); V3.Premios.cola = []; V3.Premios._quita(); if (d.nueva) { V3.Premios.funda(this); V3.Conexion.nuevo = true; } if (this.regVista) this.regVista.construir().catch((e) => console.warn('[Vallesol] región', e)); if (this.edificios && this.edificios.lotes.size > 12000 && V3.Calidad && V3.Calidad.nivel > 1 && !this._calAvisada) { this._calAvisada = 1; V3.Calidad.aplicar(this, 1, true); this.aviso('Mapa muy grande (' + V3.fmtNum(this.edificios.lotes.size) + ' edificios): calidad gráfica en Media para mantener la fluidez. Súbela en 🎨 si tu tarjeta aguanta.'); } /* temporal: no se guarda como preferencia */ }
      catch (e) { console.error(e); this.mundo = null; L.error(e); }
      finally { this.cargando = false; }
    }
    async _cargarCiudad(d, L) {
      await L.paso('Liberando la ciudad anterior', 0.02);
      if (this.mundo) this._limpiar();
      await L.paso('Terreno', 0.08);
      const reg = V3.Region.make(d.reg.seed, d.reg.agua || 0, d.reg.mundo, d.reg.estilo, d.reg.gen); V3.CFG.setRN(reg.rn); V3.setEstilo(reg.estilo, d.reg.seed); V3.setMedidas(reg.estilo, !!reg.real);
      reg.dinero = d.reg.dinero; reg.prestamo = d.reg.prestamo; this.reg = reg; this.sx = d.sx; this.sy = d.sy; this.nombre = d.nombre || 'Valletrópolis'; this.regionNombre = d.regionNombre || this.nombre; this.id = d.id || 'c_' + Date.now() + '_' + d.sx + d.sy;
      const k0 = d.k || 1; V3.CFG.setK(k0); this.k = k0; this.comp = new Set((d.comp || [[0, 0]]).map((a) => a[0] + ',' + a[1]));
      { const sc = this.sun.shadow.camera; sc.left = -SZ * 0.6; sc.right = SZ * 0.6; sc.top = SZ * 0.6; sc.bottom = -SZ * 0.6; sc.updateProjectionMatrix(); }
      this.mundo = new V3.Mundo(this.scene, reg, d.sx, d.sy); this.mundo.comp = this.comp; V3.valorSuelo = (x, z) => this._valorSuelo(x, z); this.mundo.protegido = (x, z) => { const c = this.calles && this.calles.cercano(x, z, 60); return !!c && (c.borde < 9 || (c.p.bridge && c.borde < 14)); }; /* bajo y junto a un paso elevado ningún edificio mueve el suelo */ this.mundo.viaY = (x, z) => { const c = this.calles && this.calles.cercano(x, z, 40); return c && c.borde < 9 && !c.p.bridge && !c.p.tunel ? c.p.y : -1e9; }; /* al despejar un lote, el terreno junto a la calle no baja de ella */ const ex = d.expandir; /* ex = {k, di, dj}: el mapa guardado era más chico y va desplazado */
      this.arboles = new V3.Arboles(this.scene); this.arboles.terrain = this.mundo;
      this.calles = new V3.Calles(this.scene, this.mundo, this.arboles);
      this.manz = new V3.Manzanas(this.mundo, this.calles);
      /* lotes bajo vías elevadas: sin pilares sobre el lote y el edificio no sube más que la losa */
      { const J = this; V3.Estructura.j = J; V3.loteBajo = (x, z) => !!(J.manz && J.manz.parcelaEn(x, z));
        V3.luzBajoLote = (poly) => { const C = J.calles, M = J.mundo; if (!C || !M) return Infinity; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of poly) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
          let luz = Infinity; for (let x = x0; x <= x1; x += 3) for (let z = z0; z <= z1; z += 3) { if (!V3.insidePoly(poly, x, z)) continue; const c = C.cercano(x, z, 30); if (c && c.p.bridge && c.borde <= 1.2) luz = Math.min(luz, c.p.y - 1.2 - M.heightAt(x, z)); } return luz; }; /* luz libre bajo la losa (1,2 m de canto) */
        let firma = -1; this.manz.onChange.push(() => { const f = this.manz.parcelas.reduce((n, p) => n + (V3.luzBajoLote(p.poly) < 1e8 ? 1 : 0), 0); if (firma >= 0 && f !== firma) setTimeout(() => { try { this.calles.rebuild(true); } catch (e) { console.warn('[Vallesol] pilares', e); } }, 0); firma = f; }); }
      this.edificios = new V3.Edificios(this.scene, this.mundo, this.calles, this.manz, this.arboles);
      /* ensanchar una calle que ya existe: no cabe si el ancho nuevo llegaría a un edificio ya construido junto a ella */
      this.calles.hwViejo = (p, q) => { /* ancho de la calle que ya corre por debajo del tramo p→q (0 si no va sobre una calle entera) */
        let v = 1e9; for (let k = 0; k <= 4; k++) { const c = this.calles.cercano(p.x + (q.x - p.x) * k / 4, p.z + (q.z - p.z) * k / 4, 3, (ch) => ch.cls === 'via'); if (!c || c.borde > 0 || !c.ch.tp) return 0; v = Math.min(v, c.ch.tp.hw); } return v; };
      this.calles.ensancheBloq = (p, q, tp) => {
        const L = Math.hypot(q.x - p.x, q.z - p.z) || 1, mx = (p.x + q.x) / 2, mz = (p.z + q.z) / 2, viejo = this.calles.hwViejo(p, q);
        if (!viejo || tp.hw <= viejo + 0.05) return false; /* solo si ya hay una calle más angosta debajo */
        for (const l of this.edificios.lotes.values()) {
          if (!l.E || Math.hypot(l.cx - mx, l.cz - mz) > L / 2 + 70) continue;
          let F = l._fpV; if (!F) { F = l._fpV = []; for (const k in l.E.mbs) { const P = l.E.mbs[k].p; for (let i = 0; i < P.length; i += 3) if (P[i + 1] > l.y0 + 3) F.push(P[i], P[i + 2]); } }
          for (let i = 0; i < F.length; i += 2) { const t = Math.max(0, Math.min(1, ((F[i] - p.x) * (q.x - p.x) + (F[i + 1] - p.z) * (q.z - p.z)) / (L * L))); if (Math.hypot(F[i] - (p.x + (q.x - p.x) * t), F[i + 1] - (p.z + (q.z - p.z) * t)) < tp.hw - 0.5) return true; }
        }
        return false;
      };
      this.calles.bloqueado = (x, z, hw) => { for (const o of this.manz.obstaculos) if (V3.inObb(o, x, z, hw)) return true; return false; };
      this.red = !!(d.red || d.credito || (d.reg && d.reg.credito) || (!d.nueva && Array.isArray(d.edificios) && d.edificios.length > 500 && Array.isArray(d.servicios) && !d.servicios.some((q) => q && /^(eolica|solar|gas|petroleo|carbon|nuclear)$/.test(q.i)))); /* sin ninguna central y con una ciudad ya hecha: es un mapa importado */ /* ciudad importada: la red regional abastece luz, agua y drenaje mientras no tengas centrales */
      this.sim = new V3.Sim(this); { const dm = d.reg.dinero; this.sim.ilimitado = dm === 'inf'; if (d.nueva && dm && dm !== 'inf' && Number.isFinite(+dm)) this.sim.dinero = +dm; const pr = d.reg.prestamo; if (d.nueva && pr && pr.inicial > 0) { this.sim.topeDeuda = pr.tope; this.sim.dinero += pr.inicial; this.sim.deudas.push({ p: pr.inicial, r: pr.inicial }); } else if (pr && pr.tope) this.sim.topeDeuda = pr.tope; } this.servicios = new V3.Servicios(this); this.transporte = new V3.Transporte(this); this.trenPaso = new V3.TrenPaso(this); this.vida = new V3.Vida(this); this.ambiente = new V3.Ambiente(this); this.vecinos = new V3.Vecinos(this); this.trafico = new V3.Trafico(this);
      /* perfiles personalizados guardados */
      V3.Disenador.carga(this, d.dis);
      if (d.perfiles) for (const pf of d.perfiles) { if (!V3.PERFILES[pf.id] && !(V3.resolverPerfil(pf.id)) && pf.op) V3.definirPerfil(pf.id, pf.nombre, V3.perfilDeOpciones(pf.op), { custom: true, desc: 'Vía diseñada por ti.' }); this.perfilesCustom.push(pf); }
      await L.paso('Calles', 0.2);
      if (d.nueva) { this._sembrarRegion(); this.mundo.harmonize(); }
      else { if (d.terreno) { if (ex) this.mundo.fromSaveDesp(d.terreno, ex.k, ex.di * V3.CFG.PC, ex.dj * V3.CFG.PC); else this.mundo.fromSave(d.terreno); } if (d.calles && Array.isArray(d.calles.n) && Array.isArray(d.calles.s)) this.calles.fromSave(d.calles); this.manz.ocupadas = Array.isArray(d.edificios) ? d.edificios.flatMap((e) => (e && e.c) || []) : []; if (d.zonas) this.manz.fromSave(d.zonas, ex && ex.k, ex ? ex.di * V3.CFG.PSZ / 4 : 0, ex ? ex.dj * V3.CFG.PSZ / 4 : 0); if (ex) this._sembrarRegion(ex); }
      if (d.nueva) this.calles.rebuild(); else if (!d.calles || !d.calles.rep) { this.manz.fijarTerreno(); this.calles.reparar(); this.manz._turno = this.mundo.turno; } /* partidas anteriores al límite de pendiente: se corrigen una sola vez, sin mover los lotes */ if (!d.nueva) this.calles.uneCabos(); /* finales de calle sueltos sobre otra calle */ await L.paso('Manzanas y parcelas', 0.4); V3.Imp.registrarLista(d.modelos); this.servicios.fromSave(d.servicios); this.manz.recalc(); this.nombres = new V3.Nombres(this); this.nombres.fromSave(d.nombres, d.real ? this.calles.sid : 0); if (this.transporte) this.transporte.fromSave(d.transporte); if (this.ambiente) this.ambiente.fromSave(d.ambiente);
      await L.paso('Árboles', 0.55);
      /* árboles naturales */
      if (Array.isArray(d.arboles) && d.arboles.length) { this.arboles.removeOwner(0); for (const [x, z, k, s, r] of d.arboles) this.arboles.add(x, z, k, s, 0, r); this.arboles.dirty = true; if (ex) this._sembrarArboles(ex); } else this._sembrarArboles();
      if (d.sim) this.sim.fromSave(d.sim);
      if (Array.isArray(d.edificios) && d.edificios.length) await this._restaurarEdificios(d.edificios, L); this.calles.reparada = false; if (!d.nueva) { if (Array.isArray(d.arena) && d.arena[0] === (this.k || 1)) { const A = this.mundo.arena || (this.mundo.arena = new Set()); for (let i = 1; i < d.arena.length; i++) A.add(d.arena[i]); this.mundo.refresh(0, 0, this.mundo.N, this.mundo.N); } if (d.asentado !== 2 || ex) V3.Orillas.suavizar(this); /* una partida ya guardada trae la orilla suavizada */ V3.UR.uRoca.value = this.reg.gen && this.reg.gen.real && this.calles.chains.some((c) => c.tipo === 'avenida-malecon') ? 0.24 : 0; V3.Cruces.preparar(this, d.cruces); V3.Cruces.verde(this, d.verde); if (d.asentado !== 2) V3.Orillas.asentar(this); }
      if (!d.nueva) { this.calles._todo = true; this.calles.rebuild(); this.manz.recalc(); } /* los muros se dibujan con el terreno ya nivelado bajo los edificios */
      if (!d.nueva) { this.sim._totales(); this.servicios.calcular(this.sim.pop, this.sim.empleos); } /* cifras al día aunque la partida cargue en pausa */
      this.edificios.dirtyOverlay = true; this.edificios.refrescar(1);
      if (ex && ex.cam) { this.camTarget.set(ex.cam.x, 0, ex.cam.z); this._clampTarget(); this.camDist = ex.cam.dist; this.camYaw = ex.cam.yaw; this.camPitch = ex.cam.pitch; } else { this.camTarget.set(SZ / 2, 0, SZ / 2); this._clampTarget(); this.camDist = d.k > 1 ? 900 : 620; this.camYaw = 0.6; this.camPitch = 0.92; }
      this._bloqueos(); await L.paso('Región completa (baja calidad)', 0.96); V3.Horizonte.crear(this); this.regVista = new V3.RegionVista(this);
      await L.paso('Servicios y tráfico', 0.97);
      V3.UI.init(this); $('hCiudad').textContent = this.nombre;
      this.aviso(this._tactil || (navigator.maxTouchPoints > 0 && matchMedia('(pointer:coarse)').matches) ? 'Elige qué construir en la barra de abajo. Un dedo mueve el mapa; dos dedos acercan y giran.' : 'Clic izquierdo con una herramienta para construir; clic derecho para girar la cámara');
    }
    /* ---------- terreno comprado ---------- */
    precioParcela() { return 25000 + 15000 * (this.comp.size - 1); }
    _bloqueos() {
      V3.Horizonte.limite(this);
      if (this.bloqMesh) { this.scene.remove(this.bloqMesh); this.bloqMesh.geometry.dispose(); this.bloqMesh = null; }
      const P = V3.CFG.PSZ, K = this.k, n = 20, pos = [], idx = [], m = this.mundo;
      for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) {
        if (this.comp.has(i + ',' + j)) continue; const b = pos.length / 3;
        for (let v = 0; v <= n; v++) for (let u = 0; u <= n; u++) { const x = i * P + (u / n) * P, z = j * P + (v / n) * P; pos.push(x, Math.max(m.heightAt(x, z), WL) + 0.7, z); }
        for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) { const a = b + v * (n + 1) + u; idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
      }
      if (!idx.length) return;
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      this.bloqMesh = new T.Mesh(g, new T.MeshBasicMaterial({ color: V3.PAL.c_0b1c26, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false })); this.bloqMesh.renderOrder = 4; this.bloqMesh.frustumCulled = false; this.scene.add(this.bloqMesh);
    }
    /* ¿se puede comprar la parcela global (gi, gj)? */
    planCompra(gi, gj) {
      const RN = V3.CFG.RN, KM = V3.CFG.KMAX, res = { ok: false, razon: '', precio: this.precioParcela() };
      if (gi < 0 || gj < 0 || gi >= RN || gj >= RN) { res.razon = 'Fuera de la región'; return res; }
      const own = [...this.comp].map((s) => s.split(',').map(Number)).map(([i, j]) => [this.sx + i, this.sy + j]);
      if (own.some(([a, b]) => a === gi && b === gj)) { res.razon = 'Ya es tuya'; return res; }
      if (!own.some(([a, b]) => Math.abs(a - gi) + Math.abs(b - gj) === 1)) { res.razon = 'Debe tocar una parcela tuya'; return res; }
      const all = own.concat([[gi, gj]]), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
      const k = Math.max(maxx - minx + 1, maxy - miny + 1); if (k > KM) { res.razon = `El mapa jugable admite hasta ${KM}×${KM} parcelas`; return res; }
      const kOld = this.k, dentro = gi >= this.sx && gj >= this.sy && gi < this.sx + kOld && gj < this.sy + kOld;
      let ox = this.sx, oy = this.sy;
      if (!dentro) {
        const lo = (a, mx, s) => Math.max(mx - k + 1, s + kOld - k, 0), hi = (mn, s) => Math.min(mn, s, RN - k);
        const lx = lo(0, maxx, this.sx), hx = hi(minx, this.sx), ly = lo(0, maxy, this.sy), hy = hi(miny, this.sy);
        if (k === kOld || lx > hx || ly > hy) { res.razon = 'Compra primero las parcelas libres dentro del mapa actual'; return res; }
        ox = V3.clamp(this.sx, lx, hx); oy = V3.clamp(this.sy, ly, hy);
      }
      if (!this.sim.puede(res.precio)) { res.razon = 'No tienes Ⓥ suficiente'; return res; }
      Object.assign(res, { ok: true, all, ox, oy, k, kOld, dentro }); return res;
    }
    async comprarParcela(gi, gj) {
      const pl = this.planCompra(gi, gj); if (!pl.ok) { this.aviso(pl.razon); return pl; }
      this.sim.gasto(pl.precio);
      if (pl.dentro) { this.comp.add((gi - this.sx) + ',' + (gj - this.sy)); this.mundo.ver++; { const P = V3.CFG.PSZ, a = gi - this.sx, b = gj - this.sy; this.mundo._anotar(a * P, b * P, (a + 1) * P, (b + 1) * P, true); } this._bloqueos(); this.manz.recalc(); this.edificios.dirtyOverlay = true; this.aviso('Parcela comprada'); return pl; }
      const P = V3.CFG.PSZ, di = this.sx - pl.ox, dj = this.sy - pl.oy, sx = di * P, sz = dj * P, d = this.serializar();
      d.expandir = { k: pl.kOld, di, dj, cam: { x: this.camTarget.x + sx, z: this.camTarget.z + sz, dist: this.camDist, yaw: this.camYaw, pitch: this.camPitch } };
      d.sx = pl.ox; d.sy = pl.oy; d.k = pl.k; d.comp = pl.all.map(([a, b]) => [a - pl.ox, b - pl.oy]);
      for (const n of d.calles.n) { n[1] = +(n[1] + sx).toFixed(2); n[2] = +(n[2] + sz).toFixed(2); } for (const p of d.calles.pj || []) { p[0] = +(p[0] + sx).toFixed(1); p[1] = +(p[1] + sz).toFixed(1); }
      for (const e of d.edificios) for (const c of e.c) { c[0] = +(c[0] + sx).toFixed(2); c[1] = +(c[1] + sz).toFixed(2); }
      for (const s of d.servicios) { s.x = +(s.x + sx).toFixed(2); s.z = +(s.z + sz).toFixed(2); }
      if (d.transporte) for (const q of [...(d.transporte.ps || []), ...(d.transporte.co || [])]) { q[0] = +(q[0] + sx).toFixed(1); q[1] = +(q[1] + sz).toFixed(1); }
      if (d.ambiente && d.ambiente.cells) for (const c of d.ambiente.cells) { c[0] += sx; c[1] += sz; }
      for (const a of d.arboles) { a[0] = +(a[0] + sx).toFixed(1); a[1] = +(a[1] + sz).toFixed(1); }
      await this.cargarCiudad(d); this.aviso('Parcela comprada: el mapa se amplió'); return pl;
    }
    /* al ampliar el mapa: solo las arterias que quedan fuera del mapa anterior (el resto ya está y puede haberse modificado) */
    /* siembra las vías de la región con las mismas reglas del jugador (calles.ingestar → plan → aplicar). Con `ex` (se amplió el mapa) solo entran los tramos que salen del área vieja. */
    _sembrarRegion(ex) {
      const P = V3.CFG.PSZ, ox0 = ex ? ex.di * P + 1.5 : 0, oz0 = ex ? ex.dj * P + 1.5 : 0, ox1 = ex ? ox0 - 3 + ex.k * P : 0, oz1 = ex ? oz0 - 3 + ex.k * P : 0, fuera = (p) => p[0] < ox0 || p[1] < oz0 || p[0] > ox1 || p[1] > oz1;
      for (const a of V3.Region.clip(this.reg, this.sx, this.sy)) {
        if (!ex) { this.calles.ingestar(a.pts, a.tipo, a); continue; }
        for (let i = 0; i < a.pts.length - 1; i++) { const p = a.pts[i], q = a.pts[i + 1]; if (fuera(p) || fuera(q)) this.calles.ingestar([p, q], a.tipo, i ? {} : a); }
      }
      this.calles.rebuild();
    }
    _sembrarArboles(ex) {
      if (!ex) this.arboles.removeOwner(0); const m = this.mundo, s = this.reg.seed + (ex ? 17 : 0), R = V3.rng((s | 0) + 7919), P = V3.CFG.PSZ, K = V3.CFG.KP;
      for (let i = 0; i < 6000 * K * K; i++) {
        const x = R() * SZ, z = R() * SZ, h = m.heightAt(x, z); if (h < WL + 1.2) continue;
        if (ex && x >= ex.di * P && z >= ex.dj * P && x < (ex.di + ex.k) * P && z < (ex.dj + ex.k) * P) continue;
        const bq = V3.Region.bosque(this.reg, this.sx * P + x, this.sy * P + z); if (bq >= 0) { if (R() > 0.015 + bq * 0.985) continue; } else { const dens = V3.fbm(x / 120, z / 120, s + 3, 3), bosque = V3.smoothstep(0.32, 0.5, dens); if (R() > 0.06 + bosque * 0.94) continue; } /* manchas de bosque denso entre claros */
        if (this.calles.holgura(x, z) < 4 || (this.servicios && this.servicios.en(x, z, 3))) continue;
        if (R() > V3.Flora.ralo()) continue; const kind = V3.Flora.monte(R(), R(), m.slopeAt(x, z), h < WL + 3);
        this.arboles.add(x, z, kind, 0.7 + R() * 0.6, 0);
      }
      this.arboles.dirty = true;
    }
    _limpiar() { if (this.trenPaso) { this.trenPaso.dispose(); this.trenPaso = null; } V3.Horizonte.quitarTodo(this); this._limMesh = null; V3.Turismo.res = null; V3.Crimen.res = null; V3.Civ.reset(); V3.Gob.cerrar(); V3.Muertes.reset(); V3.Ind.reset(); V3.Tratos.reset(); V3.Vecindad.reset(); V3.Calzada.reset(); V3.Com.reset(); V3.Plantas.reset(); V3.Distr.reset(); V3.Des.reset(); V3.Inv.reset(); V3.Cal.reset(); V3.Auto.salir(true); V3.Manejo.salir(true); V3.Foto.cerrar(); V3.Ciud.reset(); V3.Elec.reset(); if (V3.Gente && V3.Gente.olvidar) V3.Gente.olvidar(); if (this.regVista) { this.regVista.dispose(); this.regVista = null; } V3.UR.uRoca.value = 0; if (this.calles) this.calles.monus = []; if (this.vecinos) { this.vecinos.dispose(); this.vecinos = null; } if (V3.Etapas) { V3.Etapas.res = null; const pe = document.getElementById('panelEtapas'); if (pe) pe.classList.remove('on'); } /* las etapas de vida de la ciudad anterior no pasan a la siguiente */ if (this.nombres) { this.nombres.dispose(); this.nombres = null; } this._lnM = null; this._lineasVer = -1; this.undo = []; this._alM = null; this._dpm = null; this.cur = null; this.anillos = null; this._ringVer = null; this.ghost = null; /* el aro, los anillos y la vista previa se crean de nuevo en la ciudad siguiente */ this.scene.traverse((o) => { if (o.geometry && !o.isLight) o.geometry.dispose(); }); this.servicios && this.servicios.limpiar(); for (const o of [this.edificios, this.arboles, this.calles, this.mundo]) o && o.dispose && o.dispose(); for (const m of (this.edificios ? this.edificios.batch.values() : [])) this.scene.remove(m); for (const c of [...this.scene.children]) if (!c.isLight) this.scene.remove(c); this.scene.add(this.sun.target); }
    _ficha(l) { return { q: V3.persDe(l) || undefined, m: l.manzanaCompleta ? 1 : undefined, a: l.estado === 'abandonado' ? 1 : undefined, c: l.parcelas.map((p) => [+p.cx.toFixed(2), +p.cz.toFixed(2)]), s: l.semilla, v: l.valor == null ? undefined : +l.valor.toFixed(2), y: Number.isFinite(l.y0) ? +l.y0.toFixed(2) : undefined }; }
    _guardarEdificios() {
      const out = []; for (const l of this.edificios.lotes.values()) { if (l.estado !== 'listo' && l.estado !== 'obra' && l.estado !== 'abandonado') continue; out.push(this._ficha(l)); }
      return out;
    }
    _guardarArboles() { const a = this.arboles, o = []; for (let i = 0; i < a.x.length; i++) if (a.o[i] === 0) o.push([+a.x[i].toFixed(1), +a.z[i].toFixed(1), a.k[i], +a.s[i].toFixed(2), +a.r[i].toFixed(2)]); return o; }
    async _restaurarEdificios(lista, L) {
      let n = 0, i = 0;
      for (const e of lista) {
        if (L && i++ % 6 === 0) await L.paso(`Edificios ${i - 1} de ${lista.length}`, 0.6 + 0.35 * (i - 1) / lista.length);
        try {
          const ps = []; for (const [cx, cz] of e.c) { let p = this.manz._cerca(cx, cz, 8).find((q) => Math.abs(q.cx - cx) < 0.03 && Math.abs(q.cz - cz) < 0.03 && q.estado === 'vacio' && !ps.includes(q)) || this.manz.parcelaEn(cx, cz); if (!p) { /* la distribución cambió desde que se construyó: usa la parcela libre zonificada más cercana */ let bd = 36; p = null; for (const q of this.manz._cerca(cx, cz, 36)) { if (q.estado !== 'vacio' || !q.zona || q.sinAcceso || ps.includes(q)) continue; const dd = Math.hypot(q.cx - cx, q.cz - cz); if (dd < bd) { bd = dd; p = q; } } } if (!p || p.estado !== 'vacio' || ps.includes(p)) { ps.length = 0; break; } ps.push(p); }
          if (!ps.length) continue; if (e.q) ps[0].pers = e.q;
          const lote = (e.m || (ps.length > 2 && (() => { const a = ps[0].front[0], F = ps[ps.length - 1].front, b = F[F.length - 1]; return Math.hypot(a[0] - b[0], a[1] - b[1]) < 4; })())) ? V3.loteBloque(ps) : V3.loteDe(ps, V3.Manzanas, this.manz); /* los de manzana completa se rehacen como manzana, no como lote suelto */ lote.semilla = e.s >>> 0; if (e.v != null) lote.valor = e.v; if (Number.isFinite(e.y)) { lote.yFijo = e.y; lote.fiel = !!L; } /* misma altura que al guardar */
          if (this.edificios.construir(lote, true)) { this.edificios.terminarYa(lote); n++; if (e.a && lote.info) { lote.estado = 'abandonado'; lote.info._pop = lote.info.pop; lote.info._emp = lote.info.emp; lote.info.pop = lote.info.emp = 0; lote.aband = 0; } }
        } catch (err) { console.error('[Vallesol] no se pudo restaurar un edificio', err); }
      }
      return n;
    }
    serializar() { return { asentado: 2, verde: 1, cruces: this.calles._cruz ? this.calles._cruz.L.map((q) => [Math.round(q.x), Math.round(q.z), 2]) : [], id: this.id, nombre: this.nombre, regionNombre: this.regionNombre, reg: { seed: this.reg.seed, agua: this.reg.agua, mundo: this.reg.mundo, estilo: this.reg.estilo, gen: this.reg.gen, prestamo: this.reg.prestamo, dinero: this.reg.dinero }, red: this.red ? 1 : undefined, arena: this.mundo.arena && this.mundo.arena.size ? [this.k || 1, ...this.mundo.arena] : undefined, sx: this.sx, sy: this.sy, k: this.k || 1, comp: [...this.comp].map((s) => s.split(',').map(Number)), dinero: this.sim.dinero, terreno: this.mundo.toSave(), calles: this.calles.toSave(), nombres: this.nombres ? this.nombres.toSave() : undefined, servicios: this.servicios.toSave(), modelos: V3.Imp.usados(this.servicios.items), transporte: this.transporte.toSave(), ambiente: this.ambiente.toSave(), zonas: this.manz.toSave(), sim: this.sim.toSave(), perfiles: this.perfilesCustom, dis: V3.Disenador.guarda(this), edificios: this._guardarEdificios(), arboles: this._guardarArboles() }; }

    /* ---------- bucle ---------- */
    loop() {
      requestAnimationFrame(() => this.loop());
      const now = performance.now(); const real = Math.min(0.5, (now - this._t0) / 1000), dt = Math.min(0.05, real); this._t0 = now; /* en un móvil lento dt se recorta a 0,05 s: el calendario y el crecimiento siguen el tiempo real (hasta 0,5 s por cuadro) */
      if (this.mundo && !this.cargando) {
        if (this._panelT === undefined || (this._panelT += dt) > 1) { this._panelT = 0; if (!$('panelEco').classList.contains('oculto')) this.panelEco(true); }
        if (!this.horaCongelada) this.hora = this.horaCalendario(); /* la hora sale del calendario: 1 día de juego = 200 s de simulación (pausa y velocidad la afectan igual) */
        this._luz(); this.cielo.update(this, dt); V3.Horizonte.update(this); V3.SinHogar.cuadro(this, dt); V3.Agua.update(this, dt); V3.Inv.cuadro(this, dt); V3.Cal.cuadro(this); V3.Manejo.paso(this, dt * (this.vel ? 1 : 0)); V3.Orillas.update(this, dt); V3.Anim && V3.Anim.update(this, dt); V3.Sentir && V3.Sentir.update(this, dt); if (!$('hud').classList.contains('oculto')) V3.Seguro.t('sim', () => this.sim.update(dt * this.vel, real * this.vel)); if (this.vecinos) this.vecinos.update(dt); if (this.regVista) this.regVista.update(dt); /* en la pantalla de inicio la ciudad queda en pausa */ this._alertas(dt); if (this.lineasModo && this.mundo && this._lineasVer !== this.mundo.ver) { this._lnT = (this._lnT || 0) + dt; if (this._lnT > 0.8) { this._lnT = 0; this._lineas(); } }
        if ((this._auto = (this._auto || 0) + dt) > 180) { this._auto = 0; if (!$('hud').classList.contains('oculto') && V3.Inicio.guardar) V3.Inicio.guardar().catch(() => {}); }
        if (this._terrenoSucio && !this._dragActivo()) { this._terrenoSucio = false; this.alCambiarTerreno(); }
        V3.Seguro.t('edificios', () => this.edificios.refrescar(dt)); V3.Seguro.cuadro(this, dt, real); this.arboles.enfocar(this.camTarget.x, this.camTarget.z, this.camDist); if (this.arboles.dirty) this.arboles.rebuild();
        this._ovT = (this._ovT || 0) + dt; if (this.edificios.dirtyOverlay && (this._ovT > 0.5 || (this.tool && ['lote', 'demoler'].includes(this.tool.k)))) { this._ovT = 0; this.edificios.dirtyOverlay = false; this.edificios.refrescarOverlay(); } /* las obras lo ensucian a cada rato: al construir con herramienta va al instante, si no, cada medio segundo */
        this._hud(dt); V3.Calidad.auto(this, real); if (this.nombres) { if ((this._nmT = (this._nmT || 0) + dt) > 2) { this._nmT = 0; this.nombres.refrescar(); } this.nombres.actualizar(dt); }
      }
      if (this.mundo && !this.cargando) V3.Ciud.cuadro(this, dt); V3.Civ.cuadro(this, dt); this._teclas(dt); this._updateCam(); V3.Manejo.camara(this, dt); if (this.mundo && !this.cargando) V3.Auto.camara(this, dt); V3.Manejo.cuadro(dt); V3.Foto.camara(this); V3.Des.camara(this, dt); try { V3.Seguro.t('dibujo', () => V3.Calidad.dibujar(this)); this._errR = 0; } catch (e) { if (!this._errR++) { console.error('[Vallesol] render', e); V3.avisoGL('Error al dibujar la escena 3D', (e && e.message) || String(e), false); } }
      V3.Fps.cuadro(this, now);
    }
    /* WASD / flechas: avanzar, retroceder y desplazarse según hacia dónde mira la cámara; Q/E giran. Mayús = más rápido */
    _teclas(dt) {
      const K = this.keys; if (!K || !this.mundo || V3.Manejo.on) return;
      const f = (K.w || K.arrowup ? 1 : 0) - (K.s || K.arrowdown ? 1 : 0), r = (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0), g = (K.e ? 1 : 0) - (K.q ? 1 : 0);
      if (g) this.camYaw += g * 1.7 * dt;
      if (f || r) {
        const sp = this.camDist * 0.85 * (this.shift ? 2.4 : 1) * dt, l = Math.hypot(f, r), sy = Math.sin(this.camYaw), cy = Math.cos(this.camYaw);
        this.camTarget.x += ((r / l) * cy - (f / l) * sy) * sp; this.camTarget.z += (-(r / l) * sy - (f / l) * cy) * sp; this._clampTarget();
      }
    }
    _dragActivo() { return !!this._pin; }
    _luz() {
      const so = V3.Cal.sol(this), ang = so.ang, el = so.el;
      const day = V3.clamp(el, 0, 1), night = 1 - day;
      this.sun.position.set(this.camTarget.x + Math.cos(ang) * 760, 120 + Math.max(30, el * 520 * (0.6 + 0.45 * so.y)), this.camTarget.z + Math.sin(ang) * 380 * so.lado); /* sol más bajo: sombras largas como en las referencias */
      const half = V3.clamp(this.camDist * 0.95 + 50, 90, 1600), sc = this.sun.shadow.camera; if (Math.abs(sc.right - half) > Math.min(8, half * 0.06)) { sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.updateProjectionMatrix(); }
      this.sun.target.position.copy(this.camTarget); const luzD = V3.smoothstep(-0.28, 0.3, el); this.sun.intensity = 0.95 + luzD * 1.65; /* la hora dorada dura más: el sol ilumina un rato aun muy bajo */ this.sun.shadow.radius = 1.8;
      const L = this._lc || (this._lc = { warm: new T.Color(0xfff2dc), dusk: new T.Color(V3.PAL.c_ff9a5a), nightC: new T.Color(V3.PAL.c_9db8e6), s0: new T.Color(V3.PAL.c_aecbe0), s1: new T.Color(V3.PAL.c_0e1c2a), s2: new T.Color(V3.PAL.c_f0a060) }), warm = L.warm, dusk = L.dusk, nightC = L.nightC;
      this.sun.color.copy(el < 0.25 && el > -0.25 ? dusk : warm).lerp(nightC, 1 - V3.smoothstep(-0.35, 0.02, el)); /* de noche, luz de luna */
      this.hemi.intensity = 1.25 + luzD * 0.05 + V3.clamp(1 - Math.abs(el - 0.1) * 3, 0, 1) * 0.75; /* al amanecer y al atardecer el sol rasante apenas da en el suelo: lo compensa el cielo */ this.hemi.color.setHex(0xb2cae4).lerp(L.s2, V3.clamp(1 - Math.abs(el) * 3, 0, 1) * 0.35); this.hemi.groundColor.setHex(V3.PAL.c_4a4234).lerp(new T.Color(V3.PAL.c_6a5030), day * 0.4);
      const sky = this._sky || (this._sky = new T.Color()); sky.copy(L.s0).lerp(L.s1, night).lerp(L.s2, V3.clamp(1 - Math.abs(el) * 5, 0, 0.5) * 0.5);
      this.scene.background.copy(sky); this.scene.fog.color.copy(sky);
      V3.setNight(V3.smoothstep(0.25, -0.05, el)); V3.Calidad.luz(this, el, day);
    }
    /* calendario: 200 s de simulación = 1 día; 30 días = 1 mes; 12 meses = 1 año. La partida empieza a las 14:00 del 1 de enero. */
    horaCalendario() { const f = this.sim ? this.sim.fecha : 0; return (14 + (f / 200) * 24) % 24; }
    fechaTexto() { return V3.Cal.texto(this); }
    /* dt solo lo pasa el bucle: entonces se refresca 4 veces por segundo; llamada sin dt, al instante */
    _hud(dt) { if (dt != null && (this._hdT = (this._hdT || 0) + dt) < 0.25) return; this._hdT = 0; $('hDinero').textContent = this.sim.ilimitado ? '∞' : V3.fmtNum(this.sim.dinero); const h = (this.hora | 0), mnt = ((this.hora % 1) * 60) | 0; $('hHora').textContent = `${String(h).padStart(2, '0')}:${String(mnt).padStart(2, '0')}`; $('hHora').title = this.fechaTexto(); if (this._fT !== this.fechaTexto()) { this._fT = this.fechaTexto(); let fe = $('hFecha'); if (!fe) { fe = document.createElement('span'); fe.id = 'hFecha'; fe.style.cssText = 'margin-left:6px;opacity:.8;font-size:.85em'; $('hHora').after(fe); } fe.textContent = this._fT; } let sv; try { sv = this.servicios.resumenHud(); } catch (e) { sv = '<span class="chip mal">Error en servicios: ' + e.message + '</span>'; if (!this._svErr) { this._svErr = 1; console.error(e); } } { /* interfaz limpia: solo lo esencial; el detalle (energía, agua, servicios…) se abre con el botón; los problemas siempre se ven */
      const det = !!this._hudDet, tmp = document.createElement('div'); tmp.innerHTML = sv; const chips = [...tmp.children], mal = chips.filter((c) => /mal|prob|alert|roj/.test(c.className) || /[⚠🚫]/.test(c.textContent));
      const vis = det ? sv : mal.slice(0, 3).map((c) => c.outerHTML).join('');
      $('barraInf').innerHTML = `<div class="l1">Pob. <b>${V3.fmtNum(this.sim.pop)}</b> · Empleos <b>${V3.fmtNum(this.sim.empleos)}</b><button class="btnDet" title="${det ? 'Ocultar' : 'Ver'} indicadores">${det ? '▴' : '▾'}</button></div>${vis ? `<div class="l2">${vis}</div>` : ''}<div class="l3">${this._chipsDemanda()}</div>`; } { const l3 = $('barraInf') && $('barraInf').querySelector('.l3'); if (l3) l3.onclick = () => this.panelDemanda(); } const ct = $('chipTraf'); if (ct) ct.onclick = () => this.transporte.corredores.panel(); if (this.transporte) this.transporte.corredores.tic(); const cp = $('chipProb'); if (cp) cp.onclick = () => this.panelEco(true); const ce = $('chipEtapas'); if (ce) ce.onclick = () => V3.Etapas.panel(this); const cu = $('chipTur'); if (cu) cu.onclick = () => V3.Gob.abrir(this, 'turismo'); const cf = $('chipFel'); if (cf) cf.onclick = () => this.panelEco(true); }
    /* panel de demanda: se abre al tocar las barras (también en móvil) y explica cada nivel */
    panelDemanda() {
      let el = $('panelDemanda'); if (!el) { el = document.createElement('div'); el.id = 'panelDemanda'; document.body.appendChild(el); }
      el.classList.toggle('on'); if (!el.classList.contains('on')) return;
      const N = { 1: ['🏠', 'Residencial'], 2: ['🏬', 'Comercial'], 3: ['🏭', 'Industrial'] }, L = ['Baja', 'Media', 'Alta'], pintar = () => {
        if (!el.classList.contains('on')) return; const S = this.sim;
        el.innerHTML = '<button class="x">×</button><h3>Demanda</h3>' + [1, 2, 3].map((z) => `<div class="dmZ"><b>${N[z][0]} ${N[z][1]}</b>` + [0, 1, 2].map((i) => { const v = S.demanda[z][i], p = Math.round(v * 100), ex = S.explicar(z, i); return `<div class="dmN"><span>${L[i]} densidad</span><span class="dmB"><i class="${v >= 0 ? 'pos' : 'neg'}" style="width:${Math.round(Math.abs(v) * 50)}%;${v >= 0 ? 'left:50%' : 'right:50%'}"></i></span><span class="dmV ${v >= 0 ? 'pos' : 'neg'}">${p > 0 ? '+' : ''}${p}%</span></div>` + (ex.length ? `<div class="dmE">${ex.join('<br>')}</div>` : ''); }).join('') + '</div>').join('') + '<p class="peAyuda">Verde: la gente pide más edificios de ese tipo y nivel. Rojo: no se construye nada nuevo. Lo que construyes coincide con el tipo, la densidad y el nivel de ingresos de la parcela.</p>';
        el.querySelector('.x').onclick = () => el.classList.remove('on');
      };
      pintar(); clearInterval(this._ivDem); this._ivDem = setInterval(() => { if (!el.classList.contains('on')) clearInterval(this._ivDem); else pintar(); }, 1500);
    }
    _chipsDemanda() {
      const N = { 1: ['🏠', 'Residencial'], 2: ['🏬', 'Comercial'], 3: ['🏭', 'Industrial'] }, L = ['baja', 'media', 'alta'], D = this.sim.demanda;
      return [1, 2, 3].map((z) => `<span class="dem" data-z="${z}" title="${N[z][1]}: demanda baja ${Math.round(D[z][0] * 100)}%, media ${Math.round(D[z][1] * 100)}%, alta ${Math.round(D[z][2] * 100)}%">${N[z][0]}${D[z].map((v, i) => `<i class="${v >= 0 ? 'pos' : 'neg'}" title="${L[i]}" style="height:${Math.round(3 + Math.abs(v) * 13)}px"></i>`).join('')}</span>`).join('');
    }
  }
  addEventListener('beforeunload', (e) => { if (window.vallesol && window.vallesol.mundo && window.vallesol.sim && window.vallesol.sim.pop > 0) { e.preventDefault(); e.returnValue = ''; } });
  const arrancar = () => { if (window.__vs3) return; window.__vs3 = 1; const dg = V3.diagGL(); if (!dg.ok) { V3.avisoGL('Este equipo no puede mostrar el juego en 3D', dg.razon, true); return; } if (dg.soft) V3.avisoGL('WebGL sin aceleración de vídeo', 'Se usa un renderizador por software («' + dg.render + '»): el juego irá muy lento. Activa la aceleración por hardware del navegador o actualiza el controlador de vídeo.', false); try { window.vallesol = new Juego(); } catch (e) { console.error(e); V3.Inicio.portada().then(() => V3.Inicio.error(e)); return; } V3.Inicio.portada(); };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', arrancar); else arrancar();
})();

/* diagnóstico: deja en la consola el origen exacto de cualquier error no capturado */
window.addEventListener('error', (e) => { try { console.error('[Vallesol] ' + e.message + ' · ' + (e.error && e.error.stack ? e.error.stack.split('\n').slice(1, 4).map((s) => s.trim()).join(' | ') : '')); } catch (_) {} });
