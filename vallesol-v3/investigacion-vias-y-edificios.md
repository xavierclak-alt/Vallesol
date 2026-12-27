# Investigación: vías, edificios y agrícola (Cities Skylines 1/2, Tropico) y plan para v3

Fuentes: [herramientas de vía de Cities: Skylines II](https://paradoxinteractive.com/games/cities-skylines-ii/features/road-tools), [entrevista de Colossal Order sobre las vías](https://gamedeveloper.com/design/how-colossal-order-turned-roads-into-the-backbone-of-cities-skylines-ii), [wiki de TM:PE: nodos, segmentos y carriles](https://github.com/CitiesSkylinesMods/TMPE/wiki/Nodes,-Segments,-Lanes). Sobre Tropico solo hay conocimiento general (no se verificó en la web); sobre retaining walls/muros de contención las páginas leídas no dicen nada, así que esa parte es diseño propio.

## 1. Vías (lo que hace Cities Skylines)
- **Grafo de nodos y segmentos.** Cada vía es un segmento (curva Bézier entre dos nodos) con carriles dentro. Un nodo es un cruce, un extremo o un cambio de perfil. Una curva rara no existe porque el segmento es una sola Bézier controlada y la herramienta lo ajusta con guías de ángulo y snapping. Hoy en v3 tengo cadenas suavizadas, no segmentos Bézier con nodos reales.
- **Elevación por vía.** Cada vía tiene un nivel de altura: positivo = elevada (puente/viaducto con pilares), negativo = en trinchera, y si baja del terreno se vuelve túnel. Hay indicador de pendiente.
- **Terreno.** La vía se adapta al terreno (corte y relleno). Cuando se cruza otra vía a distinto nivel no hay cruce, sino paso a desnivel.
- **Perfiles intercambiables.** En CS2 se separa "vía" de "herramienta": se reemplaza el perfil (árboles, aceras anchas, barreras de ruido) sin demoler. Ya lo tengo parcialmente con los perfiles.
- **Servicios por vía.** Las vías llevan tuberías/electricidad a los edificios conectados; las autopistas no.

## 2. Edificios (hallazgos)
- En CS los edificios son **modelos modelados a mano**, cada uno con su lote, nivel y variantes de color/props; las puertas existen porque el modelo las tiene y la **entrada mira a la vía** (punto de servicio y acera). Generar por código exige que **yo** ponga puerta, acera de acceso y variación explícitamente.
- Aldeas y casas repetidas se evitan con: muchas variantes de forma, **color/material aleatorio por semilla**, props (cercas, garaje, árboles, buzones) y mezcla de tamaños de lote.

## 3. Agrícola
- En Tropico y CS (granjas) la zona agrícola es un **conjunto**: edificio principal, silos, cercas, campos con surcos y animales/tractores. No un solo granero.

## Plan propuesto para v3 (en este orden)
1. **Vías como nodos y segmentos Bézier**: nodos editables, ángulo guiado al trazar, sin curvas raras.
2. **Altura por vía**: elevada, a nivel, trinchera y túnel, con indicador de pendiente y pilares/portales.
3. **Muros de contención** automáticos cuando la vía corta una ladera (terraplén o trinchera con muro).
4. **Casas**: puerta siempre en la fachada que da a la vía, camino/escalones hasta la acera, ventanas y puertas con textura, y más variantes (planta en L, dos plantas, porche, garaje, techos distintos, color y material por semilla, cercas, buzón).
5. **Agrícola**: granja como conjunto (granero + silo + casa del granjero + campos de varios cultivos + cercas + tractor), y variantes por semilla.
6. Puertas y acceso peatonal también en tiendas, bloques y torres (portal, vestíbulo, toldo).

## Manual de criterios de diseño urbano (Bazant) — lotificación (cap. 8, pp. 187-194)
- PDF escaneado de 340 páginas (sin texto; páginas del libro = página PDF − 5). Lotificación empieza en PDF 192.
- Proporción lote corto:largo entre 1:1 y 1:5; la eficiencia de redes mejora con lotes angostos y largos (acceso por el lado corto).
- Tablas: lotes de 50-200 m²; con proporción 1:2 → 100 m² = 7×14 m, 150 m² = 8,7×17,3 m, 200 m² = 10×20 m. Espaciamiento entre calles de 75 a 200 m.
- Aplicado: lotes pequeños de manzana abierta 9-11 m de frente y hasta 18 m de fondo (≈1:2).
