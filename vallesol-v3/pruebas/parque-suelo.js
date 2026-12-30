// El césped del parque no debe quedar tapado por el terreno (cuestas). Uso: node parque-suelo.js <html>
const h = require('./h.js');
h(process.argv[2], async ({ p }) => {
  const r = await p.evaluate(async () => {
    const j = vallesol; let mal = 0, n = 0, peor = -9;
    for (const mundo of ['montana', 'valle']) {
      await j.cargarCiudad({ reg: { seed: 4242, agua: 0, mundo, estilo: 'norte', dinero: 'inf' }, sx: 4, sy: 4, nombre: 't', nueva: true }); j.vel = 0; j.aviso = () => {};
      for (let gx = 150; gx < 1100; gx += 190) for (let gz = 150; gz < 1100; gz += 190) {
        const pts = [[-40, -30], [45, -35], [50, 30], [10, 45], [-35, 35]].map((q) => ({ x: gx + q[0], z: gz + q[1] }));
        const rr = j.servicios._parquePoly(pts, false, false); if (!j.servicios._parqueVerPoly(rr).ok) continue;
        j.tool = { k: 'parque', m: 'libre', curvo: false }; j.servicios._colocarParque(rr); const it = j.servicios.items[j.servicios.items.length - 1]; n++;
        let sobre = 0; for (let x = gx - 45; x <= gx + 55; x += 2) for (let z = gz - 40; z <= gz + 50; z += 2) if (V3.insidePoly(rr.pw, x, z)) { const d = j.mundo.heightAt(x, z) - (it.y0 + 0.05); peor = Math.max(peor, d); if (d > 0) sobre++; }
        if (sobre) mal++;
      }
    }
    return { parques: n, conTerrenoSobreElCesped: mal, peor: +peor.toFixed(2) };
  });
  console.log(JSON.stringify(r)); if (r.conTerrenoSobreElCesped) process.exitCode = 1;
});
