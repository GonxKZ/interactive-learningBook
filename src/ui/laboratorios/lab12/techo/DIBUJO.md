# Cómo se dibuja la mesa `techo`

Una doble página. En la izquierda está la GPU abierta por la mitad, con el camino que hacen los datos desde la memoria hasta las unidades. En la derecha se levanta un tejado de cartulina sobre papel milimetrado, y debajo de él se van clavando los programas que han corrido.

Las dos páginas cuentan lo mismo. El tubo que va lleno en la izquierda es la vertiente contra la que choca el programa en la derecha.

Los textos y las cifras salen de `motor.piezas(estado)` y `motor.examinar(estado, id)`. El sitio de cada cosa en el papel sale de `gastoDe`, `techosDe` y `gflopsDe`, que son las mismas funciones que usa el motor.

## Qué se ve

| Pieza | Qué es en el papel | Material | Dónde está |
|---|---|---|---|
| `programa` | Una tarjeta con el nombre del programa y sus líneas de código, metida en una ranura de la GPU. Cada mando es una lengüeta que asoma por el borde | papel | Izquierda, abajo |
| `mando-…` | La lengüeta. Se desliza y se para solo en los valores medidos. Cada parada lleva su número escrito | papel | En la tarjeta |
| `techo-memoria` | En la izquierda, los chips de memoria y el tubo que sale de ellos. En la derecha, la vertiente más baja | cobre / cartulina | En las dos páginas |
| `techo-l2` | La L2, en el centro del chip, con su tubo a los SM. En la derecha, la vertiente siguiente | silicio / cartulina | En las dos páginas |
| `techo-l1` | La memoria de cada SM, con su tubo corto a las unidades. En la derecha, la vertiente más alta | silicio / cartulina | En las dos páginas |
| `techo-unidades` | Las unidades que suman y multiplican. En la derecha, la parte llana | silicio / cartulina | En las dos páginas |
| `grafico` | El papel milimetrado y el tejado que se levanta de él | papel | Derecha |
| `punto-…` | Un alfiler con cabeza de luz. El del programa puesto está encendido; los anteriores quedan clavados y apagados, unidos por un hilo en el orden en que corrieron | `dato`, hilo | Bajo el tejado |

### El tejado

A lo ancho van las operaciones por byte y a lo alto las operaciones por segundo. En los dos ejes cada cuadro es el doble que el anterior, así que las vertientes suben todas en diagonal y son paralelas. Hay 11 cuadros de lado: de 1/8 a 256 FLOP por byte, y de 16 GFLOP/s a 32 TFLOP/s.

Cada techo es una hoja de cartulina distinta, con bisagra en su esquina: la de la memoria delante y la de las unidades detrás. En una escena solo se levantan las que usa el programa. Las demás quedan tumbadas en el papel, impresas.

Un programa hace distintas operaciones por byte de la memoria, de la L2 y de la L1. Por eso su alfiler tiene hasta tres sombras a la misma altura, una debajo de cada vertiente, unidas por un hilo horizontal. La que toca su cartulina es la que lo frena, y ahí está la cabeza de luz.

Entre la cabeza y su techo queda un hueco: lo que le falta al programa para llegar. Se lee en una regla que se saca de la cartulina, con el tanto por ciento.

Copiar un arreglo no hace ninguna operación y no cabe en el papel. Su alfiler va en el margen izquierdo, sobre la prolongación de la vertiente de la memoria, donde está impresa la escala en GB/s.

### El camino de los datos

Los tres tubos tienen el ancho proporcional a sus bytes por segundo, y es una proporción de verdad: el de la L1 mide 45 veces lo que el de la memoria. En la lámina el de la memoria queda en 4 y el de la L1 en 180. Con teselas de 16 la L1 se lee de 4 en 4 bytes y da la mitad: su tubo se estrecha a 92, y su cartulina baja un cuadro. Por ellos van los datos, que son la luz. El caudal que se ve es el medido: un tubo que trabaja el 28 % del tiempo lleva el 28 % de su sección encendida.

Las unidades se encienden en la misma proporción. En la primera escena, con el producto escalar, se enciende una de cada trescientas setenta.

## Qué se puede tocar

