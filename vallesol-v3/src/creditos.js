/* Valletrópolis — créditos: autores de la música, los sonidos y los dibujos. La lista sale de recursos/CREDITOS.md (build.py la pasa a V3.REC.cred). */
(function () {
  'use strict';
  const V3 = window.V3, $ = (id) => document.getElementById(id);
  const lista = (n) => '<ul>' + V3.REC.cred[n].map(([uso, obra, , autor]) => `<li><b>${autor}</b><span>${obra}${n ? ' · ' + uso : ''}</span></li>`).join('') + '</ul>';
  V3.Creditos = {
    abrir() {
      this.cerrar(); const e = document.createElement('div'); e.id = 'credD'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Créditos');
      e.innerHTML = `<div><h3>Créditos</h3><p>Gracias a quienes regalan su trabajo en OpenGameArt.org (licencia libre CC0).</p><h4>Música</h4>${lista(0)}<h4>Sonidos y dibujos</h4>${lista(1)}<h4>Programas y letra</h4><ul><li><b>Autores de three.js</b><span>Dibujo en 3D · licencia MIT</span></li></ul><footer><button class="si" data-x>Cerrar</button></footer></div>`;
      e.onclick = (q) => { if (q.target === e || q.target.closest('[data-x]')) this.cerrar(); }; document.body.appendChild(e);
    },
    cerrar() { const e = $('credD'); if (e) e.remove(); },
  };
})();
