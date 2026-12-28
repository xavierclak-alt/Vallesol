# Zonas y lotes

En Valletrópolis **no se pintan zonas sobre manzanas**: se dibujan **lotes**. Primero eliges el tipo de zona, después el método, y por último dibujas el lote junto a una calle.

![Menú de zonas](img/ui-barrios.jpg)

## Tipos de zona
Residencial, comercial, industrial y **oficinas** (comercial de densidad alta), además de varios tipos **mixtos** ya armados.

## Barrios ya hechos
Además de los tamaños sueltos, hay barrios con sus medidas y su arquitectura ya puestas. Primero salen los del lugar de tu ciudad y después los de otros lugares.

## Métodos para dibujar el lote
- **Varios lotes:** dos clics marcan el inicio y el fin del frente; se genera una fila de lotes hacia el lado opuesto a la calle, con el ancho y el fondo que fijes.
- **Un lote:** tres clics.
- **Punto a punto:** dibujas el contorno del lote vértice por vértice.

Los lotes se pegan a los vértices vecinos y al borde de la acera. Debajo del lote aparece el motivo si no es válido (por ejemplo, sin acceso a la calle o valor del suelo insuficiente).

Para borrar usa **Quitar lote**; con **Editar lote** cambias sus reglas y se reconstruye.

## Reglas de cada lote
En la caja de opciones puedes ajustar:
- **Densidad:** baja, media o alta. Define el tamaño de los edificios.
- **Nivel de ingreso (perfil):** económico, estándar o lujoso.
- **Pisos:** automático, o un mínimo y un máximo.
- **Parqueo, verde (paisajismo), retranqueo y huella** del edificio.
- **Color** del edificio y paleta.
- **Mezcla de usos:** un uso secundario y su proporción (25, 40, 50 o 65 %). Una mezcla residencial y comercial sube el valor del suelo; una residencial con industria lo baja.
- **Reparto:** llenar la cuadra, cuadra entera o fondo fijo.

Además:
- **Preajustes** de baja, media y alta, y **«Mis preajustes»** propios (hasta 8).
- **Cuentagotas:** copia los ajustes de un lote que ya existe.
- Al dibujar, ves el **tamaño y los metros cuadrados** del lote y una vista previa del edificio.
- **Aplicar a lotes pendientes:** cambia las reglas de los lotes aún vacíos.

Las reglas solo afectan a los lotes **vacíos**.

## Cómo crecen los edificios
- La simulación pide más residencia, comercio o industria según la **demanda**, que se ve por nivel (baja, media y alta).
- Un edificio **crece** si hay energía, agua y valor del suelo; **mejora** si el valor sube mucho, y se **abandona** si queda sin servicios por demasiado tiempo.
- La densidad alta pide una avenida de 4 o más carriles, o tranvía.
- Los edificios se construyen por **fases de obra**, con grúa, andamios y camiones.

![Torres de Midtown](img/midtown.jpg)

## Manzanas y casas en hilera
El edificio sigue la forma de la manzana. Puede haber casas en hilera, cuadras llenas con medianeras y edificios que ocupan una manzana entera.
