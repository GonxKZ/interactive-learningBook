# Cómo se dibuja `lab04/mapa`

## Qué se ve

Una lámina en una sola página, con tres columnas. A la izquierda, un archivo de C impreso. A la derecha, plegado, el proceso: al abrirlo se levanta una columna de papel que llega hasta arriba del dibujo, con el código abajo, los datos encima, el montón, un vacío enorme y la pila colgando del techo. De cada declaración sale un hilo que acaba en su sitio. Se tira de `static` en una línea y su recorte se suelta de la pila, cae y se encaja en `.data`. Esa caída es la imagen que tiene que quedarse.

Entre las dos columnas está el ejecutable, que es el paso intermedio: una caja de cartón con compartimentos (las secciones). Al empezar el proceso, los compartimentos se sacan juntos en cuatro bandejas (los segmentos) y se meten en la columna. `.bss` es un compartimento de fondo falso: en la caja solo tiene una etiqueta con su medida, y al llegar a la columna se despliega y ocupa todo lo que decía. `.tbss` tiene otra etiqueta igual y no va en ninguna bandeja: se queda en la caja, y sus ceros aparecen en la columna de cada hilo.

El código y los datos son de `papel`; las secciones y los segmentos, de `carton`; los hilos, de `hilo`. Tienen luz los objetos que guardan un valor en ese momento. Lo que empieza a cero no la tiene.

## Las partes

1. **El código** (`codigo`). El archivo de C, con cada función en su recuadro. De una declaración se pueden tocar por separado `static`, `const`, el valor y el nombre.
2. **El ejecutable** (`ejecutable`). Siete compartimentos, de `.text` a `.bss`, y una regla con lo que ocupan en el disco los datos del programa.
3. **El proceso** (`proceso`). La columna. De abajo arriba: `segmento/cabeceras`, `segmento/codigo`, `segmento/constantes`, `segmento/datos`, `monton`, los hilos y `pila`. En el canto de cada zona, sus permisos en tres letras. Entre el montón y los hilos, y entre los hilos y la pila, el papel está rasgado: ahí faltan muchos metros, y se dice cuántos harían falta a esta escala.
4. **Los marcos** (`marco/1`…). Cada llamada es una tarjeta que se cuelga debajo de la anterior. Arriba lleva la dirección de retorno y el `%rbp` guardado, con un hilo hasta la tarjeta de quien llamó; debajo, los parámetros y las locales a su distancia exacta.
5. **Los hilos** (`hilo/a`). Una columna estrecha al lado, con su propia pila y su copia de cada `_Thread_local`. Las copias son calcos del molde de `.tdata`.

## Qué se toca

- **Las palabras de una declaración**. `static` y `_Thread_local` son lengüetas que se sacan o se meten (`cambiar` con `almacen`); `const`, otra (`constante`); el valor inicial es una ruedecita con tres posiciones (nada, cero, algo). Con cada cambio, el recorte se suelta y cae en su sitio nuevo.
- **Arrastrar una declaración** dentro o fuera de una función envía `cambiar` con `donde`. Si así no compila, vuelve a su sitio y el margen dice por qué.
- **Tirar del borde de un array** cambia cuántos elementos tiene. En `los-ceros-no-ocupan`, la columna crece igual en las dos historias, y la caja, solo en una.
- **Un marco**: se descuelga y se abre, con cada local en su distancia a `%rbp`, escrita como en el ensamblador.
- Con teclado: las flechas recorren las declaraciones; Intro sigue el hilo hasta su sitio, y otra vez Intro vuelve.

## Movimiento

- **Colocar**: el recorte sale de la línea, cruza a la columna de al lado y cae en su compartimento. Uno automático llega hasta la caja, no encuentra compartimento y se queda esperando en su función.
- **Proyectar un segmento**: la bandeja sale de la caja con todo lo que lleva y se encaja en la columna. En la de los datos, `.bss` se despliega al llegar.
- **Llamar**: una tarjeta se descuelga debajo de la última. **Volver**: la tarjeta se queda sin luz y sin nombre, pero sigue colgada hasta que otra ocupa su sitio. Así se ve que los bytes siguen ahí.
- **Crear un hilo**: se despliega su columna y se calcan en ella las variables del molde.
- Con movimiento reducido, cada cosa aparece en su sitio y su hilo se marca con un trazo.

## Medidas

Los tres papeles llevan el mismo pautado, con un renglón de 25 px, que es lo menos que mide algo que se toca. Una línea de código, una sección o una variable ocupan renglones enteros, y la ventana de cada papel también. Así, al correrlo, nada se queda cortado por la mitad.

**A lo ancho de la página.** El código, el ejecutable y el proceso, uno al lado de otro y los tres abiertos. Una declaración larga se dobla. Las zonas no van a escala, y dentro de un marco las distancias a `%rbp` van escritas.

**Teléfono.** Uno debajo de otro. Dos están abiertos, los que hacen falta en ese momento, y el otro se queda en dos renglones al lado de su nombre, que también se corre. Mientras se colocan las declaraciones se pliega el proceso; al proyectar, el código; y al ejecutar, el ejecutable. Los hilos bajan por el margen derecho.

**Con la letra al doble en un teléfono.** El renglón es de 32 px y la letra, algo menor que la del texto. El nombre del papel plegado va encima, porque al lado no cabe. Las lengüetas para cambiar una declaración pasan a dos filas.

**Dos historias a la vez.** El banco las pone una al lado de otra, a media página cada una, y cada una se dibuja como en el teléfono.

## Sin color y sin pantalla

Cada zona lleva su nombre y sus permisos escritos. Lo que no tiene bytes en el archivo se dibuja con el contorno discontinuo. En papel se imprimen los fotogramas de cada escena: el código, la caja y la columna, con los hilos numerados.

Los objetos son sólidos con el `id` de su pieza (`objeto/limite`, `marco/2/tasa`), así que al cambiar de sección viajan. Todo lo que se toca está también en una lista de botones, en el orden del código.
