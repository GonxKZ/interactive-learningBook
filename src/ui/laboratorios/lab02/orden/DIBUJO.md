# Dibujo de `lab02/orden`

## Idea visual

La mesa enseña la máquina abstracta de x86-TSO tal como la dibujan Sewell y otros (2010, fig. 1): arriba, de dos a cuatro hilos con su pequeño programa de una a tres instrucciones y sus registros; justo debajo de cada hilo, su bandeja de salida FIFO con las escrituras esperando antes de salir; en la franja inferior, la memoria compartida (y, en `coherente-y-aun-asi`, las cachés MESI coherentes pegadas a la memoria); a la derecha, el tablero de finales posibles que se rellena conforme el lector consigue cada resultado.

## Piezas e interacción directa

- **Columnas de hilos (`hilo-0`..`hilo-3`)**: cada columna muestra sus instrucciones con el contador de programa (`pc`) señalado y un botón directo «Dar paso» (`ejecutar`). Si la instrucción siguiente es `MFENCE` o `LOCK` y la bandeja no está vacía, el botón queda marcado como bloqueado por la bandeja y resalta la bandeja que hay que vaciar primero.
- **Bandejas de salida (`hilo-i/bufer`)**: ranuras horizontales FIFO de derecha a izquierda (la más antigua en el borde inferior). Pulsar la escritura más antigua la vuelca a la memoria compartida (`vaciar`). Cuando una lectura toma el dato por reenvío local, una flecha curva salta desde la entrada más nueva de la bandeja hasta el registro del mismo hilo sin bajar a memoria.
- **Registros (`hilo-i/reg-*`)**: cajas con valor en fuente tabular (`Sin leer`, `0`, `1`, `2`).
- **Memoria compartida (`memoria`, `memoria/x`, `memoria/y`)**: celdas grandes con el valor comprometido visible para todos. En `coherente-y-aun-asi`, la pieza `caches` se sitúa entre las bandejas y la memoria con las insignias `M`, `E`, `S`, `I` y el indicador del invariante SWMR siempre verde.
- **Tablero de finales (`final`)**: lista de combinaciones de registros alcanzables según el motor; los que el lector ya consiguió salen rellenos con marca y el orden de pasos; los pendientes aparecen en hueco en blanco.

## Movimiento y accesibilidad

- Al ejecutar una escritura en `tso`, una ficha cae del hilo a su bandeja; al vaciarla, cae de la bandeja a la celda correspondiente de `memoria`. Una lectura desde memoria sube en línea recta; una lectura por reenvío dibuja un bucle corto dentro del propio hilo con el rótulo «Reenvío».
- Con `prefers-reduced-motion: reduce`, los cambios ocurren sin animación manteniendo el indicador estático de procedencia (memoria frente a reenvío).
- Ningún estado depende solo del color: bloqueo por barrera (icono de candado + borde discontinuo), reenvío (flecha doble + rótulo), final conseguido (marca + borde continuo).

## Medidas y disposición

### Escritorio (`1.440 px`, contenedor `1.280 px`, alto orientativo `660 px`)

- Zona izquierda (`880 px`):
  - Fila superior (`250 px`): 2 a 4 columnas de `hilo-i` con código y registros.
  - Fila central (`130 px`): bandejas `hilo-i/bufer` alineadas bajo cada hilo, con botón directo de vaciado.
  - Fila inferior (`150 px`): `caches` (cuando procede) y `memoria` compartida ocupando todo el ancho.
- Columna derecha (`376 px`): panel `final` con la lista de finales posibles (conseguidos frente a pendientes) y el historial de decisiones.
- En modo `comparar` (A/B): las dos máquinas (`x86-TSO` y `SC`, o `Con MFENCE` y `Sin barrera`) aparecen lado a lado en dos columnas de `628 px`.

### Móvil (`320 px`, sin desplazamiento horizontal)

- Apilado vertical (`padding: 12 px`, ancho útil `296 px`):
  1. Bloques de hilo apilados o en pares (`142 px` para 2 hilos; lista vertical para 4 hilos en IRIW), cada uno con su bandeja pegada justo debajo y botones de al menos `44 × 44 px`.
  2. Franja de `memoria` (y `caches` si está activa) en una fila horizontal compacta.
  3. Desplegable de `final` con la lista de resultados conseguidos y pendientes.
