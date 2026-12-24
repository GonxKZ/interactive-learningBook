# Cómo se ve `ins-truco-de-bits`

La palabra arriba y, debajo, un renglón por operación. Los bits están siempre en la misma columna, así que se puede seguir uno de arriba abajo.

## Qué es cada cosa

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| La palabra | `palabra` | El primer renglón |
| Lo que da una operación | `renglon-1` en adelante | La fórmula, los 32 bits y el valor en hexadecimal. Lo que falta por calcular lleva puntos |
| Un byte | `renglon-1/byte-0` | Ocho bits juntos, con un hueco hasta el siguiente |
| Un bit que ha cambiado | | Con fondo y raya debajo. Se compara con la palabra o con el renglón anterior, según la operación |
| Un préstamo | | Un arco del byte que pide al de su izquierda, en la resta que le quita 1 a cada byte |
| Lo que sale | `respuesta` | Con palabras: el número, los unos que quedan o los bytes marcados |

## El movimiento

En los renglones que copian, los unos se corren a la derecha tantas casillas como diga la fórmula, y al llegar se quedan escritos.

## Los ajustes

En la escena libre, el truco y la palabra, que se escribe en hexadecimal.

## Cuánto ocupa

Una casilla es la treintaidosava parte de lo que dejan los tres huecos. En una página estrecha, la fórmula va encima de sus bits. En una ancha, los tres en el mismo renglón.
