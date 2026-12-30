/* Vallesol v3 — pantallas: inicio (nueva partida / cargar partida / cargar región), generador de región por semilla,
   mapa de región con las conexiones ya trazadas, y diseñador de vías por perfil. */
(function () {
  'use strict';
  const V3 = window.V3, { WL } = V3.CFG, $ = (id) => document.getElementById(id);
  const DB = 'vallesol3';
  let _db = null;
  function idb() { if (_db) return Promise.resolve(_db); return new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('partidas')) d.createObjectStore('partidas'); if (!d.objectStoreNames.contains('regiones')) d.createObjectStore('regiones'); }; r.onsuccess = () => { _db = r.result; _db.onclose = () => { _db = null; }; _db.onversionchange = () => { _db.close(); _db = null; }; res(_db); }; r.onerror = () => rej(r.error); }); }
  async function put(store, k, v) { const d = await idb(); return new Promise((res, rej) => { const t = d.transaction(store, 'readwrite'); t.objectStore(store).put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
  async function get(store, k) { const d = await idb(); return new Promise((res) => { const r = d.transaction(store).objectStore(store).get(k); r.onsuccess = () => res(r.result); r.onerror = () => res(null); }); }
  async function keys(store) { const d = await idb(); return new Promise((res) => { const r = d.transaction(store).objectStore(store).getAllKeys(); r.onsuccess = () => res(r.result); r.onerror = () => res([]); }); }
  async function del(store, k) { const d = await idb(); return new Promise((res) => { const t = d.transaction(store, 'readwrite'); t.objectStore(store).delete(k); t.oncomplete = res; }); }

  const host = () => $('pantallas');
  const li = (k, s) => V3.Ico.li(k, s || 20);
  let pase = 0, foto = 0;
  /* todas usan la misma columna de la izquierda; a la derecha va la ciudad en miniatura o el mapa */
  function pantalla(html, c) {
    const h = host(), P = V3.PORTADAS || []; clearInterval(pase); /* capturas del propio juego que van pasando */
    const arte = /inJuego|inMapa/.test(c || '') ? '' : `<div class="inArte">${P.map((q, i) => `<img src="${q[1]}" alt="Captura del juego: ${q[0]}" class="${i === foto ? 'on' : ''}">`).join('')}<span>${P.length ? P[foto][0] : ''}</span></div>`;
    h.innerHTML = `<div class="pantalla ${c || ''}">${arte}<div class="caja">${html}</div></div>`;
    if (arte && P.length > 1) pase = setInterval(() => { const L = h.querySelectorAll('.inArte img'); if (!L.length) { clearInterval(pase); return; } L[foto].classList.remove('on'); foto = (foto + 1) % P.length; L[foto].classList.add('on'); h.querySelector('.inArte span').textContent = P[foto][0]; }, 7000);
    return h;
  }
  function cerrar() { host().innerHTML = ''; }
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); /* los nombres pueden venir de un archivo importado */

  const Inicio = (V3.Inicio = {
    bindJuego(j) { this.j = j; },
    async portada() {
      $('hud').classList.add('oculto'); cerrar();
      const parts = await keys('partidas'), regs = await keys('regiones');
      pantalla(`<img class="logoC" alt="" src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA1MTIgNTEyIj48ZGVmcz48Y2xpcFBhdGggaWQ9InIiPjxwYXRoIGQ9Ik0yNTYgNDhMNDY0IDI1NiAyNTYgNDY0IDQ4IDI1NnoiLz48L2NsaXBQYXRoPjwvZGVmcz48cmVjdCB3aWR0aD0iNTEyIiBoZWlnaHQ9IjUxMiIgZmlsbD0iIzBhMWYyMCIvPjxwYXRoIGQ9Ik0yNTYgNDhMNDY0IDI1NiAyNTYgNDY0IDQ4IDI1NnoiIGZpbGw9IiNmZmM4M2QiIHN0cm9rZT0iI2ZmYzgzZCIgc3Ryb2tlLXdpZHRoPSI1MCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIvPjxnIGNsaXAtcGF0aD0idXJsKCNyKSI+PHJlY3Qgd2lkdGg9IjUxMiIgaGVpZ2h0PSI1MTIiIGZpbGw9IiNmZmM4M2QiLz48cGF0aCBkPSJNMTA2IDIzMGg5MHY3MGgtOTB6TTMxNiAyMzBoOTB2NzBoLTkweiIgZmlsbD0iIzE0MTkxYyIvPjxwYXRoIGQ9Ik0xOTQgMTQ2aDEyNHYxNTBIMTk0eiIgZmlsbD0iIzE0MTkxYyIvPjxwYXRoIGQ9Ik0xODggMTM4aDEzNnYxM0gxODh6IiBmaWxsPSIjMTQxOTFjIi8+PGcgZmlsbD0iI2ZmYzgzZCI+PHJlY3QgeD0iMjA4IiB5PSIxNjQiIHdpZHRoPSIxNyIgaGVpZ2h0PSIxNyIgcng9IjIiLz48cmVjdCB4PSIyMzQiIHk9IjE2NCIgd2lkdGg9IjE3IiBoZWlnaHQ9IjE3IiByeD0iMiIvPjxyZWN0IHg9IjI2MCIgeT0iMTY0IiB3aWR0aD0iMTciIGhlaWdodD0iMTciIHJ4PSIyIi8+PHJlY3QgeD0iMjg2IiB5PSIxNjQiIHdpZHRoPSIxNyIgaGVpZ2h0PSIxNyIgcng9IjIiLz48cmVjdCB4PSIyMDgiIHk9IjE5NCIgd2lkdGg9IjE3IiBoZWlnaHQ9IjE3IiByeD0iMiIvPjxyZWN0IHg9IjIzNCIgeT0iMTk0IiB3aWR0aD0iMTciIGhlaWdodD0iMTciIHJ4PSIyIi8+PHJlY3QgeD0iMjYwIiB5PSIxOTQiIHdpZHRoPSIxNyIgaGVpZ2h0PSIxNyIgcng9IjIiLz48cmVjdCB4PSIyODYiIHk9IjE5NCIgd2lkdGg9IjE3IiBoZWlnaHQ9IjE3IiByeD0iMiIvPjxyZWN0IHg9IjIwOCIgeT0iMjI0IiB3aWR0aD0iMTciIGhlaWdodD0iMTciIHJ4PSIyIi8+PHJlY3QgeD0iMjM0IiB5PSIyMjQiIHdpZHRoPSIxNyIgaGVpZ2h0PSIxNyIgcng9IjIiLz48cmVjdCB4PSIyNjAiIHk9IjIyNCIgd2lkdGg9IjE3IiBoZWlnaHQ9IjE3IiByeD0iMiIvPjxyZWN0IHg9IjI4NiIgeT0iMjI0IiB3aWR0aD0iMTciIGhlaWdodD0iMTciIHJ4PSIyIi8+PHJlY3QgeD0iMjA4IiB5PSIyNTQiIHdpZHRoPSIxNyIgaGVpZ2h0PSIxNyIgcng9IjIiLz48cmVjdCB4PSIyMzQiIHk9IjI1NCIgd2lkdGg9IjE3IiBoZWlnaHQ9IjE3IiByeD0iMiIvPjxyZWN0IHg9IjI2MCIgeT0iMjU0IiB3aWR0aD0iMTciIGhlaWdodD0iMTciIHJ4PSIyIi8+PHJlY3QgeD0iMjg2IiB5PSIyNTQiIHdpZHRoPSIxNyIgaGVpZ2h0PSIxNyIgcng9IjIiLz48cmVjdCB4PSIxMTgiIHk9IjI0NCIgd2lkdGg9IjE1IiBoZWlnaHQ9IjE3IiByeD0iMiIvPjxyZWN0IHg9IjE0NCIgeT0iMjQ0IiB3aWR0aD0iMTUiIGhlaWdodD0iMTciIHJ4PSIyIi8+PHJlY3QgeD0iMTcwIiB5PSIyNDQiIHdpZHRoPSIxNSIgaGVpZ2h0PSIxNyIgcng9IjIiLz48cmVjdCB4PSIzMjUiIHk9IjI0NCIgd2lkdGg9IjE1IiBoZWlnaHQ9IjE3IiByeD0iMiIvPjxyZWN0IHg9IjM1MSIgeT0iMjQ0IiB3aWR0aD0iMTUiIGhlaWdodD0iMTciIHJ4PSIyIi8+PHJlY3QgeD0iMzc3IiB5PSIyNDQiIHdpZHRoPSIxNSIgaGVpZ2h0PSIxNyIgcng9IjIiLz48L2c+PHBhdGggZD0iTTIwIDMwMFEyNTYgMjYyIDQ5MiAzMDBWNTEySDIweiIgZmlsbD0iIzE0MTkxYyIvPjxwYXRoIGQ9Ik0yMDYgMjgzUTI1NiAyNzkgMzA2IDI4M0MzMTIgMzE2IDM1MCAzNTYgMzkyIDQwMFY1MTJIMTIwVjQwMEMxNjIgMzU2IDIwMCAzMTYgMjA2IDI4M3oiIGZpbGw9IiNmZmM4M2QiLz48cGF0aCBkPSJNMjUzIDI5Nmg2bDIgMjZoLTEwek0yNDkgMzM4aDE0bDMgMzRoLTIwek0yNDQgMzkwaDI0bDQgNTJoLTMyeiIgZmlsbD0iIzE0MTkxYyIvPjwvZz48cGF0aCBkPSJNMjU2IDQ4TDQ2NCAyNTYgMjU2IDQ2NCA0OCAyNTZ6IiBmaWxsPSJub25lIiBzdHJva2U9IiMxNDE5MWMiIHN0cm9rZS13aWR0aD0iMzAiIHN0cm9rZS1saW5lam9pbj0icm91bmQiLz48L3N2Zz4="><h1>Valletrópolis</h1><p class="sub"><span class="fase">Alpha</span>Del valle a la gran ciudad.</p>
        <button class="btn p" id="bNueva">${li('mas')}<span>Nueva ciudad</span></button>
        <button class="btn" id="bCargar"${parts.length ? '' : ' disabled'}>${li('guarda')}<span>Cargar partida<small>${parts.length ? (parts.length === 1 ? '1 ciudad guardada' : parts.length + ' ciudades guardadas') : 'Aún no hay ninguna'}</small></span></button>
        <button class="btn" id="bRegion">${li('mapa')}<span>Cargar región<small>${regs.length ? (regs.length === 1 ? '1 región guardada' : regs.length + ' regiones guardadas') : 'Aún no hay ninguna'}</small></span></button>
        <div class="inPar"><button class="btn" id="importar">${li('sube')}<span>Importar<small>Una ciudad o región en .json</small></span></button>${V3.Actu.hay() ? `<button class="btn" id="bActu">${li('recarga')}<span>Actualizar la app<small>${V3.Actu.texto()}</small></span></button>` : ''}</div>
        <button id="bCred">Créditos</button>`);
      $('bCred').onclick = () => V3.Creditos.abrir();
      if ($('bActu')) $('bActu').onclick = () => V3.Actu.abrir();
      $('bNueva').onclick = () => this.nuevaRegion();
      $('importar').onclick = () => this.importar();
      $('bCargar').onclick = () => this.cargarPartida();
      $('bRegion').onclick = () => this.cargarRegion();
    },
    /* crear el mundo: tarjetas con dibujo para lo que se elige a ojo y lo técnico recogido en «Más opciones» */
    nuevaRegion() {
      const R = V3.Region, E = { mundo: 'auto', relieve: 'plano', estilo: 'norte', dinero: '150000', rn: '15' }, P = V3.CFG.PSZ;
      const MU = [['auto', 'Sorpresa'], ['llanura', 'Llanura'], ['valle', 'Valle con ríos'], ['costa', 'Costa'], ['isla', 'Isla'], ['archipielago', 'Archipiélago'], ['istmo', 'Istmo'], ['continental', 'Continente'], ['montana', 'Montañas']];
      const DI = [['500000', 'Relajado', '500.000 Ⓥ'], ['150000', 'Normal', '150.000 Ⓥ'], ['50000', 'Difícil', '50.000 Ⓥ'], ['inf', 'Libre', 'Sin límite']];
      const carta = (g, v, dib, n, d) => `<button type="button" data-g="${g}" data-v="${v}" aria-pressed="${E[g] === v}">${dib}<b>${n}</b>${d ? `<small>${d}</small>` : ''}</button>`;
      const sl = (id, lab, mn, mx, v) => `<div><label class="cmp" for="${id}">${lab}: <b id="${id}V"></b></label><input type="range" id="${id}" min="${mn}" max="${mx}" value="${v}"></div>`;
      const sel = (id, lab, L, act) => `<div><label class="cmp" for="${id}">${lab}</label><select id="${id}">${L.map(([v, n]) => `<option value="${v}"${v === act ? ' selected' : ''}>${n}</option>`).join('')}</select></div>`;
      pantalla(`<h2>Crea tu mundo</h2><p class="sub">Elige cómo es y toca en el mapa dónde empieza tu ciudad.</p>
        <label class="cmp" for="rNombre">Nombre de la ciudad</label><input type="text" id="rNombre" value="Valletrópolis" maxlength="22">
        <h3>Terreno</h3><div class="crG cr3" id="rMundos">${MU.map(([v, n]) => carta('mundo', v, v === 'auto' ? `<i class="crAz">${li('dado', 30)}</i>` : `<canvas width="72" height="72" data-m="${v}"></canvas>`, n)).join('')}</div>
        <h3>Relieve</h3><div class="crS">${[['plano', 'Plano'], ['colinas', 'Colinas'], ['montanoso', 'Montañas'], ['auto', 'Natural']].map(([v, n]) => carta('relieve', v, '', n)).join('')}</div>
        <h3>Tamaño del mapa</h3><div class="crG cr2 crD">${[['9', 'Pequeño'], ['12', 'Mediano'], ['15', 'Grande'], ['18', 'Enorme']].map(([v, n]) => carta('rn', v, '', n, v + ' × ' + v)).join('')}</div>
        <h3>Arquitectura</h3><p class="sub">Cada una parte de ciudades concretas: así se construye hoy allí, con algún barrio antiguo.</p><div class="crG cr3" id="rLugares">${V3.LUGARES.map(([v, n, d]) => carta('estilo', v, `<img alt="" data-l="${v}">`, n, d)).join('')}</div>
        <h3>Dinero para empezar</h3><div class="crG cr2 crD">${DI.map(([v, n, d]) => carta('dinero', v, '', n, d)).join('')}</div>
        <details id="rAv"><summary class="cmp">Más opciones</summary>
          <div class="fila">${sl('rMon', 'Altura de montañas', 30, 200, 100)}${sl('rRios', 'Cantidad de ríos', 0, 300, 100)}</div>
          <div class="fila">${sl('rAncho', 'Tamaño de los ríos', 40, 250, 100)}${sl('rMar', 'Nivel del mar', -20, 20, 0)}</div>
          <div class="fila">${sel('rPres', 'Préstamo inicial', [['0', 'Sin préstamo'], ['10000', '10.000 Ⓥ'], ['50000', '50.000 Ⓥ'], ['100000', '100.000 Ⓥ']], '0')}${sel('rTope', 'Tope de deuda', [['100000', '100.000 Ⓥ'], ['250000', '250.000 Ⓥ'], ['600000', '600.000 Ⓥ'], ['1500000', '1.500.000 Ⓥ']], '600000')}</div>
          <label class="cmp" for="rSem">Número del mapa (el mismo número repite el mismo mapa)</label><input type="number" id="rSem" value="${(Math.random() * 1e9) | 0}"></details>
        <details id="rReal"><summary class="cmp">Jugar en una ciudad real</summary>
          <p class="sub">Con su relieve, costa, calles y edificios. Si el navegador no puede abrir el archivo solo, te pedirá elegirlo.</p>
          <button class="btn" data-ciudad="ciudades/miami/miami-region.json">Miami</button><button class="btn" data-ciudad="ciudades/santo-domingo/santo-domingo-completo.json">Santo Domingo</button><button class="btn" data-ciudad="ciudades/isla-mayor/isla-mayor-region.json" title="Ciudad inventada, inspirada en Nueva York: isla central, dos ríos, once puentes, metro y buses">Isla Mayor (como Nueva York)</button><button class="btn" data-ciudad="ciudades/region-harrisburg-elizabethtown/harrisburg-region.json">Harrisburg y Elizabethtown</button><button class="btn" id="rRealImp">${li('sube')}Importar otro .json</button></details>
        <canvas id="regionCanvas" width="720" height="720"></canvas><div id="crMapa"><button class="btn" id="rDado">${li('dado')}<span>Otro mapa</span></button><div id="rLeyenda"><span><i style="background:#f3b340"></i>Autopista</span><span><i style="background:#fff"></i>Carretera</span><span><i class="tr"></i>Tren</span><span><i class="pu"></i>Pueblo</span></div></div>
        <div class="inPie"><p id="rPista" role="status"></p><button class="btn" id="rVolver">Volver</button><button class="btn p" id="rEmpezar" disabled>Empezar aquí</button></div>`, 'inMapa inCrea');
      const cv = $('regionCanvas'), base = document.createElement('canvas'); base.width = base.height = cv.width; let enc = null, fallos = 0, tm = 0, tt = 0, sucio = true;
      const vivo = () => cv.isConnected, gen = () => ({ relieve: E.relieve, montanas: +$('rMon').value / 100, rios: +$('rRios').value / 100, anchoRio: +$('rAncho').value / 100, rn: +E.rn });
      const rotulos = () => { $('rMonV').textContent = $('rMon').value + '%'; $('rRiosV').textContent = +$('rRios').value ? $('rRios').value + '%' : 'ninguno'; $('rAnchoV').textContent = $('rAncho').value + '%'; $('rMarV').textContent = (+$('rMar').value > 0 ? '+' : '') + $('rMar').value; };
      /* cómo es una parcela: tierra firme, si es llana y qué le pasa por dentro */
      const mira = (sx, sy) => {
        const r = this.reg; let t = 0, ll = 0; for (let i = 0; i < 10; i++) for (let k = 0; k < 10; k++) { const X = sx * P + i * 128 + 64, Z = sy * P + k * 128 + 64, h = R.height(r, X, Z); if (h > WL + 1) { t++; if (Math.hypot(R.height(r, X + 40, Z) - h, R.height(r, X, Z + 40) - h) < 8) ll++; } }
        const en = (x, z) => x >= sx * P && x < (sx + 1) * P && z >= sy * P && z < (sy + 1) * P; return { t, ll, pueblo: (r.pueblos || []).some((p) => en(p.x, p.z)), en };
      };
      const cuenta = () => {
        const { sx, sy } = this.sel, q = mira(sx, sy), v = (k) => this._muestras.some(([tipo, L]) => tipo === k && L.some((p) => q.en(p[0], p[1]))), x = [];
        if (q.t < 100 && q.t >= 12) x.push('agua'); if (q.pueblo) x.push('un pueblo'); if (v('autopista')) x.push('autopista'); else if (v('carretera')) x.push('carretera'); if (v('rail')) x.push('tren');
        const n = q.t < 12 ? 'Casi todo es agua' : q.t < 55 ? 'Poca tierra firme' : q.ll < q.t * .6 ? 'Terreno con cuestas' : 'Buen sitio, terreno llano'; $('rPista').textContent = n + (x.length ? ', con ' + (x.length > 1 ? x.slice(0, -1).join(', ') + ' y ' + x[x.length - 1] : x[0]) : '') + '.'; $('rPista').className = q.t < 12 ? 'mal' : ''; $('rEmpezar').disabled = q.t < 12;
      };
      const marca = () => { if (!this.reg) return; const g = cv.getContext('2d'), c = cv.width / this.reg.rn; g.drawImage(base, 0, 0); if (enc) { g.fillStyle = '#ffffff2e'; g.fillRect(enc[0] * c, enc[1] * c, c, c); } const s = this.sel; if (!s) return; g.lineJoin = 'round'; for (const [w, col] of [[9, '#0007'], [5, '#ffc83d']]) { g.lineWidth = w; g.strokeStyle = col; g.strokeRect(s.sx * c, s.sy * c, c, c); } };
      const crea = () => {
        if (!vivo()) return; const s = +$('rSem').value | 0; try { this.reg = R.make(s, +$('rMar').value, E.mundo === 'auto' ? R.mundoDeSemilla(s) : E.mundo, E.estilo, gen()); } catch (e) { console.warn('[Vallesol] mapa ' + s, e); if (++fallos < 5) { $('rSem').value = (Math.random() * 1e9) | 0; pide(); minis(); } else $('rPista').textContent = 'No se pudo crear este mapa. Prueba con «Otro mapa».'; return; } fallos = 0; this._muestras = this.reg.arterias.map((a) => [a.tipo, R.sample(a)]);
        const RN = this.reg.rn; let b = null; for (let sx = 0; sx < RN; sx++) for (let sy = 0; sy < RN; sy++) { const q = mira(sx, sy), n = q.t + q.ll * .2 + (q.pueblo ? 25 : 0); if (!b || n > b.n) b = { sx, sy, n }; } this.sel = { sx: b.sx, sy: b.sy };
        this.pintarRegion(base, this.reg, null, () => {}); sucio = false; cv.classList.remove('gen'); marca(); cuenta();
      };
      /* generar tarda hasta un segundo: primero se avisa y luego se calcula */
      const pide = (ms) => { sucio = true; rotulos(); cv.classList.add('gen'); $('rEmpezar').disabled = true; $('rPista').className = ''; $('rPista').textContent = 'Creando el mapa…'; clearTimeout(tm); tm = setTimeout(crea, ms || 40); };
      /* miniaturas: la silueta de cada mundo con este mismo número de mapa, sin lagunas para que se lea en pequeño, de a una para no trabar la pantalla */
      /* foto de los edificios de cada lugar, de una en una para no frenar la pantalla */
      const lugares = () => { const L = [...document.querySelectorAll('#rLugares img')], una = () => { const m = L.shift(); if (!m || !vivo()) return; if (sucio) { L.unshift(m); setTimeout(una, 80); return; } const u = V3.Muestra.region(m.dataset.l); if (u) m.src = u; setTimeout(una, 30); }; una(); };
      const minis = (ms) => { clearTimeout(tt); const L = [...document.querySelectorAll('#rMundos canvas')], una = () => { const c = L.shift(); if (!c || !vivo()) return; if (sucio) { L.unshift(c); tt = setTimeout(una, 80); return; } const m = c.dataset.m; this.pintarRegion(c, R.make(+$('rSem').value | 0, +$('rMar').value, m, 'norte', { ...gen(), boceto: 1, rn: 9, rios: m === 'valle' ? 1 : 0, relieve: m === 'montana' ? 'montanoso' : 'plano' }), null, () => {}, true); tt = setTimeout(una, 15); }; tt = setTimeout(una, ms || 60); };
      const elige = (g, v) => { E[g] = v; document.querySelectorAll(`.inCrea [data-g="${g}"]`).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v))); };
      document.querySelector('.inCrea .caja').addEventListener('click', (e) => { const b = e.target.closest('[data-g]'); if (!b) return; const { g, v } = b.dataset; if (E[g] === v) return; elige(g, v); if (g === 'mundo') { if (v === 'montana') elige('relieve', 'montanoso'); pide(); } else if (g === 'relieve' || g === 'rn') pide(); else if (g === 'estilo') this.reg = this.reg && { ...this.reg, estilo: v }; });
      const donde = (e) => { const RN = this.reg.rn, r = cv.getBoundingClientRect(), f = (a, b, w) => V3.clamp(Math.floor((a - b) / w * RN), 0, RN - 1); return [f(e.clientX, r.left, r.width), f(e.clientY, r.top, r.height)]; };
      cv.onpointermove = (e) => { if (sucio || e.pointerType === 'touch') return; const d = donde(e); if (enc && enc[0] === d[0] && enc[1] === d[1]) return; enc = d; marca(); }; cv.onpointerleave = () => { enc = null; if (!sucio) marca(); };
      cv.onclick = (e) => { if (sucio) return; const [sx, sy] = donde(e); this.sel = { sx, sy }; marca(); cuenta(); };
      $('rDado').onclick = () => { $('rSem').value = (Math.random() * 1e9) | 0; pide(); minis(); };
      for (const id of ['rSem', 'rMar', 'rMon', 'rRios', 'rAncho']) $(id).oninput = () => { pide(180); minis(400); };
      $('rRealImp').onclick = () => this.importar(); document.querySelectorAll('[data-ciudad]').forEach((b) => { b.onclick = () => this.importar(b.dataset.ciudad); });
      $('rVolver').onclick = () => { clearTimeout(tm); clearTimeout(tt); this.portada(); };
      $('rEmpezar').onclick = () => { if (sucio || !this.sel) return; clearTimeout(tt); const pr = +$('rPres').value; this.reg.dinero = E.dinero; this.reg.estilo = E.estilo; this.reg.prestamo = { inicial: pr, tope: Math.max(+$('rTope').value, pr) }; this.empezar(this.reg, this.sel.sx, this.sel.sy, $('rNombre').value.trim() || 'Valletrópolis'); };
      pide(); minis(); lugares();
    },
    /* dibuja el mini-mapa de región con relieve y las arterias ya trazadas; solo = nada más que el terreno */
    pintarRegion(cv, reg, sel, onPick, solo) {
      const RN = reg.rn, g = cv.getContext('2d'), S = cv.width, u = S / 400 * Math.sqrt(9 / RN);
      const im = g.createImageData(S, S), d = im.data, step = (RN * V3.CFG.PSZ) / S, H = new Float32Array((S + 1) * (S + 1));
      for (let j = 0; j <= S; j++) for (let i = 0; i <= S; i++) H[j * (S + 1) + i] = V3.Region.height(reg, i * step, j * step);
      const mez = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], ORI = [126, 205, 205], HON = [47, 111, 158], ARE = [236, 220, 170], VER = [142, 184, 98], SEC = [178, 190, 112], ALT = [150, 146, 104], ROC = [188, 180, 164];
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
        const X = i * step, Z = j * step, q = j * (S + 1) + i, h = H[q]; let c;
        if (h < WL) c = mez(ORI, HON, Math.sqrt(Math.min(1, (WL - h) / 24)));
        else {
          const a = h - WL; c = mez(VER, SEC, V3.clamp((V3.fbm(X / 420, Z / 420, reg.seed + 5, 3) - 0.35) * 2.2, 0, 1)); if (a > 40) c = mez(c, ALT, Math.min(1, (a - 40) / 70)); if (a > 120) c = mez(c, ROC, Math.min(1, (a - 120) / 90)); if (a < 1.6) c = mez(ARE, c, a / 1.6);
          const s = V3.clamp(1 + ((h - H[q + 1]) + (h - H[q + S + 1])) / step * -1.6, 0.62, 1.28); c = [c[0] * s, c[1] * s, c[2] * s];
          const ur = reg.real ? V3.Region.urbano(reg, X, Z) : 0; if (ur > 0.04) c = mez(c, [206, 194, 184], Math.min(0.8, ur * 1.4));
        }
        const k = (j * S + i) * 4; d[k] = V3.clamp(c[0], 0, 255); d[k + 1] = V3.clamp(c[1], 0, 255); d[k + 2] = V3.clamp(c[2], 0, 255); d[k + 3] = 255;
      }
      g.putImageData(im, 0, 0); if (solo) return;
      const cell = S / RN; g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1; for (let i = 1; i < RN; i++) { g.beginPath(); g.moveTo(i * cell, 0); g.lineTo(i * cell, S); g.moveTo(0, i * cell); g.lineTo(S, i * cell); g.stroke(); }
      /* vías: borde oscuro y encima el color, con la autopista arriba de todo */
      const VI = { carretera: ['#5b5040', '#ffffff', 1.5], rail: ['#ffffffb0', '#3d434d', 1.5], autopista: ['#7a4f12', '#f3b340', 2.4] }; g.lineJoin = g.lineCap = 'round';
      for (const t of ['carretera', 'rail', 'autopista']) { const L = reg.arterias.filter((a) => a.tipo === t).map((a) => V3.Region.sample(a)), [bo, co, w] = VI[t]; for (const [col, an] of [[bo, w + 1.4], [co, w]]) { g.strokeStyle = col; g.lineWidth = an * u; if (t === 'rail' && col === co) { g.lineCap = 'butt'; g.setLineDash([4 * u, 3 * u]); } for (const s of L) { g.beginPath(); s.forEach((p, i) => (i ? g.lineTo(p[0] / step, p[1] / step) : g.moveTo(p[0] / step, p[1] / step))); g.stroke(); } g.setLineDash([]); g.lineCap = 'round'; } }
      for (const p of reg.pueblos || []) { g.fillStyle = '#d2513a'; g.strokeStyle = '#fff'; g.lineWidth = 1.6 * u; g.beginPath(); g.arc(p.x / step, p.z / step, 3.4 * u, 0, 7); g.fill(); g.stroke(); }
      if (sel) { g.strokeStyle = '#ffd666'; g.lineWidth = 3 * u; g.strokeRect(sel.sx * cell + 1.5, sel.sy * cell + 1.5, cell - 3, cell - 3); }
      cv.onclick = (e) => { const r = cv.getBoundingClientRect(), sx = Math.floor(((e.clientX - r.left) / r.width) * RN), sy = Math.floor(((e.clientY - r.top) / r.height) * RN); onPick(V3.clamp(sx, 0, RN - 1), V3.clamp(sy, 0, RN - 1)); };
    },
    /* comprar terreno: mapa de la región con tus parcelas y las que puedes comprar */
    comprar() {
      const j = this.j; if (!j || !j.mundo) return; const reg = j.reg, RN = reg.rn, fmt = V3.fmtNum;
      pantalla(`<h2>Comprar terreno</h2><p class="sub">Tus parcelas están en dorado; las que puedes comprar, en verde. El mapa jugable crece hasta ${V3.CFG.KMAX}×${V3.CFG.KMAX} parcelas.</p>
        <div id="regionWrap"><canvas id="regionCanvas" width="400" height="400"></canvas><div id="regionInfo"><p class="sub" id="cPista">Elige una parcela verde.</p><button class="btn p" id="cComprar" disabled>Comprar</button><button class="btn" id="volver">Cerrar</button></div></div>`, 'inMapa');
      const cv = $('regionCanvas'), g = cv.getContext('2d'); this.pintarRegion(cv, reg, null, () => {}); const base = g.getImageData(0, 0, cv.width, cv.height), cell = cv.width / RN; let sel = null;
      const own = () => [...j.comp].map((s) => s.split(',').map(Number)).map(([a, b]) => [j.sx + a, j.sy + b]);
      const dibujar = () => {
        g.putImageData(base, 0, 0);
        for (const [a, b] of own()) { g.fillStyle = 'rgba(255,214,102,.45)'; g.fillRect(a * cell, b * cell, cell, cell); }
        for (let b = 0; b < RN; b++) for (let a = 0; a < RN; a++) { const p = j.planCompra(a, b); if (p.ok || p.razon === 'No tienes Ⓥ suficiente') { g.fillStyle = p.ok ? 'rgba(80,220,140,.35)' : 'rgba(220,90,80,.3)'; g.fillRect(a * cell, b * cell, cell, cell); } }
        g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(j.sx * cell, j.sy * cell, j.k * cell, j.k * cell);
        if (sel) { g.strokeStyle = '#7fe0d3'; g.lineWidth = 3; g.strokeRect(sel[0] * cell + 1.5, sel[1] * cell + 1.5, cell - 3, cell - 3); }
      };
      cv.onclick = (e) => { const r = cv.getBoundingClientRect(), a = V3.clamp(Math.floor(((e.clientX - r.left) / r.width) * RN), 0, RN - 1), b = V3.clamp(Math.floor(((e.clientY - r.top) / r.height) * RN), 0, RN - 1); sel = [a, b]; const p = j.planCompra(a, b); $('cPista').textContent = p.ok ? `Parcela ${a + 1},${b + 1}: Ⓥ ${fmt(p.precio)}. Tienes Ⓥ ${fmt(j.sim.dinero)}.` : `Parcela ${a + 1},${b + 1}: ${p.razon}.`; $('cComprar').disabled = !p.ok; dibujar(); };
      $('cComprar').onclick = async () => { if (!sel) return; const p = j.planCompra(sel[0], sel[1]); if (!p.ok) return; cerrar(); await j.comprarParcela(sel[0], sel[1]); if (V3.Inicio.guardar) V3.Inicio.guardar().catch(() => {}); };
      $('volver').onclick = cerrar; dibujar();
    },
    async empezar(reg, sx, sy, nombre) {
      try {
        if (!this.j) throw new Error('El juego no pudo iniciar el motor 3D (WebGL). Prueba otro navegador o activa la aceleración por hardware.');
        cerrar(); $('hud').classList.remove('oculto');
        await this.j.cargarCiudad({ reg: { seed: reg.seed, agua: reg.agua, mundo: reg.mundo, estilo: reg.estilo, gen: reg.gen, prestamo: reg.prestamo, dinero: reg.dinero }, sx, sy, nombre, nueva: true });
      } catch (e) { this.error(e); }
    },
    error(e) { console.error(e); $('hud').classList.add('oculto'); pantalla(`<h2>No se pudo empezar</h2><p class="sub">${String(e && e.message || e).replace(/</g, '&lt;')}</p><pre style="white-space:pre-wrap;font-size:11px;color:#9bb8c2;max-width:560px">${String(e && e.stack || '').replace(/</g, '&lt;').slice(0, 700)}</pre><button class="btn p" id="volver">Volver al inicio</button>`); $('volver').onclick = () => this.portada(); },
    async cargarPartida() {
      const ks = await keys('partidas'); const items = [];
      for (const k of ks) { const v = await get('partidas', k); items.push({ k, v }); }
      pantalla(`<h2>Cargar partida</h2><div class="lista" id="lista"></div><button class="btn" id="volver">Volver</button>`);
      const L = $('lista'); if (!items.length) L.innerHTML = '<p class="sub">No hay partidas guardadas.</p>';
      items.sort((a, b) => (b.v.t || 0) - (a.v.t || 0)).forEach(({ k, v }) => { const d = document.createElement('div'); d.className = 'item'; d.innerHTML = `${esc(v.nombre || k)}<small>Ⓥ ${V3.fmtNum(v.dinero || 0)} · ${new Date(v.t || 0).toLocaleString('es')}</small>`; d.onclick = async () => { cerrar(); $('hud').classList.remove('oculto'); await this.j.cargarCiudad(v); }; const del2 = document.createElement('button'); del2.className = 'btn chico'; del2.innerHTML = li('bas', 18); del2.title = 'Borrar'; del2.setAttribute('aria-label', 'Borrar'); del2.onclick = async (e) => { e.stopPropagation(); await del('partidas', k); this.cargarPartida(); }; d.prepend(del2); L.appendChild(d); });
      $('volver').onclick = () => this.portada();
    },
    async cargarRegion() {
      const ks = await keys('regiones'); const items = [];
      for (const k of ks) { const v = await get('regiones', k); items.push({ k, v }); }
      pantalla(`<h2>Cargar región</h2><p class="sub">Una región guarda su semilla y todas sus ciudades con sus conexiones.</p><div class="lista" id="lista"></div><button class="btn" id="volver">Volver</button>`);
      const L = $('lista'); if (!items.length) L.innerHTML = '<p class="sub">Aún no has guardado ninguna región. Empieza una ciudad y se creará su región.</p>';
      items.forEach(({ k, v }) => { const d = document.createElement('div'); d.className = 'item'; const nC = Object.keys(v.ciudades || {}).length; d.innerHTML = `${esc(v.nombre || k)}<small>Semilla ${+v.seed} · ${nC} ciudad(es)</small>`; d.onclick = () => this.mapaRegion(v); L.appendChild(d); });
      $('volver').onclick = () => this.portada();
    },
    async mapaRegion(rg) {
      const reg = V3.Region.make(rg.seed, rg.agua || 0, rg.mundo, rg.estilo, rg.gen), RN = reg.rn;
      pantalla(`<h2>${esc(rg.nombre)}</h2><p class="sub">Elige una parcela. Las que ya tienen ciudad aparecen marcadas; las vecinas comparten carreteras, tren y autopista.</p>
        <div id="regionWrap"><canvas id="regionCanvas" width="400" height="400"></canvas><div id="regionInfo"><p class="sub" id="pista">—</p><button class="btn" id="volver">Volver</button></div></div>`, 'inMapa');
      const cv = $('regionCanvas');
      const pick = async (sx, sy) => { const key = sx + ',' + sy; cerrar(); $('hud').classList.remove('oculto'); const c = (rg.ciudades || {})[key] || Object.values(rg.ciudades || {}).find((q) => (q.comp || []).some((a) => q.sx + a[0] === sx && q.sy + a[1] === sy)); /* también si se toca una parcela comprada por una ciudad ampliada */ if (c) await this.j.cargarCiudad(c.txt ? { ...JSON.parse(await c.txt.text()), reg: { ...c.reg, gen: rg.gen } } : c); else await this.j.cargarCiudad({ reg: { seed: rg.seed, agua: rg.agua || 0, mundo: rg.mundo, estilo: rg.estilo, gen: rg.gen, prestamo: rg.prestamo, dinero: rg.dinero }, sx, sy, nombre: rg.nombre + ' ' + (sx + 1) + '-' + (sy + 1), nueva: true, regionNombre: rg.nombre }); };
      this.pintarRegion(cv, reg, null, pick);
      const g = cv.getContext('2d'), cell = cv.width / RN;
      const ocup = new Set(); for (const [key, q] of Object.entries(rg.ciudades || {})) { ocup.add(key); for (const a of q.comp || []) ocup.add((q.sx + a[0]) + ',' + (q.sy + a[1])); }
      for (const key of ocup) { const [sx, sy] = key.split(',').map(Number); g.fillStyle = 'rgba(255,214,102,.3)'; g.fillRect(sx * cell, sy * cell, cell, cell); g.strokeStyle = '#ffd666'; g.strokeRect(sx * cell + 2, sy * cell + 2, cell - 4, cell - 4); }
      { g.font = '600 11px sans-serif'; g.textAlign = 'center'; for (const q of Object.values(rg.ciudades || {})) { const w = (q.k || 1) * cell, x = q.sx * cell, y = q.sy * cell; if ((q.k || 1) < 3) continue; g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, w - 2); const t = String(q.nombre).split(' · ').pop().split(' '), li = []; for (const p of t) { const u = li[li.length - 1]; if (u && (u + ' ' + p).length < 17) li[li.length - 1] = u + ' ' + p; else li.push(p); } li.forEach((s, i) => { const yy = y + w / 2 + (i - (li.length - 1) / 2) * 13 + 4; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText(s, x + w / 2, yy); g.fillStyle = '#fff'; g.fillText(s, x + w / 2, yy); }); } }
      $('volver').onclick = () => this.cargarRegion();
    },
    /* menú en juego */
    menuJuego() {
      pantalla(`<h2>Partida</h2>
        <button class="btn p" id="guardar">${li('guarda')}<span>Guardar partida</span></button>
        <button class="btn" id="exportar">${li('baja')}<span>Exportar .json</span></button>
        <button class="btn" id="importar">${li('sube')}<span>Importar .json</span></button>
        <button class="btn" id="seguir">${li('play')}<span>Seguir jugando</span></button>
        <button class="btn" id="salir">${li('sal')}<span>Salir al inicio</span></button>
        <p class="sub" id="msg"></p>`, 'inJuego');
      $('seguir').onclick = cerrar;
      $('guardar').onclick = async () => { await this.guardar(); $('msg').textContent = 'Partida guardada.'; };
      $('salir').onclick = async () => { await this.guardar(); this.portada(); };
      $('exportar').onclick = () => { const d = this.j.serializar(); const blob = new Blob([JSON.stringify(d)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = (d.nombre || 'valletropolis') + '.json'; a.click(); };
      $('importar').onclick = () => this.importar();
    },
    /* abre un .json exportado; un archivo dañado o de otra cosa se rechaza sin tocar la ciudad abierta */
    importar(ruta) {
      const i = document.createElement('input'); i.type = 'file'; i.accept = '.json';
      const go = async (f) => {
        if (!f) return; let d = null; try { d = JSON.parse(await f.text()); } catch (e) { /* no es JSON */ }
        if (d && d.vallesolRegion && d.paquete && d.datos) { try { d = await V3.Empaque.abrir(d); } catch (e) { alert('No se pudo abrir la región: ' + (e && e.message || e)); return; } }
        if (d && d.vallesolRegion && d.ciudades && Number.isFinite(+d.seed)) { /* región entera: cada ciudad se guarda como texto aparte, para que el guardado automático no copie todas cada minuto */
          const rk = 'reg:' + (d.seed | 0), ya = await get('regiones', rk); if (ya && !confirm('Ya tienes guardada la región «' + ya.nombre + '». ¿Reemplazarla con el archivo?')) return;
          const rg = { nombre: String(d.nombre || 'Región'), seed: d.seed | 0, agua: d.agua || 0, mundo: d.mundo, estilo: d.estilo, gen: d.gen, prestamo: d.prestamo, dinero: d.dinero, credito: d.credito, ciudades: {} };
          for (const [k, q] of Object.entries(d.ciudades)) { const c = typeof q === 'function' ? q() : q; if (!c || !c.calles || !c.terreno) continue; if (d.credito) c.red = 1; /* región importada: red regional de luz y agua */ rg.ciudades[k] = { id: c.id, nombre: c.nombre, sx: c.sx, sy: c.sy, k: c.k, comp: c.comp, reg: { ...c.reg, gen: null }, txt: new Blob([JSON.stringify(c)]) }; }
          await put('regiones', rk, rg); $('hud').classList.add('oculto'); this.mapaRegion(rg); return;
        }
        if (!d || !d.reg || !Number.isFinite(+d.reg.seed) || !d.calles || !d.terreno) { alert('Ese archivo no es una ciudad de Valletrópolis o está dañado.'); return; }
        cerrar(); $('hud').classList.remove('oculto'); await this.j.cargarCiudad(d);
      };
      i.onchange = () => go(i.files[0]);
      if (ruta) fetch(ruta).then((r) => { if (!r.ok) throw 0; return r.blob(); }).then(go).catch(() => { alert('Elige el archivo «' + ruta.split('/').pop() + '» (carpeta ciudades) en la ventana que sigue.'); i.click(); }); else i.click();
    },
    /* región de la ciudad abierta (guardada) y paso a un mapa vecino */
    async regionActual() { const j = this.j; if (!j || !j.reg) return null; try { await this.guardar(); } catch (e) { /* sin guardar también se puede consultar */ } return await get('regiones', 'reg:' + j.reg.seed); },
    regionGuardada: (seed) => get('regiones', 'reg:' + seed),
    async irAMapa(sx, sy, cam) { const rg = await this.regionActual(); if (!rg) return; const c = Object.values(rg.ciudades || {}).find((q) => (q.comp || []).some((a) => q.sx + a[0] === sx && q.sy + a[1] === sy)); if (!c) { this.j.aviso('Ese mapa aún no tiene ciudad: ábrelo desde el mapa de la región'); return; }
      await this.j.cargarCiudad(c.txt ? { ...JSON.parse(await c.txt.text()), reg: { ...c.reg, gen: rg.gen } } : c); const j = this.j; if (cam && j.mundo) { j.camTarget.set(cam.x, 0, cam.z); j.camDist = cam.dist; j.camYaw = cam.yaw; j.camPitch = cam.pitch; j._clampTarget(); } },
    async guardar() {
      const d = this.j.serializar(); d.t = Date.now();
      await put('partidas', d.id, d);
      const rn = d.regionNombre || d.nombre, rk = 'reg:' + d.reg.seed;
      let rg = await get('regiones', rk) || { nombre: rn, seed: d.reg.seed, agua: d.reg.agua, mundo: d.reg.mundo, estilo: d.reg.estilo, gen: d.reg.gen, prestamo: d.reg.prestamo, dinero: d.reg.dinero, ciudades: {} };
      for (const k of Object.keys(rg.ciudades)) if (rg.ciudades[k].id === d.id) delete rg.ciudades[k]; /* al comprar terreno al norte u oeste cambia el origen: no dejar la copia vieja */
      rg.ciudades[d.sx + ',' + d.sy] = d; rg.nombre = rn; await put('regiones', rk, rg);
    },
    /* ---------- diseñador de vías ---------- */
    disenador() {
      const o = this.ultPerfil || { carriles: 1, estac: 'ninguno', ciclo: 'ninguno', acera: 'normal', arbolado: true, tranvia: false, mediana: false };
      const sel = (id, label, val, pares) => `<div><label class="cmp">${label}</label><select id="${id}">${pares.map((p) => `<option value="${p[0]}"${p[0] === val ? ' selected' : ''}>${p[1]}</option>`).join('')}</select></div>`;
      pantalla(`<h2>Diseñar vía</h2><p class="sub">Arma el perfil de la calle. Verás el corte en vivo. Luego la trazas como cualquier calle.</p>
        <canvas id="corte" class="vista" width="420" height="120" style="width:100%"></canvas>
        <div class="opc">
          ${sel('dCarr', 'Carriles por sentido', o.carriles, [[1, '1'], [2, '2'], [3, '3']])}
          ${sel('dEstac', 'Estacionamiento', o.estac, [['ninguno', 'Ninguno'], ['izq', 'Izquierda'], ['der', 'Derecha'], ['ambos', 'Ambos lados']])}
          ${sel('dCiclo', 'Ciclovía', o.ciclo, [['ninguno', 'Ninguna'], ['izq', 'Izquierda'], ['der', 'Derecha'], ['ambos', 'Ambos lados']])}
          ${sel('dAcera', 'Acera', o.acera, [['ninguna', 'Ninguna'], ['normal', 'Normal'], ['ancha', 'Ancha'], ['paseo', 'Paseo peatonal']])}
          ${sel('dArbol', 'Árboles', o.arbolado ? 1 : 0, [[1, 'Sí'], [0, 'No']])}
          ${sel('dMed', 'Centro', o.tranvia ? 'tranvia' : o.mediana ? 'mediana' : 'no', [['no', 'Nada'], ['mediana', 'Mediana'], ['tranvia', 'Tranvía']])}
        </div>
        <div style="margin-top:8px"><label class="cmp">Nombre</label><input type="text" id="dNombre" value="${o.nombre || 'Mi calle'}" maxlength="22"></div>
        <p class="sub" id="dInfo"></p>
        <button class="btn p" id="dCrear">Crear y usar</button><button class="btn" id="dVolver">Volver</button>`);
      const leer = () => ({ carriles: +$('dCarr').value, estac: $('dEstac').value, ciclo: $('dCiclo').value, acera: $('dAcera').value, arbolado: $('dArbol').value === '1', tranvia: $('dMed').value === 'tranvia', mediana: $('dMed').value === 'mediana', nombre: $('dNombre').value });
      const refrescar = () => {
        const op = leer(), fr = V3.perfilDeOpciones(op), w = fr.reduce((a, f) => a + f.w, 0);
        const cv = $('corte'), g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height);
        const esc = Math.min(11, (cv.width - 20) / w), x0 = (cv.width - w * esc) / 2, base = 92;
        const colF = { carril: '#3b3e43', estac: '#4a4d52', ciclo: '#4a9d6b', acera: '#bab5aa', paseo: '#a99c88', arbol: '#62903f', mediana: '#62903f', tranvia: '#555', muro: '#8f9296' };
        let x = x0;
        for (const f of fr) { const alto = f.t === 'acera' || f.t === 'paseo' ? 10 : f.t === 'arbol' || f.t === 'mediana' ? 8 : 0; g.fillStyle = colF[f.t] || '#777'; g.fillRect(x, base - 8 - alto, f.w * esc, 16 + alto); if (f.t === 'arbol' || (f.t === 'mediana' && f.arbol)) { g.fillStyle = '#3a6a2e'; g.beginPath(); g.arc(x + f.w * esc / 2, base - 18, 6, 0, 7); g.fill(); } if (f.t === 'estac') { g.fillStyle = '#c33'; g.fillRect(x + 2, base - 5, f.w * esc - 4, 10); } x += f.w * esc; }
        g.strokeStyle = '#ffd666'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(cv.width / 2, 8); g.lineTo(cv.width / 2, base + 20); g.stroke(); g.setLineDash([]);
        g.fillStyle = '#9bb8c2'; g.font = '12px system-ui'; g.fillText('ancho ' + w.toFixed(1) + ' m', x0, base + 32);
        $('dInfo').textContent = fr.filter((f) => f.t === 'carril').length + ' carriles · ' + (op.estac !== 'ninguno' ? 'parqueo ' + op.estac : 'sin parqueo') + (op.ciclo !== 'ninguno' ? ' · ciclovía' : '') + (op.tranvia ? ' · tranvía' : '');
      };
      ['dCarr', 'dEstac', 'dCiclo', 'dAcera', 'dArbol', 'dMed'].forEach((id) => { $(id).onchange = refrescar; });
      $('dNombre').oninput = refrescar; refrescar();
      $('dVolver').onclick = cerrar;
      $('dCrear').onclick = () => { const op = leer(); this.ultPerfil = op; const id = 'perfil_' + (this.j.nPerfil = (this.j.nPerfil || 0) + 1); V3.definirPerfil(id, op.nombre, V3.perfilDeOpciones(op), { custom: true, desc: 'Vía diseñada por ti.' }); this.j.perfilesCustom = this.j.perfilesCustom || []; this.j.perfilesCustom.push({ id, nombre: op.nombre, op }); cerrar(); V3.UI.construir(); this.j.setTool({ k: 'via', tipo: id }); this.j.aviso('Vía "' + op.nombre + '" lista: trázala en el mapa'); };
    },
  });
})();
