# Cómo se ve `ins-predictores-en-carrera`

Una hoja con los últimos 24 saltos, uno por columna, y un renglón por predictor. Cada fallo es una marca, así que el que aprende se va quedando limpio. Debajo, lo que guarda cada uno.

## Qué es cada cosa

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| La tira que se repite | `tira` | Cuántos saltos van y, si son ocho o menos, sus letras en una cinta, con la que viene subrayada |
| Lo que hizo cada salto | | S o N. Si hay varios saltos, su letra encima, y la columna del C sombreada de arriba abajo |
| La historia | `historia` | Un borde alrededor de los cuatro últimos |
| Un predictor | `siempre-si` a `perceptron` | Su renglón: los fallos marcados, lo que apuesta para el que viene y cuántos lleva mal. En la escena de los distintos solo se cuentan los de C |
| El bit y el contador | `un-bit/96`, `dos-bits/96` | Un número, y un vaso que se llena de 0 a 3 |
| Los contadores de gshare | `gshare/96` y los demás | Dieciséis vasos por salto, uno por cada historia. El que va a mirar lleva un borde. Se abren desde la ficha de gshare |
| Los pesos | `perceptron/96` | Cinco barras, hacia arriba a favor y hacia abajo en contra, con su número |

En la escena de los distintos, los fallos de A y de B salen más claros. Esos dos van al azar y nadie los acierta, así que los que se comparan son los de C, y lo dice un renglón debajo de la hoja.

Un vaso con dos rayas o con tres va del color de la apuesta, porque con eso apuesta que sí. En esa misma escena, los del salto C acaban en un dibujo que se repite: vacío, lleno, lleno, vacío.

## Los ajustes

En «Tu tira de ocho saltos», cada letra de la cinta es un botón que le da la vuelta. Mide 44 píxeles de alto y, en un teléfono, 34 de ancho.

## Cuánto ocupa

Veinticuatro columnas en todos los anchos, desde 6 px cada una. Con la letra al doble en un teléfono van en dos renglones de doce, con el nombre encima, y cada cosa que se guarda lleva el suyo al lado.
