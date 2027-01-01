/* Valletrópolis v3 — cerebro común de los peatones: qué tiempo hace, qué hora es y qué le conviene hacer a cada persona.
   Lo usan la calle (gente.js/autos.js), los parques (sentir.js) y, por el aspecto, todo el que se dibuje con Gente.fig.
   Aquí viven las reglas; los demás módulos solo preguntan. */
(function () {
  const V3 = window.V3, R = Math.random;
  /* W = contexto del momento (se refresca cada cuadro con tick) */
  const W = { h: 12, noche: 0, clima: 0, lluvia: 0, frio: 0, sol: 0, almuerzo: 0, rev: 0 };
  function tick(j) {
    const h = j.hora == null ? 12 : j.hora, cl = j.ambiente ? j.ambiente.clima : 0, noche = V3.nightK || 0;
    const lluvia = cl === 2 || cl === 5 ? 1 : 0, frio = cl === 4 || cl === 5 ? 1 : 0, sol = (cl === 0 || cl === 3) && noche < 0.3 ? 1 : 0, alm = h >= 11.6 && h < 14.4 ? 1 : 0;
    if (lluvia !== W.lluvia || frio !== W.frio || sol !== W.sol) W.rev++;
    Object.assign(W, { h, noche, clima: cl, lluvia, frio, sol, almuerzo: alm });
  }
  /* cada persona tiene un número fijo (sd) que decide cómo se viste según el tiempo, sin guardar nada */
  const az = (L, k) => { const x = Math.sin((L.sd || 0) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const NADA = { para: false, gafas: false, bufa: false, abrigo: false };
  const aspecto = (L) => !(W.lluvia || W.frio || W.sol) ? NADA : ({
    para: W.lluvia && az(L, 1) < 0.78, gafas: W.sol && az(L, 2) < (W.clima === 3 ? 0.55 : 0.35), bufa: W.frio && az(L, 3) < 0.7, abrigo: W.frio && az(L, 4) < 0.85
  });
  /* qué hace la gente que pasa junto a un edificio o una banca: pesos según hora y tiempo.
     devuelve { puerta: prob. de entrar, banca: prob. de sentarse, vitrina: prob. de mirar el escaparate, charla: prob. de charlar, rad: radio para buscar puerta } */
  function gana(p) {
    const nino = p.tipo === 'nino', llu = W.lluvia, n = W.noche;
    return {
      puerta: Math.min(0.85, 0.2 * (1 + 2.2 * llu) * (1 + 0.8 * W.almuerzo) * (1 - 0.45 * n)), rad: llu ? 13 : 6.5,
      banca: nino || llu ? 0 : 0.08 * (1 - 0.8 * n) * (W.frio ? 0.4 : 1) * (W.sol ? 1.3 : 1),
      vitrina: llu || n > 0.6 ? 0 : 0.05 * (1 + W.almuerzo), charla: llu ? 0.01 : 0.025 * (1 - 0.7 * n)
    };
  }
  /* velocidad según el tiempo: con lluvia se apuran, con calor van despacio */
  const ritmo = (p) => (W.lluvia ? 1.35 : W.clima === 3 ? 0.85 : 1) * (p.tipo === 'anc' ? 1 : 1);
  /* cantidad de gente en los parques: se vacían con lluvia, frío y de noche */
  const parques = () => Math.max(0, 1 - 0.85 * W.lluvia - 0.4 * W.frio - 0.9 * W.noche);
  /* pareja o grupito al aparecer: devuelve el acompañante (o null) */
  function acompana(t, p) {
    if (p.bici || p.tipo === 'obr' || p.tipo === 'dep' || p.tipo === 'perro' || p.tipo === 'coche' || p.tipo === 'bolsas' || R() > 0.2 || t.peds.length > 300) return null;
    let tipo = p.tipo === 'adulto' || p.tipo === 'ofi' || p.tipo === 'estu' ? (R() < 0.35 ? 'nino' : p.tipo) : p.tipo === 'tur' || p.tipo === 'anc' ? p.tipo : null; if (!tipo) return null;
    const q = Object.assign({ id: t.cid++, st: 'w', wait: 0, x: 0, y: 0, z: 0, hx: 1, hz: 0, hecho: new Set() }, V3.Gente.nuevo(false, tipo)); q.sig = p; p.seg = q; return q;
  }
  /* el acompañante copia el sitio del que lo lleva: un poco atrás y a su lado */
  function sigue(t, q) {
    const l = q.sig; if (!l || l.dead || l.st !== 'w' || q.st !== 'w') { if (l && l.seg === q) l.seg = null; q.sig = null; return false; }
    q.ch = l.ch; q.dir = l.dir; q.c = l.c; q.d1 = l.d1; q.node = l.node; q.arm = l.arm; q.hecho = l.hecho; q.d = Math.max(0, l.d - (q.tipo === 'nino' ? 0.6 : 0.9)); q.lt = l.lt > 0.55 ? l.lt - 0.35 : l.lt + 0.35; q.v = l.v; q.esc = l.esc;
    return true;
  }
  V3.Agenda = { W, tick, aspecto, gana, ritmo, parques, acompana, sigue };
})();
