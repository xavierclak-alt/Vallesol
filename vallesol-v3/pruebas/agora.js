require('./h.js')(process.argv[2], async ({ p, shot }) => {
  const r = await p.evaluate(async () => { const j = window.vallesol; await j.cargarCiudad({ reg: { seed: 12345, agua: 0, mundo: 'llanura', estilo: 'caribe', dinero: 900000 }, sx: 4, sy: 4, nombre: 'L', nueva: true }); j.vel = 0;
    j.tool = { k: 'via', tipo: 'calle' }; j._trazarMulti([{ x: 300, z: 520 }, { x: 1000, z: 520 }]);
    const o = {}, d = V3.Servicios.DEFS.find((x) => x.id === 'imp_agora'); o.def = d && { neg: d.neg, cat: d.cat, w: d.w, d: d.d, costo: d.costo, r: d.r, m: d.m }; o.lista = V3.Negocios.LISTA.some((e) => e.id === 'imp_agora'); o.x = V3.Negocios.X.imp_agora && { emp: V3.Negocios.X.imp_agora.emp, min: V3.Negocios.X.imp_agora.min, por: V3.Negocios.X.imp_agora.por };
    o.ok = false; o.tries = []; for (const zz of [600, 440]) for (let xx = 400; xx <= 900 && !o.ok; xx += 50) { o.ok = j.servicios.colocar(xx, zz, 'imp_agora'); if (!o.ok) o.tries.push(document.getElementById('aviso').textContent.slice(0, 30)); } o.tries = [...new Set(o.tries)]; o.av = document.getElementById('aviso').textContent; const it = j.servicios.items[0]; if (it) { window.__p = [it.x, it.z]; j.sim.pop = 30000; j.sim.empleos = 5000; j.servicios.calcular(30000, 5000); o.ocup = it.ocup, o.abierto = it.abierto, o.emp = it.empN, o.neg = j.servicios.res.negocios; o.dem = j.servicios.negDemanda('imp_agora').nivel; }
    o.menu = (V3.Servicios.items('co').filter((i) => i.id === 'imp_agora').length); return o; });
  console.log(JSON.stringify(r));
  const [x, z] = await p.evaluate(() => window.__p || [650, 600]);
  await shot('/tmp/imp/agora.jpg', { x, z, d: 210, p: 0.75, y: Math.PI + 0.3 });
  const dr = await p.evaluate(() => { const j = window.vallesol, it = j.servicios.items[0], g = V3.Imp.modelos.get('imp_agora').gar, vo = (V3.Imp.modelos.get('imp_agora').strip || 0) / 2, cs = Math.cos(it.rot), sn = Math.sin(it.rot), u = -g.u, v = -g.w + vo; j.hora = 13; it.abierto = true; it.ocup = 0.8; const k = Object.keys(j).find((n) => j[n] && typeof j[n]._estacionados === 'function'); if (k) { try { j[k]._estacionados(); j[k].update && j[k].update(0.1); } catch (e) { return [String(e)]; } } return [it.x + cs * u - sn * v, it.z + sn * u + cs * v, k]; });
  console.log('puerta', JSON.stringify(dr));
  await shot('/tmp/imp/ag5.jpg', { x: dr[0], z: dr[1], d: 75, p: 0.62, y: Math.PI + 0.3 });
  await shot('/tmp/imp/ag6.jpg', { x: dr[0], z: dr[1], d: 85, p: 0.3, y: Math.PI + 0.3, h: undefined });
  const j2 = await p.evaluate(async () => { const s = window.vallesol.serializar(); const o = { kb: Math.round(JSON.stringify(s).length / 1024), modelos: s.modelos.length, serv: s.servicios.length }; const d = JSON.parse(JSON.stringify(s)); d.nueva = false; await window.vallesol.cargarCiudad(d); o.tras = window.vallesol.servicios.items.map((i) => i.id); return o; });
  console.log(JSON.stringify(j2));
});
