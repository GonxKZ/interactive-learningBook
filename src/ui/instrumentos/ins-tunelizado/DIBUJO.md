# Cómo se ve `ins-tunelizado`

Una fotografía de varios destellos. Cada vez que el juego mira hay una calle, con el sitio donde está el cuerpo, el sitio donde estaba y, entre los dos, el trozo que no ha mirado nadie, rayado y con su medida. La pared cruza todas las calles. Cuando una de sus caras cae en lo rayado, se ve por qué el juego no se ha enterado.

La bola de fuego va de lado. La pelota va hacia abajo, con las calles de izquierda a derecha.

## Qué es cada cosa

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| Lo que vuela | `cuerpo` | Una bola con volumen, que pasa de calle en calle |
| Cada mirada | `mirada/N` | Su calle, con el nombre en el margen y una bola plana |
| Lo que no se ha mirado | `sin-mirar/N` | Un rayado del borde de una bola al de la siguiente |
| La pared | `pared` | Una franja con su grosor escrito fuera. En la de *DOOM* cada cara es una raya que se toca aparte |
| Las cien salidas | `salidas` | Una fila de cien, oscura donde se atraviesa, con la de esta historia señalada |

Todo está a la misma escala, y dos historias que se comparan, a la misma las dos. De un suelo de un metro se ve solo el principio, con el borde de abajo a rayas.

Las cien salidas no se cuentan hasta que acaba la historia. Antes sería contar el final.

## Cuánto ocupa

La unidad es la mayor con la que cabe el camino a lo largo y todas las bolas a lo ancho. Una calle no baja de 24 píxeles, y si son muchas, el dibujo se desliza.
