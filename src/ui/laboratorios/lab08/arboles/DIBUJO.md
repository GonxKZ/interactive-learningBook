# Cómo se dibuja la mesa de los árboles

Un árbol de papel que cuelga sobre la memoria en la que vive. Arriba, las fichas y los hilos: la forma que sale en los libros. Abajo, la misma ficha en el sitio donde la dejó el asignador, sobre su placa de silicio. Un hilo fino une cada ficha con su sombra de abajo. Al bajar por el árbol, arriba se recorre un camino limpio de cuatro pasos; abajo, la luz salta de una punta a otra de la página.

## Qué es cada cosa

| Pieza del motor | De qué está hecha | Qué le pasa |
|---|---|---|
| `nodos/10010` del rojinegro | Una **ficha de cartulina** con cinco huecos troquelados: color, padre, izquierda, derecha y clave. Mide lo que sus cuarenta bytes, y el relleno se ve: cuatro huecos sin nada | Se mueve arriba al girar. Abajo no se mueve nunca |
| Su color | Una **banda en el canto superior**. Negra, tinta plena. Roja, trama de puntos y el canto redondeado | Se da la vuelta como la solapa de un sobre |
| Los hilos | Tres **hilos** por ficha. El de la madre va por detrás y a media tinta, porque buscar no lo usa | Al girar se sueltan tres y se enganchan tres |
| `nodos/100000` del B-tree | Un **estuche** con sus compartimentos: claves arriba e hijos debajo, cada hijo entre dos claves | Al partirse se abre por la mitad y la clave de en medio sale hacia arriba |
| `clave-60` | Una **tarjeta** que entra en un hueco de la ficha o en un compartimento | En el rojinegro no sale de su ficha mientras viva. En el B-tree pasa de estuche a estuche |
| `array` y `casillas/368` | Una **tira de papel** doblada en acordeón, ocho claves por doblez. Cada doblez es una línea de caché | Al buscar se abre por la mitad que queda |
| `arbol` | La **barra** de la que cuelga todo, con una muesca por piso | Cuando el B-tree crece, sube la barra entera |
| `memoria/linea-10040`, `cache` y `cuentas` | Las placas, la bandeja y los palotes de las otras mesas | Lo mismo que allí |

Lo único con luz es el dato que se está leyendo. La luz baja por un hilo cuando se ha leído el puntero, y no antes: el nodo de abajo está apagado hasta que llega.

## La escena que hay que recordar

`repintar-es-partir`. A la izquierda, las fichas del rojinegro. Las rojas no cuelgan de su madre: están **pegadas a su costado**, a la misma altura, de modo que una negra con sus dos rojas mide y ocupa lo que un estuche. A la derecha, los estuches. Las dos figuras tienen el mismo contorno antes de empezar, y el lector puede poner una encima de otra, como dos hojas transparentes.

Al poner la 79, a la derecha un estuche se abre y la 60 sale por arriba. A la izquierda la 60 cambia de color y, al hacerse roja, se despega de las suyas y sube a pegarse al costado de la de encima. Es el mismo movimiento. Al acabar, los contornos vuelven a coincidir.

Hay una pestaña para ver el rojinegro de la otra manera, con cada ficha en su piso, que es como lo dibujan casi todos los libros.

## Lo que se toca

- **Buscar**: se toca una clave escrita al margen o se escribe otra. La tarjeta baja desde la barra y se para delante de cada ficha a comparar.
- **Poner**: se suelta una tarjeta en la barra. **Quitar**: se tira de la suya.
- **Seguir un hilo**: tocar un puntero lleva a la ficha a la que apunta, arriba y abajo a la vez.
- **Tocar una ficha** abre sus huecos y dice qué hay en cada uno, a cuántos bytes del principio y qué línea pisa.
- **Cambiar el tamaño del nodo** del B-tree: el estuche tiene cuatro lengüetas en el lomo, de 4, 8, 16 y 32 hijos. Al tirar de otra se rehace el árbol.
- **Envejecer**: una manivela de papel junto al montón. Cada vuelta quita una clave y vuelve a poner otra, y la ficha de abajo cambia de sitio. A las cien vueltas, arriba las claves siguen en orden de izquierda a derecha y abajo no hay quien lo encuentre.

## Cómo sale del papel y en qué orden se descompone

En reposo es un grabado: el árbol de la escena `girar` con sus siete claves, y debajo la franja del montón con siete fichas seguidas. Es el fotograma 34, y el pie dice qué se ve.

