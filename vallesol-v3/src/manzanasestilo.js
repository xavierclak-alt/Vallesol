/* Vallesol v3 — estilos de manzana: un clic en el panel de zonificación ajusta tipo de zona, densidad, ancho y fondo
   del lote, retiros, huella, pisos, parqueo, paisajismo, nivel de ingreso y estilo de arquitectura para que toda
   la cuadra se llene con ese aspecto. Los valores usan los índices de V3.REGLAS (edificios.js).
   t = tipo de zona (V3.TIPOS_ZONA) · d = densidad 1-3 · pi pisos(0 auto,1 bajos,2 altos,3 muy altos) · pa parqueo(0 auto,1 sin,2 superficie,3 subterráneo)
   ve verde(0 auto,1 sin árboles,2 jardín,3 muy verde) · re retiro(0 auto,1 3 m,2 6 m,3 10 m) · hu huella(0 auto,1 70 %,2 50 %,3 35 %)
   so ingreso(0 auto,1 económico,2 estándar,3 lujoso) · mn/mx pisos mínimo y máximo · an ancho de lote · fo fondo · ll reparto
   nh no hilera · sec/pct uso secundario y proporción · mov movimiento de arquitectura (clave de V3.MOV; null = el de la región) */
(function () {
  'use strict';
  const V3 = window.V3;
  /* movimientos de arquitectura propios de los estilos de manzana (se suman a V3.MOV de estilos.js) */
  const MOV = V3.MOV, V = MOV.victoriano, TJ = [0x4a4540, 0x5a4a48, 0x3f4a52, 0x6a6460];
  MOV.ranchoAm = { ...V, n: 'Rancho suburbano', fac: ['ladrillo', 'estuco', 'madera'], pint: { madera: [0xe8dcc0, 0xb9c4bc, 0xa9b89a, 0xd9cdb4, 0xf1ead9], estuco: [0xf1ead9, 0xd9cdb4, 0xcfd6d0, 0xe8dcc0], ladrillo: [0xffffff, 0xe3cbbd, 0xd9b9a6] }, tejas: TJ, rel: null, est: { casaFac: ['ladrillo', 'madera', 'estuco'], forma: [0.12, 0.3, 1], gableK: 0.7, hipK: 0.7, pisos2: 0.1, porche: 0.12, garaje: 0.95, cerca: 0.04 } };
  MOV.craftsman = { ...V, n: 'Craftsman', fac: ['madera', 'madera', 'ladrillo'], pint: { madera: [0x7c8f5c, 0xa6784c, 0xc9a24a, 0x6f8aa0, 0xb9a98c, 0x8a5a44], estuco: [0xb9a98c, 0xd9cdb4], ladrillo: [0xe3cbbd, 0xd9b9a6] }, tejas: [0x5a4a40, 0x4a4540, 0x6a5a48], acentos: [0xf1ead9, 0x3a2f28], est: { casaFac: ['madera'], forma: [0.72, 0.82, 0.92], gableK: 0.65, hipK: 0.8, pisos2: 0.3, porche: 1, garaje: 0.12, cerca: 0.6 } };
  MOV.coloniaRev = { ...V, n: 'Colonial Revival', fac: ['madera', 'ladrillo'], pint: { madera: [0xf4f0e6, 0xf1e6c8, 0xd9e2ea, 0xe8d9a0, 0xc9d6c4], estuco: [0xf4f0e6, 0xf1e6c8], ladrillo: [0xffffff, 0xe3cbbd] }, tejas: [0x3a3a3e, 0x4a4a50, 0x2f3338], acentos: [0x2f4f5a, 0x1f3a2a, 0x2a2a30], est: { casaFac: ['madera', 'ladrillo'], forma: [0.08, 0.5, 0.95], gableK: 1.2, hipK: 1, pisos2: 0.95, porche: 0.25, garaje: 0.45, cerca: 0.65 } };
  MOV.foursquare = { ...V, n: 'Foursquare del Midwest', fac: ['ladrillo', 'madera', 'ladrillo'], pint: { madera: [0xe8dcc0, 0xb9a98c, 0x9ab0a4, 0xd9cdb4], estuco: [0xe8dcc0, 0xd9cdb4], ladrillo: [0xffffff, 0xe3cbbd, 0xcfa896] }, tejas: [0x4a4540, 0x5a4a48, 0x6a4a3c], est: { casaFac: ['ladrillo', 'madera', 'ladrillo'], forma: [0, 0, 1], gableK: 1, hipK: 1.35, pisos2: 1, porche: 1, garaje: 0.05, cerca: 0.5 } };
  MOV.sunbelt = { ...V, n: 'Sunbelt', fac: ['estuco', 'estuco', 'piedra'], pint: { estuco: [0xf1e3c8, 0xe8d3ae, 0xf6efe0, 0xdcc3a0], piedra: [0xe8d3ae, 0xd9c29c], madera: [0xf1e3c8] }, tejas: [0xc07048, 0xb0603c, 0xa85a3a, 0x8a6a54], acentos: [0x6a4a34, 0x3f6a62], est: { casaFac: ['estuco', 'estuco', 'piedra'], forma: [0.05, 0.2, 1], gableK: 0.6, hipK: 0.55, pisos2: 0, porche: 0.3, garaje: 1, cerca: 0.12 } };
  MOV.brownstone = { ...V, n: 'Brownstone', fac: ['piedra', 'piedra', 'ladrillo'], pint: { piedra: [0x8a5a44, 0x7a4a3a, 0x9a6a50, 0x6e4a3c], ladrillo: [0xb9917e, 0xa8806e], estuco: [0x8a5a44], madera: [0x8a5a44] }, acentos: [0x2f2a28, 0xf1ead9], plano: true, corona: ['plano'], tejas: TJ, rel: 'victoriano', est: { casaFac: ['piedra'], forma: [0, 0, 0], pisos2: 1, porche: 0, garaje: 0, cerca: 0 } };
  MOV.rowphilly = { ...V, n: 'Row house de ladrillo', fac: ['ladrillo'], pint: { ladrillo: [0xffffff, 0xe3cbbd, 0xd9b9a6, 0xc99a86], estuco: [0xe3cbbd], madera: [0xe3cbbd], piedra: [0xe6dccb] }, acentos: [0xf1ead9, 0x2f4f5a, 0x1f3a2a], plano: true, corona: ['plano'], tejas: TJ, rel: 'victoriano', est: { casaFac: ['ladrillo'], forma: [0, 0, 0], pisos2: 1, porche: 0, garaje: 0, cerca: 0 } };
  V3.ESTILOS_MANZANA = [
    { id: 'suburbana', ic: '🏡', n: 'Suburbana americana', d: 'Casas aisladas con garaje, césped al frente y retiro grande. Lotes anchos de una o dos plantas.',
      t: 1, dd: 1, pi: 1, pa: 2, ve: 2, re: 2, hu: 2, so: 2, mn: 1, mx: 2, an: 24, fo: 34, ll: 'media', nh: 1, mov: 'ranchoAm' },
    { id: 'midwest', ic: '🌽', n: 'Midwest', d: 'Casas de ladrillo y madera de dos pisos con porche, árboles grandes y calles anchas.',
      t: 1, dd: 1, pi: 0, pa: 2, ve: 3, re: 2, hu: 2, so: 2, mn: 2, mx: 2, an: 19, fo: 34, ll: 'media', nh: 1, mov: 'foursquare' },
    { id: 'americana', ic: '🇺🇸', n: 'Americana clásica', d: 'Barrio de tranvía de los años 20: casas de dos plantas con porche, lotes de unos 13×32 m, retiro de 6 m, calles con árboles y garaje atrás.',
      t: 1, dd: 1, pi: 0, pa: 2, ve: 3, re: 2, hu: 2, so: 2, mn: 2, mx: 2, an: 13, fo: 32, ll: 'media', nh: 1, mov: 'craftsman' },
    { id: 'coloniarev', ic: '🏠', n: 'Colonial Revival', d: 'Casas blancas o de ladrillo, simétricas, de dos plantas con techo a dos aguas y contraventanas. Típico de Nueva Inglaterra.',
      t: 1, dd: 1, pi: 0, pa: 2, ve: 3, re: 2, hu: 2, so: 2, mn: 2, mx: 2, an: 18, fo: 34, ll: 'media', nh: 1, mov: 'coloniaRev' },
    { id: 'rowhouse', ic: '🏘️', n: 'Row house', d: 'Casas adosadas de ladrillo de tres plantas, pared con pared, sin retiro y con patio atrás.',
      t: 11, dd: 2, pi: 0, pa: 1, ve: 1, re: 0, hu: 0, so: 2, mn: 3, mx: 3, an: 18, fo: 30, ll: 'media', mov: 'rowphilly' },
    { id: 'brownstone', ic: '🧱', n: 'Brownstone', d: 'Hilera urbana de piedra rojiza con escalinata, tres o cuatro plantas. Barrio de alto valor.',
      t: 11, dd: 2, pi: 0, pa: 1, ve: 2, re: 0, hu: 0, so: 3, mn: 3, mx: 4, an: 18, fo: 30, ll: 'media', mov: 'brownstone' },
    { id: 'ranchosol', ic: '🌵', n: 'Rancho Sunbelt', d: 'Casas de una planta, techo bajo y patio, en lotes muy anchos. Mucho espacio para parqueo y piscina.',
      t: 1, dd: 1, pi: 1, pa: 2, ve: 2, re: 2, hu: 1, so: 2, mn: 1, mx: 1, an: 30, fo: 36, ll: 'media', nh: 1, mov: 'sunbelt' },
    { id: 'colinas', ic: '🏰', n: 'Colinas de lujo', d: 'Villas contemporáneas en parcelas enormes, muy verdes y retranqueadas.',
      t: 1, dd: 1, pi: 0, pa: 2, ve: 3, re: 2, hu: 1, so: 3, mn: 1, mx: 3, an: 36, fo: 44, ll: 'fijo', nh: 1, mov: 'contemporaneo' },
    { id: 'caribe', ic: '🌴', n: 'Colonial caribeño', d: 'Casas bajas pegadas a la acera con balcones y colores vivos, patio interior y poco retiro.',
      t: 1, dd: 2, pi: 0, pa: 1, ve: 2, re: 0, hu: 0, so: 2, mn: 1, mx: 2, an: 12, fo: 28, ll: 'media', mov: 'victorianoCaribe' },
    { id: 'colonial', ic: '🏛️', n: 'Casco colonial', d: 'Manzana compacta de casas coloniales con zaguán, de uno a tres pisos y sin retiro.',
      t: 1, dd: 2, pi: 0, pa: 1, ve: 1, re: 0, hu: 0, so: 2, mn: 1, mx: 3, an: 14, fo: 30, ll: 'media', mov: 'colonial' },
    { id: 'perimetral', ic: '🏙️', n: 'Manzana perimetral europea', d: 'Edificio continuo de cinco a seis plantas alrededor de un patio interior, con tiendas en planta baja.',
      t: 1, dd: 3, pi: 2, pa: 3, ve: 2, re: 0, hu: 0, so: 2, mn: 5, mx: 6, an: 30, fo: 40, ll: 'toda', sec: 2, pct: 0, mov: 'neoclasico' },
    { id: 'mainstreet', ic: '🏪', n: 'Calle principal', d: 'Frente comercial de dos o tres plantas, tiendas abajo y vivienda arriba, pegado a la acera.',
      t: 4, dd: 2, pi: 0, pa: 1, ve: 1, re: 0, hu: 0, so: 2, mn: 2, mx: 3, an: 10, fo: 28, ll: 'media', mov: 'deco' },
    { id: 'asia', ic: '🏮', n: 'Asiático denso', d: 'Casas-tienda estrechas de tres a cinco plantas, muy juntas, con comercio en la calle.',
      t: 4, dd: 3, pi: 0, pa: 1, ve: 1, re: 0, hu: 0, so: 1, mn: 3, mx: 5, an: 7, fo: 26, ll: 'media', mov: 'tiendaCasa' },
    { id: 'torresparque', ic: '🏢', n: 'Torres en parque', d: 'Bloques altos de vivienda separados entre sí, con mucha área verde y parqueo subterráneo.',
      t: 1, dd: 3, pi: 3, pa: 3, ve: 3, re: 3, hu: 3, so: 2, mn: 8, mx: 14, an: 40, fo: 50, ll: 'fijo', mov: 'brutalista' },
    /* ---- comercial y oficinas (z: 2) ---- */
    { id: 'comercio', z: 2, ic: '🏪', n: 'Comercio de barrio', d: 'Tiendas de esquina, cafés, bares y restaurantes pequeños pegados a la acera, de una a dos plantas.',
      t: 2, dd: 1, pi: 0, pa: 1, ve: 1, re: 0, hu: 0, so: 2, mn: 1, mx: 2, an: 12, fo: 28, ll: 'media', mov: null, tp: [['esquina', 4], ['cafe', 2], ['bar', 1], ['restaurante', 2]] },
    { id: 'strip', z: 2, ic: '🛍️', n: 'Strip mall', d: 'Locales en hilera con toldos, supermercado y gasolinera, con gran parqueo al frente.',
      t: 2, dd: 1, pi: 0, pa: 2, ve: 2, re: 3, hu: 2, so: 2, mn: 1, mx: 1, an: 40, fo: 44, ll: 'fijo', mov: 'tradicional', tp: [['stripmall', 5], ['supermercado', 2], ['gasolinera', 1], ['cafe', 1]] },
    { id: 'centrocom', z: 2, ic: '🏬', n: 'Centro comercial', d: 'Centro comercial bajo con techo de dientes de sierra, hipermercado, restaurantes y una gran playa de parqueo.',
      t: 2, dd: 2, pi: 0, pa: 2, ve: 2, re: 2, hu: 2, so: 2, mn: 1, mx: 2, an: 60, fo: 60, ll: 'fijo', mov: 'tradicional', tp: [['mall', 5], ['supermercado', 2], ['restaurante', 1]] },
    { id: 'autoave', z: 2, ic: '🚗', n: 'Avenida de autos', d: 'Concesionarios con autos expuestos, talleres y gasolineras a lo largo de una avenida.',
      t: 2, dd: 1, pi: 0, pa: 2, ve: 1, re: 2, hu: 1, so: 2, mn: 1, mx: 1, an: 36, fo: 40, ll: 'fijo', mov: 'tradicional', tp: [['concesionario', 5], ['gasolinera', 2], ['taller', 2]] },
    { id: 'hoteles', z: 2, ic: '🏨', n: 'Zona hotelera', d: 'Hoteles con zócalo y torre, restaurantes con terraza y mercados para el turista.',
      t: 2, dd: 2, pi: 2, pa: 3, ve: 2, re: 1, hu: 0, so: 3, mn: 3, mx: 10, an: 40, fo: 44, ll: 'media', mov: 'decoTropical', tp: [['hotel', 5], ['restaurante', 2], ['mercado', 1], ['cafe', 1]] },
    { id: 'parqueof', z: 2, ic: '🏢', n: 'Parque de oficinas', d: 'Edificios de oficinas de tres a seis plantas rodeados de jardín y parqueo.',
      t: 2, dd: 2, pi: 0, pa: 2, ve: 3, re: 2, hu: 2, so: 3, mn: 3, mx: 6, an: 40, fo: 44, ll: 'fijo', mov: 'contemporaneo', tp: [['oficinasL', 5]] },
    { id: 'centro', z: 2, ic: '🌆', n: 'Centro de negocios', d: 'Torres de vidrio de oficinas pegadas a la calle, para el centro de negocios.',
      t: 10, dd: 3, pi: 3, pa: 3, ve: 1, re: 0, hu: 0, so: 3, mn: 10, mx: 30, an: 36, fo: 44, ll: 'media', mov: 'moderno' },
    /* ---- industrial (z: 3) ---- */
    { id: 'parqueind', z: 3, ic: '🏭', n: 'Parque industrial', d: 'Naves ligeras y fábricas textiles con jardín al frente, muelles de carga atrás y camiones.',
      t: 3, dd: 2, pi: 0, pa: 2, ve: 2, re: 2, hu: 2, so: 2, mn: 0, mx: 0, an: 40, fo: 50, ll: 'fijo', mov: null, tp: [['dientes', 3], ['muelles', 2], ['almacenL', 2], ['taller', 1]] },
    { id: 'logistica', z: 3, ic: '📦', n: 'Centro logístico', d: 'Grandes almacenes con muelles de carga en fila, camiones y mucha playa de maniobra.',
      t: 3, dd: 3, pi: 0, pa: 2, ve: 1, re: 2, hu: 1, so: 2, mn: 0, mx: 0, an: 60, fo: 60, ll: 'fijo', mov: null, tp: [['muelles', 5], ['almacenL', 3]] },
    { id: 'talleres', z: 3, ic: '🛠️', n: 'Distrito de talleres', d: 'Talleres mecánicos y aserraderos pequeños, pegados unos a otros, con patio de autos.',
      t: 3, dd: 1, pi: 0, pa: 2, ve: 1, re: 0, hu: 1, so: 1, mn: 0, mx: 0, an: 18, fo: 30, ll: 'media', mov: null, tp: [['taller', 5], ['aserradero', 1]] },
    { id: 'pesada', z: 3, ic: '⚗️', n: 'Industria pesada', d: 'Plantas químicas con torres y antorcha, depósitos de combustible y chimeneas. Contamina mucho: aléjala de las casas.',
      t: 3, dd: 3, pi: 0, pa: 2, ve: 1, re: 1, hu: 2, so: 1, mn: 0, mx: 0, an: 60, fo: 60, ll: 'fijo', mov: null, tp: [['quimica', 4], ['tanques', 3], ['almacenL', 1]] },
    { id: 'fabril', z: 3, ic: '🧱', n: 'Distrito fabril', d: 'Fábricas textiles con techo de dientes de sierra y almacenes, pegadas a la calle y sin retiro.',
      t: 3, dd: 2, pi: 0, pa: 1, ve: 1, re: 0, hu: 0, so: 1, mn: 0, mx: 0, an: 36, fo: 40, ll: 'media', mov: null, tp: [['dientes', 4], ['almacenL', 2], ['muelles', 1]] },
    { id: 'agro', z: 3, ic: '🌾', n: 'Zona agrícola', d: 'Invernaderos, graneros con silos, granjas ganaderas y avícolas en lotes enormes y verdes.',
      t: 3, dd: 1, pi: 0, pa: 2, ve: 3, re: 2, hu: 2, so: 1, mn: 0, mx: 0, an: 60, fo: 60, ll: 'fijo', mov: null, tp: [['invernadero', 2], ['ganado', 2], ['avicola', 2], ['silos', 1]] },
  ];
})();
