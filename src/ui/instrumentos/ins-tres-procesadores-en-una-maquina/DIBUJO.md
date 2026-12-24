# Cómo se ve `ins-tres-procesadores-en-una-maquina`

Sesenta y cuatro casillas, una por hilo, en filas de 8 o de 16. Una raya rodea cada subgrupo. Arriba están las distancias del bucle, y abajo, el total.

## Qué es cada cosa

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| Un hilo | `hilo-0` a `hilo-63` | Una casilla con los números que lleva sumados |
| El primero de un subgrupo | | Con un borde de color. Es quien añade lo suyo al total |
| Un número que ya lleva el primero | | La casilla del hilo que lo tenía, pintada |
| Un hilo que ha pedido el dato de otro que no existe | | Una raya discontinua por dentro |
| Un número que no ha llegado al total | | La casilla, rayada |
| El bucle | `bucle` | Las distancias, con la de ahora enmarcada. Se tacha la que no ha encontrado a nadie, y solo después de verla |
| El total | `total` | Una barra y «32 de 64» |

## Qué se cambia

En la escena libre, los hilos de cada subgrupo y si el bucle empieza en 16 o en la mitad de los que haya.

## Qué viaja

Lo que recibe el primero de cada subgrupo, y al final lo que añade al total. Los demás hilos también reciben lo suyo en cada vuelta, y se ve en su número, pero sesenta y cuatro viajes a la vez no se siguen.

## Cuánto ocupa

Las casillas se reparten el alto que deje la página y no bajan de 24 px. En una página ancha van de 16 en 16, y la mitad de altas en total.
