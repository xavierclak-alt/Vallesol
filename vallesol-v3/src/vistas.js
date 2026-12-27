/* Vallesol v3 — menú de Vistas (ojo 👁 de la barra): un panel con todas las capas del mapa; elegir una la activa, volver a elegirla la apaga. */
(function () {
  'use strict';
  const V3 = window.V3, $ = (id) => document.getElementById(id);
  const GRUPOS = [
    ['Servicios', [['pol', '🚓', 'Policía'], ['bom', '🚒', 'Bomberos'], ['sal', '🏥', 'Salud'], ['edu', '🎓', 'Educación'], ['par', '🌳', 'Parques'], ['cul', '🎭', 'Cultura'], ['gob', '🏛️', 'Gobierno'], ['fun', '⚰️', 'Funerario'], ['cor', '📮', 'Correo'], ['net', '📡', 'Internet'], ['ref', '🛡️', 'Refugios'], ['cal', '♨️', 'Calor'], ['qn', '🚜', 'Quitanieves']]],
    ['Redes', [['en', '⚡', 'Energía'], ['ag', '💧', 'Agua'], ['al', '🚰', 'Alcantarillado']]],
    ['Ciudad', [['tr', '🚗', 'Tráfico'], ['desg', '🚧', 'Estado de las calles'], ['lim', '🚦', 'Límites de velocidad'], ['cont', '🏭', 'Contaminación'], ['ruido', '🔊', 'Ruido'], ['val', '💰', 'Valor del suelo'], ['soc', '👪', 'Movilidad social'], ['cri', '🚨', 'Crimen'], ['rec', '⛏️', 'Recursos']]],
    ['Transporte', [['@transporte', '🚌', 'Rutas y paradas (T)'], ['@subte', '🚇', 'Subterránea (X)']]],
  ];
  const LEY = { desg: 'verde bien · rojo rota', lim: 'verde lento · rojo rápido', tr: 'verde fluido · rojo atasco', cont: 'más marrón = más contaminado', ruido: 'más violeta = más ruido', val: 'verde alto · rojo bajo', soc: 'verde = más oportunidades', cri: 'verde bajo · rojo alto', rec: 'amarillo fértil · verde bosque · rojizo mineral · morado petróleo · rosado calor', en: 'verde abastecido · rojo falta', ag: 'verde abastecido · rojo falta', al: 'verde tratada · rojo falta' };
  const ICO = { pol: 'escudo', bom: 'fuego', sal: 'cruz', edu: 'libro', par: 'arbol', cul: 'copa', gob: 'ley', fun: 'guarda', cor: 'caja', net: 'nube', ref: 'hogar', cal: 'sol', qn: 'auto', en: 'rayo', ag: 'gota', al: 'bas', tr: 'auto', desg: 'ruta', lim: 'sem', cont: 'nube', ruido: 'onda', val: 'graf', soc: 'gente', cri: 'avi', rec: 'capa', '@transporte': 'metro', '@subte': 'metro' };
  let abierto = false, timer = 0;
  function actual(J) { const S = J.servicios, T = J.transporte; return (T && T.vista) ? '@' + T.vista : (S && S.vista) || ''; }
  function pintar(J) {
    const p = $('panelVistas'); if (!p) return; const act = actual(J);
    p.querySelectorAll('.vc').forEach((b) => b.classList.toggle('on', b.dataset.k === act));
    p.querySelector('.vley').textContent = act && LEY[act] ? LEY[act] : act ? 'Cobertura: color más intenso = mejor servicio' : 'Elige una capa para verla sobre el mapa';
    const bt = $('vistaBtn'); if (bt) bt.classList.toggle('on', !!act);
  }
  function elegir(J, k) {
    const S = J.servicios, T = J.transporte;
    if (k[0] === '@') { if (S.vista) { S.vista = null; S._vistaMalla(); } T.setVista(k.slice(1)); }
    else { if (T && T.vista) T.setVista(T.vista); S.vista = S.vista === k ? null : k; V3.Ind.ver = null; S._vistaMalla(); const n = (GRUPOS.flatMap((g) => g[1]).find((x) => x[0] === k) || [])[2]; J.aviso(S.vista ? 'Vista: ' + n : 'Vista apagada'); }
    pintar(J);
  }
  function crear(J) {
    const p = document.createElement('div'); p.id = 'panelVistas'; p.className = 'oculto';
    p.innerHTML = '<h4><span>Mapas</span></h4><button class="vx" title="Apagar el mapa de colores">Ver la ciudad normal</button>' + GRUPOS.map((g) => `<section><label>${g[0]}</label><div class="vrej">${g[1].map((x) => `<button class="vc" data-k="${x[0]}">${V3.Ico.li(ICO[x[0]] || 'ojo', 20)}<span>${V3.Ico.limpio(x[2])}</span></button>`).join('')}</div></section>`).join('') + '<small class="vley"></small>';
    $('hud').appendChild(p);
    p.querySelectorAll('.vc').forEach((b) => b.onclick = () => elegir(J, b.dataset.k));
    p.querySelector('.vx').onclick = () => { const S = J.servicios, T = J.transporte; if (T && T.vista) T.setVista(T.vista); if (S.vista) { S.vista = null; S._vistaMalla(); } pintar(J); };
    return p;
  }
  function cerrar() { abierto = false; const p = $('panelVistas'); if (p) p.classList.add('oculto'); clearInterval(timer); }
  V3.Vistas = {
    alternar(J) {
      const p = $('panelVistas') || crear(J); abierto = !abierto; p.classList.toggle('oculto', !abierto);
      if (abierto) { pintar(J); p.classList.remove('anim'); void p.offsetWidth; p.classList.add('anim'); clearInterval(timer); timer = setInterval(() => pintar(J), 400); } else clearInterval(timer);
    },
    cerrar,
  };
})();
