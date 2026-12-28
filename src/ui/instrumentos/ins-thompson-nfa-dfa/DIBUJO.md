# Cómo se ve `ins-thompson-nfa-dfa`

De arriba abajo, la expresión y el texto, el autómata de Thompson y la tabla del determinista.

## Qué es cada cosa

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| El texto | `texto` | Una tira con un filo por donde va la lectura. Si una letra no lleva a ningún sitio, lo leído queda tachado |
| Un trozo del autómata | `automata/trozo-…` | Una caja, con la entrada a la izquierda y la salida a la derecha. Los que no se han montado están a rayas, en su sitio |
| Un paso libre | | Un hilo fino |
| Un paso que se da leyendo | | Un hilo grueso con su ficha de letras en medio |
| Un estado en el que se podría estar | | Un punto de color. Lleno del todo si ha llegado leyendo la última letra, y más claro si ha llegado después por pasos libres |
| El final | | Un punto con dos anillos |
| Una fila de la tabla | `tabla/A` | Su letra en un redondel, con dos anillos si vale. La fila en la que se está lleva fondo |
| Una casilla | `tabla/A/0` | La fila a la que se va, una raya si no se sigue y un rayado si no se ha mirado |

## Lo que se puede tocar

Cuando el autómata está montado, un botón por cada letra que distingue la expresión y otro para empezar el texto otra vez.

## Los ajustes

En «Una `a` y una letra detrás», la expresión y el texto. Si el autómata no cabe o la tabla tendría más de ocho filas, se dice antes de empezar.

## Cuánto ocupa

El autómata mide hasta 300 unidades de ancho, que en un teléfono son otros tantos píxeles. La tabla tiene desde el principio el sitio de todas sus filas.
