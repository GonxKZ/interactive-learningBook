# Cómo se dibuja la mesa `teselas`

Una doble página que es un taller visto desde arriba. En la izquierda está el estante, con las matrices de papel cuadriculado colgadas de él. En la derecha, la mesa: una bandeja pequeña con un hueco para cada número. Los números van y vienen por encima del lomo, y cada viaje deja un hilo. Al final queda una madeja, y su grosor es lo que ha costado el programa.

Los textos y las cifras salen de `motor.piezas(estado)` y `motor.examinar(estado, id)`. Lo que hay en la bandeja sale de `estado.trabajo.mesas`, y el sitio de cada número en su matriz, de `numeroDe`.

## Qué se ve

| Pieza | Qué es en el papel | Dónde está |
|---|---|---|
| `matriz-…` | Una hoja cuadriculada con un cuadro por número. El número que está en la mesa deja su cuadro calado, y se ve el tablero de detrás | Izquierda |
| `matriz-…/f-c` | Un trozo de 4 × 4 cuadros. Al tocarlo se despega de la hoja con sus dieciséis números | En su hoja |
| `mesa` | Una bandeja con tantos huecos como números caben. Se llenan por orden de uso: a la izquierda, el que lleva más tiempo quieto, que será el primero en salir | Derecha, en el centro |
| `mesa-grande` | Una segunda bandeja, a caballo del lomo, entre el estante y la pequeña | Entre las dos páginas |
| `programa` y `bucle-…` | Los bucles, impresos como código, con su sangría. Cada uno lleva al margen una rueda con sus dientes, y la de dentro mueve a las demás | Derecha, abajo |
| `mando-…` | La parte del código que cambia es una tira de papel que se desliza: el orden, el lado de la tesela, lo que cabe | En su línea del código o en el borde de la bandeja |
| `resumen` | En la atención por teselas, dos cuadros sueltos junto a cada consulta: el mayor parecido y la suma | Derecha, junto a la bandeja |
| `cota` | Una línea de tinta roja que cruza el gráfico | Derecha, arriba |
| `grafico` y sus puntos | Una regla vertical con los viajes. Cada programa acabado clava un alfiler | Derecha, arriba |

### Los cuadros

Un número que está en la mesa y no ha cambiado es un cuadro de papel liso. Si ha cambiado, lleva una esquina doblada, y tendrá que volver al estante antes de dejar su hueco. Los que se olvidan se desvanecen en la propia bandeja, sin viajar. Se ve así que leer cuesta un viaje, y cambiar, dos.

Las tres matrices se distinguen por la trama del papel, y la letra va impresa en cada cuadro de la bandeja: A a rayas, B a puntos, C lisa.

La tesela se dibuja con un marco de cartulina que se apoya en cada matriz. Los tres marcos se mueven con los bucles. Si la tesela no cabe en la bandeja, los cuadros que sobran se ven caer por el borde antes de haberse vuelto a usar, que es lo que pasa con las teselas de 12.

### La madeja

Cada número que cruza el lomo deja un hilo fino. Se agrupan por matriz, así que hay hasta tres madejas, y el grosor de cada una es proporcional a sus viajes. En la primera escena la de B es 24 veces más gruesa que la de A.

En el gráfico, los alfileres están a la altura de sus viajes, en una escala en la que cada cuadro es el doble del anterior, de 1000 a 32 000. La línea roja está en el mínimo que corresponde a lo que cabe en la bandeja. Al cambiar la bandeja, la línea se mueve.

## Qué se puede tocar

| Gesto | Qué hace |
|---|---|
| Girar la rueda de un bucle | `{ tipo: 'avanzar', bucle }`. Todo sigue hasta que ese bucle acaba una vuelta. La de dentro va cuenta a cuenta |
| Tirar del cordel que sale de la última rueda | `{ tipo: 'avanzar', bucle: -1 }`. El programa corre hasta el final y las madejas engordan de golpe |
| Deslizar una tira | `{ tipo: 'cambiar', cambio }`. La bandeja se vacía, los marcos cambian de tamaño y se empieza otra vez. Los alfileres se quedan |
| Llevar una tira a un valor que no divide el lado | Vuelve sola a donde estaba, y se lee por qué |
| Tocar un cuadro de la bandeja | Se enciende su sitio en la hoja, y se lee cuántos hay que usar antes de que le toque salir |
| Tocar un trozo de matriz | Se despega y enseña cuáles de sus números están en la mesa y cuáles se han quedado viejos |
| Tocar una hoja entera | Se ve cuántas veces ha salido cada número de media, y su madeja se enciende |
| Tocar la línea roja | Se levanta la cuenta de Hong y Kung, con los números de esta bandeja |
| Tocar un alfiler | Vuelve la madeja de aquel programa al lado de la de ahora |

