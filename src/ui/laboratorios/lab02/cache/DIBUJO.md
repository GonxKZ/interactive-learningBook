# Dibujo de `lab02/cache`

## Idea visual

La mesa enseña el recorrido físico de una dirección de memoria al entrar en una caché asociativa por conjuntos, sin paneles genéricos de tarjetas. Arriba viaja la dirección partida en bits (etiqueta, índice y desplazamiento); en el centro viven los estantes (conjuntos y vías) con su bit de sucio y su política de reemplazo visible; a la derecha aparece la franja de memoria principal con las líneas presentes encendidas, y a la izquierda el programa en C que dispara cada acceso línea a línea.

## Piezas e interacción directa

- **Barra de dirección (`direccion`)**: bits agrupados en tres bandas con trama y rótulo propios (`direccion/etiqueta`, `direccion/indice`, `direccion/desplazamiento`). En la escena `libre`, pulsar un bit lo invierte y lanza el acceso resultante.
- **Estantes de caché (`nivel-0`, `nivel-1`, ...)**: matriz de conjuntos (filas) por vías (columnas). Cada vía muestra su etiqueta en hexadecimal alineado, el número de línea, una trama diagonal si está sucia y la marca de próxima víctima según la política activa.
- **Franja de memoria (`memoria`)**: bloques numerados de tamaño `bytesPorLinea`. Las líneas que viven en L1 se encienden con borde continuo; las presentes solo en L2 con borde discontinuo; las que están solo en DRAM en tinta atenuada. Pulsar un bloque lanza una lectura o escritura manual sobre esa dirección.
- **Programa (`programa`)**: listado de código con la línea activa resaltada y el acceso actual señalado.
- **Contadores (`estadisticas`)**: barra proporcional de aciertos frente a fallos partidos en primera vez, conflicto, capacidad e inclusión, con los números en fuente tabular.

## Movimiento y accesibilidad

- Al pulsar un paso, tres cables animados conducen los campos de la dirección: el índice señala la fila del decodificador, la etiqueta se proyecta sobre los comparadores de esa fila y el desplazamiento marca el byte en el bloque entregado. Si hay expulsión, la línea saliente desciende al nivel inferior o a la memoria antes de entrar la nueva.
- Con `prefers-reduced-motion: reduce`, el estado cambia en el acto sin trayectos animados y se mantiene el resaltado estático de los cables.
- Todo estado se distingue sin color: acierto (borde doble + símbolo de marca), fallo (borde discontinuo + etiqueta de clase), línea sucia (trama rayada + rótulo «S»).

## Medidas y disposición

### Escritorio (`1.440 px`, contenedor `1.280 px`, alto orientativo `680 px`)

- Banda superior (`1.280 × 96 px`): barra binaria de `direccion` con sus tres campos y línea de estado del último paso.
- Cuerpo en tres columnas (`gap: 24 px`):
  - Izquierda (`300 px`): código del `programa`, selector de paso y barra de `estadisticas`.
  - Centro (`640 px`): tabla de conjuntos y vías de `nivel-0` (y debajo `nivel-1` si existe), con comparadores de etiqueta a la izquierda de la fila activa.
  - Derecha (`292 px`): mapa de bloques de `memoria` alineados por línea.
- En modo `comparar` (A/B): las dos historias se muestran en dos columnas gemelas de `628 px`, alineadas por el reloj de ciclos (`ciclo N`).

### Móvil (`320 px`, sin desplazamiento horizontal)

- Apilado vertical (`padding: 12 px`, ancho útil `296 px`):
  1. `direccion` compacta en dos filas (hexadecimal arriba; bloques de bits de etiqueta, índice y desplazamiento debajo con `font-size: 12 px` tabular).
  2. `nivel-0` con los conjuntos en tarjetas de fila de `296 px` y vías en cuadrícula de 2 columnas (mínimo `44 × 44 px` por vía tocable).
  3. Pestañas locales para alternar `programa`, `memoria` y `estadisticas` sin perder información ni desbordar horizontalmente.
- En modo `comparar` a `320 px`: las dos historias se apilan con un conmutador fijo arriba para saltar entre la historia A y la B en el mismo ciclo.
