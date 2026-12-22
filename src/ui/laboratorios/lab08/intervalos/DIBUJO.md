# Cómo se dibuja la mesa de los intervalos

Una caja de regletas. Cada casilla de la estructura es una **regleta de madera tan larga como los elementos que suma**, y encima lleva grabado cuánto suman. Preguntar por un tramo es cubrirlo con regletas, y cuanto más largas sean, menos hacen falta. Con esa idea se entienden las cinco estructuras sin leer nada: el array solo tiene regletas de uno, la tabla de sumas las tiene todas pegadas al borde izquierdo, y el árbol de segmentos es la pirámide completa. El de Fenwick es la misma pirámide con la mitad de las regletas quitadas.

## Qué es cada cosa

| Pieza del motor | De qué está hecha | Qué le pasa |
|---|---|---|
| `valores/6` | Un **cubo** en la fila de abajo, con su número. Son los elementos, y están siempre | Al cambiarlo se le añaden o se le quitan rodajas |
| `casillas/12` | Una **regleta** puesta encima de los cubos que suma. Su número de casilla va en el canto; el de Fenwick, también en binario | Se levanta al leerla y se vuelve a grabar al cambiarla |
| `casillas/0` | Un **hueco** en la caja con la forma de una regleta que no hay. En la tabla de sumas sí hay una, de longitud cero | Nada |
| `casillas/2/nota` | Un **papel doblado** metido debajo de su regleta, del que asoma una esquina con el número: «+5» | Se saca, se copia en dos y se mete debajo de las dos de abajo |
| `suma` | El **riel** del borde inferior, donde se van poniendo en fila las regletas que se cogen | Crece hacia la derecha. Lo que se resta se come desde el final, con trama |
| `indice` | Un **cursor** de latón sobre el canto de la caja. En el de segmentos hay dos, uno por extremo | En el de Fenwick, el uno más bajo del número se enciende y se apaga antes de saltar |
| `tabla` | La **caja** con sus baldas, una por piso | Cambia de tapa con cada estructura |
| `memoria/linea-1040`, `cache` y `cuentas` | Las placas, la bandeja y los palotes de las otras mesas | Lo mismo que allí |

Lo único con luz es la regleta que se está leyendo. Una regleta con notas encima sin repartir está **apagada y con polvo**: lo que pone no es lo que vale.

## La escena que hay que recordar

`la-nota-pendiente`. Se añade 5 a los dieciséis y solo se mueve la regleta de arriba, que se graba con 80 más. Debajo se queda un papel que dice «+5», y todas las demás se cubren de polvo. Entonces el lector toca el cubo 6. El papel sale, se abre en dos copias iguales y cada una se mete debajo de una regleta del piso siguiente. Una de las dos sigue bajando y la otra se queda. Cuatro veces. Al llegar abajo, dos cubos están limpios, hay tres papeles asomando por sitios distintos de la pirámide, y el contador de escrituras, que con el cambio había subido dos, sube dieciocho por una sola lectura.

Quien haya visto eso no vuelve a creer que lo que se deja para luego sale gratis.

## Lo que se toca

- **Preguntar**: se arrastra de un cubo a otro y el tramo queda marcado con dos topes de latón. Los topes se pueden mover después.
- **Añadir**: con el tramo marcado, se tira hacia arriba de sus cubos. Hacia abajo, se quita.
- **Coger una regleta**: se levanta y debajo se ve qué cubos suma. La placa de memoria en la que está se enciende.
- **Quitar el uno**: en el de Fenwick, el número en binario del cursor son fichas que giran. Al tocar el uno más bajo se apaga y el cursor salta; al volver a tocarlo, se suma y salta hacia el otro lado.
- **Cambiar de estructura**: la caja tiene cinco tapas. Al pasar de segmentos a Fenwick, las regletas que sobran salen de la pirámide y las otras bajan hasta tocar los cubos.
- **Asomarse a un papel**: tocar la esquina de una nota dice para quién es y desde qué operación está ahí.

## Cómo sale del papel y en qué orden se descompone

En reposo es un grabado: la caja de Fenwick con dieciséis cubos y sus dieciséis regletas, y en el riel las tres que suman los trece primeros. Es el fotograma 3 de `el-ultimo-uno`.

