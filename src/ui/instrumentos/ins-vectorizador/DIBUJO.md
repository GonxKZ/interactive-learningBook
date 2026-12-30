# Cómo se ve `ins-vectorizador`

Arriba, el bucle. En medio, el array, con un número por sitio. Debajo, el registro, con sus carriles.

## Qué es cada cosa

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| El bucle | `bucle` | La cuenta que hace y por dónde va `i` |
| Un sitio | `array/6` | El valor y, debajo, su número. Con borde de puntos si aún no se ha escrito |
| Uno que se lee | | Con una raya arriba |
| Uno al que le toca escribirse | | Con una raya abajo. Si lleva las dos, se está leyendo antes de tiempo |
| Uno equivocado | | Rayado, con lo que tendría que valer: `≠2` |
| Un carril | `registro/3` | El número que ha leído y el `+1` que le espera. Rayado si ha leído antes de tiempo |
| Los que han salido mal | `mal` | Cuántos son |

## El movimiento

Al leer, cada número va del array a su carril. Al escribir vuelve, con 1 más.

## Los ajustes

En la escena libre, la distancia, de ocho atrás a ocho adelante, y los carriles, de uno a dieciséis.

## Cuánto ocupa

En una página estrecha hay ocho sitios por fila, y en una ancha, doce. En las más estrechas, seis, y cinco si va a haber números de dos cifras, para que quepa lo que tendría que valer uno equivocado.
