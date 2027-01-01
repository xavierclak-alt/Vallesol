# Biblia arquitectónica técnica

Guía para que los edificios procedurales (`edificios.js`, `techos.js`, `materiales.js`, `manzanas.js`) sean realistas y distintos según **densidad** (`p.dens` 1-3) e **ingresos** (`p.estilo` 1-3). Es una guía de diseño: aún no está toda aplicada al código.

## 1. Escala y anclaje
| Parámetro | Res. baja | Res. media | Res. alta / oficinas | Comercio | Industria |
|---|---|---|---|---|---|
| Planta baja | 3,0 m | 3,4 m | 4,2–5,0 m (lobby) | 3,8–4,5 m | 5,0–6,5 m |
| Piso típico | 2,8–3,0 m | 2,9–3,1 m | 3,0–3,4 m | 3,2–3,5 m | 4,5 m (con entrepiso) |
| Retiro frontal | 2,5–4,5 m | 1,5–3,0 m | 2,0–4,0 m (plaza/podio) | 0 m | 4,0–8,0 m (patio) |
| Zócalo oscuro | 0,40 m | 0,50 m | 0,60–0,80 m | 0,45 m | 0,60 m |
| Alero / cornisa | 0,45–0,70 m | 0,30–0,50 m | 0,25–0,40 m | 0,60–1,20 m (toldo) | 0,40–0,60 m |

Anclaje: todo lote genera una plataforma/zócalo que penetra 0,3–0,5 m bajo el suelo en pendientes; nada flota.

## 2. Basamento + cuerpo + remate
1. **Basamento** (planta baja): material más pesado u oscuro. Comercio: vitrinas de piso a techo, puertas remetidas, toldos mate, rótulos discretos. Vivienda: acceso techado, buzón, rampa o entrada de autos, jardineras.
2. **Cuerpo**: ventanas con marco, remetido de 0,15–0,25 m y alféizar (no calcomanías). Balcones empotrados, celosías o persianas, cambio de plano cada 2–3 módulos.
3. **Remate**: techos inclinados (teja, pizarra, zinc, cumbrera y canaletas) o azotea plana con pretil de 0,8–1,1 m y detalle según ingresos:
   - Económico: tinacos, tendederos, zinc parcial, antenas, condensadores simples.
   - Estándar: caseta de escalera/ascensor, ductos, A/C agrupados, barandas metálicas.
   - Lujoso: pérgola de madera, terraza ajardinada, paneles solares ordenados o piscina.

## 3. Matriz densidad × ingresos
| | 1 Económico | 2 Estándar | 3 Lujoso |
|---|---|---|---|
| **1 Baja (1–2 pisos)** | Casa compacta de bloque o estuco simple; zinc o losa con tinaco; cerca de malla o madera | Casa suburbana; teja o pizarra a 2/4 aguas; garaje techado; jardín y cerca | Villa en L/U; techos combinados; doble garaje, pérgola, terraza, piscina opcional |
| **2 Media (3–5)** | Bloque multifamiliar desgastado; pasillos abiertos; balcones con reja; tinacos | Apartamentos en tonos cálidos; balcones empotrados; celosía o persiana; jardineras | Residencial boutique 4–5 pisos; piedra, madera, vidrio templado, azotea verde |
| **3 Alta (6–14+)** | Torre utilitaria de concreto; balcones pequeños; locales básicos; desgaste en base y pretiles | Torre mixta; retícula limpia; podio comercial 1–2 pisos; remate técnico ordenado | Rascacielos de vidrio y piedra; muro cortina; podio ajardinado; lobby doble altura; penthouse retranqueado |

## 4. Contexto del lote (manzanas)
- Lote de esquina: prohibido dejar pared ciega; la fachada lateral abre ventanas, vitrinas o chaflán.
- El acceso, la entrada de autos y el toldo miran a la vía de mayor jerarquía.
- Baja y media densidad: frente cuidado y trasera distinta (cerca, árbol, caseta, patio de servicio).
- `E.grade`: estilo 1 con más rugosidad (0,82–0,96), manchas en base y cornisas, colores desaturados; estilo 2 limpio con variación de tono entre vecinos; estilo 3 con materiales definidos (vidrio con reflejo, metal anodizado, piedra clara) y más vegetación.

## 5. Paleta de materiales
Evitar colores puros y blanco quemado (#FFFFFF).
- Concreto/estuco: #D8CFC2, #C7D0D8, #E2D6B8, #B9B2A6 (rugosidad 0,72–0,90).
- Ladrillo/teja: #8F4E3A, #7A4C3A, #6E5649 (0,68–0,85).
- Zinc/metal: #6B737B, #545B62 (metal 0,35–0,55, rugosidad 0,48–0,70).
- Vidrio: #2B3E4C o #354A47 (metal 0,15, rugosidad 0,08–0,18).
- Madera/celosías: #6E4B32, #8A6242 (0,65–0,82).

## 6. Lista técnica
1. Separar densidad (escala/tipología) de ingresos (acabados y props). Hoy `lote.estilo` ya gobierna acabados (`E.grade`), árboles, hogares y empleos; `est = 0` en `Edif.generar` sigue fijo y las ramas `est>=1` están inactivas.
2. Variar por semilla del lote: orientación del techo, color dentro de la paleta, accesorios de azotea, árbol de patio.
3. Reutilizar geometrías (instancias o cachés) para marcos, balcones, tinacos, A/C y cercas: presupuesto de triángulos para Android.
4. Prueba automática: ampliar `pruebas/revision-alturas.js` para que cada edificio tenga su base en rasante y las piezas de azotea no pasen el gálibo.
