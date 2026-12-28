# Cómo se ve `ins-lexer-de-l`

El programa, con los cortes que ya se han hecho, y las siete reglas puestas en fila sobre el trozo de la última ficha.

## Qué es cada cosa

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| Una ficha | `ficha-…` | Su trozo de texto con un contorno. Las palabras de L van subrayadas, los nombres acaban en redondo y los símbolos llevan puntos |
| El cursor | `cursor` | Una cuchilla entre lo leído y lo que falta, que está en gris |
| Lo que ha cubierto una regla | `candidata-…` | Un trazo grueso debajo de sus letras. Detrás, en gris, el texto donde se ha parado |
| La que gana | | El trazo y el fondo de color. En un empate, la de más arriba |
| Un error | `error-…` | Una nota en la esquina del programa, con las letras que no valen |
| El final | `ficha-…` | «fin», que está desde el principio y se enciende al llegar |

## Los ajustes

En «Sin espacios en medio», el texto que se corta.

## Cuánto ocupa

El programa va al lado de las reglas desde 544 px, y con menos, encima. Las siete reglas están siempre, encajen o no, así que nada se mueve. Un programa largo se desliza por dentro y sigue a la cuchilla.
