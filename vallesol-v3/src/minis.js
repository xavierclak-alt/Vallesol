/* Vallesol v3 — mini guías: la primera vez que se elige una herramienta, una tarjeta corta enseña cómo se usa (con el dedo o con ratón).
   Cada una sale una sola vez; todas se pueden volver a ver en Menú → Ayuda. */
(function () {
  'use strict';
  const V3 = window.V3, $ = (id) => document.getElementById(id), J = () => window.vallesol, LS = 'vs3_minis';
  const lee = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { return {}; } }, guarda = (o) => { try { localStorage.setItem(LS, JSON.stringify(o)); } catch (e) { /* sin almacenamiento */ } };
  const T = (d) => (d ? 'Toca' : 'Haz clic'), fin = (d) => (d ? ' y confirma con <b>✓</b>' : '');
  /* t título, dib dibujo, x(dedo) pasos */
  const G = {
    calle: { t: 'Trazar una calle', dib: 'via', x: (d) => [`${T(d)} donde empieza.`, `${T(d)} donde termina${fin(d)}.`, 'Empieza sobre otra calle para unirlas. Cambia el trazo en la barra de abajo.'].concat(d ? ['Cancelar: toca <b>✕</b>. Quitar el último punto o deshacer: toca <b>↩</b>.'] : []) },
    curva: { t: 'Calle en curva', dib: 'curva', x: (d) => [`${T(d)} donde empieza.`, `${T(d)} hacia dónde se dobla.`, `${T(d)} donde termina${fin(d)}.`] },
    cruces: { t: 'Cambiar un cruce', dib: 'cruce', x: (d) => [`${T(d)} un cruce para usar esta herramienta.`, 'También puedes tocar un cruce sin herramienta: salen juntos semáforo, altos, rotonda y mover.'] },
    autopista: { t: 'Autopista', dib: 'via', x: (d) => ['Se traza como una calle, pero no lleva cruces ni edificios a los lados.', 'Para unirla con tus calles usa un <b>intercambio</b>, en este mismo menú.'] },
    inter: { t: 'Intercambio', dib: 'cruce', x: (d) => [`${T(d)} sobre la autopista donde lo quieres.`, 'Gíralo o cámbiale el tamaño con los botones, y confírmalo.'] },
    tren: { t: 'Vía de tren', dib: 'via', x: (d) => ['Se traza como una calle, con curvas y cuestas suaves.', 'Después crea la línea en <b>Transporte → Tren</b>.'] },
    fila: { t: 'Una fila de lotes', dib: 'lotes', x: (d) => [`${T(d)} al borde de la calle, donde empieza la fila.`, `${T(d)} donde termina${fin(d)}.`, 'Los edificios salen solos si hay demanda. En <b>Ajustes</b> cambias pisos y medidas.'] },
    lote1: { t: 'Un lote a tu medida', dib: 'lote1', x: (d) => [`${T(d)} las dos esquinas del frente, junto a la calle.`, `${T(d)} hasta dónde llega el fondo${fin(d)}.`] },
    loteP: { t: 'Lote de cualquier forma', dib: 'loteP', x: (d) => [`${T(d)} cada esquina, una por una.`, 'Vuelve a la primera esquina para cerrarlo. Un lado debe tocar la calle.'] },
    editarL: { t: 'Cambiar o quitar lotes', dib: 'lote1', x: (d) => [`${T(d)} un lote que ya esté marcado.`, 'Al cambiarlo, su edificio se reconstruye con los ajustes nuevos.'] },
    servicio: { t: 'Colocar un servicio', dib: 'servicio', x: (d) => ['Ponlo junto a una calle: por ella llega a los vecinos.', `${T(d)} el sitio${fin(d)}.`, 'El mapa se pinta: <b>verde</b> ya tiene servicio, <b>rojo</b> lo necesita.'] },
    negocio: { t: 'Abrir un negocio', dib: 'negocio', x: (d) => ['Mira la <b>demanda</b> en su ficha antes de construir.', `${T(d)} un sitio cerca de sus clientes${fin(d)}.`] },
    parque: { t: 'Diseñar un parque', dib: 'parque', x: (d) => [d ? 'Toca cada punto del terreno y vuelve a tocar el primero para cerrarlo.' : 'Dibuja el terreno punto a punto y ciérralo en el primero.', 'Luego añade caminos, árboles, juegos y bancos.'] },
    linea: { t: 'Crear una línea', dib: 'linea', x: (d) => [`${T(d)} cada parada en orden.`, d ? 'Con dos o más, toca <b>Terminar línea</b>.' : 'Con dos o más, pulsa <b>Terminar línea</b> (o <b>Enter</b>).', 'Ponlas cerca de casas y de trabajos.'] },
    terreno: { t: 'Cambiar el terreno', dib: 'terreno', x: (d) => [`Arrastra ${d ? 'el dedo' : 'el ratón'} sobre el mapa.`, 'Se puede deshacer de una vez todo el trazo.'] },
    flora: { t: 'Plantar', dib: 'terreno', x: (d) => [`${T(d)} o arrastra sobre el terreno libre.`, 'Los árboles limpian el aire y bajan el ruido.'] },
    demoler: { t: 'Demoler', dib: 'demoler', x: (d) => [`${T(d)} lo que quieres quitar, o arrastra para quitar varios.`, 'Lo que está en rojo es lo que se va. Se puede deshacer.'] },
    mover: { t: 'Mover un edificio', dib: 'mover', x: (d) => [`${T(d)} el edificio.`, `${T(d)} el sitio nuevo, junto a una calle.`] },
    distrito: { t: 'Pintar un distrito', dib: 'distrito', x: (d) => [`Arrastra ${d ? 'el dedo' : 'el ratón'} sobre los barrios que le tocan.`, 'Cada distrito puede tener sus propias leyes.'] },
    norma: { t: 'Normas de la calle', dib: 'cruce', x: (d) => [`${T(d)} la calle donde se aplica.`, 'Vale para todo el tramo, de cruce a cruce.'] },
  };
  const M = (V3.Minis = {
    G, k: null,
    /* mini guía que corresponde a la herramienta en mano */
    de(j) {
      const t = j.tool; if (!t) return null; const m = j.viaModo;
      if (t.k === 'via') { const c = (V3.TIPOS_VIA[t.tipo] || {}).cls; return ['rotonda', 'mover', 'isleta', 'semaforo'].includes(m) ? 'cruces' : c === 'auto' ? 'autopista' : c === 'rail' ? 'tren' : m === 'curva' ? 'curva' : 'calle'; }
      if (t.k === 'lote') return t.m === 'editar' || t.m === 'quitar' ? 'editarL' : t.m === 'rect' ? 'lote1' : t.m === 'poly' ? 'loteP' : 'fila';
      if (t.k === 'servicio') return /^n_/.test(t.s) ? 'negocio' : 'servicio'; if (t.k === 'parque') return t.m === 'libre' || t.m === 'area' ? 'parque' : null; if (t.k === 'mover') return t.m === 'mover' ? 'mover' : null;
      return { inter: 'inter', bus: 'linea', terreno: 'terreno', flora: 'flora', demoler: 'demoler', distrito: 'distrito', norma: 'norma' }[t.k] || null;
    },
    cuerpo(k) { const g = G[k], d = V3.dedo(), D = V3.Guia.DIB; return `${(d && D[g.dib + 'D']) || D[g.dib]}<ol>${g.x(d).map((x) => `<li>${x}</li>`).join('')}</ol>`; },
    muestra(k) {
      this.quita(); const e = document.createElement('div'); e.id = 'mini'; e.setAttribute('role', 'status'); e.innerHTML = `<h4>${G[k].t}</h4>${this.cuerpo(k)}<div class="tpie"><button class="mno">No mostrar más guías</button><button class="msi">Entendido</button></div>`; document.body.appendChild(e); this.k = k;
      e.querySelector('.msi').onclick = () => this.visto(k); e.querySelector('.mno').onclick = () => { const o = lee(); o.no = 1; guarda(o); this.quita(); J().aviso('Las tienes en Menú → Ayuda'); };
    },
    visto(k) { const o = lee(); o[k] = 1; guarda(o); this.quita(); },
    quita() { const e = $('mini'); if (e) e.remove(); this.k = null; },
    tick() {
      const j = J(); if (!j || !j.mundo || j.cargando) { this.quita(); return; } const k = this.de(j);
      if (this.k && (k !== this.k || V3.Tutorial.activo || V3.NX.panel && !V3.NX.acompana && V3.NX.panel !== 'fly')) { if (!V3.Tutorial.activo) this.visto(this.k); else this.quita(); }
      if (!k || this.k || V3.Tutorial.activo || $('tutoOferta') || !V3.NX.recogida()) return; const o = lee(); if (!o.no && !o[k]) this.muestra(k);
    },
    /* apartado de la ayuda con todas las guías */
    ayuda() { return `<div id="miL">${Object.keys(G).map((k) => `<details><summary>${G[k].t}</summary>${this.cuerpo(k)}</details>`).join('')}</div><p><button id="miR">Volver a mostrarlas al jugar</button></p>`; },
    enlaza(el) { const b = el.querySelector('#miR'); if (b) b.onclick = () => { guarda({}); J().aviso('Las mini guías volverán a salir'); }; },
  });
  /* con el dedo la tarjeta tapa el mapa: al tocar el mapa con la herramienta en mano se da por vista */
  addEventListener('pointerdown', (e) => { if (M.k && V3.dedo() && e.target && e.target.tagName === 'CANVAS') M.visto(M.k); }, true);
  setInterval(() => M.tick(), 250);
})();
