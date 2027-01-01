/* Vallesol v3 — diseño de pantalla: el mismo juego con otra distribución y otros colores. Solo pone body[data-ui]; las reglas están al final de estilo.css.
   Se elige en Menú → Diseño de pantalla y se recuerda en este navegador. */
(function () {
  const LISTA = [
    { id: 'noche', n: 'Noche', d: 'El de siempre: oscuro, herramientas abajo', c: ['#1f2934', '#2a3642', '#ffc83d'] },
    { id: 'papel', n: 'Papel', d: 'Claro, con la barra flotando', c: ['#fbf8f1', '#e9e2d4', '#0f6b5c'] },
    { id: 'lateral', n: 'Azul', d: 'Azul marino con naranja, barra abajo', c: ['#17203a', '#24304f', '#ff9466'] },
    { id: 'tablero', n: 'Tablero', d: 'Todo en una sola franja abajo', c: ['#202322', '#2f3432', '#7fd6b4'] }
  ], CLAVE = 'vallesol_diseno', ANCHO = matchMedia('(min-width:1000px) and (min-height:600px)');
  /* distribución de los paneles (independiente del tema de colores) */
  const DIST = [
    { id: 'nuestra', n: 'Nuestra', d: 'Barra de iconos abajo, tira de tarjetas encima', c: ['#1f2934', '#2a3642', '#ffc83d'] },
    { id: 'clasica', n: 'Clásica', d: 'Estilo SimCity: barra clara arriba, iconos redondos abajo', c: ['#f4f7f9', '#e3eaf0', '#2f8fd0'] },
    { id: 'moderna', n: 'Moderna', d: 'Estilo Cities: Skylines 2: datos arriba, accesos a la izquierda, barra abajo', c: ['#1d2430', '#2b3442', '#3cb6e8'] },
    { id: 'newgen', n: 'New generation', d: 'Estilo Citystate: vidrio, columna fina a la izquierda', c: ['#12161b', '#2a323b', '#e8b33c'] }
  ], CLAVE2 = 'vallesol_distribucion';
  V3.Diseno = {
    LISTA, DIST,
    get dist() { return document.body.dataset.lay || 'nuestra'; },
    ponDist(id) { if (!DIST.some((q) => q.id === id)) id = 'nuestra'; if (id === 'nuestra') delete document.body.dataset.lay; else document.body.dataset.lay = id; V3.Pref.pon(CLAVE2, id); },
    get id() { return document.body.dataset.ui || 'noche'; },
    get nombre() { return LISTA.find((q) => q.id === this.id).n; },
    /* con las herramientas en columna lo de la izquierda no empuja los avisos hacia arriba */
    get columna() { return this.dist === 'newgen' && ANCHO.matches; },
    pon(id) { if (!LISTA.some((q) => q.id === id)) id = 'noche'; if (id === 'noche') delete document.body.dataset.ui; else document.body.dataset.ui = id; V3.Pref.pon(CLAVE, id); },
    lista(M) {
      const fila = (L, at, act) => L.map((q) => `<button data-${at}="${q.id}" aria-pressed="${q.id === act}"><i>${q.c.map((c) => `<u style="background:${c}"></u>`).join('')}</i><span>${q.n}<small>${q.d}</small></span></button>`).join('');
      M.innerHTML = '<h3>Distribución</h3><div class="nxL disL">' + fila(DIST, 'dist-id', this.dist) + '</div><h3>Tema de colores</h3><p style="margin:0 0 6px;font-size:12.5px;opacity:.75">Solo cambia los colores de la distribución «Nuestra»; las otras traen los suyos.</p><div class="nxL disL">' + LISTA.map((q) => `<button data-ui-id="${q.id}" aria-pressed="${q.id === this.id}"><i>${q.c.map((c) => `<u style="background:${c}"></u>`).join('')}</i><span>${q.n}<small>${q.d}</small></span></button>`).join('') + '</div>';
      M.scrollTop = 0; M.onclick = (e) => { const d = e.target.closest('[data-dist-id]'); if (d) { this.ponDist(d.dataset.distId); M.querySelectorAll('[data-dist-id]').forEach((x) => x.setAttribute('aria-pressed', String(x === d))); return; } const b = e.target.closest('[data-ui-id]'); if (!b) return; this.pon(b.dataset.uiId); M.querySelectorAll('[data-ui-id]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); };
    }
  };
  /* el diseño de siempre es «Noche»: barra abajo tipo Cities: Skylines 2, compacta */
  const g = V3.Pref.lee(CLAVE, null); V3.Diseno.pon(g || 'noche'); V3.Diseno.ponDist(V3.Pref.lee(CLAVE2, 'nuestra'));
})();
