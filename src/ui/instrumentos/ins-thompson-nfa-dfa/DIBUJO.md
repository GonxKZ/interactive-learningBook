# Cómo se ve `ins-thompson-nfa-dfa`

De arriba abajo, la expresión y el texto, el autómata de Thompson y la tabla del determinista.

## Qué es cada cosa

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| El texto | `texto` | Una tira con un filo por donde va la lectura. Si una letra no lleva a ningún sitio, lo leído queda tachado |
| Un paso que se da leyendo | `automata/trozo-…` | Un hilo grueso con su ficha de letras en medio |
| Un paso libre | | Un hilo fino |
| Lo que falta por montar | | A rayas, en el sitio que le toca. Lo último que se ha montado va en color |
| Un estado en el que se podría estar | | Un punto de color. Lleno del todo si ha llegado leyendo la última letra, y más claro si ha llegado después por pasos libres |
| El final | | Un punto con dos anillos |
| Una fila de la tabla | `tabla/a` | Su letra en un redondel, con dos anillos si vale. La fila en la que se está lleva fondo |
| Una casilla | `tabla/a/0` | La fila a la que se va, una raya si no se sigue y un rayado si no se ha mirado |

## Lo que se puede tocar

Cuando el autómata está montado, un botón por cada letra que distingue la expresión y otro para empezar el texto otra vez.

## Los ajustes

En «Una `a` y una letra detrás», la expresión y el texto. Si el autómata no cabe o la tabla tendría más de ocho filas, se dice antes de empezar.

## Cuánto ocupa

El autómata mide hasta 300 unidades de ancho, que en un teléfono son casi otros tantos píxeles. Las filas que aún no han salido son un rayado seguido, que guarda su sitio sin decir cuántas van a ser. En una página del libro se ve todo a la vez.
