/* Vallesol v3 — pantallas: inicio (nueva partida / cargar partida / cargar región), generador de región por semilla,
   mapa de región con las conexiones ya trazadas, y diseñador de vías por perfil. */
(function () {
  'use strict';
  const V3 = window.V3, { RN, WL } = V3.CFG, $ = (id) => document.getElementById(id);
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
    const arte = c === 'inJuego' || c === 'inMapa' ? '' : `<div class="inArte">${P.map((q, i) => `<img src="${q[1]}" alt="Captura del juego: ${q[0]}" class="${i === foto ? 'on' : ''}">`).join('')}<span>${P.length ? P[foto][0] : ''}</span></div>`;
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
      pantalla(`<h1>Vallesol</h1><p class="sub">Tu ciudad, calle por calle.</p>
        <button class="btn p" id="bNueva">${li('mas')}<span>Nueva ciudad</span></button>
        <button class="btn" id="bCargar"${parts.length ? '' : ' disabled'}>${li('guarda')}<span>Cargar partida<small>${parts.length ? (parts.length === 1 ? '1 ciudad guardada' : parts.length + ' ciudades guardadas') : 'Aún no hay ninguna'}</small></span></button>
        <button class="btn" id="bRegion">${li('mapa')}<span>Cargar región<small>${regs.length ? (regs.length === 1 ? '1 región guardada' : regs.length + ' regiones guardadas') : 'Aún no hay ninguna'}</small></span></button>
        <button class="btn" id="importar">${li('sube')}<span>Importar<small>Una ciudad o región en .json</small></span></button>`);
      $('bNueva').onclick = () => this.nuevaRegion();
      $('importar').onclick = () => this.importar();
      $('bCargar').onclick = () => this.cargarPartida();
      $('bRegion').onclick = () => this.cargarRegion();
    },
    nuevaRegion() {
      const semilla = (Math.random() * 1e9) | 0;
      const opts = (o, sel) => Object.entries(o).map(([k, v]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${v.nombre || v}</option>`).join('');
      const sl = (id, lab, mn, mx, v, st) => `<div><label class="cmp">${lab}: <b id="${id}V"></b></label><input type="range" id="${id}" min="${mn}" max="${mx}" step="${st || 1}" value="${v}"></div>`;
      pantalla(`<h2>Nueva ciudad</h2><p class="sub">Elige el terreno y toca en el mapa la parcela donde quieres empezar.</p>
        <div class="fila"><div><label class="cmp">Nombre</label><input type="text" id="rNombre" value="Vallesol" maxlength="22"></div>
        <div><label class="cmp">Semilla</label><input type="number" id="rSem" value="${semilla}"></div><div class="inDado"><button class="btn chico" id="rDado" title="Semilla al azar" aria-label="Semilla al azar">${li('dado')}</button></div></div>
        <div class="fila" style="margin-top:8px"><div><label class="cmp">Forma del territorio</label><select id="rMundo"><option value="auto">Automática (según la semilla)</option>${opts(V3.Region.MUNDOS)}</select></div>
        <div><label class="cmp">Relieve</label><select id="rRelieve">${opts(V3.Region.RELIEVES, 'plano')}</select></div></div>
        <div class="fila" style="margin-top:8px"><div><label class="cmp">Estilo de edificios</label><select id="rEstilo">${opts(V3.Region.ESTILOS)}</select></div>
        <div><label class="cmp">Dinero</label><select id="rDinero"><option value="150000">Limitado: 150.000 Ⓥ</option><option value="50000">Escaso: 50.000 Ⓥ</option><option value="500000">Generoso: 500.000 Ⓥ</option><option value="inf">Ilimitado (modo libre)</option></select></div></div>
        <details id="rAv" style="margin-top:8px"><summary class="cmp" style="cursor:pointer">Ajustes avanzados del terreno</summary>
          <div class="fila">${sl('rMon', 'Altura de montañas', 30, 200, 100)}${sl('rRios', 'Cantidad de ríos', 0, 300, 100)}</div>
          <div class="fila">${sl('rAncho', 'Tamaño de los ríos', 40, 250, 100)}${sl('rMar', 'Nivel del mar', -20, 20, 0)}</div></details>
        <div class="fila" style="margin-top:8px"><div><label class="cmp">Préstamo inicial</label><select id="rPres"><option value="0">Sin préstamo</option><option value="10000">10.000 Ⓥ</option><option value="50000">50.000 Ⓥ</option><option value="100000">100.000 Ⓥ</option></select></div>
        <div><label class="cmp">Tope de deuda</label><select id="rTope"><option value="100000">100.000 Ⓥ</option><option value="250000">250.000 Ⓥ</option><option value="600000" selected>600.000 Ⓥ</option><option value="1500000">1.500.000 Ⓥ</option></select></div></div>
        <details id="rReal" style="margin-top:8px"><summary class="cmp" style="cursor:pointer">Regiones completas de ciudades reales</summary>
          <p class="sub">Regiones enteras con relieve, costa, calles y edificios reales. Si el navegador no puede abrir el archivo solo, te pedirá elegirlo.</p>
          <div class="fila" style="flex-wrap:wrap;gap:6px"><button class="btn" data-ciudad="ciudades/miami/miami-region.json">Miami, Florida</button> <button class="btn" data-ciudad="ciudades/santo-domingo/santo-domingo-completo.json">Santo Domingo, R. Dominicana</button> <button class="btn" data-ciudad="ciudades/region-nueva-york/nueva-york-region.json">Nueva York</button> <button class="btn" data-ciudad="ciudades/region-harrisburg-elizabethtown/harrisburg-region.json">Harrisburg y Elizabethtown, Pensilvania</button> <button class="btn" id="rRealImp">Importar otro .json</button></div></details>
        <div id="regionWrap" style="margin-top:14px"><canvas id="regionCanvas" width="400" height="400"></canvas>
          <div id="regionInfo"><div id="rLeyenda"></div><p class="sub" id="rStats"></p><p class="sub" id="rPista">Elige una parcela para empezar tu primera ciudad.</p></div></div><div class="inPie"><button class="btn" id="rVolver">Volver</button><button class="btn p" id="rEmpezar" disabled>Empezar aquí</button></div>`, 'inMapa');
      const mejor = (reg) => { let best = { sx: 1, sy: 1, l: -1 }; const pb = {}; for (const p of reg.pueblos || []) { const k = Math.floor(p.x / V3.CFG.PSZ) + ',' + Math.floor(p.z / V3.CFG.PSZ); pb[k] = 1; } for (let sx = 0; sx < RN; sx++) for (let sy = 0; sy < RN; sy++) { let l = 0; for (let i = 0; i < 10; i++) for (let k = 0; k < 10; k++) if (V3.Region.height(reg, sx * V3.CFG.PSZ + i * 128 + 64, sy * V3.CFG.PSZ + k * 128 + 64) > WL + 1) l++; const sc = l + (pb[sx + ',' + sy] ? 25 : 0); if (sc > best.l) best = { sx, sy, l: sc }; } return best; };
      const leerGen = () => ({ relieve: $('rRelieve').value, montanas: +$('rMon').value / 100, rios: +$('rRios').value / 100, anchoRio: +$('rAncho').value / 100, v: 3 }); /* v 3 = terreno realista con ríos y pueblos, y vías con cruces resueltos (trazado.js) */
      const rotulos = () => { $('rMonV').textContent = $('rMon').value + '%'; $('rRiosV').textContent = $('rRios').value > 0 ? $('rRios').value + '%' : 'ninguno'; $('rAnchoV').textContent = $('rAncho').value + '%'; $('rMarV').textContent = ($('rMar').value > 0 ? '+' : '') + $('rMar').value; };
      /* estadísticas de la vista previa: tierra y tierra construible (poca pendiente) */
      const stats = (reg) => { let t = 0, c = 0, n = 0; const P = V3.CFG.PSZ * RN, st = P / 60; for (let i = 0; i < 60; i++) for (let k = 0; k < 60; k++) { n++; const X = i * st + st / 2, Z = k * st + st / 2, h = V3.Region.height(reg, X, Z); if (h > WL) { t++; const hx = V3.Region.height(reg, X + 40, Z), hz = V3.Region.height(reg, X, Z + 40); if (h > WL + 1 && Math.hypot(hx - h, hz - h) < 8) c++; } } return `Tierra ${Math.round(100 * t / n)}% · construible ${Math.round(100 * c / n)}%`; };
      const render = () => { rotulos(); { const mv = $('rMundo').value; this.reg = V3.Region.make(+$('rSem').value, +$('rMar').value, mv === 'auto' ? V3.Region.mundoDeSemilla(+$('rSem').value) : mv, $('rEstilo').value, leerGen()); } const b = mejor(this.reg); this.sel = { sx: b.sx, sy: b.sy }; $('rEmpezar').disabled = false; $('rPista').textContent = `Parcela ${b.sx + 1},${b.sy + 1} elegida (la de más tierra). Toca otra en el mapa si prefieres.`; $('rStats').textContent = stats(this.reg); render2(); };
      const render2 = () => this.pintarRegion($('regionCanvas'), this.reg, this.sel, (sx, sy) => { this.sel = { sx, sy }; $('rEmpezar').disabled = false; $('rPista').textContent = `Parcela ${sx + 1},${sy + 1} elegida.`; render2(); });
      $('rDado').onclick = () => { $('rSem').value = (Math.random() * 1e9) | 0; render(); };
      let tm = 0; const dif = () => { clearTimeout(tm); tm = setTimeout(render, 120); };
      $('rRealImp').onclick = () => this.importar();
      document.querySelectorAll('[data-ciudad]').forEach((b) => { b.onclick = () => this.importar(b.dataset.ciudad); });
      $('rSem').oninput = dif; ['rMar', 'rMon', 'rRios', 'rAncho'].forEach((id) => { $(id).oninput = dif; }); $('rMundo').onchange = () => { if ($('rMundo').value === 'montana') $('rRelieve').value = 'montanoso'; render(); }; ['rRelieve', 'rEstilo'].forEach((id) => { $(id).onchange = render; });
      $('rVolver').onclick = () => this.portada();
      $('rEmpezar').onclick = () => { if (this.sel) { this.reg.dinero = $('rDinero').value; const pr = +$('rPres').value; this.reg.prestamo = { inicial: pr, tope: Math.max(+$('rTope').value, pr) }; } if (this.sel) this.empezar(this.reg, this.sel.sx, this.sel.sy, $('rNombre').value || 'Vallesol'); };
      render();
      $('rLeyenda').innerHTML = ['<span class="etq" style="background:#2f5fa0">autopista</span>', '<span class="etq" style="background:#8a8a8a">tren</span>', '<span class="etq" style="background:#6a5030">carretera</span>', '<span class="etq" style="background:#2fb0c0">agua</span>'].join('');
    },
    /* dibuja el mini-mapa de región con relieve y las arterias ya trazadas */
    pintarRegion(cv, reg, sel, onPick) {
      const g = cv.getContext('2d'), S = cv.width;
      const im = g.createImageData(S, S), d = im.data, step = (RN * V3.CFG.PSZ) / S;
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
        const X = i * step, Z = j * step, h = V3.Region.height(reg, X, Z); let r, gg, b;
        if (h < WL) { const t = Math.min(1, (WL - h) / 22); r = 60 - t * 30; gg = 150 - t * 70; b = 170 - t * 40; }
        else { const ur = reg.real ? V3.Region.urbano(reg, X, Z) : 0; const sh = 0.75 + 0.25 * Math.min(1, (h - WL) / 40); const dry = Math.min(1, Math.max(0, (V3.fbm(X / 90, Z / 90, reg.seed + 5, 3) - 0.4))); r = (90 + dry * 60) * sh; gg = (135 - dry * 20) * sh; b = (60 + dry * 10) * sh;
          const hl = V3.Region.height(reg, X - 6, Z - 6); const dh = (h - hl) * 6; r += dh; gg += dh; b += dh; if (ur > 0.04) { const t = Math.min(0.75, ur * 1.4); r += (178 - r) * t; gg += (160 - gg) * t; b += (146 - b) * t; } }
        const k = (j * S + i) * 4; d[k] = V3.clamp(r, 0, 255); d[k + 1] = V3.clamp(gg, 0, 255); d[k + 2] = V3.clamp(b, 0, 255); d[k + 3] = 255;
      }
      g.putImageData(im, 0, 0);
      const col = { autopista: '#2f5fa0', rail: '#d8d8d8', carretera: '#6a5030' };
      for (const a of reg.arterias) { const S2 = V3.Region.sample(a); g.strokeStyle = col[a.tipo]; g.lineWidth = a.tipo === 'autopista' ? 3 : a.tipo === 'rail' ? 1.6 : 2; if (a.tipo === 'rail') g.setLineDash([2, 3]); else g.setLineDash([]); g.beginPath(); S2.forEach((p, i) => { const x = p[0] / step, y = p[1] / step; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); }
      g.setLineDash([]);
      for (const p of reg.pueblos || []) { g.fillStyle = '#fff'; g.strokeStyle = '#222'; g.lineWidth = 1.5; g.beginPath(); g.arc(p.x / step, p.z / step, 3.2, 0, 7); g.fill(); g.stroke(); }
      const cell = S / RN; g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1;
      for (let i = 1; i < RN; i++) { g.beginPath(); g.moveTo(i * cell, 0); g.lineTo(i * cell, S); g.moveTo(0, i * cell); g.lineTo(S, i * cell); g.stroke(); }
      if (sel) { g.strokeStyle = '#ffd666'; g.lineWidth = 3; g.strokeRect(sel.sx * cell + 1.5, sel.sy * cell + 1.5, cell - 3, cell - 3); }
      cv.onclick = (e) => { const r = cv.getBoundingClientRect(), sx = Math.floor(((e.clientX - r.left) / r.width) * RN), sy = Math.floor(((e.clientY - r.top) / r.height) * RN); onPick(V3.clamp(sx, 0, RN - 1), V3.clamp(sy, 0, RN - 1)); };
    },
    /* comprar terreno: mapa de la región con tus parcelas y las que puedes comprar */
    comprar() {
      const j = this.j; if (!j || !j.mundo) return; const reg = j.reg, fmt = V3.fmtNum;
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
      const reg = V3.Region.make(rg.seed, rg.agua || 0, rg.mundo, rg.estilo, rg.gen);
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
      $('exportar').onclick = () => { const d = this.j.serializar(); const blob = new Blob([JSON.stringify(d)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = (d.nombre || 'vallesol') + '.json'; a.click(); };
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
        if (!d || !d.reg || !Number.isFinite(+d.reg.seed) || !d.calles || !d.terreno) { alert('Ese archivo no es una ciudad de Vallesol 3 o está dañado.'); return; }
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
