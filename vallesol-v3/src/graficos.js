/* Vallesol v3 — calidad gráfica: cuatro niveles que cambian la resolución, las sombras y el realismo de las superficies (reflejo del cielo en el vidrio,
   brillo del sol, mugre y color menos saturado). Se guarda en el navegador. Los uniformes comunes viven en V3.UR (materiales.js). */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, $ = (id) => document.getElementById(id);
  const NIV = [
    { id: 0, n: 'Baja', d: 'Para equipos lentos: sombras pequeñas, resolución normal y superficies lisas.', ratio: 1, sombra: 2048, q: 0 },
    { id: 1, n: 'Media', d: 'Sombras medianas y reflejos suaves del cielo en vidrio y asfalto.', ratio: 1.25, sombra: 2048, q: 1 },
    { id: 2, n: 'Alta', d: 'Sombras nítidas, reflejos, fachadas con relieve y sombra suave en rincones y al pie de los edificios.', ratio: 2, sombra: 4096, q: 2 },
    { id: 3, n: 'Ultra', d: 'Como Alta, con más resolución de pantalla y sombras finas. Pide una buena tarjeta de vídeo.', ratio: 2.5, sombra: 4096, q: 3 },
  ];
  const guardado = () => { const v = V3.Pref.lee('vs3_calidad', null); return v == null ? null : Math.max(0, Math.min(3, +v | 0)); };
  function crearPost() {
    const op = { type: T.HalfFloatType, samples: 4 }, escena = new T.WebGLRenderTarget(4, 4, Object.assign({ stencilBuffer: true }, op)); escena.depthTexture = new T.DepthTexture(4, 4, 1020, undefined, undefined, undefined, undefined, undefined, undefined, 1027); /* 24 bits de profundidad + 8 de plantilla (accesos.js) */
    const ao = new T.WebGLRenderTarget(4, 4, { depthBuffer: false }), ao2 = new T.WebGLRenderTarget(4, 4, { depthBuffer: false }), V = (x) => ({ value: x });
    const u = { tC: V(escena.texture), tD: V(escena.depthTexture), tA: V(ao.texture), tB: V(ao2.texture), px: V(new T.Vector2()), nf: V(new T.Vector2()), fov: V(new T.Vector2()), dist: V(300) };
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', com = 'varying vec2 vUv; uniform sampler2D tC, tD, tA, tB; uniform vec2 px, nf, fov; uniform float dist;\n float zl(vec2 q){ float d = texture2D(tD, q).x; return nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); }\n vec3 pos(vec2 q){ float z = zl(q); return vec3((q * 2.0 - 1.0) * fov * z, -z); }\n';
    const mat = (fs, tm) => new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: com + fs, depthTest: false, depthWrite: false, toneMapped: !!tm });
    const mAO = mat(`void main(){ vec3 p = pos(vUv); float z = -p.z; if (z > nf.y * 0.5) { gl_FragColor = vec4(1.0); return; }
      vec3 a = pos(vUv + vec2(px.x, 0.0)) - p, b = p - pos(vUv - vec2(px.x, 0.0)), c = pos(vUv + vec2(0.0, px.y)) - p, d = p - pos(vUv - vec2(0.0, px.y));
      vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
      float r = clamp(z * 0.022, 1.0, 16.0), rs = r / (z * fov.y * 2.0), giro = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) * 6.2832, s = 0.0; rs = min(rs, 0.12);
      for (int i = 0; i < 14; i++) { float k = (float(i) + 0.5) / 14.0, g = giro + float(i) * 2.39996; vec2 q = vUv + vec2(cos(g) * px.x / px.y, sin(g)) * rs * sqrt(k) * vec2(1.0, 1.0); vec3 v = (pos(q) - p) / r; float l = dot(v, v); s += max(0.0, dot(v, n) - 0.04) / (l + 0.06) * (1.0 - smoothstep(1.0, 3.0, l)); }
      float o = clamp(1.0 - s / 14.0 * 1.25, 0.0, 1.0); gl_FragColor = vec4(o, 0.0, 0.0, 1.0); }`);
    const mBlur = mat('void main(){ float z = zl(vUv), s = 0.0, w = 0.0; for (int i = -2; i <= 2; i++) for (int k = -2; k <= 2; k++) { vec2 q = vUv + vec2(float(i), float(k)) * px; float g = max(0.0, 1.0 - abs(zl(q) - z) / (z * 0.012 + 0.25)) + 0.001; s += texture2D(tA, q).r * g; w += g; } gl_FragColor = vec4(s / w, 0.0, 0.0, 1.0); }');
    const mFin = mat(`void main(){ vec3 c = texture2D(tC, vUv).rgb; float z = zl(vUv), o = 0.0, w = 0.0; for (int i = 0; i < 4; i++) { vec2 q = vUv + (vec2(float(i & 1), float(i >> 1)) - 0.5) * px; float g = max(0.0, 1.0 - abs(zl(q) - z) / (z * 0.01 + 0.2)) + 0.002; o += texture2D(tB, q).r * g; w += g; } o = o / w;
      float lum = dot(c, vec3(0.3, 0.59, 0.11)); o = mix(1.0, o, 0.85 * (1.0 - 0.45 * smoothstep(0.5, 1.4, lum))); c *= mix(vec3(o), vec3(1.0), vec3(0.05, 0.03, 0.0)); 
      gl_FragColor = vec4(max(c, 0.0), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * gl_FragColor.rgb * (3.0 - 2.0 * gl_FragColor.rgb), 0.18); }`, true);
    const sc = new T.Scene(), tri = new T.Mesh(new T.PlaneGeometry(2, 2), mAO); tri.frustumCulled = false; sc.add(tri);
    return { u, escena, ao, ao2, mAO, mBlur, mFin, sc, tri, cam: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), w: 0, h: 0 };
  }
  /* Vista: qué cae dentro de la cámara. Hay dos juegos de planos: el del cuadro (autos y gente) y uno más ancho que solo cambia (ver) cuando la cámara se
     mueve bastante (árboles y autos estacionados). El margen r incluye la sombra que el objeto proyecta hacia la pantalla. */
  const Vista = V3.Vista = {
    lista: false, ver: 0, c: [0, 0, 0], a: new Float64Array(16), b: new Float64Array(16), _k: null,
    _planos(P, cam, ex) {
      const e = cam.matrixWorld.elements, ty = Math.tan(cam.fov * Math.PI / 360) / (cam.zoom || 1), tx = ty * cam.aspect + ex; let k = 0;
      for (const [ax, sg, t] of [[0, 1, tx], [0, -1, tx], [4, 1, ty + ex], [4, -1, ty + ex]]) { const l = Math.hypot(1, t); for (let i = 0; i < 3; i++) P[k + i] = (sg * e[ax + i] + e[8 + i] * t) / l; P[k + 3] = -(P[k] * e[12] + P[k + 1] * e[13] + P[k + 2] * e[14]); k += 4; }
    },
    calc(cam, dist) {
      cam.updateMatrixWorld(); const e = cam.matrixWorld.elements, k = this._k; this._planos(this.a, cam, 0); this.c[0] = e[12]; this.c[1] = e[13]; this.c[2] = e[14];
      if (!k || k[6] !== cam.fov || k[7] !== cam.aspect || k[8] !== cam.zoom || Math.hypot(e[12] - k[0], e[13] - k[1], e[14] - k[2]) > Math.max(6, (dist || 100) * 0.04) || e[8] * k[3] + e[9] * k[4] + e[10] * k[5] < 0.9988) { this._planos(this.b, cam, 0.14); this._k = [e[12], e[13], e[14], e[8], e[9], e[10], cam.fov, cam.aspect, cam.zoom]; this.ver++; }
      this.lista = V3.Seguro.f.recorte !== false; /* sin el truco 'recorte' todo se da por visible */
    },
    _en(P, x, y, z, r) { return P[0] * x + P[1] * y + P[2] * z + P[3] < r && P[4] * x + P[5] * y + P[6] * z + P[7] < r && P[8] * x + P[9] * y + P[10] * z + P[11] < r && P[12] * x + P[13] * y + P[14] * z + P[15] < r; },
    ve(x, y, z, r) { return !this.lista || this._en(this.a, x, y, z, r); },
    veAncho(x, y, z, r) { return !this.lista || this._en(this.b, x, y, z, r); },
  };
  /* sube a la tarjeta solo las instancias en uso, no el búfer entero */
  V3.sube = (o, n) => { o.count = n; o.visible = n > 0; if (n) for (const a of [o.instanceMatrix, o.instanceColor]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } };
  const C = V3.Calidad = {
    NIV, nivel: 2,
    aplicar(j, n, temp) {
      if (n == null) n = guardado(); if (n == null) { const dg = V3.diagGL && V3.diagGL(); n = dg && dg.soft ? 0 : V3.Perfil.ligero ? 1 : 2; }
      n = Math.max(0, Math.min(3, n | 0)); this.nivel = n; const N = NIV[n]; if (!temp) V3.Pref.pon('vs3_calidad', n);
      const R = j.renderer; this._ratio(j);
      j.sun.shadow.mapSize.set(N.sombra, N.sombra); if (j.sun.shadow.map) { j.sun.shadow.map.dispose(); j.sun.shadow.map = null; }
      R.shadowMap.enabled = true; R.shadowMap.needsUpdate = true; R.toneMappingExposure = n >= 2 ? 1.1 : 1.05;
      V3.UR.uQ.value = N.q; if (j.scene) j.scene.traverse((o) => { if (o.material) { for (const m of [].concat(o.material)) m.needsUpdate = true; } });
      j.sun.shadow.normalBias = n >= 3 ? 0.45 : 0.7;
    },
    /* dibujo del cuadro. En Alta y Ultra pasa por una imagen intermedia con profundidad: de ahí sale la sombra suave de rincones, patios y pies de muro */
    conPost() { return NIV[this.nivel].q >= 2 && !this._sinPost; },
    /* las sombras se rehacen cuando hace falta: de cerca cada 2 cuadros; de lejos, donde un auto apenas se mueve en pantalla, cada 4 u 8. Al mover la cámara, al instante */
    /* resolución automática: si el juego va por debajo de unos 28 cuadros por segundo baja un poco la nitidez, y la recupera cuando sobra tiempo.
       Si bajar no ayuda (el límite es el procesador, no la tarjeta de vídeo), vuelve a la nitidez de antes y no insiste en un minuto */
    esc: 1, autoRes: V3.Pref.lee('vs3_autores', '1') !== '0',
    _ratio(j) { const R = j.renderer; R.setPixelRatio(Math.min(NIV[this.nivel].ratio, window.devicePixelRatio || 1) * this.esc); R.setSize(innerWidth, innerHeight); },
    auto(j, real) {
      const a = this._au || (this._au = { t: 0, n: 0, reloj: 0, no: 5, sube: 0, prev: 0, antes: 1 }); if (!this.autoRes || (V3.Foto && V3.Foto.on)) { a.t = a.n = 0; return; }
      if (real > 0.25) { a.t = a.n = 0; return; } /* pestaña en segundo plano o un tirón suelto: no cuenta */
      a.reloj += real; a.t += real; a.n++; if (a.t < 2) return; const ms = a.t / a.n * 1000, pon = (e) => { a.antes = this.esc; this.esc = e; this._ratio(j); }; a.t = a.n = 0;
      if (a.prev) { const p = a.prev; a.prev = 0; if (ms > p * 0.93) { pon(a.antes); a.no = a.reloj + 60; return; } }
      if (ms > 36 && this.esc > 0.6 && a.reloj > a.no) { a.prev = ms; a.sube = a.reloj + 20 * (a.subio ? 6 : 1); a.subio = 0; pon(Math.max(0.6, this.esc * 0.85)); }
      else if (ms < 18 && this.esc < 1 && a.reloj > a.sube) { a.subio = 1; a.sube = a.reloj + 20; pon(Math.min(1, this.esc / 0.85)); }
    },
    /* detalles pequeños de los servicios (luces, banderas, adornos): fuera de vista cuando medirían menos de unos 4 puntos */
    _menudo(j) {
      if (!j.servicios) return; if (!V3.Seguro.f.menudo) { if (this._mv !== 0) { this._mv = 0; for (const it of j.servicios.items) for (const g of it.group.children) if (g.isGroup) g.visible = true; } return; } if (this._mv === Vista.ver) return; this._mv = Vista.ver; const c = Vista.c;
      const radio = (g) => { let r = 0; g.updateWorldMatrix(true, true); const G = g.matrixWorld.elements; g.traverse((o) => { if (!o.geometry) return; if (o.isInstancedMesh) { r = 1e9; return; } const q = o.geometry; if (!q.boundingSphere) q.computeBoundingSphere(); const s = q.boundingSphere, e = o.matrixWorld.elements; r = Math.max(r, Math.hypot(e[12] - G[12], e[13] - G[13], e[14] - G[14]) + (s.center.length() + s.radius) * Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10]))); }); return r; };
      for (const it of j.servicios.items) { const d = Math.hypot(it.x - c[0], (it.y0 || 0) - c[1], it.z - c[2]); for (const g of it.group.children) { if (!g.isGroup) continue; const u = g.userData, n = g.children.length; if (u.nh !== n) { u.nh = n; u.ra = radio(g); } g.visible = u.ra > d * 0.001; } }
    },
    _sombras(j) {
      const M = j.renderer.shadowMap; if (!V3.Seguro.f.sombras) { M.autoUpdate = true; return; } M.autoUpdate = false; const t = j.camTarget, h = j.sun.shadow.camera.right, v = Vista.ver + (j.arboles ? j.arboles.nr : 0), k = this._sk, cada = h < 300 ? 2 : h < 800 ? 4 : 8; 
      if (k && ++k.n < cada && k.h === h && k.v === v && Math.hypot(t.x - k.x, t.z - k.z) < h * 0.02) return; this._sk = { n: 0, h, v, x: t.x, z: t.z }; M.needsUpdate = true;
    },
    dibujar(j) {
      if (V3.Disenador && V3.Disenador.on && V3.Disenador.paso < 3) { V3.Disenador.dibuja(j.renderer); return; } /* mesa de diseño: no se dibuja la ciudad */
      if (V3.Subsuelo) V3.Subsuelo.frame(j); Vista.calc(j.cam, j.camDist); V3.Seguro.prueba('menudo', () => this._menudo(j)); V3.Seguro.prueba('sombras', () => this._sombras(j));
      const R = j.renderer; if (!this.conPost()) { R.render(j.scene, j.cam); return; }
      const P = this._post || (this._post = crearPost()), s = R.getDrawingBufferSize(this._v2 || (this._v2 = new T.Vector2())), w = Math.max(2, s.x | 0), h = Math.max(2, s.y | 0);
      try {
        if (P.w !== w || P.h !== h) { P.w = w; P.h = h; P.escena.setSize(w, h); P.ao.setSize(w >> 1, h >> 1); P.ao2.setSize(w >> 1, h >> 1); }
        const U = P.u, c = j.cam; U.px.value.set(1 / (w >> 1), 1 / (h >> 1)); U.nf.value.set(c.near, c.far); U.fov.value.set(Math.tan(c.fov * Math.PI / 360) * c.aspect, Math.tan(c.fov * Math.PI / 360)).divideScalar(c.zoom || 1); U.dist.value = j.camDist || 300;
        R.setRenderTarget(P.escena); R.render(j.scene, c); const auto = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
        for (const [m, d] of [[P.mAO, P.ao], [P.mBlur, P.ao2], [P.mFin, null]]) { P.tri.material = m; R.setRenderTarget(d); R.render(P.sc, P.cam); } R.shadowMap.autoUpdate = auto;
      } catch (e) { this._sinPost = true; R.setRenderTarget(null); console.warn('[Vallesol] sin sombra de rincones', e); R.render(j.scene, j.cam); }
    },
    /* cada cuadro: dirección del sol y colores del cielo en el espacio de la cámara */
    luz(j, el, day) {
      const U = V3.UR, cam = j.cam; cam.updateMatrixWorld(); const inv = cam.matrixWorldInverse;
      U.uUpV.value.set(0, 1, 0).transformDirection(inv); U.uSunV.value.copy(j.sun.position).sub(j.sun.target.position).normalize().transformDirection(inv);
      U.uSunC.value.copy(j.sun.color).multiplyScalar(Math.min(1.2, j.sun.intensity / 2.4));
      const h = j.scene.background; U.uSkyH.value.copy(h); U.uSkyT.value.setHex(V3.PAL.c_5f9ee6).lerp(h, 1 - day * 0.8).multiplyScalar(0.55 + 0.45 * day); U.uDia.value = 0.15 + 0.85 * day;
    },
    panel(j) {
      let el = $('calidad'); if (el) { el.remove(); return; } el = document.createElement('div'); el.id = 'calidad';
const pinta = () => { el.innerHTML = '<button class="x">×</button><h3>Calidad gráfica</h3><div class="nxL">' + NIV.map((q) => `<label class="caF${q.id === C.nivel ? ' on' : ''}"><input type="radio" name="cal" value="${q.id}" ${q.id === C.nivel ? 'checked' : ''}><b>${q.n}</b><small>${q.d}</small></label>`).join('') + `</div><label class="caA"><span><b>Resolución automática</b><small>Si el juego va lento, baja un poco la nitidez y la recupera cuando puede.</small></span><input type="checkbox" class="ar" ${C.autoRes ? 'checked' : ''}></label><label class="caA"><span><b>Medidor de FPS</b><small>Cuadros por segundo, arriba a la derecha. Tócalo para ver el detalle.</small></span><input type="checkbox" class="fp" ${V3.Fps.on ? 'checked' : ''}></label>${V3.Seguro.TRUCOS.map((t) => `<label class="caA"><span><b>${t.n}</b><small>${t.d}</small></span><input type="checkbox" class="tr" data-t="${t.id}" ${V3.Seguro.f[t.id] !== false ? 'checked' : ''}></label>`).join('')}<label class="caA"><span><b>Perfil del equipo</b><small>Ahora: ${V3.Perfil.ligero ? "App (ligero)" : "PC (completo)"}. Al cambiarlo, el juego se recarga.</small></span><select class="pf"><option value="auto">Automático</option><option value="apk" ${V3.Perfil.ligero ? "selected" : ""}>Ligero (app)</option><option value="pc" ${V3.Perfil.ligero ? "" : "selected"}>Completo (PC)</option></select></label><p class="nxDes">Si el juego va a saltos, baja un nivel. Se recuerda en este navegador.</p>`; el.querySelector('.x').onclick = () => el.remove(); el.querySelector('.pf').onchange = (e) => { try { e.target.value === 'auto' ? localStorage.removeItem('vs3_perfil') : localStorage.setItem('vs3_perfil', e.target.value); } catch (x) {} location.reload(); }; el.querySelectorAll('.tr').forEach((c) => c.onchange = () => V3.Seguro.poner(c.dataset.t, c.checked)); el.querySelector('.fp').onchange = (e) => V3.Fps.poner(e.target.checked); el.querySelector('.ar').onchange = (e) => { C.autoRes = e.target.checked; V3.Pref.pon('vs3_autores', C.autoRes ? '1' : '0'); if (!C.autoRes && C.esc !== 1) { C.esc = 1; C._ratio(j); } }; el.querySelectorAll('input[name=cal]').forEach((r) => r.onchange = () => { C.aplicar(j, +r.value); j.aviso('Calidad gráfica: ' + NIV[C.nivel].n); pinta(); }); };
      pinta(); document.body.appendChild(el);
    },
  };
})();