1. **Se levantan los cubos**, los dieciséis en fila. «Estos son los números. Lo demás son sumas hechas de antemano».
2. **Se levantan las regletas de uno en uno, de la más corta a la más larga.** «Las impares miden uno. La 8 mide ocho. La 16, dieciséis».
3. **Salen los números en binario** y en cada uno se enciende el último uno. «Su valor es lo que mide la regleta».
4. **Aparecen, transparentes, las que faltan** para completar la pirámide. «El árbol de segmentos también guarda estas. Para sumar desde el principio no se usan nunca».
5. **Se separa la memoria**: las regletas se encogen todas al mismo tamaño y se ponen en fila en sus placas. «Mida lo que mida, cada suma ocupa ocho bytes».

## Cuando no cabe

Con 64 elementos los cubos se estrechan y pierden el número, que aparece al acercarse. Con 1024 no se dibujan: la fila de abajo es una regla graduada, y encima solo están las regletas que toca la operación, a escala. Las cortas se quedarían en un punto, así que a cada extremo del tramo hay una **lupa** que enseña dieciséis elementos a tamaño natural. En la escena `fenwick-frente-a-segmentos` se ven dos dibujos muy distintos de la misma respuesta: a un lado unas regletas largas que empiezan en el 1 y otras con trama que se comen lo que sobra; al otro, una fila que encaja justo.

## Dos historias

Una encima de otra y con los cubos alineados, para comparar regleta con regleta. En `los-dos-extremos`, arriba se levantan cincuenta y ocho cubos para preguntar y abajo dos regletas; después, arriba cambia un cubo y abajo se vuelven a grabar sesenta y dos. En `sumar-a-todos`, arriba la pirámide entera se graba dieciséis veces y abajo se mete un papel.

## Medidas

**1440 px** (columna de 1080):

- Dieciséis cubos de 60 px, con 4 de separación: 1020 px. El número, a 24 px.
- Regletas de 36 px de alto y tan anchas como sus cubos: 60, 124, 252, 508 y 1020 px. Cinco pisos con 12 px entre medias: 228 px.
- Papel de la nota: 44 × 28 px cuando asoma. Abierto, 120 × 64.
- Riel: 1020 × 44 px, con la misma escala que los cubos.
- Memoria: una fila de placas de 128 px, ocho casillas de 16 px en cada una. Con nota, cuatro de 32.
- Con 1024 elementos, la regla mide 1020 px y cada lupa, 480.

**320 px** (columna de 288):

- Los dieciséis cubos en una fila de 288 px, a 18 px cada uno. Para tocar uno se marca el tramo con los topes, que miden 44 px, y su número se lee en grande encima.
- Regletas de 28 px de alto. Las de un solo elemento llevan el número debajo, girado; a partir de dos cabe dentro.
- La lupa ocupa la columna entera y enseña ocho cubos de 36 px.
- El número en binario del cursor, en fichas de 28 × 36 px. Diez caben en una fila.
- Las dos historias, una debajo de otra, con los topes compartidos.

## Sin movimiento, sin JavaScript y en papel

Con movimiento reducido, coger una regleta es verla ya en el riel y su hueco en la caja con la silueta punteada. Repartir una nota son dos dibujos, antes y después. En papel se imprimen los `fotogramas` con su narración. Lo que se resta lleva trama rayada además del signo, y una regleta que no está al día lleva una esquina doblada: nada depende solo del color.

## El montaje

Una función del estado del motor. Cada regleta lleva el identificador de su casilla y la posición sale de `cubre`: el primer elemento, cuántos son y su piso. Por eso al cambiar de estructura viaja la que cubre lo mismo aunque su número de casilla sea otro. Los papeles llevan `casillas/<k>/nota`, y las dos copias salen del sitio de la que se reparte. Con dieciséis elementos hay unos 50 sólidos; con 1024, los de la operación y dos lupas.

## Lo que hay que probar primero

1. Que al pasar de segmentos a Fenwick se vea que es la misma pirámide con menos regletas.
2. Que se note que una regleta con polvo miente, y que se limpia sola al repartir.
3. Que a 320 px se pueda marcar un tramo de un solo elemento sin fallar.
