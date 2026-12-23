# Cómo se ve `ins-contador-de-pasos`

Una fila por cada tamaño probado, con dos cosas dibujadas. Los cuadros dicen cuántas veces más trabajo ha dado que la fila de encima, y la barra, cuánto trabajo es. La barra mide lo mismo en los dos algoritmos que se comparan, así que con inserción llega al final y con mezcla apenas se ve.

## Qué es cada cosa

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| El algoritmo | `algoritmo` | Su nombre en un marco |
| La entrada | `entrada` | Veinticuatro números preparados igual que la lista que se cuenta, en barras: en orden, al revés o barajados. En Fibonacci no hay lista |
| La tabla | `tabla` | Una cabecera y sus filas |
| Un tamaño | `tabla/N` | El tamaño, los pasos, un cuadro por cada vez que cabe la cuenta de encima, y la barra |

La barra más larga es la del tamaño mayor en el algoritmo que más trabaja de los dos. Para saberlo se ejecuta también el otro, con la misma función que usa el motor.

## Qué se toca

Además de avanzar se puede probar un tamaño entre los dos últimos, o el mayor de la escena.

## Qué viaja

El tamaño entra en el algoritmo, y lo que marca el contador baja a su fila.

## Cuánto ocupa

Siempre lo mismo. Hay seis renglones desde el principio, rayados aunque estén vacíos, y con más filas la ventana enseña las últimas. En papel salen todas.
