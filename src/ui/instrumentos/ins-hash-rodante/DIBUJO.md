# Cómo se ve `ins-hash-rodante`

Arriba, la fila de cifras con una ventana de papel que corre por encima. Debajo de cada sitio queda escrito el resto que dejó. En medio hay una rueda con tantas marcas como dice el divisor, y una aguja que señala el resto. Un resto es dar vueltas a la rueda y ver dónde se para.

## Qué es cada cosa

| Qué | Pieza | Cómo se dibuja |
|---|---|---|
| Una cifra del texto | `cifra-0`… | En la fila. Las que están en la ventana van en negrita |
| El resto de un sitio | `sitio-0`… | Debajo de la primera cifra de la ventana. Si coincide y no está, rayado y tachado. Si está, con el fondo del acento |
| El número de la ventana | `numero` | Con todas sus cifras. El programa no lo guarda |
| El resto | `resto` | En el centro de la rueda, y es donde apunta la aguja |
| Lo que vale la primera cifra | `peso` | Dentro de la cuenta que la quita |
| El resto del patrón | `buscado` | Una cuña en el borde de la rueda, y su número a la derecha |
| Los restos que ya han salido | | Un punto por fuera de la rueda. Los que caen en el mismo sitio se amontonan |

## Qué se mueve

La aguja. Al salir una cifra gira hacia atrás, al entrar otra, hacia delante, y al multiplicar por diez da las vueltas que tocan de verdad. La ventana pasa al sitio siguiente cuando entra la cifra nueva.

## Qué se cambia

En la escena libre, las cifras del texto (hasta 12), las del patrón (de 2 a 4) y el divisor.

## Cuánto ocupa

La rueda se queda con el alto que dejen las dos filas. Con un divisor de más de cien no se dibujan las marcas, porque no se distinguirían.
