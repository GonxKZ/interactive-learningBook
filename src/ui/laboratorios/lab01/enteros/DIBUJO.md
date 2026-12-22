# Cómo se dibuja la mesa `enteros`

Un número entero no tiene cuerpo, así que todo es de papel. Lo único con luz son los bits encendidos y el acarreo que viaja.

El dibujo es un disco giratorio de cartón cosido a la página, con una aguja encima y un cajón de fichas al lado. Es un montaje (`.equipo/interfaces/motor.md`): una función del estado del motor, sin cifras propias.

## Tinta

Se ve el disco de frente, con sus 256 marcas grabadas y dos coronas de números. La de fuera va de 0 a 255 y la de dentro, de −128 a 127. En la marca más alta la corona de fuera tiene un corte, entre 255 y 0. En la más baja lo tiene la de dentro, entre 127 y −128. En cada corte hay una pestaña de papel de pie. La de arriba lleva escrito `CF` y la de abajo, `OF`.

A la izquierda está la cuenta, en tres filas de casillas: A, el segundo sumando y el resultado. Con eso ya se entiende sin tocar nada que los mismos bits tienen dos números y que las dos listas se rompen en sitios distintos.

## Se levanta

Se toca la aguja, una ficha o una pestaña, y el dibujo se despega de su hoja: gira 30 grados hacia atrás y proyecta su sombra sobre el párrafo. La pieza tocada queda delante. Las casillas encendidas suben 2 mm y cogen luz. Las apagadas se quedan a ras del papel.

## Se descompone

De arriba abajo, una cosa cada vez. Entre dos pisos quedan 18 mm, lo justo para ver el eje que los une.

| Turno | Qué sale | Pieza | Qué se dice al aparecer |
|---|---|---|---|
| 1 | La aguja, una tira de cartulina con la punta calada | `rueda/aguja` | Señala un patrón de bits. Sin ella habría que buscar la marca contando. |
| 2 | La corona de fuera, con los números sin signo | `rueda/costura-sin-signo` | Lee el patrón como un número de 0 a 255. Se rompe entre 255 y 0. |
| 3 | La corona de dentro, con los números con signo | `rueda/costura-con-signo` | Lee el mismo patrón de −128 a 127. Se rompe entre 127 y −128, en el lado contrario. |
| 4 | Las dos pestañas, cada una con el hilo que la une a su corte | `banderas/cf` y `banderas/of` | Contestan a dos preguntas. ¿Cabe sin signo? ¿Cabe con signo? |
| 5 | El disco de las marcas, sin ningún número | `resultado` | Esto es lo que hay en el registro. Los números están en las coronas. |
| 6 | Las tres filas de fichas, que se abren como un acordeón | `operando-a`, `operando-b` y `cuenta` | Aquí se hace la cuenta, columna a columna. |

El turno 5 es el que hay que recordar. Al quitar las dos coronas queda un disco con 256 muescas iguales, y se ve que el signo era de las coronas. Si el lector pone una sola, la rueda tiene una sola lectura.

Dentro de una columna hay otra lámina. Al abrirla se despliega una tira con las ocho combinaciones de tres bits y sus dos salidas, la que se escribe y la que se lleva. La combinación de ahora está iluminada.

## Funciona

- Al sumar una columna, la ficha baja a su casilla, el acarreo salta a la columna siguiente y la aguja recorre un arco. Dura 220 ms. En la columna `k` el arco mide 2ᵏ marcas, siempre que ahí el segundo sumando tenga un 1. Si tiene un 0, la aguja no se mueve.
- En la primera escena, 127 + 1, la aguja avanza una marca en la columna 0, cruza el corte y ya no se mueve más, mientras el acarreo recorre las otras siete columnas. En esos pasos la luz la lleva la ficha del acarreo, y la aguja se queda apagada en su marca.
- Al cruzar un corte, la aguja golpea la pestaña y la tumba hacia el lado de la cuenta. Al rebobinar, se vuelve a poner de pie.
- Para restar, las fichas de B se dan la vuelta de derecha a izquierda y enseñan el dorso, que lleva el bit contrario. El 1 que falta entra por la derecha.
- Al multiplicar, cada copia de A da vueltas a la aguja, que va dejando un hilo enrollado en el eje. Las vueltas enteras del hilo son la mitad alta. Con IMUL la última copia gira al revés que las demás y lo desenrolla: en `0xf0 × 0xfe`, MUL acaba con 238 vueltas e IMUL con ninguna, y las dos agujas se paran en la misma marca.
- Al dividir, la aguja señala el cociente que hay hecho, y con cada bit que baja salta al doble de donde estaba, o al doble más uno. A la vez se abre un cajón con la división escrita: el resto, el bit que baja, el divisor que se prueba y el bit que gana el cociente.
- Al desplazar, la fila entera corre por su carril. La ficha que cae por el borde va a la pestaña del acarreo. La que entra sale de un cajón de ceros, de una copia del bit de signo o del otro extremo de la fila.
- La nota de C es una solapa pegada debajo. Está cerrada hasta que acaba la cuenta y se abre con lo que dice la norma.

## Qué sale del motor

| En el dibujo | De dónde sale |
|---|---|
| Ángulo de la aguja, vueltas y cortes cruzados | `ruedaDe(estado)` |
| Arco de un paso | la diferencia entre dos `giroDe(cuenta, anchura)` seguidos |
| Fichas | `operando-a/bit-N`, `operando-b/bit-N`, `cuenta/segundo-sumando` y `resultado/bit-N` |
| Acarreo que viaja | `entra` y `sale` del movimiento `columna` |
| Hilo del eje | `otra-mitad` |
| Pestañas | `banderas/cf` y `banderas/of`; `sf` y `zf` son dos sellos al pie |
| Solapa | `lenguaje` |

