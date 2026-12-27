require('./h.js')(process.argv[2], async({p})=>{
 console.log(JSON.stringify(await p.evaluate(async()=>{ const j=window.vallesol; await j.cargarCiudad({reg:{seed:12345,agua:0,mundo:'llanura',estilo:'norte',dinero:500000},sx:4,sy:4,nombre:'L',nueva:true});
  const e=V3.EdifU; // KP etc no expuestos; probar PK directamente
  const reg=(80<<14)|(80<<21)|3; const lote={reg, estilo:0}; return {pk:e.PK(40), reg, b14:(reg>>14)&127, b21:(reg>>21)&127}; })));
});
