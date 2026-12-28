# Cómo se ve `ins-lexer-de-l`

El programa, con los cortes que ya se han hecho, las siete reglas puestas en fila sobre el trozo de la última ficha y una bandeja con las fichas que han salido.

## Qué es cada cosa

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| Una ficha | `ficha-…` | En la bandeja, cada clase con su forma. Las palabras de L tienen el filo grueso, los nombres son redondos y los símbolos van a puntos. En el programa queda una raya debajo de sus letras |
| El cursor | `cursor` | Una cuchilla entre lo leído y lo que falta, que está en gris |
| El puesto de una regla | | Un número del 1 al 7 delante de su nombre |
| Lo que ha cubierto una regla | `candidata-…` | Un trazo grueso debajo de sus letras. Detrás, en gris, el texto donde se ha parado |
| Lo que ha leído y ha devuelto | | Un trazo discontinuo debajo de esas letras. Con `1..5`, el `1.` de la regla de los decimales |
| La que gana | | El trazo y el fondo de color. En un empate, la del número más bajo |
| Un error | `error-…` | Una nota en la esquina del programa, con las letras que no valen |
| El final | `ficha-…` | La última de la bandeja, «fin» |

## Los ajustes

En «Sin espacios en medio», el texto que se corta.

## Cuánto ocupa

El programa va al lado de las reglas desde 544 px, y con menos, encima. Entre 400 y 544 px, que es lo que mide una página del libro, las reglas van en dos columnas. Las siete están siempre, encajen o no, así que nada se mueve. Si no cabe todo, cede el programa, que se desliza por dentro y sigue a la cuchilla: las reglas y las fichas que salen se ven siempre, y la bandeja enseña la última.
