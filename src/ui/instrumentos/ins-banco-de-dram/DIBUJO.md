# Cómo se ve `ins-banco-de-dram`

Una fila abierta está en otro sitio. Sus celdas se quedan vacías y lo que tenían pasa entero al búfer, que es donde se lee. Eso es lo que hay que ver: si otra petición quiere una fila distinta, primero hay que devolver esta a su sitio.

## Qué es cada cosa

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| La cola | `controlador`, `peticion-N` | Una ficha por petición con la fila que quiere. A la que le toca le asoma una pestaña, y se rellena cuando el banco se pone con ella |
| El banco | `banco` | Las filas en juego, de menor a mayor, y la que el lector puede pedir. Un zigzag dice que ahí hay otras que no se dibujan |
| Una fila | `fila-N` | Su número y dieciséis celdas llenas. Abierta, las celdas quedan huecas y el borde, discontinuo |
| El búfer | `bufer` o `bufer-S` | Una hilera de amplificadores debajo de sus filas. Con uno por subarray, cada grupo de filas lleva el suyo |
| La copia | la relación entre la fila y el búfer | Un cable a la derecha que las une mientras la fila está abierta |
| Lo recibido | `procesador`, `peticion-N` | Una barra por petición, tan alta como lo que ha tardado, con los nanosegundos encima. Va partida en lo que se fue en esperar, cerrar, abrir y leer |
| Los golpes | en el valor de la fila | Una raya que crece debajo de cada vecina y la llena al llegar a los que la estropean |
| Un bit cambiado | en el valor de la fila | Una celda vacía y tachada. Va siempre en el mismo sitio, porque el motor sabe qué fila se estropea y no cuál de sus bits |
| El repaso | | Cuántos ha habido y una barra con lo que falta para el siguiente |

## Qué se toca

Una petición de la cola pasa a ser la primera al tocarla. Con una cola corta hay además botones para pedir otra línea de las filas que ya están y de una nueva.

## Qué viaja

La fila entera va de sus celdas al búfer, y vuelve al cerrarla. Al procesador llegan 64 bytes. Cuando un programa golpea, lo que sale de la fila que se abre hacia las de al lado son los golpes.

## Cuánto ocupa

Todo el alto que le dejan, hasta 24 rem, y siempre el mismo. Las barras se quedan con lo que sobra. En una pantalla baja se va la clave de las barras, y si aun así las filas no caben, se deslizan por detrás del búfer. En la cola y en las barras se ven fichas enteras, y de las barras, las últimas.
