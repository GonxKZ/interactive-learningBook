# Cómo se dibuja `ins-errores-paso-a-paso`

Un error de memoria cuesta de encontrar porque se nota lejos de donde se comete. El dibujo tiene que enseñar esa distancia.

## Las cuatro partes

1. **El tiempo**, arriba. Una regla con una casilla por línea del programa. Debajo, una barra por objeto, desde la línea que lo pide hasta la que lo libera. Si un bloque se reutiliza, la barra nueva va detrás de la vieja, en el mismo carril. La línea que se equivoca lleva un aspa y la línea en la que se nota, un ojo. Las une un hilo que crece con cada paso mientras nadie se da cuenta. Si el programa termina sin que se note, el hilo se queda suelto.
2. **El renglón**. La línea que se acaba de ejecutar, lo que ha salido por la pantalla y, si toca, qué error es o dónde se cometió. En una hoja ancha va al lado el programa entero, y al tocar una línea se va a ese paso.
3. **Los punteros**, en una tira encima del montón, por orden de dirección. Cada uno dice su nombre y a dónde apunta. El que se ha quedado colgando va rayado. Antes de que haya ninguno, la tira ya ocupa su sitio y lo dice.
4. **El montón**, como en un volcado: 16 bytes por fila, y en una hoja estrecha, 8. Con la letra al doble en un teléfono, cada fila de 8 va en dos renglones. Los bloques miden siempre un múltiplo de 16, así que cada uno es un rectángulo que empieza fila con su cabecera, y la del siguiente queda justo debajo del último byte del anterior, que es por donde se la pisa.

## Qué dice cada byte

| Quién lo ha escrito | Cómo se ve |
|---|---|
| Nadie | Un punto |
| glibc | Sus dos cifras, sobre cartulina |
| El programa, en su sitio | La letra, con sus dos cifras debajo |
| Un dueño anterior del bloque | La letra tachada |
| El programa, donde no debía | La letra en blanco sobre tinta |

Lo que no es de ningún objeto vivo va rayado. Así se ve hasta dónde llega lo que se pidió.

## Qué viaja

- `strcpy`: las letras, de ocho en ocho, de la línea a su sitio. Las que no caben salen las últimas y caen en la cabecera de al lado.
- `malloc`: la dirección, desde la lista o desde la cima hasta el bloque.
- `free`: el tamaño, de la cabecera a la lista. Si la han pisado, se ve por qué acaba en una lista que no es la suya.
- `puts`: los bytes, del bloque a la línea.

## Lo que no cambia de un paso a otro

El alto. El sitio de los bloques que aún no existen se guarda desde el principio, y mientras tanto es la cima, que es de donde se cortan. El de la tira de punteros también, porque cuenta desde el principio con los que habrá. Si el montón no cabe en la página, se desplaza dentro de su marco, y siempre se ven filas enteras.

## Lo que cambia con el ancho

Ninguna letra baja de 11 píxeles, y lo que se toca mide al menos 24 de alto. Para que quepa a 320 píxeles se quitan los bytes por fila y las palabras que ya dice otra parte del dibujo, y no el tamaño.

En un teléfono, cada historia mide al menos media página. Si dos cupieran justas en una, la tira se quedaría sola en la siguiente.