1. **Se levanta la raíz** con sus hilos tensos. «Una ficha por clave. Cuarenta bytes, y solo ocho son la clave».
2. **Se abre la ficha** y salen los cinco huecos y el relleno. «El color cabría en un bit. Detrás van cuatro bytes vacíos para que los punteros empiecen donde deben».
3. **Los hilos se iluminan** de uno en uno, de la raíz a una hoja. «Hasta leer este puntero no se sabe dónde está la siguiente».
4. **Se separa el montón** y aparecen las placas de 64 bytes. «Una ficha de cuarenta bytes puede quedar a caballo entre dos».

En las escenas del B-tree el orden es otro: sale un estuche, se abre por los compartimentos, y debajo se ve que las siete claves y la cuenta caben justas en una placa.

## Cuando no cabe

Con mil claves el árbol no se dibuja entero. Se ve la barra, el camino que baja y, a cada lado, el **montón de fichas que se deja sin mirar**, apiladas y con su número en el canto. Eso es lo que enseña `veinte-preguntas`: con cada clave que se mira se aparta una pila, y las pilas menguan muy deprisa. En el array cada una mide la mitad que la de antes: 501, 250, 125. En el árbol eso solo pasa más o menos, porque no está repartido por igual: 551, 148, 167, 68. Los números los da el motor.

El montón de memoria de mil nodos es una franja doblada en renglones, uno por página de 4096 bytes. Solo se dibujan las fichas que se tocan y el resto es trama.

## Dos historias

Una encima de otra, con la misma escala, y los palotes de las dos alineados para poder compararlos de un vistazo. En `recien-hecho-y-envejecido` los dos árboles tienen las mismas 32 claves y caben enteros, y los dos montones ocupan las mismas 25 placas. En uno la luz avanza como quien lee, de izquierda a derecha y renglón a renglón, y en el otro va a saltos. La bandeja de la caché solo tiene ocho sitios: la placa que sale para dejar sitio a otra vuelve a apagarse, y se ve encenderse otra vez más tarde.

En `pedir-prestado` los dos árboles son iguales menos por una tarjeta, la 52, que en el segundo no está. La 24 baja en los dos a la vez. En el de arriba, la 30 sube a ocupar su sitio; en el de abajo no sube nadie, los dos estuches se cierran en uno y la barra baja un piso.

## Medidas

**1440 px** (columna de 1080):

- Ficha del rojinegro: 96 × 44 px, con la clave a 20 px. Ampliada, 400 × 72: 10 px por byte, para que se lean los campos y el relleno a escala.
- Cinco pisos a 84 px: 420 px. Con más, solo el camino.
- Estuche de cuatro hijos: 168 × 56. De ocho, 328 × 56. Los de 16 y 32 se abren en dos y en cuatro renglones.
- Montón: 1024 px de ancho y 1 px por byte, así que una línea de caché mide 64 y una ficha, 40. Renglones de 28 px.
- Hilos de 2 px, y 4 el que se sigue.

**320 px** (columna de 288):

- El árbol se ve **de tres en tres pisos**, con la ficha actual en el centro. Al bajar, la página se desliza un piso.
- Ficha de 64 × 44, con la clave a 16 px. La ampliada ocupa la columna entera: 280 × 96, a 7 px por byte.
- Estuches de ocho hijos: dos renglones de cuatro claves, a 36 px por compartimento.
- Montón: 256 px, a 1 px por byte y cuatro líneas por renglón.
- Las dos historias, una debajo de otra. En `repintar-es-partir`, una transparencia encima de la otra con una pestaña para pasarla.

## Sin movimiento, sin JavaScript y en papel

Con movimiento reducido, un giro se ve como dos dibujos seguidos, antes y después, con las tres uniones que cambian en trazo grueso. En papel se imprimen los `fotogramas` con su narración. El rojo nunca se distingue solo por el color: lleva trama, el canto redondeado y la palabra en su ficha.

## El montaje

Una función del estado del motor. Cada ficha lleva el identificador de su nodo, que es su dirección, y por eso al girar viaja la misma. En el B-tree viajan las tarjetas, `clave-60`, y los estuches llevan `nodos/<dirección>`. Los hilos son `hilo/<dirección>-izquierda` y pertenecen a la pieza del campo. La posición de arriba sale del recorrido en orden y del piso; la de abajo, de la dirección. Con quince claves hay unos 70 sólidos; con mil, los del camino y dos pilas por piso.

## Lo que hay que probar primero

1. Que en `repintar-es-partir` se vea que los contornos coinciden sin que nadie lo diga.
2. Que en un giro se pueda seguir a la hija que cambia de madre, que es la que todo el mundo pierde de vista.
3. Que a 320 px se entienda en qué parte del árbol está uno cuando solo ve tres pisos.
