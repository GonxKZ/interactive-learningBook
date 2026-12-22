# Dirección visual: un libro que funciona

«Estratos» es un libro con sus páginas, su índice y sus capítulos. Se lee de corrido, y lo que en otro libro sería una figura aquí se puede coger, abrir y poner en marcha. Esta guía dice cómo tiene que ser lo que se dibuja y lo que se toca. Por qué es un libro y no una web se explica en el [ADR 0016](../adr/0016-un-libro-con-paginas.md); los colores, la letra y las medidas están en la [guía del sistema visual](sistema-visual.md).

## Antes de poner un botón

Casi todo lo que en una web es interfaz tiene en un libro una pieza que hace lo mismo. Usa esa.

| En una web | En el libro |
|---|---|
| Barra de navegación y migas | Cabecera de página, con el volumen a la izquierda y el capítulo a la derecha, y número de página |
| Menú de capítulos | El índice, que son páginas, y las uñas de color de los ocho volúmenes |
| Barra de progreso | El grosor de las hojas que quedan a cada lado |
| Ventana con una definición | Nota al margen, a la altura de la palabra |
| Acordeón de «ver solución» | Solapa de papel que se levanta |
| Preguntas con botones | Casillas impresas que se marcan a lápiz |
| Pestañas | Lengüetas de papel que asoman por el borde |
| Deslizador o panel de mandos | La propia pieza, de la que se tira, o una tira de papel |
| Buscador | El índice alfabético del final |

No hay tarjetas, paneles, iconos de interfaz, cajas con su barra de desplazamiento ni textos del tipo «pulsa aquí». Si algo se puede tocar, lo dice el dibujo: una esquina levantada, una pestaña, una pieza que se mueve un poco al señalarla.

## Una ilustración, de cerca

En reposo está impresa. Es un grabado con sus rótulos y sus líneas, se ve al instante y ya enseña algo. Al tocar una pieza, el dibujo se despega de la hoja, coge cuerpo y sombra, y esa pieza viene hacia el lector.

Si se tira de ella, salen las que lleva unidas. Cada una trae su nombre, qué es, para qué está y qué pasaría sin ella. Dentro hay más, hasta donde llegue lo que se sabe. La máquina trabaja en la propia página y se puede intervenir en ella. Al soltarla, vuelve al papel.

El texto y el dibujo se señalan: tocar una palabra enciende su pieza, y tocar una pieza encuentra su frase. Se puede seguir el hilo que propone la lámina o ir por libre.

## Cuándo está terminado algo que se toca

Lo que sigue vale para las láminas y también para las tablas, el código, las ecuaciones, las salidas de los programas y las cronologías. Hazte estas cinco preguntas. Si una contestación es que no, falta trabajo.

1. ¿Se llega a la pieza más pequeña que el libro explica? Puede ser un bit, un campo, una instrucción, una celda o un símbolo.
2. ¿Dice qué lo ha provocado, qué provoca después y qué habría pasado si algo fuera distinto? Si se puede, deja cambiar la causa y ver el efecto.
3. ¿Enseña qué usa, quién la usa y en qué otra página vuelve a salir?
4. ¿Están todos los casos? El normal, los límites, el vacío, el lleno, el error y el que casi nunca ocurre van en una lista escrita, con una prueba cada uno. El que no se cubre se dice en la página.
5. ¿Es verdad? Los valores salen de un cálculo o de una medida, y lo que no se sabe se dice.

Por ejemplo, tocar una celda de una tabla explica de dónde sale ese valor y enciende las que dependen de él. Tocar un número en la salida de un programa lleva a la línea que lo escribió.

## De qué está hecho

Lo que tiene cuerpo, como un chip, un cable o un disco, se hace de su material y con sus proporciones. Si algo se exagera, se dice cuánto.

Un proceso, un tipo o un árbol sintáctico no tienen cuerpo, y se hacen de papel: recortes, solapas, tiras y desplegables. Una pila de marcos es una pila de hojas, y un puntero, un hilo que va de una a otra. Una idea no se disfraza de máquina de metal. Cuando la idea y su soporte salen juntos, por ejemplo una tabla de páginas y la DRAM en la que vive, el papel se apoya en el silicio.

Los datos son lo único que tiene luz propia, siempre del color de acento. Para seguir el dato se sigue la luz.

No hay neón, brillos, partículas de adorno ni cámaras que giren sin motivo. Cada detalle está porque existe o porque explica algo.

## Para todo el mundo y en cualquier pantalla

Antes de pedir la revisión, comprueba cada pieza que se toca:

- con el ratón, con el teclado y con el dedo, en un contexto de Playwright con `hasTouch: true`. Al levantar el dedo el navegador manda `pointerleave`, y el `click` puede llegar corregido hacia el botón más cercano: usa el punto donde se posó;
- con un lector de pantalla y sin JavaScript, donde tiene que quedar el texto completo y en orden;
- con movimiento reducido: las mismas etapas, sin el trayecto;
- a 320 px de ancho, con la letra al 200 %, en claro, en oscuro e impresa;
- que ningún rótulo pise una pieza, otro rótulo ni el pliegue del libro.

Hay un solo motor 3D por página y se carga cuando va a hacer falta. El objetivo son 60 imágenes por segundo en un portátil corriente. Si no llega, baja el detalle y no el ritmo, y parado no pinta nada.
