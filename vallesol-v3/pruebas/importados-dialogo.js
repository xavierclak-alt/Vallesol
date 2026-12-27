// prueba del diálogo: node importados-dialogo.js <html> <archivo> <salida.png>
require('./h.js')(process.argv[2], async ({ p }) => {
  await p.evaluate(async () => { const j = window.vallesol; await j.cargarCiudad({ reg: { seed: 12345, agua: 0, mundo: 'llanura', estilo: 'caribe', dinero: 900000 }, sx: 4, sy: 4, nombre: 'L', nueva: true }); j.vel = 0; document.getElementById('pantallas') && (document.getElementById('pantallas').style.display = 'none'); const g = document.getElementById('avisoGL'); if (g) g.remove(); V3.Imp.abrir(j); });
  await p.setInputFiles('#imArch', process.argv[3].split(','));
  await p.waitForSelector('#imCv'); await p.waitForTimeout(400);
  await p.screenshot({ path: process.argv[4], timeout: 90000 });
  console.log(await p.evaluate(() => [document.getElementById('imTam').textContent, document.getElementById('imU').value, document.getElementById('imAl').value, document.getElementById('imC').value].join(' | ')));
  await p.evaluate(() => { const f = document.getElementById('imF'); f.value = 'n_mall'; f.onchange(); document.getElementById('imL').checked = true; document.getElementById('imL').onchange(); document.getElementById('imQ').value = '1'; document.getElementById('imQ').onchange(); document.getElementById('imP').value = '1'; document.getElementById('imP').onchange(); const sm = document.querySelector('[data-mk]'); if (sm) { sm.value = 'vidrio'; sm.onchange(); } }); console.log('C=', await p.evaluate(() => document.getElementById('imC').value + ' F=' + document.getElementById('imF').value)); await p.screenshot({ path: process.argv[4], timeout: 90000 }); await p.evaluate(() => document.getElementById('imOk').click()); await p.waitForTimeout(300);
  console.log(await p.evaluate(() => [!!document.getElementById('impDlg'), JSON.stringify(window.vallesol.tool), document.getElementById('aviso') && document.getElementById('aviso').textContent].join(' | ')));
});