| Gesto | Qué hace |
|---|---|
| Mover una lengüeta de la tarjeta | `{ tipo: 'cambiar', cambio }`. Las cartulinas se recolocan y el alfiler anterior se apaga |
| Meter la tarjeta en la ranura | `{ tipo: 'correr' }`. Corren los datos por los tubos y se clava el alfiler |
| Meterla otra vez sin haber cambiado nada | La ranura la devuelve, y se lee por qué |
| Tocar una cartulina del tejado | Se levanta del todo, enciende su tubo en la otra página y abre su rótulo |
| Tocar un tubo | Lo mismo desde el otro lado |
| Tocar un alfiler apagado | Vuelve a verse aquel programa: su tarjeta, sus tubos y su hueco, sin cambiar el que está puesto |
| Tirar hacia arriba de la cabeza de un alfiler | Sube hasta su techo y se para. Se lee qué lo para y qué cambio del programa lo subiría |
| Tirar hacia los lados | No se mueve: a los lados solo se va cambiando el programa. Tiembla la lengüeta que lo haría |

Con teclado: flechas a los lados para seguir la historia; tabulador para ir de pieza en pieza en el orden de `piezas(estado)`; en una lengüeta, flechas arriba y abajo para cambiarla; intro para correr.

## Medidas

| | 1440 px (doble página) | 320 px (una página) |
|---|---|---|
| Lámina | 1232 × 640 | 288 × 470 |
| Tejado | 600 × 600: cuadros de 48, y 72 de margen para las escalas | 288 × 284: cuadros de 22, y 42 de margen |
| GPU abierta | 560 × 400 | 288 × 96, con los tubos en horizontal |
| Tubo de la memoria, de la L2 y de la L1 | 4, 26 y 180 | 1,5, 10 y 67 |
| Tarjeta del programa | 560 × 176, código de 13 | 288 × 74, sin el código, que sale al tocarla |
| Lengüeta | 96 × 44 | 56 × 44; si hay más de tres, se pliegan en dos filas |
| Cabeza del alfiler | 14 de diámetro; las sombras, 6 | 12 y 5 |
| Zona que se toca | 44 × 44 como mínimo | 44 × 44 como mínimo |
| Números de las escalas | 13, uno en cada cuadro | 12, uno cada dos cuadros |
| Rótulos | 15, fuera del papel milimetrado | 14, uno cada vez, debajo del tejado |

Dos alfileres pueden caer casi en el mismo sitio: con 256 FMA, los datos en la L2 y en la L1 dan el 95 % y el 96 % del mismo techo. Si están a menos de 18, el nuevo se clava en su sitio y el otro enseña su número en una banderita al lado. Los sitios no se retocan nunca.

## Cómo se mueve

Al correr, los datos salen de la memoria y llegan a las unidades en 600 ms. El alfiler sube desde el borde de abajo hasta su altura en otros 400, y se para donde se midió, sin tocar la cartulina si no llegó a tocarla.

Al cambiar una lengüeta no corre nada todavía. Se mueven las sombras y las cartulinas, y queda un círculo a lápiz donde el techo dejaría al programa. Al correrlo se ve cuánto se quedó por debajo de ese círculo.

Con movimiento reducido, todo aparece ya en su sitio.

## Los casos

Cada uno tiene su prueba en `src/domain/laboratorios/lab12/techo/` o en `pruebas/lab12/techo/`.

1. Un programa que no hace ninguna operación.
2. Contra la memoria: el doble de operaciones, el doble de rápido.
3. Contra las unidades: con FMA, solo con sumas y con números `double`.
4. Contra la L1, con teselas que caben muchas veces en la L2.
5. Cerca de una esquina, donde nadie llega al techo.
6. Datos que caben en la L1, en la L2 o solo en la memoria.
7. Teselas de 16, que chocan con una L1 que da la mitad, y de 128 en cuadro, que se quedan lejos de su techo.
8. Un cambio que mueve el techo más bajo, uno que lo cambia por otro y uno que no lo mueve.
9. Un mando que ese programa no usa, uno que ya estaba así y un valor que no se ha medido.
10. Correr dos veces lo mismo, y volver a un programa que ya había corrido.
11. Un cambio del lector en medio de la historia, que después sigue por donde iba.

## Lo que se dice debajo

El pie de la lámina dice en qué tarjeta se midió, a qué reloj se dan las cifras y el enlace a la medida.

Cada cifra lleva al lado si está medida o calculada, con el sello de su categoría: medido es lo que tardó el programa y lo que da cada parte, y calculado, las operaciones, los bytes y los GB/s que salen de ellos.