Con teclado: tabulador para ir de pieza en pieza en el orden de `piezas(estado)`; en una rueda, intro para dar la vuelta; en una tira, flechas para cambiarla. Cada gesto se prueba con el ratón, con el teclado y con el dedo.

## Medidas

| | 1.440 px (doble página) | 320 px (una página) |
|---|---|---|
| Lámina | 1.232 × 640 | 288 × 520 |
| Una matriz de 24 × 24 | 168 × 168, cuadros de 7 | 88 × 88: cuadros de 3,6, y al tocarla se abre a 288 × 288 con cuadros de 12 |
| Las tres matrices | En escuadra, como se multiplican: C abajo a la derecha, A a su izquierda y B encima. 352 × 352 | En fila, 288 × 88 |
| Las cuatro o cinco de la atención | Q, K, V y O son tiras de 4 × 24, de 28 × 168; S, 168 × 168 | Tiras de 14 × 84; S, 84 × 84 |
| Bandeja de 100 | 10 × 10 huecos de 24, con la letra a 11 | 20 × 5 huecos de 14, sin letra; se lee al tocar |
| Bandeja de 225 | 15 × 15 huecos de 16 | 25 × 9 huecos de 11 |
| Bandeja grande, de 300 a 600 | Huecos de 7, en filas de 24 | Huecos de 5, en filas de 50 |
| Código | 15, líneas de 24; hasta nueve bucles, 240 | 13, líneas de 20; hasta nueve bucles, 200 |
| Rueda | 24 de diámetro | 20, y se toca toda la línea |
| Gráfico | 160 × 240 | 288 × 72, tumbado |
| Zona que se toca | 44 × 44 como mínimo | 44 × 44 como mínimo |

Un cuadro de 7 no se puede tocar con el dedo. Por eso se tocan los trozos, que en la hoja miden 28, y con el dedo se coge el más cercano dentro de 44.

## Cómo se mueve

Una cuenta suelta tarda 500 ms: salen los números que faltan, llegan a la bandeja, se hace la cuenta y el de C queda con la esquina doblada. Una vuelta de un bucle de en medio tarda lo mismo, y los números viajan en grupo. Hasta el final son 1.200 ms, haya los viajes que haya; lo que cambia es el grosor de la madeja, y así se comparan dos programas de un vistazo.

Con movimiento reducido no viaja nada: los cuadros cambian de sitio y la madeja aparece ya con su grosor.

## Los casos

Cada uno tiene su prueba en `src/domain/laboratorios/lab12/teselas/`.

1. Un número que ya está en la mesa, uno que falta y uno que se crea sin traer nada.
2. Una mesa llena: sale uno que no ha cambiado y se olvida, o uno que ha cambiado y vuelve.
3. Al acabar, vuelve lo que quede cambiado.
4. Sin trocear, con teselas que caben, con una que no cabe y con una tan grande como la matriz.
5. Los seis órdenes de los bucles.
6. Dos mesas, con un tamaño de tesela y con dos.
7. El mínimo cuando manda la raíz de lo que cabe y cuando manda traer cada número una vez.
8. La atención que guarda los parecidos, en cada una de sus tres pasadas.
9. La atención por teselas, cuando el mayor parecido cambia y cuando no.
10. Las dos maneras de la atención dan los mismos números.
11. Un tamaño que no divide a otro, un mando que ese programa no usa y uno que ya estaba así.
12. Avanzar después del final, y repetir un programa que ya había acabado.
13. Un cambio del lector en medio de la historia, que después sigue por donde iba.

Los traídos se comprueban además uno a uno con cachegrind, en `pruebas/lab12/teselas/`.
