# Cómo se dibuja `lab04/errores`

## Qué se ve

Arriba, el programa en C. Debajo, la memoria de cada protección que lo ejecuta, con las variables a la izquierda y unos hilos que van de cada variable al bloque al que lleva. Liberar un bloque le raya las filas, y el hilo se queda donde estaba, ahora de puntos. Eso es un puntero viejo. Cuando en ese sitio se pone el bloque de otro, el hilo viejo lleva a él, y esa es la imagen que tiene que quedarse.

Los bytes de un bloque liberado se siguen leyendo, en gris: están, y no son de nadie.

Cada protección añade una sola cosa, y se tiene que ver cuál:

- **Nada** (`nada`): las cabeceras entre los datos y, a la derecha, los hilos de la lista de libres, que solo sigue el asignador.
- **AddressSanitizer** (`sombra`): las zonas rojas con trama y, al lado de cada fila, su byte de sombra. Los ocho bytes de la fila se doblan en ese uno. Ese pliegue es la división entre ocho.
- **MemorySanitizer** (`valores`): los bytes en los que nadie ha escrito están hundidos.
- **Handles** (`generaciones`): las casillas de la tabla con su número de generación, y en cada variable, el que tenía cuando se hizo.
- **CHERI** (`capacidades`): la variable lleva una reglita con lo que deja alcanzar y un lacre, que es la etiqueta. El barrido rompe el lacre.

## Las partes

1. **El programa** (`programa`). Se desliza, y la línea que toca queda siempre a la vista. Debajo de la que tiene un error, en cursiva, cuál es (`Uso tras liberar`). Quien se ha dado cuenta le pone un sello: a la derecha si solo hay una protección, y debajo, cada uno con su nombre, si hay varias. Una línea con un error y sin ningún sello es lo más importante de la página: ahí no se ha enterado nadie.
2. **Las variables** (`…/variables`). Una lengüeta por variable, con lo que guarda. La vieja va tachada y rayada.
3. **La memoria** (`…/memoria`). Los bloques, en filas de ocho bytes. Cada byte enseña su letra y sus dos cifras. Los que acaba de escribir el programa van en negativo.
4. **Lo que añade cada protección**: las listas (`nada/listas`), la sombra (`sombra/bytes`), la cuarentena, la tabla.

## Qué se toca

- **Una variable** (`…/variable/p`): se enciende su hilo y sale su nota. Si está caducada, la nota dice de quién era el bloque y de quién es ahora.
- **Un byte de la sombra**: se enciende el pliegue con sus ocho bytes, y al lado sale la cuenta con sus números: `(dirección >> 3) + 0x7fff8000`.
- **Escribir una línea**: cuando ya se ha ejecutado la última, se ofrecen debajo las que hacen falta para equivocarse de todas las maneras. Antes no, porque lo que se añade va detrás de la última. El programa entero se cambia en los ajustes.
- **Cambiar de protección**: en los ajustes se pone o se quita cada una. En `cada-una-ve-lo-suyo` y en `libre` están las cinco.

## Movimiento

Lo que viaja sale de la línea y llega a la fila en la que escribe, o al revés si lee. Al copiar un puntero, la dirección va de una variable a la otra, y al pedir memoria, el bloque va a la variable. Al liberar no viaja nada: el hilo de la variable se queda quieto, y eso es lo que hay que ver.

Con movimiento reducido, cada cosa aparece en su sitio.

## Medidas

Todo va en rem, para que crezca con la letra. Con la de siempre:

- Una fila mide 26 px de alto: una línea del programa, una variable, el título de un bloque, ocho bytes. Es lo que hace falta para acertar con el dedo y que quede aire hasta la siguiente. Lo que más se escribe va a 11 px, que es el mínimo.
- El dibujo mide como mucho 384 px de alto, y lo mismo en todos los pasos de una escena. El alto se sabe antes de empezar. La memoria ocupa lo suyo y el programa lo que queda, con cuatro líneas por lo menos. Lo que no cabe se desliza por dentro.
- De izquierda a derecha: las variables, 60 px; los hilos, 20; los bloques, lo que queda; los hilos de la lista de libres, 12. Con sombra, 32 px más para su columna.
- **Dos historias a la vez**: cada una a media página, 258 px. Un bloque con sombra se queda en 138, a 17 px cada byte, y ahí caben dos cifras de 11 px. El título, si no cabe, va en dos renglones.
- **Varias protecciones en una página ancha**: de dos en dos, y el dibujo sube hasta 416 px.
- **Con la letra al doble** no hay sitio para los hilos. Las variables van en un renglón delante de los bloques, cada fila de ocho bytes se parte en dos de cuatro y todo mide el doble de alto, que es lo que hace falta para que quepan los rótulos partidos.

## Sin color y sin pantalla

Vivo, liberado y en cuarentena se distinguen por las rayas: sin ellas, en diagonal y de arriba abajo. La zona roja lleva una trama más cerrada. Un byte en el que nadie ha escrito está hundido. En papel se imprimen los pasos de cada escena, con el programa y la memoria enteros.

No se enseña a aprovechar ninguno de estos errores. La lámina acaba siempre en qué los ve y qué no.
