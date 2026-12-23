# Cómo se ve `ins-arbol-de-tablas`

Todo lo que ocupa memoria es una hoja de 4 KiB, sea una tabla o una página de datos, y todas se dibujan del mismo tamaño. Contar hojas es contar memoria. Eso es lo que hay que ver: con 64 páginas seguidas hay un mazo de datos y cuatro tablas, y con las mismas páginas separadas, dos mazos iguales.

## Qué es cada cosa

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| Una tabla | `tabla-P-N` | Una hoja del color de acento. Sus líneas ocupadas son rayas, a la altura que tienen entre las 512 |
| Una línea | `tabla-P-N/linea-L` | Un hilo sale de su raya y acaba en su número, que está pegado a la hoja a la que lleva |
| Una página | `pagina-N` | Una hoja gris, con su dirección al lado |
| Muchas hojas | `piso-P`, `paginas` | Un mazo. De cada hoja asoma el borde, y la última que ha entrado se ve entera, con sus números |
| Lo que no se usa | | Cuánto hay entre dos páginas que no van seguidas, escrito en el hueco |
| La que entra | `la-que-entra` | Su dirección partida en cuatro números, cada uno encima de donde se va a apuntar |
| Lo que cuesta | `cuentas` | Dos barras a la misma escala, datos y tablas |

Con 16 páginas o menos se ven todas de cerca y cada tabla va con la primera de sus páginas. Con más hay mazos, y la tabla que está sola en su columna va en el centro, para que sus hilos se abran en abanico.

## Qué se toca

Todas las hojas y los números que se ven enteros. De un mazo se toca el conjunto, y su ficha lleva a cada hoja. Con pocas páginas, lo mismo hace el nombre de la columna.

## Qué viaja

Cada número de la dirección baja a su sitio, y al final los datos van a su página.

## Cuánto ocupa

Siempre lo mismo dentro de una escena, y los renglones crecen hasta llenarlo. Con 64 páginas cabe entero en la página más pequeña. Si el lector pone más de las que caben, se desliza el árbol, y la cabecera y la cuenta se quedan.
