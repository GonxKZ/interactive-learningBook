# Cómo se ve `ins-coste-de-un-allreduce`

Las tarjetas forman un anillo aplastado en dos filas: la de arriba va hacia la derecha y la de abajo vuelve. En cada ronda se ven las flechas de los mensajes que han pasado, y debajo crece una regla con el tiempo.

## Qué es cada cosa

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| Una tarjeta | `tarjeta-0` a `tarjeta-7` | Una caja con una barra por trozo. La barra mide las tarjetas que lleva sumadas, y al llenarse cambia de color |
| Lo que acaba de llegar | | Un borde en la barra y el número del trozo en negrita |
| Los caminos | | Rayas finas por donde alguna vez pasará algo. Los de la última ronda, con punta |
| El tiempo | `tiempo` | Las rondas, el total y una regla que mide lo que dura la historia. En las escenas que comparan, las dos usan la misma |
| La parte fija | `tiempo-fijo` | Rayada |
| La de pasar los bytes | `tiempo-de-pasar` | Lisa |
| Las tres maneras | `otros-tamanos` | Tres curvas con el tamaño a lo ancho y el tiempo a lo alto, las dos cosas en potencias. Solo está en la escena libre, porque en las otras daría la respuesta |

Las curvas se distinguen por la raya además del color, y llevan su nombre al final. El círculo hueco es el tamaño con el que el anillo y el árbol tardan lo mismo.

## Qué se cambia

En la escena libre, la manera de sumar, el tamaño del vector, las tarjetas, el enlace y lo que cuesta un mensaje vacío.

## Qué viaja

Un número por mensaje: el del trozo que va dentro. Cuando va el vector entero, «todo».

## Cuánto ocupa

Todo se mide sobre una lámina de 100 × 56 y una gráfica de 100 × 44, así que crece con la página. En una página ancha, la escena libre pone el tiempo al lado de la gráfica. Con ocho tarjetas en un teléfono, los números de los trozos no caben y se quitan.
