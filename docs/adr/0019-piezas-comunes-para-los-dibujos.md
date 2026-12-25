# 0019. Piezas comunes para los dibujos

**Estado:** aceptada · **Fecha:** 2026-12-24

## Contexto

El plan pide 351 láminas y 378 simuladores. Los primeros se dibujaron desde cero, y en casi todos había que resolver lo mismo: que una fila de casillas quepa en un teléfono, que se pueda tocar con el dedo, que se entienda sin color, que salga en papel. Cada vez se resolvía de una manera, y cada vez aparecían los mismos fallos.

## Decisión

Hay dos juegos de piezas. Con ellas se empieza cualquier dibujo.

Las de las láminas están en `src/domain/montaje/formas.ts`: fichas con letra, casillas, bandejas, flechas y el reparto de un árbol. Dan cuerpos con sus medidas, y la cámara desde la que se ve todo.

Las de los simuladores están en `src/ui/instrumentos/formas/`: casillas, listados de programa, valores con su nombre, pilas, árboles, grafos, carriles de tiempo, barras y curvas. Cada una sabe caber en 320 píxeles y con la letra al doble, se puede tocar y recorrer con el teclado, dice lo que ha cambiado con algo más que el color y se imprime con sus fondos.

`ins-formas` es un simulador que no está en ningún capítulo y las enseña todas en movimiento. Se mide como los demás, así que una pieza que falla se ve ahí.

Lo que tiene forma propia se dibuja con ella. Un anillo es un anillo y una escalera es una escalera, aunque haya que hacerlos a mano. Una fila de casillas se entiende, pero lo que se recuerda es lo que se parece a la cosa.

## Alternativas descartadas

- **Una biblioteca de gráficos.** Hacen curvas y barras muy bien, y es lo que menos falta hace. Lo que el libro necesita son piezas con nombre, que se señalan y dicen con qué se relacionan.
- **Generar la vista entera a partir de los datos.** Saldrían todas iguales y ninguna enseñaría lo que tiene de particular lo que cuenta.

## Consecuencias

Un fallo en una pieza común se nota en todos los dibujos que la usan, así que cambiarla obliga a medirlos todos. A cambio, quien dibuja un simulador escribe qué se ve en cada momento, y lo demás ya está resuelto.
