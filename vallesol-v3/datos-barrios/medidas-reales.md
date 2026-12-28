# Medidas reales de los barrios predeterminados

Huellas de edificios y ejes de calle de Overture Maps (versión 2026-12-16.0), que incluye datos © OpenStreetMap contributors (ODbL). Cada barrio es un recorte alrededor de un lugar real. Las cifras son percentil 25 / mediana / 75, en metros.

**Medido:** ancho y fondo del edificio, distancia entre edificios vecinos (≈ ancho del lote) y distancia del edificio al eje de la calle.
**Calculado o estimado:** el fondo del lote (media cuadra menos media calle) y el retiro (distancia al eje menos media calle), porque los linderos no vienen en estos datos. El ancho de calle se supuso (15 a 20 m entre linderos en EE. UU.). Donde había norma escrita se usó para comprobar.
**Pocos datos de pisos:** Puerto Plata, Ciudad Colonial, Hanói, Miami Beach y Lowell tienen muy pocos edificios con número de pisos; ahí los pisos son una estimación.
**Barrios de cada lugar:** Narvarte, Osu, Jumeirah y Caoyang no traen datos de pisos (o casi ninguno): ahí también son una estimación. En Caoyang y Toa Payoh muchos bloques no van paralelos a la calle, así que como fondo se tomó el percentil 25, que es el del bloque visto de lado. En el resto, el retiro y el fondo del lote se calculan igual que arriba.
**Excepciones:** Woodfield (centro comercial), Deer Park (química) y Westland tienen terrenos mucho mayores que un lote del juego; se tomó el tamaño de sus edificios y se limitó el lote a unos 110-120 m por lado.

