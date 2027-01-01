/* Vallesol v3 — diseño de pantalla: el mismo juego con otra distribución y otros colores. Solo pone body[data-ui]; las reglas están al final de estilo.css.
   Se elige en Menú → Diseño de pantalla y se recuerda en este navegador. */
(function () {
  const LISTA = [
    { id: 'noche', n: 'Noche', d: 'El de siempre: oscuro, herramientas abajo', c: ['#1f2934', '#2a3642', '#ffc83d'] },
    { id: 'papel', n: 'Papel', d: 'Claro, con la barra flotando', c: ['#fbf8f1', '#e9e2d4', '#0f6b5c'] },
    { id: 'lateral', n: 'Compacto', d: 'Herramientas a la izquierda en columna, todo pequeño', c: ['#17203a', '#24304f', '#ff9466'] },
    { id: 'tablero', n: 'Tablero', d: 'Todo en una sola franja abajo', c: ['#202322', '#2f3432', '#7fd6b4'] }
  ], CLAVE = 'vallesol_diseno', ANCHO = matchMedia('(min-width:1000px) and (min-height:600px)');
  V3.Diseno = {
    LISTA,
    get id() { return document.body.dataset.ui || 'noche'; },
    get nombre() { return LISTA.find((q) => q.id === this.id).n; },
    /* con las herramientas en columna lo de la izquierda no empuja los avisos hacia arriba */
    get columna() { return this.id === 'lateral' && ANCHO.matches; },
    pon(id) { if (!LISTA.some((q) => q.id === id)) id = 'noche'; if (id === 'noche') delete document.body.dataset.ui; else document.body.dataset.ui = id; V3.Pref.pon(CLAVE, id); },
    lista(M) {
      M.innerHTML = '<h3>Diseño de pantalla</h3><div class="nxL disL">' + LISTA.map((q) => `<button data-ui-id="${q.id}" aria-pressed="${q.id === this.id}"><i>${q.c.map((c) => `<u style="background:${c}"></u>`).join('')}</i><span>${q.n}<small>${q.d}</small></span></button>`).join('') + '</div>';
      M.scrollTop = 0; M.onclick = (e) => { const b = e.target.closest('[data-ui-id]'); if (!b) return; this.pon(b.dataset.uiId); M.querySelectorAll('[data-ui-id]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); };
    }
  };
  /* el diseño de siempre es el lateral compacto (como la versión de Godot); «Noche» sigue disponible */
  const g = V3.Pref.lee(CLAVE, null); V3.Diseno.pon(g || (ANCHO.matches ? 'lateral' : 'noche'));
})();
