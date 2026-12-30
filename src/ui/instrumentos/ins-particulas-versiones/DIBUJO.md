# Cómo se ve `ins-particulas-versiones`

Son dos dibujos. En `la-rejilla` y `dos-hilos` se reparten las partículas en celdas. En las demás escenas, las de una celda están en un registro y pasan sus vecinas.

## El reparto

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| Lo que se hace | `fase` | Contar, acumular y dar sitio, con una raya debajo de lo que toca |
| Una partícula que llega | `llegada/p-4` | Su número y la caja de cuatro celdas en pequeño, con la suya rellena. En media página, la caja es la propia ficha y se rellena una esquina |
| La cuenta de una celda | `cuentas-0/celda-2` | Un número. Cuando pasa a ser un sitio, la ficha acaba en punta |
| Un sitio | `repartidas/sitio-8` | Vacío hasta que llega la suya, con su número debajo |

Con dos hilos hay dos filas de cuentas, y las partículas del segundo llevan la raya de abajo más gruesa.

## Los carriles

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| La caja | `caja` | Las celdas que se miran van en gris, y la que está en el registro, con borde. El círculo es lo que alcanza la que pasa, con una raya a cada una de las que empuja |
| El registro | `registro` | La memoria entera, un cuadro por partícula, con un recuadro en lo que se carga. Debajo, los dieciséis carriles |
| Un carril | `registro/carril-3` | La partícula que lleva y un signo: `+` suma, `·` está lejos, `=` es ella misma, `×` es de otra celda |
| Las vueltas | `cuenta` y `cuenta/sumas` | Las que lleva, los empujones sumados y una barra con los carriles aprovechados |

## El movimiento

Al contar va un uno de la partícula a su cuenta. Al acumular, el sitio pasa de una cuenta a la siguiente. Al dar sitio va la partícula. En la caja, el círculo se mueve de una vecina a la siguiente.

## Los ajustes

En la escena libre, la versión, la celda y la partida.

## Cuánto ocupa

En una página estrecha, las filas de dieciséis van en dos de ocho.
