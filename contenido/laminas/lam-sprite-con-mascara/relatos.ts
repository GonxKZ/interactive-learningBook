/**
 * Lo que se lee de cada pieza. La nave y el paisaje son de este libro. Los ciclos son los que da Intel para el 386, y las
 * cuentas salen de ellos y de los 256 números del sprite.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

export const OBRAS: Readonly<Record<string, string>> = {
  abrash: '15_lib_1997_abrash_graphics_programming_black_book_complete',
  doom: 'id-software-1997-linuxdoom-1-10',
  intel: 'intel-1986-80386-programmers-reference-manual',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  sprite: {
    apartados: [
      {
        parrafos: [
          'Una nave dibujada con 256 números, uno por píxel, en 16 filas de 16. En la memoria van todos seguidos, una fila detrás de otra, y como cada número es un byte, el dibujo entero ocupa 256.',
        ],
      },
      {
        titulo: 'Por qué un rectángulo',
        parrafos: [
          'Casi nada de lo que sale en un juego es rectangular. Pero una lista de filas iguales se recorre con dos bucles, y para encontrar un píxel bastan una multiplicación y una suma, mientras que si cada fila midiera lo suyo habría que apuntar dónde empieza cada una.',
          'Así que se guarda el rectángulo que encierra la figura, con las esquinas incluidas. De los 256 números, 106 son [de la nave](opaco) y los otros 150 son [de fuera](hueco).',
        ],
      },
      {
        titulo: 'La caja negra',
        parrafos: [
          'Es lo que sale al [copiarlo entero](caso:sin-mascara), porque el programa no tiene manera de saber cuáles de los 256 números te importan. Se lo tiene que decir alguien, y para eso está [la máscara](mascara).',
        ],
      },
      {
        titulo: 'Un dibujo para veinte naves',
        parrafos: [
          'El sprite no lleva apuntado dónde está. Como eso lo dice [la posición](posicion), que va aparte, los mismos 256 bytes sirven para todas las naves que quieras, y para [poner otra](caso:dos-naves) solo hacen falta dos números más.',
          'Lo que sí se guarda varias veces es la figura que cambia de forma. Un muñeco que anda son varios sprites que se van turnando.{abrash cap. 46, «Internal Animation»}',
        ],
      },
    ],
  },

  opaco: {
    apartados: [
      {
        parrafos: [
          'El que asoma un poco es el de la columna 8 y la fila 5, contando desde el 0. Lleva un 14, que en [la paleta](paleta) es amarillo, y es un trozo del cristal de la cabina. [Píntalo](caso:uno-que-se-pinta) y sigue el número: sale de aquí un 14 y a la imagen llega un 14.',
          'Pintar es copiar un número de un sitio a otro, y lo único que hay que averiguar es si se copia y a qué casilla.',
        ],
      },
      {
        titulo: 'Lo que cuesta uno',
        parrafos: [
          'Un 386 tarda 4 ciclos en leerlo, 2 en comparar, 3 en comprobar que no se lo tiene que saltar y otros 2 en escribirlo, que son 11.{intel cap. 17, MOV, CMP y Jcc} Los 106 de la nave se llevan entonces 1166 ciclos. A 20 MHz, con 50 ns por ciclo, son 58 µs.',
        ],
      },
      {
        titulo: 'Un negro que es de la nave',
        parrafos: [
          'La figura también puede llevar ceros. Si [pones negra la cabina](caso:cabina-negra), el píxel del cristal y el de la esquina tienen el mismo número, y aunque uno hay que pintarlo y el otro no, mirando solo los números no hay forma de distinguirlos.',
        ],
      },
      {
        titulo: 'Los que parecen cielo',
        parrafos: [
          'Debajo de las alas hay seis píxeles con un 8, que es el número del cielo. Se pintan como los demás y no se nota nada, hasta el día en que alguien [cambia el color del 8](caso:otro-ocho).',
        ],
      },
      {
        titulo: 'Uno solo ya se echa en falta',
        parrafos: ['Si se queda sin pintar, por ese punto se ve el cielo a través de la nave.'],
      },
    ],
  },

  hueco: {
    apartados: [
      {
        parrafos: [
          'Un sitio del rectángulo al que la nave no llega. Como en la memoria no hay casillas vacías, algo tenía que haber en él, y se ha puesto un 0. Es relleno, y nadie debería verlo.',
        ],
      },
      {
        titulo: 'Cómo se salta',
        parrafos: [
          '[Sigue el de la esquina](caso:uno-que-se-salta), que es el primero de todos. El programa mira en [la máscara](mascara), encuentra un 0 y pasa al siguiente, y en la imagen queda la estrella que ya estaba.',
        ],
      },
      {
        titulo: 'Sale más caro que pintarlo',
        parrafos: [
          'Leer y comparar hay que hacerlo igual, y luego, en lugar de escribir, se salta. Un salto que se da cuesta 7 ciclos y al menos uno más, según lo larga que sea la instrucción a la que se va, así que son 14 como poco, contra los 11 de uno que se pinta.{intel cap. 17, «Clocks», MOV, CMP y Jcc}',
          'En esta nave hay 150, que a 14 ciclos son 2100, y los 106 que sí se ven eran 1166. El programa pasa más tiempo con lo que no dibuja que con lo que dibuja, y por eso los que van con prisa [no guardan los huecos](tramos).',
        ],
      },
      {
        titulo: 'Los dibujos que no tienen ninguno',
        parrafos: [
          'Un ladrillo o un trozo de suelo llenan su rectángulo, así que se copian enteros, sin máscara y sin mirar nada.',
        ],
      },
    ],
  },

  mascara: {
    apartados: [
      {
        parrafos: [
          'Otra rejilla de 16 por 16, que dice de cada píxel del sprite si se pinta. Un 1 es que sí, y un 0, que no.{abrash cap. 46, «Masked Images»} En el dibujo es una plantilla de las de pintar, y por donde el cartón está cortado pasa la pintura.',
        ],
      },
      {
        titulo: 'Qué dice ella que no diga el número',
        parrafos: [
          'Un 0 en el sprite puede ser el relleno de [una esquina](hueco) o el negro de [un cristal](opaco). [Compara los dos](caso:cabina-negra) y verás que en la máscara el del cristal tiene un 1 y el de la esquina, un 0, porque ella no mira el color.',
        ],
      },
      {
        titulo: 'Lo que ocupa',
        parrafos: [
          'Basta un bit por píxel, y 256 bits son 32 bytes. También se puede gastar un byte en cada uno, que es ocho veces más, y entonces el programa se ahorra andar separando bits.',
        ],
      },
      {
        titulo: 'Hacerlo sin ella',
        parrafos: [
          'Se puede acordar que un número quiere decir «aquí no hay nada». La máscara sobra, se ocupa menos memoria y el programa sale más corto, pero ese número ya no sirve para dibujar.{abrash cap. 46, «Masked Images»} El fallo de siempre es reservar el 0 y olvidarse, porque el día que alguien dibuja algo negro [le salen agujeros](caso:cabina-negra).',
          'También se pierde poder usar dos máscaras con el mismo dibujo.{abrash cap. 46, «Masked Images»} Con una nave y dos máscaras se la puede pintar entera, o solo la mitad que ya ha salido de detrás de una nube.',
        ],
      },
      {
        titulo: 'Quitarla y no poner nada en su lugar',
        parrafos: [
          'Entonces [pasa todo](caso:sin-mascara), y la nave arrastra su caja negra por la pantalla y borra lo que encuentra.',
        ],
      },
    ],
  },

  posicion: {
    apartados: [
      {
        parrafos: [
          'Dos números, la columna y la fila de la imagen en las que cae la esquina del sprite, que ahora son la 6 y la 1. El cuadrado de alambre es el sitio que ocupa.',
          'Con la esquina basta, porque los demás píxeles se colocan sumando. El (8, 5) de la nave va a la columna 6 + 8 y a la fila 1 + 5, que es la (14, 6), y con eso se hace [la cuenta de la dirección](direccion).',
        ],
      },
      {
        titulo: 'Mover la nave',
        parrafos: [
          'Se cambian estos dos números, sin tocar el dibujo, y se vuelve a pintar. Si no haces nada más [quedará un rastro](caso:rastro), porque la nave nueva está en su sitio y la vieja sigue donde estaba. Hay que [reponer lo que tapaba](caso:guardar-y-reponer).',
        ],
      },
      {
        titulo: 'Cuando no cabe',
        parrafos: [
          'La imagen tiene 30 columnas, así que con la nave en la 20 quedan diez, y ella tiene dieciséis. Si el programa no lo tiene en cuenta, [el ala sale por el otro lado](caso:por-la-derecha).',
          'Se arregla antes de empezar, con una resta. De 20 a 30 van diez, y el bucle recorre solo las columnas de la 0 a la 9 de la nave. Por la izquierda es al revés: si la nave está en la columna −4, se empieza por la 4. A eso se le llama recortar. También se puede preguntar en cada píxel si está dentro, y sale lo mismo, pero son cuatro comparaciones por píxel para algo que casi nunca pasa.',
        ],
      },
      {
        titulo: 'Cuando no queda nada dentro',
        parrafos: [
          'Con la nave en la columna 30, la resta da cero y el bucle no da ninguna vuelta. No hace falta tratarlo aparte.',
        ],
      },
      {
        titulo: 'Por qué no la lleva el dibujo',
        parrafos: [
          'Haría falta un sprite para cada sitio de la pantalla, todos con los mismos 256 números dentro.',
        ],
      },
    ],
  },

  direccion: {
    apartados: [
      {
        parrafos: [
          '[La imagen](resultado) se dibuja con filas y columnas, pero en la memoria es una lista. La fila 0 son las casillas de la 0 a la 29, la fila 1 empieza en la 30, y la última es la 539, así que para llegar a un píxel se multiplica la fila por 30 y se suma la columna.',
          '[Haz la cuenta](caso:uno-que-se-pinta) con el que cae en la columna 14, fila 6. Son 6 por 30, 180, y 14 más, 194.',
        ],
      },
      {
        titulo: 'Una multiplicación para los 256',
        parrafos: [
          'Multiplicar cuesta en un 386 entre 9 y 38 ciclos,{intel cap. 17, IMUL} y hacerlo en cada píxel sería tirar el tiempo, porque el de la derecha está siempre en la casilla siguiente. Se calcula la de la esquina y se va sumando 1. Al acabar una fila se han avanzado 16 casillas, y para llegar al principio de la de abajo faltan 14.',
        ],
      },
      {
        titulo: 'Una cuenta que nunca se queja',
        parrafos: [
          'Con la fila 10 y la columna 32 también sale un número, el 332. En una imagen de 30 no existe la columna 32, y la casilla 332 es la columna 2 de la fila 11. Por eso [el ala que se sale por la derecha](caso:por-la-derecha) entra por la izquierda, una fila más abajo.',
          'Con la fila −1 sale una casilla de antes del principio, donde el programa tiene guardada otra cosa, y la nave se escribe encima. Lo que falle fallará luego, y en un sitio que no tiene nada que ver.',
        ],
      },
      {
        titulo: 'La foto torcida',
        parrafos: [
          'El 30 es el ancho de esta imagen, y otra tendrá otro. [Equivócate por uno](caso:otro-ancho) y la primera fila de la nave se va una casilla a la derecha, la segunda, dos, y la última, dieciséis, como un taco de papeles que alguien ha empujado de lado.',
          'Cuando veas algo así en una pantalla, casi siempre es esto. Los píxeles están bien, y quien los lee cree que las filas miden otra cosa.',
        ],
      },
      {
        titulo: 'Lo único que entiende la memoria',
        parrafos: [
          'El programa sabe en qué columna y en qué fila quiere pintar, pero a la memoria hay que darle un número de casilla.',
        ],
      },
    ],
  },

  resultado: {
    apartados: [
      {
        parrafos: [
          'Una lista de 540 casillas con un número en cada una. Todo lo que el programa dibuja acaba siendo eso, y es lo que luego se lleva al monitor.',
          'Aquí ya no hay naves. Cuando se termina de pintar quedan 106 números mezclados con los del cielo, y como ninguno dice de quién es, para saber dónde está la nave hay que preguntárselo a [la posición](posicion).',
        ],
      },
      {
        titulo: 'Gana el último que escribe',
        parrafos: [
          'En cada casilla cabe un solo número. Si [pones otra nave](caso:dos-naves) que se cruce con la primera, donde caigan las dos quedará la que se pintó después, y de ahí sale la norma de pintar primero lo que está lejos y al final lo que está cerca.{abrash cap. 46, «Masked Images»}',
        ],
      },
      {
        titulo: 'Lo que se queda aunque te vayas',
        parrafos: [
          'Aquí nada se borra solo. Si la nave se mueve y nadie arregla el sitio que ha dejado, [la vieja sigue ahí](caso:rastro), y tampoco vuelven los píxeles que estropea una [copia sin máscara](caso:sin-mascara).',
        ],
      },
      {
        titulo: 'Lo que ocupa y lo que cuesta',
        parrafos: [
          'Esta son 540 bytes. Una de 320 por 240 son 76 800, y rehacerla entera sesenta veces por segundo son 4,6 millones de bytes cada segundo, así que se intenta tocar solo lo que ha cambiado.',
          'Conviene que no sea la misma que se está enseñando. Si se pinta a la vista, la nave desaparece un momento y vuelve a salir en cada imagen, y se la ve parpadear. Se arregla con dos imágenes que se van turnando.',
        ],
      },
    ],
  },

  pintado: {
    apartados: [
      {
        parrafos: [
          'Aquí había un 8, que era cielo, y ahora hay un 14. [Mira cómo llega](caso:uno-que-se-pinta). El 8 se ha perdido, porque en la casilla solo cabe un número y el de antes no queda en ninguna parte. Si va a hacer falta, hay que haberlo [guardado](guardado) antes.',
        ],
      },
      {
        titulo: 'No se mezcla con lo de debajo',
        parrafos: [
          'Cada píxel de la nave tapa del todo o no tapa. Por eso tiene los bordes en escalera, y por eso no se puede pintar así un cristal que deje ver algo de lo que hay detrás.',
          'Tampoco serviría hacer la media de los dos números. El 8 es gris y el 14, amarillo, y entre los dos está el 11, que es verde. El número es una casilla de [la paleta](paleta), y las casillas vecinas no tienen por qué parecerse.',
        ],
      },
      {
        titulo: 'Trabajo que no ve nadie',
        parrafos: [
          'Donde se cruzan [las dos naves](caso:dos-naves) hay 17 casillas escritas dos veces, y lo de la primera no ha llegado a la pantalla.',
        ],
      },
      {
        titulo: 'Un agujero en la cabina',
        parrafos: [
          'Sale cuando una de estas casillas se queda sin escribir. Le pasa a [la cabina negra](caso:cabina-negra) si el 0 está reservado, porque el programa cree que ahí no hay nada que pintar.',
        ],
      },
    ],
  },

  respetado: {
    apartados: [
      {
        parrafos: [
          'Una casilla del cuadrado en la que no se ha escrito. La de la esquina tiene un 15, el blanco de una estrella, y lo tenía antes de que llegara la nave.',
          'Nadie la protege. El programa [ha pasado por ella](caso:uno-que-se-salta), ha visto un 0 en [la máscara](mascara) y ha seguido.',
        ],
      },
      {
        titulo: 'Por qué se ve el fondo por las esquinas',
        parrafos: [
          'El programa recorre el rectángulo entero, los 256 sitios, pero solo escribe en 106. En los otros 150 sigue lo que hubiera.',
        ],
      },
      {
        titulo: 'Lo que hubiera puede ser otra nave',
        parrafos: [
          'Qué es fondo y qué no, el programa no lo sabe. [Pinta una segunda](caso:dos-naves) y mira su esquina, que también tiene un 15, aunque ese lo dejó la primera. Cuando las cosas se pintan unas encima de otras, cada una deja ver por sus huecos lo que se pintó antes, y así parece que una está delante.{abrash cap. 46, «Masked Images»}',
        ],
      },
      {
        titulo: 'Cómo se estropea',
        parrafos: [
          '[Quita la máscara](caso:sin-mascara) y al 15 le cae encima un 0. La estrella desaparece, y no vuelve cuando se vaya la nave.',
        ],
      },
    ],
  },

  fondo: {
    apartados: [
      {
        parrafos: [
          'Lo que había en la imagen antes de que llegara la nave, un cielo de ochos con nueve estrellas, la luna y dos lomas. Para el programa son números como los demás, y si el cielo es gris es porque la casilla 8 de [la paleta](paleta) es gris. [Cámbiala](caso:otro-ocho) y atardece.',
        ],
      },
      {
        titulo: 'El trozo que deja la nave',
        parrafos: [
          'Cuando se va, en el sitio que ocupaba tiene que volver a verse el cielo, pero ese cielo se perdió al pintarla encima. [Si nadie se acuerda](caso:rastro), en su lugar queda la nave vieja.',
          'Una salida es [guardar el trozo](guardado) antes de taparlo y [devolverlo después](caso:guardar-y-reponer). Otra es tener el fondo entero en otra parte de la memoria, siempre limpio, y copiar de allí el trozo que haga falta, que gasta una pantalla más pero no obliga a guardar nada con cada nave. Las cometas de Abrash lo hacen así.{abrash cap. 49, «Mode X Animation in Action»}',
          'Y si la máquina es rápida, se pinta todo desde el principio en cada imagen, primero el fondo y luego lo demás.',
        ],
      },
      {
        titulo: 'La memoria no empieza en blanco',
        parrafos: [
          'Antes que la nave hay que pintar el cielo, porque si no, por los huecos del sprite se vería lo que hubiera dejado ahí el programa anterior.',
        ],
      },
    ],
  },

  guardado: {
    apartados: [
      {
        parrafos: [
          'Una copia de las 256 casillas del cuadrado, hecha justo antes de pintar la nave. Se ven las tres estrellas que hay debajo, un trozo de luna y las puntas de las dos lomas.',
          'Con ella, mover la nave son [cuatro cosas en orden](caso:guardar-y-reponer). Se devuelve el trozo a su sitio, se cambia [la posición](posicion), se guarda lo que haya en el sitio nuevo y se pinta.',
        ],
      },
      {
        titulo: 'Mil viajes para pintar 106 píxeles',
        parrafos: [
          'Guardar son 256 lecturas y 256 escrituras, y reponer, otras tantas. En la memoria del ordenador se lleva bien, pero en la de una tarjeta de vídeo como la del VGA leer es más de tres veces más lento que escribir,{abrash cap. 45, «VGA Access Times»} y sale mejor tener [el fondo entero](fondo) guardado en otra parte.',
        ],
      },
      {
        titulo: 'Con dos naves importa el orden',
        parrafos: [
          'Se guarda lo que haya, y si por ahí pasaba otra nave, se guarda con ella. En lo que se copia para la segunda va media nave de la primera. [Repón en el orden en que las pintaste](caso:en-mal-orden) y esa mitad vuelve a la imagen cuando ya la habías borrado, y se queda para siempre, porque el programa cree que ahí hay cielo.',
          'Hay que empezar por la última, como con una pila de platos.',
        ],
      },
      {
        titulo: 'Lo que ahorra',
        parrafos: [
          'Sin esta copia, o la nave [deja un rastro](caso:rastro), o hay que volver a pintar el fondo entero cada vez.',
        ],
      },
    ],
  },

  tramos: {
    apartados: [
      {
        parrafos: [
          'La misma nave sin los huecos. Cada fila lleva delante dos números, la columna en la que empieza y cuántos píxeles tiene, y detrás van los píxeles. En la primera pone 7 y 2, y los dos que vienen detrás son los blancos del morro.',
        ],
      },
      {
        titulo: 'Copiar en vez de preguntar',
        parrafos: [
          'Todo lo que hay en la lista se pinta, así que no hay nada que comprobar. [Cópiala](caso:sin-preguntar) y verás que cada fila entra de una vez.',
          'El 386 tiene una instrucción para eso, `REP MOVS`, que cuesta 5 ciclos al arrancar y 4 por cada byte.{intel cap. 17, REP} Los dieciséis arranques son 80 y los 106 píxeles, 424, así que la nave entera se copia en 504 ciclos, a los que falta sumar lo poco que se tarde en leer los dos números de cada fila. Mirando los 256 uno por uno eran 3266, más de seis veces eso.',
          'También ocupa menos. Son 106 píxeles y 32 números, 138 bytes, y [el rectángulo](sprite) con una máscara de bits son 288.',
        ],
      },
      {
        titulo: 'Quién decide y cuándo',
        parrafos: [
          'La lista la hace un programa aparte, cuando se prepara el dibujo. Mira [los huecos](hueco) una vez, y el juego no los vuelve a mirar en ninguna de las sesenta imágenes de cada segundo.',
        ],
      },
      {
        titulo: 'Con agujeros por dentro',
        parrafos: [
          'Esta nave tiene un solo tramo en cada fila. Una verja tendría muchos, y entonces hay que saber cuándo se han acabado. DOOM, que hace la lista por columnas, apunta en cada tramo en qué fila empieza y cuántos píxeles son, y cierra la columna con un 255.{doom v_video.c, V_DrawPatch}',
        ],
      },
      {
        titulo: 'Recortar se complica',
        parrafos: [
          'Con un rectángulo basta con cambiar dónde empieza y dónde acaba el bucle, mientras que con la lista hay que ir tramo por tramo, y alguno se queda en nada. DOOM lo hace con los monstruos, que [asoman por los bordes](caso:por-la-derecha) a cada rato.{doom r_things.c, R_DrawMaskedColumn}',
          'Con las letras de los menús y los números del marcador se lo ahorra, porque están siempre en el mismo sitio y caben enteros. La función que los pinta no recorta nada, y si algo se sale, escribe un aviso y no lo pinta.{doom v_video.c, V_DrawPatch}',
        ],
      },
    ],
  },

  paleta: {
    apartados: [
      {
        parrafos: [
          'La tabla que dice de qué color es cada número. Tiene 256 casillas,{abrash cap. 33, «The DAC»} y aquí están las dieciséis primeras.',
          'Ni el sprite ni la imagen guardan colores. [Sigue el 14](caso:uno-que-se-pinta) y verás que es un número en la nave y el mismo número en la imagen, y que no se vuelve amarillo hasta que pasa por aquí, camino del monitor.',
        ],
      },
      {
        titulo: 'Una para todos',
        parrafos: [
          '[Cambia la casilla 8](caso:otro-ocho) y el cielo entero se pone ocre sin que el programa escriba nada en [la imagen](resultado). También cambian seis píxeles de la nave que llevaban ese número, porque la nave, la luna y el cielo usan la misma tabla.',
          'Es un susto corriente, retocar un color para una cosa y que cambie en otra. Por eso conviene repartirse la tabla, unas casillas para la nave y otras para el fondo, aunque haya algún color repetido.',
        ],
      },
      {
        titulo: 'El 0 también tiene color',
        parrafos: [
          'Aquí es el negro. Que en el sprite haga de relleno es un acuerdo del programa del que la tabla no sabe nada, así que si un 0 de relleno llega a la imagen, [sale negro](caso:sin-mascara).',
        ],
      },
      {
        titulo: 'Con el color dentro de cada píxel',
        parrafos: [
          'Harían falta tres bytes en cada uno, para el rojo, el verde y el azul. La nave pasaría de 256 a 768, y la pantalla ocuparía el triple.',
        ],
      },
    ],
  },
};
