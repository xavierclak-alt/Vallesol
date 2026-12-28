/* Vallesol v3 — medidor de cuadros por segundo. Se enciende en Menú → Calidad gráfica; al tocarlo enseña el detalle.
   Cuenta los cuadros reales: ms = lo que tarda en llegar cada uno, tirón = el más lento del último medio segundo, juego = lo que ocupa el procesador en cada cuadro. */
(function () {
  'use strict';
  const V3 = window.V3, lee = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v === '1'; } catch (e) { return d; } }, pon = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch (e) { /* sin almacenamiento */ } };
  V3.Fps = {
    on: lee('vs3_fps', true), mas: lee('vs3_fps_mas', false), t: 0, n: 0, s: 0, p: 0, c: 0,
    poner(v) { this.on = v; pon('vs3_fps', v); if (!v && this.el) { this.el.remove(); this.el = null; } },
    /* al acabar cada cuadro; ini = cuándo empezó */
    cuadro(j, ini) {
      const d = ini - this.t; this.t = ini; if (!d || d === ini || !this.on || !j.mundo || j.cargando) { this.n = this.s = this.p = this.c = 0; return; }
      this.n++; this.s += d; this.p = Math.max(this.p, d); this.c += performance.now() - ini; if (this.s >= 500) { this.pinta(); this.n = this.s = this.p = this.c = 0; }
    },
    pinta() {
      let e = this.el; if (!e) { e = this.el = document.createElement('button'); e.id = 'fps'; e.title = 'Cuadros por segundo'; e.innerHTML = '<b></b><span>FPS</span><small></small>'; e.onclick = () => { this.mas = !this.mas; pon('vs3_fps_mas', this.mas); e.classList.toggle('mas', this.mas); }; e.classList.toggle('mas', this.mas); document.body.appendChild(e); }
      const f = Math.round(1000 * this.n / this.s), ms = (v) => v.toFixed(v < 10 ? 1 : 0).replace('.', ',') + ' ms'; e.className = (f >= 45 ? 'b' : f >= 25 ? 'm' : 'x') + (this.mas ? ' mas' : ''); e.children[0].textContent = f;
      e.children[2].innerHTML = `Cuadro ${ms(this.s / this.n)}<br>Tirón ${ms(this.p)}<br>Juego ${ms(this.c / this.n)}<br>Nitidez ${Math.round(V3.Calidad.esc * 100)} %`;
    },
  };
  document.addEventListener('visibilitychange', () => { V3.Fps.t = 0; }); /* el rato en segundo plano no es un cuadro lento */
})();
