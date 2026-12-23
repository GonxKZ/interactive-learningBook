# Cómo se ve `ins-que-numero-mirar`

Cada copia del programa es una fila, y cada trozo de la tabla es una barra que cruza las filas de todas las copias que lo ven. De ahí salen las tres cuentas sin explicar nada: la residente cuenta entera cada barra que pasa por la fila, la proporcional cuenta el trozo de barra que cae en ella, y la única, lo que no sale de ella.

## Qué es cada cosa

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| La máquina | `maquina` | Una regla con lo que gastan el sistema y el grupo, y lo que queda libre |
| El grupo | `grupo` | Otra regla, hasta su máximo o hasta lo que deja libre el sistema: la tabla una sola vez, lo que cada copia tiene para ella y los archivos |
| Los archivos leídos | `archivos` | Su parte de la regla del grupo y su número en la leyenda |
| Una copia | `proceso-N` | Una fila con su número y, al principio, lo que es solo suyo |
| Un trozo de la tabla | `trozo-N` | Una barra vertical que cruza a quien lo ve. En cada fila lleva de tinta la parte que le toca a esa copia, y si lo ve una sola, va llena. Se dibuja en SVG, porque una barra puede pasar por detrás de otra y ahí responde la que se ve |
| Las cuatro preguntas | `preguntas` y sus partes | La pregunta y su respuesta. Al tocar una se enciende la cuenta que la contesta |

Las tres cuentas van en una tabla. Las copias con los mismos números se dicen de una vez, «1 a 4».

## Qué viaja

Abrir una copia trae de la máquina lo que es solo suyo, y la primera, también la tabla. Escribir en un trozo compartido hace otro igual para quien escribe. Si falta sitio, antes salen los archivos.

## Cuánto ocupa

Cuando hay más copias de las que caben, la ventana enseña las últimas. La regla del grupo y las preguntas no se mueven.
