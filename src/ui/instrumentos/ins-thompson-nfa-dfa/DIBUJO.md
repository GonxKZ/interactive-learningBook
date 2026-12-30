# Cómo se ve `ins-thompson-nfa-dfa`

De arriba abajo, la expresión y el texto, el autómata de Thompson y la tabla del determinista. En la primera escena solo está el autómata, porque el capítulo aún no ha contado para qué sirve la tabla.


## Qué es cada cosa

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| Lo que se acaba de montar | | Su trozo de la expresión, subrayado, y sus hilos del autómata, en color |
| El texto | `texto` | Una tira con un filo por donde va la lectura. Si una letra no lleva a ningún sitio, lo leído queda tachado |
| Un paso que se da leyendo | `automata/trozo-…` | Un hilo grueso con su ficha de letras en medio |
| Un paso libre | | Un hilo fino. Todos van a la derecha, menos el que vuelve atrás, que lleva una punta |
| Lo que falta por montar | | A rayas, en el sitio que le toca |
| Un estado del que no se está hablando | | Un punto |
| Los que nombra la frase al montar | | Un redondel con su número y el borde de color |
| Un estado en el que se podría estar | | Un redondel de color con su número. Lleno del todo si ha llegado leyendo la última letra, y claro si ha llegado después por pasos libres |
| Uno en el que se estaba antes de leer | | Un redondel blanco con su número en gris |
| Los pasos que se dan | | En color, los de la letra que se lee y los libres que salen de los encendidos |
| El final | | Lleva un anillo alrededor |
| Una fila de la tabla | `tabla/a` | Su letra en un redondel, con dos anillos si vale, y detrás los números de su lista |
| Una casilla | `tabla/a/0` | La fila a la que se va, una raya si no se sigue y un rayado si no se ha mirado |

## Qué fila es la que está encendida

La fila con fondo es siempre la lista que se ve encendida en el autómata. La casilla con el borde de color es la que se acaba de mirar, y está en la fila de la que se ha salido. La barra de la izquierda no se mueve de la fila en la que se quedó el texto mientras se rellena lo que falta de la tabla.

## Lo que se puede tocar

Al tocar una fila se encienden sus estados, y al tocar una casilla, lo que pasa al salir de su fila con esa letra. Al tocar un paso con letra salen los números de sus dos estados. Con el ratón basta con pasar por encima. Al cerrar la nota, el dibujo vuelve a lo que cuenta el paso.

Cuando el autómata está montado hay un botón por cada letra que distingue la expresión y otro para empezar el texto otra vez. Se leen doce letras como mucho.

## Los ajustes

En «Una `a` y una letra detrás», la expresión y el texto. Si el autómata no cabe, si la expresión no tiene ninguna letra o tiene más de seis distintas, o si la tabla tendría más de nueve filas, se dice antes de empezar.

## Cuánto ocupa

Una unidad del autómata no baja nunca de un píxel, para que los números midan 11. Los de las tres escenas caben enteros en un teléfono de 360 px, y en uno más estrecho se deslizan de lado. En una página del libro el que va solo crece hasta 1,6 píxeles por unidad, y los que llevan la tabla se quedan en siete renglones de alto para que se vean cinco filas a la vez. Todas las filas de la tabla miden lo mismo, lo que pida la lista más larga, y las que aún no han salido son un rayado seguido, que guarda su sitio sin decir cuántas van a ser. Si la tabla no cabe, se desliza por dentro y los rótulos se quedan.
