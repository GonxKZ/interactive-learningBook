# Cómo se ve `lab02/orden`

Sigue la dirección «un libro animado», como las otras dos mesas del laboratorio, y usa sus materiales y su unidad. La vista es `montaje(estado) → sólidos`, y todo sale de `examinar`.

## La imagen que se queda

**Un buzón al que nadie ha pasado a recoger.** Cada núcleo escribe en una cuartilla y la echa por la ranura de su buzón. Para él ya está dicho: si pregunta, mira primero en su buzón y se lee a sí mismo. Los demás no saben nada, porque miran el tablón del centro y ahí no hay nada clavado. El buzón es un canal estrecho y transparente en el que las cuartillas caen en fila. Solo se puede sacar la de abajo.

Los dos ceros se ven entonces de un vistazo: dos cuartillas con un 1, cada una en su buzón, y en medio un tablón con dos ceros.

La segunda imagen es el **tablero de finales**. Tiene un hueco troquelado por cada final que se pueda imaginar. Al acabar una ronda, los registros se imprimen en una ficha que cae en su hueco. Cuando ya han salido todos los que podían salir, el que falta sigue abierto y a través de él se ve la página. Ese agujero es la respuesta.

## De qué está hecho

| Qué | Pieza | Sólido y material |
|---|---|---|
| Un núcleo | `nucleo-N` | La losa de `silicio` de `lab02/coherencia`, con su programa encima |
| Una instrucción | `nucleo-N/programa/K` | Una línea de código impresa. La siguiente lleva la marca; las hechas quedan en gris |
| `mfence`, `xchg` | la misma pieza | Un listón de `cobre` que cruza la boca del buzón. No se levanta mientras haya cuartillas dentro |
| Un registro | `nucleo-N/r1` | Una ventanilla en la losa, como la del núcleo de `lab02/cache` |
| El búfer | `nucleo-N/bufer` | Un canal vertical de `resina` transparente. Existe en el procesador, y por eso no es de papel |
| Una escritura | `escritura-N-K` | Una cuartilla de `papel` con `x = 1`. La misma pieza en el búfer, en el tablón y en la caché |
| La memoria | `memoria`, `memoria/x` | Un tablón de `carton` en el centro, con un sitio por variable. Debajo de la cuartilla clavada se ve el 0 impreso |
| Una caché | `nucleo-N/cache/x` | Solo en `coherente-y-aun-asi`. La hoja de `lab02/coherencia`, con su lápiz, su esquina y su lengüeta |
| El tablero | `finales`, `finales/0-1` | Una lámina de `carton` con un troquel por final. Los conseguidos, tapados por su ficha |

La luz va con el dato: se enciende la cuartilla que se lee. Si la encuentra en su propio búfer, la luz no sale de su lado.

## Medidas del montaje

- Los núcleos rodean el tablón. Dos, uno a cada lado, con las líneas de código hacia fuera: `en: [±96, 0, 0]`. Tres, en triángulo. Cuatro, los que escriben a los lados y los que miran delante y detrás.
- El canal de un búfer mide 12 de ancho y 7 por cada escritura que tenga el programa, más una. Nunca se llena, y se ve que sobra sitio.
- El tablón mide 40 por variable. Las cuartillas, 32 × 0,6 × 12.
- El tablero va detrás, de pie, inclinado 20°. Sus huecos se ordenan en una rejilla: con dos registros, 2 × 2, uno por eje. Con cuatro, 4 × 4, los de un núcleo en filas y los del otro en columnas.
- Pose del grabado: `grados: -18, altura: 40`. Se tiene que ver el interior de los dos canales a la vez.

## Los cuatro momentos

1. **Tinta.** Los dos núcleos con su cuartilla a medio caer, el tablón con sus ceros y el tablero vacío. Se entiende impreso que el 1 está escrito y que no está a la vista.
2. **Se levanta.** Sube el tablón, después los núcleos con sus canales, y al final se pone de pie el tablero.
3. **Se descompone.** Cada canal se separa de su losa y las cuartillas salen en abanico, en su orden. El listón de la barrera se levanta y enseña qué comprueba: que el canal esté vacío.
4. **Funciona.** Un movimiento del lector, un gesto.

## Qué se mueve con cada paso

