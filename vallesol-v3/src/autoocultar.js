// Nueva regla (26 dic): la UI se desvanece SOLO mientras dibujas (trazo de vía, zonificar, pintar, colocar) y vuelve al terminar. Sin ocultar por inactividad.
// (Antes) UI que se oculta sola: barra superior, aviso inferior, botón Menú y riel de menús salen solo al acercar el puntero (o tocar) al borde.
// Tecla U = alternar el modo (se recuerda). No toca los paneles de lote/inspector.
(function () {
  const $ = (id) => document.getElementById(id);
  const LS = 'vallesol3.uiAuto';
  /* Ocultamiento automático QUITADO (pedido del usuario, 26 dic): los paneles se quedan visibles hasta que se cierren. */
  const activo = false; try { localStorage.setItem(LS, '0'); } catch (e) { /* sin almacenamiento */ }
  const arriba = ['barraSup', 'barraInf', 'menuBtn'], der = ['inspector', 'ficha', 'consejo', 'panelNombres'], abajo = ['riel', 'fly'];
  let tArr = 0, tAba = 0, tDer = 0, mx = -1, my = -1, mantenArr = 0, mantenAba = 0;
  const T_OCULTAR = 2200;
  function tab(id, cls) { let t = $(id); if (!t) { t = document.createElement('div'); t.id = id; t.className = 'uiTab ' + cls; document.body.appendChild(t); } return t; }
  const tabA = tab('uiTabArr', 'arr'), tabB = tab('uiTabAba', 'aba');
  function poner(ids, visible) { ids.forEach((id) => { const e = $(id); if (e) e.classList.toggle('uiOculta', !visible); }); }
  function abiertoAba() { const n2 = $('nivel2'), n3 = $('nivel3'); return (n2 && !n2.classList.contains('oculto') && n2.children.length) || (n3 && !n3.classList.contains('oculto') && n3.children.length); }
  function sobre(ids) { return ids.some((id) => { const e = $(id); return e && e.matches(':hover'); }); }
  function enfoque() { const a = document.activeElement; return a && /INPUT|SELECT|TEXTAREA/.test(a.tagName) && arriba.concat(der, abajo).some((id) => { const e = $(id); return e && e.contains(a); }); }
  function mostrarArr() { tArr = performance.now(); poner(arriba, true); tabA.classList.remove('on'); }
  function mostrarAba() { tAba = performance.now(); poner(abajo, true); tabB.classList.remove('on'); }
  function mostrarDer() { tDer = performance.now(); poner(der, true); }
  function revisar() {
    const hud = $('hud'); if (!hud || hud.classList.contains('oculto')) { tabA.classList.remove('on'); tabB.classList.remove('on'); poner(der, true); return; }
    document.body.classList.toggle('uiAuto', activo);
    if (!activo) { poner(arriba, true); poner(abajo, true); poner(der, true); tabA.classList.remove('on'); tabB.classList.remove('on'); return; }
    const ahora = performance.now(), H = innerHeight;
    if (my >= 0 && my < 56 || sobre(arriba) || enfoque() || mantenArr) mostrarArr();
    if (mx >= 0 && mx < 24 && my > 60 || sobre(abajo) || abiertoAba() || mantenAba) mostrarAba();
    if (mx >= 0 && my >= 0 && mx > innerWidth - 36 || sobre(der)) mostrarDer();
    poner(der, performance.now() - tDer < 5000);
    const vArr = ahora - tArr < T_OCULTAR, vAba = ahora - tAba < T_OCULTAR;
    poner(arriba, vArr); poner(abajo, vAba);
    tabA.classList.toggle('on', !vArr); tabB.classList.toggle('on', !vAba);
  }
  addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, true);
  addEventListener('pointerdown', (e) => { mx = e.clientX; my = e.clientY; if (e.pointerType === 'touch') { if (my < 56) mostrarArr(); if (mx < 30 && my > 60) mostrarAba(); } }, true);
  addEventListener('pointerleave', () => { my = -1; }, true);
  document.addEventListener('mouseleave', () => { my = -1; });
  tabA.addEventListener('pointerdown', (e) => { e.stopPropagation(); mostrarArr(); });
  tabB.addEventListener('pointerdown', (e) => { e.stopPropagation(); mostrarAba(); });
  tabA.addEventListener('pointerenter', mostrarArr); tabB.addEventListener('pointerenter', mostrarAba);
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName || '')) return;
    const k = e.key.toLowerCase();
    if (k === 'u') return;
    else if (k === 'escape' || k === 'enter') return;
    else if (activo && (k === ' ' || /^[0-9]$/.test(k))) { mostrarArr(); }
  });
  // cambios de herramienta/menús: mostrar el riel un momento
  const mo = new MutationObserver(() => { if (activo) { const n2 = $('nivel2'), n3 = $('nivel3'); if ((n2 && !n2.classList.contains('oculto')) || (n3 && !n3.classList.contains('oculto'))) mostrarAba(); } });
  const iniObs = () => { ['nivel2', 'nivel3'].forEach((id) => $(id) && mo.observe($(id), { attributes: true, attributeFilter: ['class'], childList: true })); };
  iniObs();
  const vis = {};
  const mo2 = new MutationObserver(() => { if (!activo) return; let c = 0; ['nivelVia', 'reglasZona'].concat(der).forEach((id) => { const e = $(id); if (!e) return; const v = !e.classList.contains('oculto') && e.style.display !== 'none'; if (vis[id] !== v) { vis[id] = v; if (v) c = 1; } }); if (c) { mostrarArr(); mostrarDer(); } });
  ['nivelVia', 'reglasZona'].forEach((id) => $(id) && mo2.observe($(id), { attributes: true, attributeFilter: ['class'] }));
  der.forEach((id) => $(id) && mo2.observe($(id), { attributes: true, attributeFilter: ['style'] }));
  /* ===== desvanecer mientras se dibuja ===== */
  let pulsado = false;
  addEventListener('pointerdown', (e) => { const j = window.vallesol; pulsado = !!(e.button === 0 && e.target && e.target.tagName === 'CANVAS' && j && j.tool && j.tool.k !== 'inspeccionar'); }, true);
  addEventListener('pointerup', () => { pulsado = false; }, true); addEventListener('pointercancel', () => { pulsado = false; }, true); addEventListener('blur', () => { pulsado = false; });
  function dibujando() { const j = window.vallesol; if (!j || !j.tool) return false; return !!(pulsado || (j.viaPts && j.viaPts.length) || (j.lotePts && j.lotePts.length) || j._pin); }
  let dibAntes = false;
  setInterval(() => { const d = dibujando(); if (d !== dibAntes) { dibAntes = d; document.body.classList.toggle('dibujando', d); } }, 60);
  // un aviso del juego muestra la barra superior un instante
  setInterval(revisar, 120);
  window.V3 = window.V3 || {}; V3.uiAuto = { get activo() { return activo; }, mostrar() { mostrarArr(); mostrarAba(); } };
  setTimeout(() => { mostrarArr(); mostrarAba(); }, 0);
})();
