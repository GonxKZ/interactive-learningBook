# Cómo se ve `ins-memoria-externa`

La tabla entera, cortada en bloques, y debajo los pocos bloques que caben cerca. Cada casilla se pinta según lo que costó leerla: llena si hizo falta un viaje, y con una raya abajo si salió gratis. Al acabar, por filas hay una columna llena de cada cuatro, y por columnas está llena la tabla entera.

## Qué es cada cosa

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| La memoria lejana | `lejos` | La tabla, con un renglón por fila |
| Un bloque | `lejos/B` | Las casillas que viajan juntas. Subrayado grueso si tiene copia cerca |
| Un dato | `lejos/B/D` | Una casilla: vacía si no se ha leído, llena si costó un viaje, con raya si salió gratis. La última lectura lleva un borde |
| La memoria de cerca | `cerca` | Un hueco por cada bloque que cabe |
| Una copia | `cerca/B` | El número del bloque y sus datos, con el que se acaba de leer marcado. El recién usado va el primero, y el último es el que se olvidará, con la misma punta negra que en la caché |
| La cuenta | `cuenta` | Los viajes, las lecturas gratis y una barra con las dos cosas sobre todas las lecturas |

El motor guarda los totales y no lo que costó cada lectura. El dibujo lo saca haciendo que el motor lea la tabla dato a dato, siempre en el mismo orden.

## Qué se cambia

En el ejercicio, cuántos bloques caben cerca, cuántos datos trae cada uno y en qué orden se lee la tabla.

## Qué viaja

El bloque entero, de la tabla a su hueco. Al leer una columna de golpe vienen uno detrás de otro los que se quedan.

## Cuánto ocupa

La tabla de 8 por 8 lleva escrito qué dato es cada casilla. La de 16 por 16 no, porque los números no se leerían. En una página de portátil la memoria de cerca va al lado de la tabla. En un teléfono bajo también, en una columna estrecha, porque debajo no cabría con la tira.