## Medidas

El disco mide 100 unidades de diámetro y 1,2 de grueso, y cada corona, 0,6. Las fichas son de 9 × 11 × 0,8. Con 16 bits o más no caben las marcas: el disco conserva los dos cortes y los cuartos, y una lupa de cartulina junto a la aguja enseña las cinco marcas vecinas con sus dos números. El ángulo de la aguja es siempre el exacto.

A 1440 px el libro se ve a doble página y la figura ocupa las dos, 1120 px. El lomo cae entre la cuenta y el disco. El disco tiene 520 px, con 6,4 px entre marca y marca y número en las múltiplos de 16. Las fichas miden 44 × 52 px, ocho por fila. Los rótulos van a la derecha del disco.

A 320 px hay una sola página. El disco tiene 288 px y va arriba. Se graban las marcas pares y llevan número las múltiplos de 32. Las fichas van debajo, de 34 × 42 px, ocho por fila (272 px en total). Los números de más de 8 bits se parten en filas de ocho, con el peso del primer bit a la izquierda. En el despiece los pisos se separan en vertical y se enseña un solo rótulo cada vez, debajo del dibujo.

Al comparar, a 1440 px hay dos discos de 400 px. A 320 px hay un disco con dos agujas, una maciza y otra calada, y las dos cuentas una debajo de otra.

## Tocar

Todo lo que se cambia es una pieza del dibujo o una tira de papel. No hay botones ni panel.

- Pulsar una ficha le da la vuelta y cambia ese bit. La zona que responde mide 44 px aunque la ficha mida 34.
- Antes de empezar se puede empujar la aguja, que cambia A y se queda en la marca más cercana.
- La frase impresa al pie, «Sumar dos `signed char` de 8 bits», está calada en tres sitios. Por cada hueco asoma una tira con las operaciones, los tipos o las anchuras, y se desliza.
- Tirar de la ficha del acarreo hace la columna siguiente. Tirar hacia atrás la deshace.
- Pulsar una pestaña, un corte o la solapa abre lo que hay escrito detrás.
- Con el teclado, las flechas recorren las piezas y el espacio hace lo mismo que el dedo.

## Por qué ha pasado, y qué habría pasado

| Se toca | Contesta | Se puede cambiar |
|---|---|---|
| Una ficha del resultado | Los tres bits que la han decidido, con su hilo hasta cada uno | Cualquiera de los tres |
| `CF` de pie o tumbada | La cuenta exacta sin signo y si cabe | A o B, hasta que cruce o deje de cruzar |
| `OF` de pie o tumbada | La cuenta exacta con signo y si cabe | Lo mismo. Las dos pestañas no dependen una de otra |
| La solapa de C | Qué conversión se hace antes de operar y qué párrafo de la norma lo dice | El tipo, sin tocar los bits |
| El hilo enrollado | Cuántas vueltas completas ha dado la aguja | MUL por IMUL, con los mismos bits |

## Los casos, y la prueba que cubre cada uno

Las pruebas están en `src/domain/laboratorios/lab01/enteros/`.

| Caso | Prueba |
|---|---|
| Cabe en las dos lecturas, en una o en ninguna | `maquina.prueba.ts`, «127 + 1…», «255 + 1…» y «−128 + −128…» |
| El acarreo recorre todas las columnas | `cuenta.prueba.ts`, «127 + 1 arrastra un acarreo por siete columnas…» |
| Restar un número mayor | `maquina.prueba.ts`, «en una resta CF dice si ha hecho falta pedir prestado» |
| El número que no tiene opuesto | `maquina.prueba.ts`, «negar el mínimo lo deja igual…» |
| El producto no cabe, o cabe solo con signo | `maquina.prueba.ts`, «multiplicar en dos mitades» |
| Dividir entre cero, y el mínimo entre −1 | `cuenta.prueba.ts`, «entre cero…» y «−128 entre −1…» |
| Desplazar cero posiciones, una, varias, la anchura entera o más | `maquina.prueba.ts`, «desplazar y rotar…» |
| Una bandera que el manual deja sin definir | `maquina.prueba.ts`, «más de una posición deja OF indefinida…» |
| Una bandera que esta instrucción no toca | `motor.prueba.ts`, «conserva las banderas de la cuenta anterior…» |
| Ensanchar un negativo con ceros y recortar un número grande | `maquina.prueba.ts`, «ensanchar»; `lenguaje.prueba.ts`, «convertir un valor a otro tipo» |
| C no define el resultado | `lenguaje.prueba.ts`, desbordamiento, división, desplazamiento y cambio de signo |
| Lo decide cada compilador | `lenguaje.prueba.ts`, «a la derecha, un negativo con signo…» |
| La instrucción y los tipos de C no hacen la misma cuenta | `motor.prueba.ts`, «avisa si la instrucción y los tipos leen números distintos» |
| Se escribe algo que no es un número, o que no cabe | `motor.prueba.ts`, «avisa si el número escrito no cabe…» |

Quedan fuera los enteros de 128 bits, `_BitInt` y la suma con el acarreo de otra cuenta (`ADC`). La lámina lo dice en su última línea.

## Lo que hay que vigilar

- Las pestañas se distinguen sin color: de pie o tumbada.
- El número al que apunta la aguja no puede quedar debajo de ella, y por eso tiene la punta calada.
- En la marca 128 / −128 tienen que leerse los dos números sin mover la vista.
- Con movimiento reducido no hay trayectos, y el arco recorrido se queda dibujado.
- Impresa, la lámina enseña el primer estado y el último, uno al lado del otro.
