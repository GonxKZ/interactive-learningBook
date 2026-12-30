# Cómo se ve `ins-especular-y-volver`

Dos mesas, la del intérprete y la del código compilado, y debajo la cuenta de lo gastado con las llamadas en fila.

## Qué es cada cosa

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| La llamada que viene | `llamadas/siguiente` | Encima de la mesa a la que va a ir |
| Un dato | | Un cuadrado si es entero, un círculo si es decimal y un rombo si es un texto |
| Lo que se ha visto | `interprete/apunte` | Tres huecos, uno por forma, con «ha visto» encima. Se van abriendo y no se cierran |
| Lo que supone el código | `codigo/supuesto` | Los mismos tres huecos, copiados al compilar, con «supone» encima. El dato pasa por el suyo o choca |
| El contador | `interprete/contador` | Tantas casillas como llamadas hay que esperar |
| La salida | `codigo/salida` | Una flecha de vuelta al intérprete |
| Lo gastado | `gasto` y `gasto/sin-compilar` | Dos líneas. Compilar y volver son escalones |
| Las llamadas | `llamadas` | Cada una debajo de su trozo de línea. Hueca si la hizo el intérprete, llena si la hizo el código y rayada si volvió |

## El movimiento

La llamada va a la mesa que hace la suma. Al compilar, lo que se ha visto pasa a la otra mesa. Si el dato no cabe, va al código y de allí al intérprete.

## Los ajustes

En «¿Cuándo compilar?», cuántas llamadas se esperan.

## Cuánto ocupa

Las dos mesas van una al lado de otra desde 192 px. Con menos, una debajo de otra.
