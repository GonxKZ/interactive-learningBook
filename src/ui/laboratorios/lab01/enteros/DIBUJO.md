# Cómo se dibuja la mesa `enteros`

Un número entero no tiene cuerpo, así que todo es de papel. Lo único con luz son los bits encendidos y el acarreo que viaja.

El dibujo es un disco giratorio de cartón cosido a la página, con una aguja encima y un cajón de fichas al lado. Es un montaje (`.equipo/interfaces/motor.md`): una función del estado del motor, sin cifras propias.

## Tinta

Se ve el disco de frente, con sus 256 marcas grabadas y dos coronas de números. La de fuera va de 0 a 255 y la de dentro, de −128 a 127. En la marca más alta la corona de fuera tiene un corte, entre 255 y 0. En la más baja lo tiene la de dentro, entre 127 y −128. En cada corte hay una pestaña de papel de pie. La de arriba lleva escrito `CF` y la de abajo, `OF`.

A la izquierda está la cuenta, en tres filas de casillas: A, el segundo sumando y el resultado. Con eso ya se entiende sin tocar nada que los mismos bits tienen dos números y que las dos listas se rompen en sitios distintos.

## Se levanta

El disco se despega girando 30 grados hacia atrás, como la tapa de un libro, y proyecta su sombra sobre el párrafo. Las casillas encendidas suben 2 mm y cogen luz. Las apagadas se quedan a ras del papel.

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

- Al sumar una columna, la ficha baja a su casilla, el acarreo salta a la columna siguiente y la aguja recorre un arco. En la columna `k` ese arco mide 2ᵏ marcas, así que cada columna mueve la aguja el doble que la anterior. Dura 220 ms.
- Al cruzar un corte, la aguja golpea la pestaña y la tumba hacia el lado de la cuenta. Al rebobinar, se vuelve a poner de pie.
- Para restar, las fichas de B se dan la vuelta de derecha a izquierda y enseñan el dorso, que lleva el bit contrario. El 1 que falta entra por la derecha.
- Al multiplicar, cada copia de A da vueltas a la aguja, que va dejando un hilo enrollado en el eje. Las vueltas enteras del hilo son la mitad alta. Con IMUL la última copia gira hacia atrás y lo desenrolla: en `0xF0 × 0xFE`, MUL acaba con 238 vueltas y IMUL con ninguna, y las dos agujas se paran en la misma marca.
- Al dividir, la rueda se queda quieta y se abre un cajón con la división escrita: el resto, el bit que baja, el divisor que se prueba y el bit que gana el cociente.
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

A 1.440 px la figura ocupa 1.120 px de ancho. El disco tiene 520 px, con 6,4 px entre marca y marca y número en las múltiplos de 16. Las fichas miden 44 × 52 px, ocho por fila. Los rótulos van a la derecha del disco.

A 320 px el disco tiene 288 px y va arriba. Se graban las marcas pares y llevan número las múltiplos de 32. Las fichas van debajo, de 34 × 42 px, ocho por fila (272 px en total). Los números de más de 8 bits se parten en filas de ocho, con el peso del primer bit a la izquierda. En el despiece los pisos se separan en vertical y se enseña un solo rótulo cada vez, debajo del dibujo.

Al comparar, a 1.440 px hay dos discos de 400 px. A 320 px hay un disco con dos agujas, una maciza y otra calada, y las dos cuentas una debajo de otra.

## Tocar

Pulsar una ficha cambia ese bit. La zona que responde mide 44 px aunque la ficha mida 34. Antes de empezar se puede arrastrar la aguja, que cambia A y se queda en la marca más cercana. Pulsar una pestaña o un corte abre su ficha. La operación, la anchura y los tipos forman una frase que se lee entera, «Sumar dos `signed char` de 8 bits», y se cambia pulsando cada palabra. Con el teclado, las flechas recorren las fichas y el espacio cambia el bit.

## Lo que hay que vigilar

- Las pestañas se distinguen sin color: de pie o tumbada.
- El número al que apunta la aguja no puede quedar debajo de ella, y por eso tiene la punta calada.
- En la marca 128 / −128 tienen que leerse los dos números sin mover la vista.
- Con movimiento reducido no hay trayectos, y el arco recorrido se queda dibujado.
- Impresa, la lámina enseña el primer estado y el último, uno al lado del otro.
