/* Vallesol v3 — actualizar la app de Android. La app nunca busca ni cambia de versión por su cuenta: solo cuando el jugador toca «Actualizar la app».
   La parte de Android (Main.java) da version(), buscar() y actualizar(), y contesta por window.vallesolActu(qué, dato). En el navegador no hace falta y no se muestra. */
(function () {
  'use strict';
  const V3 = window.V3, $ = (id) => document.getElementById(id), app = () => (window.Android && window.Android.buscar ? window.Android : null);
  /* la versión son los minutos desde 1970: se enseña como fecha */
  const fecha = (v) => (v > 0 ? new Date(v * 60000).toLocaleString('es', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }) : 'desconocida');
  const Actu = {
    hay: () => !!app(), texto: () => (app() ? 'Tienes la del ' + fecha(app().version()) : ''),
    abrir() {
      if (!app()) return; let e = $('actuD'); if (!e) { e = document.createElement('div'); e.id = 'actuD'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Actualizar la app'); document.body.appendChild(e); }
      e.onclick = (q) => { const k = q.target.closest('[data-a]'); if (!k) return; if (k.dataset.a === 'x') this.cerrar(); else if (k.dataset.a === 'b') this.buscar(); else this.instalar(); }; this.buscar();
    },
    cerrar() { if (this.ocupado) return; const e = $('actuD'); if (e) e.remove(); },
    pinta(t, x, bot) { const e = $('actuD'); if (e) e.innerHTML = `<div><h3>${t}</h3><p>${x}</p><small>Tu versión: ${fecha(app().version())}</small><footer>${bot}</footer></div>`; },
    buscar() { this.pinta('Buscando…', 'Miro si hay una versión nueva. No se cambia nada todavía.', '<button data-a="x">Cancelar</button>'); app().buscar(); },
    async instalar() {
      if (this.ocupado) return; this.ocupado = true; this.pinta('Guardando tu ciudad…', 'Después descargo la versión nueva.', '');
      try { if (!$('hud').classList.contains('oculto')) await V3.Inicio.guardar(); } catch (e) { this.ocupado = false; this.pinta('No actualicé', 'No se pudo guardar tu ciudad, así que dejé todo como estaba.', '<button data-a="x">Cerrar</button>'); return; }
      this.pinta('Descargando…', 'No cierres la app. <b id="actuMb"></b>', ''); app().actualizar();
    },
    llega(que, v) {
      if (que === 'baja') { const m = $('actuMb'); if (m) m.textContent = (v / 1048576).toFixed(1).replace('.', ',') + ' MB'; return; } if (que === 'fallo') this.ocupado = false; if (!$('actuD')) return;
      if (que === 'hay') this.pinta('Hay una versión nueva', 'Es del ' + fecha(v) + '. Al actualizar se guarda tu ciudad y el juego se vuelve a abrir.', '<button data-a="x">Ahora no</button><button class="si" data-a="i">Actualizar</button>');
      else if (que === 'igual') this.pinta('Ya tienes la última', 'No hay nada que actualizar.', '<button class="si" data-a="x">Cerrar</button>');
      else if (que === 'fallo') this.pinta('No se pudo', 'Revisa el internet e inténtalo de nuevo. Tu versión sigue igual.', '<button data-a="x">Cerrar</button><button class="si" data-a="b">Reintentar</button>');
    },
  };
  window.vallesolActu = (q, v) => Actu.llega(q, +v || 0); V3.Actu = Actu;
})();