| Lo que pasa | Qué se ve | Tiempo |
|---|---|---|
| Escribe | De la línea de código sale la cuartilla y cae en el canal, encima de las que hubiera | 0,5 s |
| Escribe sin búferes | La cuartilla va de la línea al tablón, sin parar | 0,6 s |
| Sale del búfer | Se abre el fondo del canal, la de abajo va al tablón y se clava. La que había en su sitio se da la vuelta y cae. Las otras bajan un puesto | 0,7 s |
| Lee en la memoria | Un hilo de luz del sitio de la variable a la ventanilla. Si en otro canal espera una escritura de esa variable, esa cuartilla tiembla una vez: está hecha y no se ve | 0,6 s |
| Lee en su propio búfer | El hilo sale del canal y vuelve a su losa, sin pasar por el tablón | 0,5 s |
| Espera en una barrera | El listón no se mueve, y la cuartilla de abajo se adelanta un poco | 0,3 s |
| Pasa la barrera | El listón se levanta con el canal vacío | 0,4 s |
| `xchg` | La cuartilla va al tablón y la que había vuelve por el mismo camino a la ventanilla, en un solo gesto | 0,8 s |
| Se acaba la ronda | Los registros se imprimen en la ficha, que cae en su hueco. Si ya estaba, da un toque y se queda la de antes | 0,9 s |
| Otra ronda | Las cuartillas vuelven a sus líneas y el tablón queda en ceros. El tablero no cambia | 0,8 s |

La cuartilla conserva su `id` todo el camino, y el motor la mueve sin cortes de `nucleo-0/bufer` a `memoria/x`.

## Cada escena

| Escena | Lo que hay que ver sin leer nada |
|---|---|
| `los-dos-ven-cero` | Dos cuartillas escondidas y un tablón vacío. En la comparación no hay canales, y el hueco 0 0 no se tapa nunca |
| `con-una-barrera` | El listón cerrado con la cuartilla dentro. Se intenta avanzar y no se puede |
| `sb-con-valla` | Un lado con listón y el otro sin él. La luz sale por el lado que no lo tiene |
| `avisar-con-una-bandera` | Dos cuartillas en el mismo canal, una encima de otra. La del aviso está arriba y no puede salir antes |
| `cuatro-que-no-se-ponen-de-acuerdo` | Dieciséis huecos y uno abierto. El que falta es el de los dos que miran llevándose la contraria |
| `coherente-y-aun-asi` | Hojas de papel iguales en las dos cachés y, al lado, un 1 que no está en ninguna |
| `libre` | Doce huecos, y siete que no se tapan |

El texto no dice cuántos huecos se pueden llenar hasta que están todos. Descubrirlo es el juego.

## Con las manos

- Tocar la línea de código de un núcleo la ejecuta.
- Tirar de la cuartilla de abajo la saca del búfer. Tirar de otra no hace nada, y se ve que la de abajo la sujeta.
- Tocar un hueco del tablero dice qué final es y, si está tapado, en qué puesto se consiguió. De uno vacío no dice si se puede.
- En `libre`, las líneas de código se cambian de sitio arrastrándolas, y de un núcleo a otro. La barrera es una pieza más que se pone entre dos.
- Con teclado: del 0 al 3 avanza ese núcleo. Con mayúsculas, sale una escritura de su búfer. La R empieza otra ronda. Además, las piezas se recorren en el orden de `piezas` y `partes`.

## Medidas en la página

**A 1440 px.** El montaje ocupa 880 × 560 y el tablero sobresale por arriba al levantarse. La narración va debajo, a todo el ancho. En una comparación, dos montajes de 580 px, cada uno con su tablero: aquí lo que se compara son los huecos.

**A 320 px.** Los núcleos, uno encima de otro, con el tablón en medio y los canales en horizontal. El tablero se queda al pie, siempre a la vista. Con cuatro núcleos, los que escriben y los que miran van en dos filas. Lo que se toca mide 44 px o más. Ningún rótulo baja de 12 px.

## Sin algo

- **Sin movimiento:** los mismos estados sin trayecto, con un filete en lo que ha cambiado. En la ventanilla del registro queda escrito si el valor viene del búfer o de la memoria.
- **Sin WebGL o impreso:** los `fotogramas` de la escena en tinta y el tablero con los finales de esa historia.
- **Sin color:** un final conseguido es una ficha, uno pendiente es un agujero. Una escritura que nadie ve está dentro del canal. Una barrera es un listón.
- **Sin ver la pantalla:** la narración dice qué hace el núcleo, de dónde sale el valor y qué escritura ajena no ha visto.
