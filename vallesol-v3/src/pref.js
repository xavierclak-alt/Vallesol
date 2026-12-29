/* Vallesol v3 — preferencias del jugador en este navegador (localStorage). Un solo sitio para leer y guardar sin que falle si el navegador no deja. */
(function () {
  'use strict';
  const V3 = window.V3;
  V3.Pref = {
    lee(k, def) { try { const v = localStorage.getItem(k); return v == null ? def : v; } catch (e) { return def; } },
    pon(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { /* sin almacenamiento: vale para esta visita */ } },
    leeJ(k, def) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } },
    ponJ(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } },
  };
})();