| Barrio | Lugar | Edificios | Ancho | Fondo | Entre vecinos | Lote en el juego |
|---|---|---|---|---|---|---|
| Suburbana americana | Levittown, Nueva York | 372 | 13.4 / 14.4 / 15.2 | 10.1 / 11.9 / 13.5 | 17.9 / 18.4 / 19.8 | 18×30 |
| Midwest | Oak Park, Illinois | 555 | 8.7 / 9.9 / 12.9 | 12.0 / 15.7 / 18.7 | 11.7 / 15.0 / 23.1 | 15×45 |
| Americana clásica | Sunnyside, Portland | 824 | 7.6 / 8.9 / 11.8 | 11.7 / 14.0 / 16.6 | 10.9 / 14.1 / 21.2 | 15×30 |
| Colonial Revival | West Hartford, Connecticut | 476 | 10.0 / 11.2 / 12.4 | 10.1 / 12.8 / 17.0 | 15.0 / 16.0 / 19.0 | 16×47 |
| Row house | South Philadelphia | 1723 | 4.4 / 4.6 / 5.0 | 12.3 / 13.5 / 15.8 | 4.3 / 4.5 / 4.9 | 18×18 |
| Brownstone | Park Slope, Brooklyn | 1172 | 5.8 / 6.2 / 6.7 | 14.9 / 18.1 / 21.0 | 5.8 / 6.1 / 6.9 | 18×30 |
| Rancho Sunbelt | Scottsdale, Arizona | 355 | 18.7 / 21.8 / 23.7 | 16.4 / 19.3 / 23.1 | 22.5 / 25.7 / 30.0 | 26×38 |
| Colinas de lujo | Trousdale, Beverly Hills | 314 | 20.8 / 27.1 / 33.5 | 16.8 / 24.9 / 32.5 | 27.8 / 34.1 / 40.5 | 34×44 |
| Colonial caribeño | Puerto Plata, centro | 459 | 8.7 / 11.0 / 16.0 | 10.6 / 14.3 / 19.3 | 11.4 / 16.7 / 28.6 | 17×26 |
| Casco colonial | Ciudad Colonial, Santo Domingo | 576 | 10.6 / 14.1 / 20.6 | 12.4 / 19.1 / 27.0 | 11.2 / 15.6 / 23.7 | 15×40 |
| Manzana perimetral europea | Prenzlauer Berg, Berlín | 384 | 16.4 / 18.4 / 23.9 | 15.7 / 30.3 / 40.0 | 16.0 / 18.2 / 22.9 | 18×40 |
| Calle principal | Frederick, Maryland | 231 | 9.2 / 12.1 / 21.9 | 17.1 / 22.8 / 32.6 | 9.1 / 12.3 / 25.7 | 12×42 |
| Asiático denso | Barrio Antiguo, Hanói | 1292 | 4.5 / 5.9 / 8.6 | 11.3 / 20.2 / 32.7 | 3.5 / 4.6 / 6.5 | 5×28 |
| Torres en parque | Stuyvesant Town, Nueva York | 56 | 37.6 / 48.7 / 74.9 | 37.0 / 49.4 / 74.8 | 57.5 / 69.7 / 97.1 | 60×60 |
| Comercio de barrio | Lincoln Square, Chicago | 480 | 7.5 / 8.0 / 11.6 | 17.6 / 19.4 / 22.7 | 8.9 / 9.3 / 15.0 | 15×38 |
| Strip mall | Schaumburg, Illinois | 136 | 41.9 / 54.4 / 71.1 | 44.7 / 61.5 / 83.5 | 58.6 / 65.4 / 84.1 | 65×90 |
| Centro comercial | Woodfield, Schaumburg | 34 | 55.3 / 71.2 / 91.5 | 47.3 / 63.7 / 93.0 | 57.9 / 87.3 / 100.3 | 110×110 |
| Avenida de autos | Auto Mile, Norwood | 86 | 38.4 / 54.4 / 79.3 | 37.4 / 57.2 / 81.9 | 35.7 / 47.7 / 54.4 | 55×80 |
| Zona hotelera | Miami Beach, Collins Ave | 214 | 12.9 / 19.1 / 35.1 | 27.0 / 35.1 / 39.4 | 15.4 / 30.3 / 58.9 | 30×40 |
| Parque de oficinas | Bishop Ranch, San Ramón | 42 | 52.0 / 71.5 / 94.1 | 60.9 / 85.6 / 115.4 | 63.0 / 82.1 / 109.3 | 80×100 |
| Centro de negocios | Midtown, Nueva York | 167 | 30.5 / 44.2 / 60.7 | 30.2 / 36.6 / 60.5 | 34.0 / 58.5 / 90.3 | 44×34 |
| Parque industrial | Elk Grove Village, Illinois | 229 | 29.0 / 42.0 / 66.7 | 38.5 / 50.0 / 69.8 | 41.1 / 60.9 / 92.8 | 60×75 |
| Centro logístico | Ontario, California | 136 | 72.3 / 95.7 / 138.1 | 74.4 / 113.9 / 168.6 | 107.8 / 116.9 / 152.0 | 115×120 |
| Distrito de talleres | Hialeah, Florida | 655 | 12.2 / 14.4 / 17.2 | 17.3 / 20.4 / 24.6 | 15.6 / 19.0 / 35.7 | 19×42 |
| Industria pesada | Deer Park, Texas | 272 | 22.7 / 31.6 / 41.3 | 23.2 / 31.4 / 41.7 | 8.8 / 18.0 / 39.6 | 110×110 |
| Distrito fabril | Lowell, Massachusetts | 87 | 34.3 / 47.4 / 87.4 | 32.5 / 49.5 / 70.7 | 35.3 / 44.8 / 65.4 | 50×50 |
| Zona agrícola | Westland, Países Bajos | 23 | 70.2 / 85.6 / 152.2 | 65.3 / 91.0 / 134.1 | 93.1 / 93.1 / 93.1 | 90×110 |
| Edificios de Narvarte | Narvarte, Ciudad de México | 578 | 9.8 / 12.7 / 20.6 | 10.7 / 15.1 / 22.7 | 11.0 / 16.5 / 29.8 | 16×34 |
| Casas de ladrillo | La Soledad, Bogotá | 1082 | 8.3 / 12.1 / 14.4 | 10.6 / 14.0 / 19.4 | 9.1 / 12.2 / 16.0 | 12×34 |
| Casas de barrio porteño | Villa Crespo, Buenos Aires | 534 | 8.2 / 9.4 / 13.1 | 9.0 / 11.8 / 18.8 | 9.0 / 14.3 / 26.3 | 9×36 |
| Casas de canal | Jordaan, Ámsterdam | 1109 | 5.3 / 6.2 / 11.8 | 11.5 / 13.9 / 17.7 | 5.3 / 6.8 / 11.8 | 6,5×26 |
| Ensanche | Ruzafa, Valencia | 725 | 12.0 / 13.4 / 18.1 | 17.1 / 21.6 / 27.3 | 10.9 / 12.5 / 15.7 | 13×36 |
| Medina | Medina de Rabat | 272 | 11.2 / 13.8 / 18.2 | 12.5 / 14.7 / 19.3 | 10.1 / 13.1 / 16.6 | 14×18 |
| Casas de patio de Accra | Osu, Accra | 790 | 9.3 / 12.5 / 15.5 | 9.4 / 12.5 / 17.3 | 9.9 / 14.7 / 21.0 | 15×30 |
| Edificios de piedra | Jabal al-Luweibdeh, Amán | 447 | 13.5 / 16.6 / 20.7 | 14.1 / 17.0 / 20.8 | 17.2 / 21.6 / 27.1 | 22×32 |
| Villas con muro | Jumeirah, Dubái | 669 | 10.0 / 14.0 / 18.8 | 11.4 / 16.3 / 19.8 | 13.5 / 17.6 / 26.1 | 20×38 |
| Edificios de Dadar | Dadar, Bombay | 370 | 12.5 / 15.7 / 21.7 | 13.0 / 17.1 / 21.6 | 17.8 / 22.0 / 28.1 | 22×32 |
| Conjunto de bloques | Caoyang, Shanghái | 247 | 13.7 / 21.2 / 36.0 | 13.0 / 22.6 / 41.5 | 20.6 / 26.9 / 41.3 | 44×30 |
| Casas de Setagaya | Kyodo, Setagaya, Tokio | 788 | 7.9 / 10.1 / 13.3 | 9.8 / 12.6 / 16.4 | 9.2 / 11.8 / 16.4 | 12×18 |
| Bloques HDB | Toa Payoh, Singapur | 183 | 16.4 / 36.2 / 60.8 | 14.9 / 34.0 / 54.5 | 9.4 / 24.3 / 43.6 | 70×50 |
| Casas tienda | Joo Chiat, Singapur | 919 | 5.8 / 7.0 / 10.8 | 15.3 / 18.7 / 22.5 | 5.2 / 6.4 / 9.3 | 7×32 |

## Normas y descripciones consultadas

- [Portland, zona R5](https://www.portland.gov/sites/default/files/code/110-sd-zone.pdf): retiro de 3 m al frente y 1,5 m a los lados.
- [Trousdale Estates, Beverly Hills](https://gocodebook.com/library/us/ca/beverly-hills-zoning/article-26-single-family-residential-development-standards-for-trousdale-estates): alto máximo 14 pies (4,3 m) y retiro de 15 pies (4,6 m).
- [Stuyvesant Town](https://skyscraper.org/housing-density/Individual-cases/): los edificios ocupan el 26 % del terreno.
- [Levittown](https://www.encyclopedia.com/history/dictionaries-thesauruses-pictures-and-press-releases/levittown): lotes de 6.000 pies² (557 m²).
- [Vivienda obrera de Berlín](https://world-heritage-estates-berlin.com/tenements): cinco plantas y unos 22 m de alto.
- [Clasificación de centros comerciales, ICSC](https://www.icsc.com/uploads/research/general/US_CENTER_CLASSIFICATION.pdf).
- [Naves y patios de camiones, NAIOP](https://naiop.org/research-and-publications/research-reports/reports/terms-and-definitions-17/): patio de unos 40 m.
