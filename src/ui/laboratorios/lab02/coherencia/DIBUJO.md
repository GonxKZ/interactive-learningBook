# Dibujo de `lab02/coherencia`

## Idea visual

La escena coloca de dos a cuatro núcleos en fila superior, cada uno con su caché L1 privada abierta en líneas de 64 bytes, conectados por un bus horizontal (en MSI, MESI y MOESI) o por enlaces punto a punto hacia el directorio central (en `directorio`), con la memoria principal abajo y la tabla viva de transiciones al costado. Cada línea de 64 bytes se abre en sus dos campos de 8 bytes (`contadorA` y `contadorB`) para ver que la invalidación golpea la línea entera aunque el núcleo solo toque su mitad.

## Piezas e interacción directa

- **Núcleos (`nucleo-0`..`nucleo-3`)**: cajas con botón directo de lectura, escritura, incremento y expulsión sobre cada campo de cada línea (`nucleo-i/linea-l/palabra-0` y `palabra-1`).
- **Insignia de estado (`M`, `O`, `E`, `S`, `I`)**: cada estado combina letra, borde y trama propia para leerse en blanco y negro (`M` borde grueso + rayado denso; `O` borde doble + trama punteada; `E` borde continuo limpio; `S` borde discontinuo; `I` trazado atenuado tachado).
- **Bus o directorio (`red`)**: carril de mensajes donde viaja cada `GetS`, `GetM`, `PutM`, `PutS` o `Inv` con flechas hacia los núcleos que escuchan. En modo `directorio`, el vector de compartidores (`[N0, N1]`) y el dueño se iluminan y las flechas solo tocan los nodos destinatarios.
- **Tabla de transiciones (`tabla`)**: la misma matriz `TABLA_LOCAL` / `TABLA_ESPIONAJE` del motor, resaltando en cada paso la celda exacta que acaba de dispararse.
- **Memoria principal (`memoria`)**: filas por línea (`memoria/linea-0`, `memoria/linea-1`) indicando si su copia está al día o retrasada respecto al dueño en `M`/`O`.

## Movimiento y accesibilidad

- Un mensaje sale del núcleo solicitante hacia el bus o el directorio; al llegar, los núcleos que responden lanzan su flecha de datos o invalidación (`S → I`). Una transición silenciosa `E → M` resalta únicamente la línea local sin mover nada sobre el bus.
- Con `prefers-reduced-motion: reduce`, el estado y la celda activa de la tabla cambian sin trayectoria animada.
- Números de contadores (`mensajes`, `escuchas`, `invalidaciones`, `escrituras en memoria`) siempre en fuente tabular alineada.

## Medidas y disposición

### Escritorio (`1.440 px`, contenedor `1.280 px`, alto orientativo `700 px`)

- Zona izquierda (`840 px`):
  - Fila superior (`190 px`): 2 a 4 tarjetas de `nucleo-i` con sus líneas desplegables en dos campos de 8 bytes.
  - Carril central (`110 px`): `red` (bus horizontal o nodo de directorio con líneas punto a punto y contadores de tráfico).
  - Fila inferior (`110 px`): `memoria` con sus líneas de 64 bytes.
- Columna derecha (`416 px`): `tabla` interactiva de transiciones con fila activa resaltada y barra de invariantes (`SWMR`, `Valor de datos`).
- En modo `comparar` (A/B): las dos historias se muestran en dos bloques paralelos de `628 px` alineados por el reloj de ciclos (`ciclo N`).

### Móvil (`320 px`, sin desplazamiento horizontal)

- Apilado vertical (`padding: 12 px`, ancho útil `296 px`):
  1. Núcleos en cuadrícula de 2 columnas (`142 px` cada tarjeta) con insignia de estado legible y botones táctiles de al menos `44 × 44 px` al desplegar una línea.
  2. Franja `red` mostrando el último mensaje, destinatarios y contadores clave.
  3. Pestañas locales para `memoria` y `tabla` (la tabla muestra solo las columnas del protocolo activo en formato compacto).
