# Cómo se ve `ins-flush-and-reload`

Dieciséis columnas, una por línea, con la altura de lo que ha tardado en leerse. La que ha leído la víctima se nota porque es la única baja.

## Qué es cada cosa

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| Los tres pasos | | Vaciar, que lea y medir, numerados. Lleno, el que ya está dado |
| La víctima | `victima` | Una caja con una flecha que acaba en el borde que rodea las dieciséis líneas. No señala ninguna |
| El reloj | `reloj` | Media esfera. El trozo pintado es el de las lecturas rápidas, y la aguja está en la última que se ha medido |
| Una línea | `linea/0` a `linea/15` | Su columna, con los ciclos encima y el número debajo. Llena si ha sido rápida, rayada si ha sido lenta y tachada si ya se había medido |
| El umbral | | Una raya de puntos a la altura de los 680 ciclos |
| Lo que se deduce | `deduccion` | Un renglón, y el número de esas líneas marcado |

Con varias rondas, cada línea lleva debajo una casilla por ronda, llena si ha salido rápida.

## Lo que no se enseña

La línea que lee la víctima. El dibujo sabe lo mismo que quien mide, porque el ejercicio es averiguarla.

## Lo que se toca

Tocando una línea se mide, y lo dice un renglón debajo de ellas. Si ya estaba medida sale tachada. Con varias rondas hay un botón para pasar a la siguiente sin medirlas todas.

## El movimiento

De la víctima sale un interrogante. De la línea que se mide salen sus ciclos hacia el reloj.

## Cuánto ocupa

Dieciséis columnas en un renglón desde 416 px, y ocho con menos. Con la letra al doble en un teléfono, cuatro.
