# Dibujo de `lab03/reemplazo`

Especificación de vista para la mesa de reemplazo de páginas (`src/ui/laboratorios/lab03/reemplazo/Vista.tsx`), lista para implementarse cuando el banco y las piezas de dibujo estén fusionados.

## Qué se ve

La simulación se dibuja como una mesa de trabajo con tres bandas conectadas por trayectorias reales de páginas:

1. **Fila de peticiones (arriba).** Una cinta horizontal de fichas numeradas (`P0`, `P1`, …). Las ya atendidas quedan a la izquierda con marca de acierto (trama de punto fino + tilde) o fallo (borde grueso + cruz); la petición en curso ocupa el hueco central; las futuras se muestran a la derecha (en la política óptima, conectadas por arcos finos con la distancia a la próxima aparición).
2. **Memoria principal y disco (centro).**
   - Con FIFO, LRU, óptima, azar o conjunto de trabajo: una fila o rejilla de marcos (`memoria/marco-0` … `memoria/marco-N`), cada uno con el número de página (y letra del proceso cuando hay varios), el bit de uso (`U=1`/`U=0`), el bit de modificada (`M=1` con trama diagonal y etiqueta «Sucia», `M=0` lisa) y la marca temporal de llegada o último uso.
   - Con reloj y reloj con bit de modificada: los marcos se colocan en un anillo circular alrededor del centro, con una aguja (`manecilla`) que gira de marco en marco y apaga bits de uso al pasar.
   - A la derecha de la memoria, el **disco** (`disco`), con contador de lecturas y escrituras y barra de tiempo acumulado frente al tiempo útil. Cuando sale una página sucia, una ficha se desplaza en resorte hasta el disco antes de liberar el marco; cuando entra una página, sale del disco (o se blanquea a ceros en demanda cero).
3. **Procesos y conjunto de trabajo (abajo).** Una banda por proceso (`proceso-a`, `proceso-b`, …) con botón directo para suspender o reanudar y su ventana deslizante (`proceso-a/conjunto-de-trabajo`) marcando las páginas usadas en las últimas `τ` peticiones. Junto a ellos, el bloque de **cuentas** (`cuentas`) con cifras en fuente tabular alineada a la derecha.

## Interacción directa sobre el dibujo

- Pulsar una página en la fila de un proceso o en el teclado numérico lanza `{ tipo: 'pedir', proceso, pagina, escritura }`.
- Pulsar la insignia de estado de un proceso lanza `suspender` o `reanudar`.
- Arrastrar el borde de la ventana deslizante de un proceso lanza `{ tipo: 'cambiar-ventana', ventana }`.
- Señalar cualquier pieza (`data-pieza="memoria/marco-2"`, `data-pieza="manecilla"`, `data-pieza="disco"`, etc.) ilumina sus relaciones (`apunta`, `posee`, `copia`, `controla`, `espera`) y abre su ficha al pulsar.

## Medidas a 1.440 px y a 320 px

| Ancho | Disposición | Medidas clave |
|---|---|---|
| 1.440 px | Contenedor de hasta 1.120 px centrado. Arriba, cinta de peticiones de 76 px de alto. Centro en dos columnas (72 % memoria o anillo de 420 × 420 px, 28 % disco y cuentas con 24 px de separación). Abajo, procesos en rejilla de 2 columnas con ventana de 44 px de alto. | Marcos de 96 × 84 px (texto 14 px, cifras 13 px tabulares). Comparación A/B lado a lado en dos columnas de 548 px cada una. |
| 320 px | Una sola columna vertical sin desplazamiento lateral (`overflow-x: clip`). Cinta de peticiones de 64 px centrada en la petición actual (muestra 2 anteriores y 2 siguientes). Memoria en rejilla de 2 marcos por fila (140 × 76 px) o anillo de 264 × 264 px. Disco y cuentas apilados debajo en bloques de 296 px de ancho. Procesos apilados a ancho completo con control táctil mínimo de 44 × 44 px. | Todas las etiquetas, bits `U`/`M`, contadores y alertas de invariante roto siguen visibles sin recortar nada. En comparación A/B, las dos historias se apilan con barra de reloj compartida fijada arriba. |

## Accesibilidad, blanco y negro y movimiento reducido

- Sin depender del color: limpio frente a sucio usa trama diagonal + etiqueta `M=1`; acierto frente a fallo usa símbolo + borde continuo frente a discontinuo; página elegida como víctima usa doble marco y flecha saliente.
- Con `prefers-reduced-motion: reduce`, los desplazamientos de páginas entre marcos y disco y el giro de la manecilla cambian de estado sin trayecto animado.
- Navegación por teclado con flechas entre marcos y procesos, Enter para examinar ficha, y anuncio en región `aria-live="polite"` con la narración literal de `motor.narrar(suceso)`.
