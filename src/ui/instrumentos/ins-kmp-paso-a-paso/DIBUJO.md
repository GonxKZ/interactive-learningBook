# Cómo se ve `ins-kmp-paso-a-paso`

Un carril por cada manera de buscar. En cada uno está el texto entero, y debajo una tira de papel con el patrón, que se desliza hasta el sitio en que se compara. Sobre cada letra del texto hay un montón, con una chapa por cada vez que se ha mirado.

## Qué es cada cosa

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| Una manera de buscar | `ingenua`, `kmp`, `horspool` | El carril, con su nombre y las miradas que lleva |
| Una letra del texto | `kmp/letra-0`… | La letra y su montón |
| El patrón | `kmp/patron` | La tira de papel |
| La letra que se acaba de mirar y casa | | Con el fondo del acento, arriba y abajo |
| La que no casa | | Tachada en la tira, y con un marco partido en el texto |
| Una que casa sin haberla mirado, por la tabla | | Rayada |
| La función de fallo | | Un número pequeño debajo de cada letra de la tira de KMP. Es cuántas siguen valiendo si falla esa |
| El patrón, encontrado | | La tira, con el borde del acento |

## Qué se mueve

La tira, desde el sitio de antes hasta el de ahora. Después cae la chapa sobre la letra que se mira.

## Qué se cambia

En la escena libre, el texto (hasta 20 letras), el patrón (hasta 8) y si está Horspool.

## Cuánto ocupa

Las columnas son siempre las del texto, y no bajan de 15 px en un teléfono. El alto de una casilla es lo que deje la página entre los carriles.

Con 12 letras, en un teléfono de 320 px cada una mide 21 de ancho, menos de los 24 que pide un dedo. Está declarado en `data-auditoria`: miden 44 de alto o más, no hay hueco entre dos y con las flechas se llega a todas. Lo comprueba `pruebas/navegador/ins-kmp-paso-a-paso.navegador.ts`.

Con la letra al doble el nombre, el resultado y las miradas no caben en un renglón, y del resultado se queda la marca. La palabra la sigue leyendo el lector de pantalla.
