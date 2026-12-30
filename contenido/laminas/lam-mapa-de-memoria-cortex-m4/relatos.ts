/**
 * Lo que se lee de cada pieza del mapa. El hilo va por orden de direcciones, de la 0 a la última, y contesta poco a poco a
 * la pregunta de la lámina: qué hay detrás de cada número que puede pedir el procesador, y cuántos no llevan a nada.
 *
 * El programa es el de los ejemplos de «Del botón de encendido a main», compilado y desensamblado. De ahí salen sus
 * direcciones y sus tamaños. Las demás cuentas se pueden rehacer con lápiz.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  arm: 'arm-2010-cortex-m4-dgug',
  brown: 'brown-2016-discovering-stm32',
  dispositivos: '03-libro-2023-ostep-36-file-devices',
  guia: 'cpq-2026-bare-metal-guide',
  leeseshia: 'lee-seshia-2025-embedded-systems-2ed',
  memfault: 'memfault-2019-cortex-m-hardfault',
  st: 'st-2020-pm0214-stm32-cortex-m4',
  valvano: 'valvano-2014-ebook-c02-fundamental-concepts',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  procesador: {
    apartados: [
      {
        parrafos: [
          'Todo lo que el procesador necesita de fuera lo pide con un número de 32 bits. Lo pone en unos cables y espera a que alguien conteste, sea una memoria o el circuito que maneja un botón. Ese número es la dirección, y hay 4 294 967 296 distintas.',
          'En la cajonera están todas. Delante, sobre la mesa, está lo que lleva dentro un chip que se vende, el STM32F429, y de cada cosa sale un hilo de cobre hasta las casillas en las que contesta. Los hilos son cinco, y las casillas, 4096.',
        ],
      },
      {
        titulo: 'Se busca de izquierda a derecha',
        parrafos: [
          'Escrita en hexadecimal, una dirección tiene ocho cifras, y [cada una lleva a un sitio más pequeño](caso:cifra-a-cifra). La primera dice el armario. La segunda, el cajón, contando desde arriba, y la tercera, la casilla, en la que ya solo queda 1 MiB. Con las otras cinco se elige uno de sus 1 048 576 bytes.',
          'Con la primera cifra el procesador ya sabe a qué atenerse. Los armarios blancos son para memorias, y lo que haya en ellos se puede ejecutar. Los de metal son para circuitos, así que de ahí no ejecuta nada, y lo que les manda les llega en el orden en que lo pone el programa.{arm §2.2.2 y §2.2.3, pp. 2-13 y 2-14}',
        ],
      },
      {
        titulo: 'La instrucción por un lado y el dato por otro',
        parrafos: [
          'El programa de este chip mueve unas partículas por una caja, y en la variable `pasos` lleva la cuenta de las veces que las ha movido, que ahora son 4. Para [sumarle 1](caso:una-suma-de-una-variable), el procesador sale a la memoria cuatro veces. En dos de ellas va a por instrucciones, que llegan de dos en dos porque cada viaje trae cuatro bytes{valvano §2.3} y estas miden dos. En las otras lee el 4 y escribe el 5. La suma la hace dentro, y para eso no tiene que pedir nada.',
          'Hay un tablero para la dirección de la instrucción y otro para la del dato, y a la izquierda, dos puertas por las que salir.',
        ],
      },
      {
        titulo: 'Si en la casilla no hay nada',
        parrafos: [
          'Un puntero estropeado puede valer cualquier cosa, y lo más fácil es que caiga en una casilla vacía. Memfault hizo la prueba en un nRF52840, que también lleva un Cortex-M4, leyendo lo que había en [`0x0BADCAFE`](caso:leer-donde-no-hay-nada). El procesador esperaba un dato y le llegó un fallo de bus, así que abandonó la instrucción y saltó a la función que había preparada para los fallos. En uno de sus registros, el BFAR, había quedado la dirección.{memfault Bad Address Read}',
          'Si en vez de leer se escribe, cuesta más dar con el culpable, porque el procesador [no se queda a esperar](sram).',
        ],
      },
    ],
  },

  codigo: {
    apartados: [
      {
        parrafos: [
          'En los dos primeros armarios va el programa, tanto las instrucciones como las tablas de números que no cambian nunca. Caben 512 MiB, y a este chip le basta con las dos casillas que llena su [flash](codigo/flash).',
        ],
      },
      {
        titulo: 'Una puerta para él',
        parrafos: [
          'Las direcciones que empiezan por 0 o por 1 salen por la puerta del código, y las de las variables y los periféricos, por la del sistema.{brown p. 36} Mientras el procesador trae el 4 de `pasos` por un camino, por el otro le llegan [las dos instrucciones siguientes](caso:una-suma-de-una-variable), y los cuatro viajes de la suma se hacen en tres veces.',
          'En el dibujo hay un solo camino hasta la flash. En el chip son dos, uno para las instrucciones y otro para los datos que se quedan en ella.{brown p. 36}',
        ],
      },
      {
        titulo: 'Cuando todo va por la otra',
        parrafos: [
          'A veces se copia una función en la SRAM y se ejecuta desde allí, porque la flash no da las instrucciones tan deprisa como el procesador las pide.{guia Setting up clocks} El precio es que [las instrucciones y los datos salen por la misma puerta](caso:el-programa-en-la-sram). Cuando `paso`, la función que mueve las partículas, lee de la caja hacia dónde va una de ellas, la instrucción que venía detrás se queda esperando.',
        ],
      },
      {
        titulo: 'Aquí también está la 0',
        parrafos: [
          'Lo primero que lee el procesador al encenderse está en la dirección 0,{brown p. 38} que es el primer byte del primer cajón. Allí tiene que contestar una memoria que no se haya borrado mientras el chip estaba apagado.',
        ],
      },
    ],
  },

  'codigo/flash': {
    apartados: [
      {
        parrafos: [
          'La flash conserva lo que tiene cuando se quita la corriente, y por eso el programa se graba en ella. Empieza en `0x08000000` y mide 2 MiB, dos casillas del cajón 8. El de las partículas ocupa 260 bytes y cabría más de ocho mil veces.',
        ],
      },
      {
        titulo: 'Lo que se lee al encender',
        parrafos: [
          'Delante de las instrucciones va la tabla, que en este programa son dos palabras. [Al llegar la corriente](caso:encender-el-chip), el procesador las lee sin que ninguna instrucción se lo mande. La primera dice dónde empieza la pila y la segunda, cuál es la primera función.{brown p. 38} Lo que pasa desde ahí hasta `main` está en «Del botón de encendido a main».',
        ],
      },
      {
        titulo: 'La misma memoria en dos cajones',
        parrafos: [
          'Esas dos palabras las busca en la 0 y en la 4, que son del cajón 0, y la flash está en el 8. En los STM32 se arregla haciendo que al arrancar conteste también allí.{brown p. 36} Las dos casillas de vidrio del primer cajón son esa flash repetida. Tanto si se pide `0x00000004` como si se pide `0x08000004`, los cuatro bytes salen de las mismas celdas.',
        ],
      },
      {
        titulo: 'Un puntero nulo que funciona',
        parrafos: [
          'En un ordenador, leer la dirección 0 acaba con el programa. Aquí esa dirección es de la flash, y un puntero nulo [trae la primera palabra de la tabla](caso:un-puntero-nulo) como si fuera un dato bueno. El programa sigue adelante con un número disparatado y falla más tarde, en otra parte. Para que falle en el momento hay que pedírselo a [la MPU](bus-privado/mpu).',
        ],
      },
    ],
  },

  sram: {
    apartados: [
      {
        parrafos: [
          'Los armarios 2 y 3 son para lo que cambia mientras el programa corre. El hilo que sale de la primera casilla lleva a [la memoria del chip](sram/memoria), los dos cajones de cartón son [otra manera de llegar a ella](sram/alias), y el armario 3 no tiene nada.',
          'El procesador trata esta región como memoria corriente. A una celda le da igual que la lean dos veces, o antes de tiempo, y por eso él puede adelantar lecturas y cambiar el orden de los accesos siempre que al programa no se le note.{arm §2.2.1, p. 2-12}',
        ],
      },
      {
        titulo: 'Las escrituras se dejan encargadas',
        parrafos: [
          'Tampoco espera a que acabe cada escritura. Deja el encargo y pasa a la instrucción siguiente, y así no se para cada vez que guarda un número. Si el encargo es para una casilla vacía, [el fallo llega tarde](caso:escribir-donde-no-hay-nada). En la prueba de Memfault, una función escribía en `0x30000000`, y el fallo saltó cuando el programa ya había vuelto a la que la había llamado.{memfault Imprecise Fault}',
          'Para encontrar al culpable se le puede quitar esa prisa, poniendo a 1 un bit de un registro suyo, el ACTLR. El programa va más despacio, porque cada escritura tiene que terminar antes de que empiece la instrucción siguiente,{arm §4.3.1, p. 4-12} pero el fallo señala a la que lo ha provocado.',
        ],
      },
    ],
  },

  'sram/memoria': {
    apartados: [
      {
        parrafos: [
          'Son 192 KiB, que no llegan a la quinta parte de una casilla. En ellos están las variables del programa y la pila.',
        ],
      },
      {
        titulo: 'Cada variable, siempre en su sitio',
        parrafos: [
          'Las direcciones las reparte el enlazador cuando junta las piezas del programa. La caja va la primera, en `0x20000000`, y ocupa 32 bytes, que son cuatro partículas de 8. Detrás va `pasos`, en el byte 32, y 32 en hexadecimal es `0x20`. Su dirección, `0x20000020`, se queda escrita en [las instrucciones que la usan](caso:una-suma-de-una-variable), y será la misma cada vez que se encienda el chip y en cada chip en el que se grabe el programa.',
        ],
      },
      {
        titulo: 'Al encender hay ruido',
        parrafos: [
          'Sin corriente las celdas no guardan nada, y cuando vuelve aparecen unos y ceros al azar. [En ese momento](caso:encender-el-chip) no hay caja ni partículas. Sus 32 bytes tienen una copia en la flash, y el propio programa la trae antes de llegar a `main`. A `pasos`, que empieza en 0, le escribe el 0.',
        ],
      },
      {
        titulo: 'La pila crece hacia las variables',
        parrafos: [
          'El programa está enlazado para un chip que tiene menos memoria, 8 KiB, así que su pila empieza en `0x20002000` y aquí sobran 184 KiB. Desde ahí baja hacia las variables. Si baja demasiado las pisa, y como esas direcciones son tan buenas como las otras, no hay ningún fallo.',
          'Se puede hacer que lo haya con [la MPU](bus-privado/mpu), y también cambiando el orden. Si la pila va la primera y las variables detrás, cuando se le acaba el sitio [la dirección siguiente es la última del armario 1](caso:la-pila-por-delante), donde no hay ninguna memoria. Memfault enseña un fallo de esos, con la pila 32 bytes por debajo de la SRAM.{memfault Fault Entry Exception}',
        ],
      },
    ],
  },

  'sram/bits': {
    apartados: [
      {
        parrafos: [
          'En la primera casilla de la región, y solo en esa, los bits se pueden cambiar de uno en uno. A este chip le viene muy bien, porque toda su memoria está en ella.',
        ],
      },
      {
        titulo: 'Lo normal es llevarse la palabra entera',
        parrafos: [
          'Lo más pequeño que tiene dirección es un byte. Para encender un solo bit hay que traer el byte, o la palabra de la que forma parte, cambiar ese bit en un registro y volver a escribirlo todo. Hay que hacerlo a menudo, porque la SRAM es poca y los síes y los noes de un programa se suelen juntar en una palabra, uno por bit. Se les llama banderas.',
          'Traer, cambiar y escribir son tres instrucciones, y entre la primera y la última puede llegar una interrupción, que es un aviso con el que el procesador deja lo que tiene entre manos, ejecuta otra función y luego sigue por donde iba. [En el ejemplo](caso:una-bandera-perdida), el programa lee `0x00` para encender la bandera 5. Antes de que escriba, la interrupción enciende la 0 y deja `0x01`. El programa no se entera, escribe `0x20`, y la bandera 0 se pierde. Tenía que haber quedado `0x21`.',
          'El hueco es tan corto que el aparato puede pasar todas las pruebas y fallar una tarde en casa de alguien.',
        ],
      },
      {
        titulo: 'Que esperen todas',
        parrafos: [
          'Muchos programas lo evitan prohibiendo las interrupciones mientras duran los tres pasos. Funciona, y a cambio esperan todas, también la que tenía prisa. Con [los cajones de cartón](sram/alias) no hace falta.',
        ],
      },
    ],
  },

  'sram/alias': {
    apartados: [
      {
        parrafos: [
          'Detrás de los dos cajones de cartón no hay más memoria. Cada palabra suya es una tecla que mueve un bit de la [primera casilla](sram/bits). La casilla tiene 8 388 608 bits, y con una tecla de cuatro bytes para cada uno salen 32 MiB, dos cajones justos. Las ocho teclas que hay en la mesa son las del byte de las banderas.',
        ],
      },
      {
        titulo: 'Los tres pasos, de un tirón',
        parrafos: [
          '[Con las mismas banderas de antes](caso:una-bandera-con-su-alias), el programa escribe un 1 en la tecla de la 5, y la interrupción, otro en la de la 0. La palabra se sigue leyendo y escribiendo entera, pero lo hacen los circuitos{arm §2.2.5, tabla 2-13, p. 2-16} y para el programa es una sola instrucción. Como la interrupción solo puede llegar antes o después de ella, las dos banderas quedan encendidas.',
        ],
      },
      {
        titulo: 'De quién es cada tecla',
        parrafos: [
          'Si en el programa aparece `0x22002014`, se puede saber qué bit mueve. Está `0x2014` más allá del principio de los cajones, que son 8212 bytes. A cada byte de la memoria le tocan ocho teclas de cuatro bytes, 32 en total. Dividiendo 8212 entre 32 sale 256 y sobran 20, que son cinco teclas. Es, por tanto, la tecla 5 del byte 256, y mueve el bit 5 de `0x20000100`.',
        ],
      },
      {
        titulo: 'Qué número se escribe en ella',
        parrafos: [
          'Cualquiera vale, porque solo se mira su último bit. [`0x0E` apaga la bandera y `0xFF` la enciende](caso:solo-cuenta-un-bit). Al leerla llega un 0 o un 1,{arm §2.2.5, p. 2-17} y ya no hay que separar el bit de los demás.',
          'Para cambiar varias banderas a la vez las teclas no ayudan. Tres banderas son tres escrituras, y entre una y otra quien mire las verá a medias.',
        ],
      },
    ],
  },

  perifericos: {
    apartados: [
      {
        parrafos: [
          'En los armarios 4 y 5 contestan los circuitos que el fabricante ha puesto junto al procesador. Escribiendo en una de sus direcciones se enciende una luz o se manda una letra por un cable, y leyendo otra se sabe si alguien ha pulsado un botón.',
          'Para hablar con ellos sirven `ldr` y `str`, las instrucciones de las variables. Los PC tienen además otras dos, `in` y `out`, que son solo para circuitos.{dispositivos §36.6, p. 8} Este procesador no las necesita, porque la dirección ya dice con quién se habla.',
        ],
      },
      {
        titulo: 'Aquí el orden se nota',
        parrafos: [
          'Un circuito reacciona a cada cosa que le llega. A un puerto hay que darle primero el reloj y después decirle qué patas enciende, y si las dos escrituras llegaran al revés, [la de las patas se perdería](caso:sin-reloj). Las libertades que el procesador se toma con la [SRAM](sram) serían un desastre, así que en esta región no adelanta ni cambia nada de sitio.{arm §2.2.2, p. 2-13}',
        ],
      },
      {
        titulo: 'De aquí no salen instrucciones',
        parrafos: [
          'Lo que hay en un registro de un circuito es un número, y el procesador podría tomarlo por una instrucción si un puntero a función estropeado lo llevara hasta allí. Para que no ocurra, [ni siquiera sale a buscarla](caso:saltar-a-un-periferico). Memfault lo probó con una dirección del armario E, y el fallo dejó dos pistas, la dirección a la que se había querido ir y la función desde la que se había saltado.{memfault eXecute Never Fault}',
        ],
      },
    ],
  },

  'perifericos/puerto-a': {
    apartados: [
      {
        parrafos: [
          'Este circuito maneja dieciséis patas del chip, los cilindros de vidrio de la mesa. En una pata que esté puesta como salida, un 1 da corriente, y con eso se enciende una luz.',
          'Tiene reservados 1024 bytes y usa 40, diez registros de cuatro bytes uno detrás de otro.{guia Human-readable peripherals programming} El que dice lo que sale por las patas es el sexto. Delante quedan cinco, que son 20 bytes, `0x14`, y de ahí viene [`0x40020014`](caso:cifra-a-cifra).',
        ],
      },
      {
        titulo: 'Un registro para las dieciséis',
        parrafos: [
          'En ese registro el bit 5 es la pata 5. Si el programa quiere encenderla y [escribe `0x0020`](caso:escribir-la-palabra-entera), los demás bits van a 0 y las patas que hubiera encendidas se apagan. Antes tiene que leer lo que había, `0x1008`, y juntarle su bit. Son los mismos tres pasos que con [las banderas](sram/bits), y corren el mismo peligro.',
        ],
      },
      {
        titulo: 'Parado hasta que se le da el reloj',
        parrafos: [
          'Los circuitos del chip se mueven al compás de un reloj, y cada golpe gasta energía. Para no pagar lo que no se usa, los STM32 se encienden con sus circuitos parados, y el programa pone en marcha los que necesita.{guia Blinky LED} Lo que se escribe en un puerto parado [no tiene ningún efecto, y tampoco falla](caso:sin-reloj).{brown p. 73} Quien se lo encuentra por primera vez revisa la dirección y el número, y los dos están bien.',
        ],
      },
    ],
  },

  'perifericos/alias': {
    apartados: [
      {
        parrafos: [
          'Los circuitos también tienen sus teclas. En la cajonera son otros dos cajones de cartón, y en la mesa, las dieciséis que hay detrás de las patas.',
        ],
      },
      {
        titulo: 'Una pata sin tocar las otras quince',
        parrafos: [
          'Con la tecla del bit 5 del registro de salida [se enciende la pata 5](caso:encender-una-pata) y las demás siguen como estaban. Su dirección se saca haciendo la cuenta de [la SRAM](sram/alias) en el otro sentido. El registro está 131 092 bytes más allá del principio de la región, y a 32 bytes de teclas por cada uno son 4 194 944. Con los 20 de las cinco primeras teclas salen 4 194 964, que en hexadecimal es `0x400294`. Los cajones empiezan en `0x42000000`, así que la tecla está en `0x42400294`.',
        ],
      },
      {
        titulo: 'Hasta dónde llegan',
        parrafos: [
          'Solo hay teclas para el primer megabyte de la región. Los circuitos que un fabricante ponga más allá de `0x400FFFFF`, o en el armario 5, se quedan sin ellas.',
          'Y en algunos no conviene usarlas. Por dentro se lee el registro y se vuelve a escribir entero,{arm §2.2.5, tabla 2-14, p. 2-16} que con el de salida da igual, porque los otros quince bits vuelven como estaban. Hay registros en los que escribir un 1 borra un aviso, y ahí devolver lo que se ha leído los borra todos. En «Hablar con el hardware» hay uno.',
        ],
      },
    ],
  },

  'ram-externa': {
    apartados: [
      {
        parrafos: [
          'Si al chip no le basta con su memoria, se puede soldar otra a su lado, en la misma placa. Para ella están guardados estos cuatro armarios, 1 GiB de direcciones, y mientras no haya ninguna son casillas vacías.',
        ],
      },
      {
        titulo: 'Cuando 192 KiB se quedan cortos',
        parrafos: [
          'Una pantalla de 800 por 480 puntos, con dos bytes de color en cada uno, necesita 768 000 bytes solo para guardar lo que se está viendo. En la SRAM del chip cabe la cuarta parte. En [una memoria de 8 MiB](caso:una-memoria-de-fuera) caben diez pantallas y sobra sitio.',
        ],
      },
      {
        titulo: 'El programa no lo nota',
        parrafos: [
          'Se lee y se escribe con las mismas instrucciones, y hasta se puede ejecutar desde allí. Lo que cambia es la espera, porque hay que salir del chip, y no todas las memorias contestan igual de rápido.{arm §2.2.4, p. 2-15}',
          'Quien sí lo nota es quien diseña la placa. Las direcciones y los datos salen por patas que ya no podrán hacer otra cosa, y las mueve un circuito que no todos los chips tienen. El STM32F100 de 128 KiB no lo lleva, y sus hermanos mayores, sí.{brown pp. 41 y 236}',
        ],
      },
    ],
  },

  'dispositivos-externos': {
    apartados: [
      {
        parrafos: [
          'Lo que se suelda fuera puede ser también un circuito, y para esos hay otros cuatro armarios. Tienen las reglas de [los de dentro](perifericos). De aquí no se ejecuta nada, y lo que se escribe llega en orden.{arm §2.2.3, tabla 2-11, p. 2-14}',
        ],
      },
      {
        titulo: 'Borrar y después pintar',
        parrafos: [
          'El LM3S8962 es de otro fabricante y lleva un Cortex-M3, que reparte las direcciones igual. En su placa hay una pantalla.{leeseshia §9.2.1, pp. 239 y 241} En el dibujo [recibe dos órdenes](caso:una-pantalla-de-fuera), borrar lo que tenga y pintar una A. Si llegaran al revés, la A desaparecería nada más pintarla.',
        ],
      },
      {
        titulo: 'La regla la pone la dirección',
        parrafos: [
          'El procesador no sabe qué hay soldado al otro lado. Si esa pantalla contestara un armario antes, en la parte de la [RAM externa](ram-externa), la trataría como una memoria, y dejaría de ser seguro que las órdenes llegaran en orden.{arm §2.2.2, p. 2-13} Habría que poner entre las dos una instrucción, `dmb`, que no deja empezar un acceso hasta que han acabado los anteriores,{arm §2.2.4, p. 2-15} o cambiarle las reglas a ese trozo con [la MPU](bus-privado/mpu). De ese orden que no está prometido trata «El orden que nadie prometió».',
        ],
      },
    ],
  },

  'bus-privado': {
    apartados: [
      {
        parrafos: [
          'Los circuitos que el procesador lleva dentro también se manejan con direcciones, y les basta con una casilla, la primera del armario E. En la mesa son la bandeja de metal que hay detrás de los tableros. Para llegar a ellos no hay que salir por ninguna de las dos puertas.{valvano §2.3}',
          'Dos se ven siempre, [el VTOR](bus-privado/vtor) y [la MPU](bus-privado/mpu). Los que guardan la dirección de un fallo aparecen cuando hace falta. Son el BFAR, si no ha contestado nadie, y el MMFAR, si el acceso estaba prohibido.',
        ],
      },
      {
        titulo: 'En el mismo sitio en todos los chips',
        parrafos: [
          'El puerto A está donde lo puso ST, y en un chip de otra marca habrá que buscarlo en su manual. Lo de esta casilla lo fijó Arm. Aquí está, por ejemplo, el reloj que avisa al procesador cada cierto tiempo, y como lo llevan todos y en la misma dirección, un sistema operativo pequeño se puede llevar de un chip a otro con pocos cambios.{brown p. 38}',
        ],
      },
      {
        titulo: 'No llega cualquiera',
        parrafos: [
          'El procesador puede ejecutar unas partes del programa con privilegios y otras sin ellos, y sin privilegios no se tocan estos circuitos.{arm §2.1.1, p. 2-2} Al encender, todo va con privilegios.{arm §2.3.2, p. 2-21} Se le quitan a una parte cuando hay varias tareas y no se quiere que una estropee a las demás. Si pudiera escribir en el VTOR, [una tarea cualquiera](caso:sin-privilegios) se quedaría con los avisos de todas.',
        ],
      },
    ],
  },

  'bus-privado/vtor': {
    apartados: [
      {
        parrafos: [
          'Guarda la dirección en la que empieza la tabla. La de [un programa que no atiende a nadie](codigo/flash) puede tener solo dos palabras. Las demás llevan después una para cada aviso que le puede llegar al procesador, con la dirección de la función a la que tiene que saltar.',
        ],
      },
      {
        titulo: 'Una cuenta en cada aviso',
        parrafos: [
          'El aviso del reloj es el número 15.{arm §2.3.2, tabla 2-16, p. 2-23} A cuatro bytes por palabra, la suya está 60 bytes después del principio, que son `0x3C`. Mientras el VTOR vale 0, se lee en `0x0000003C`, en la flash. El programa [copia la tabla en la SRAM](caso:mover-la-tabla), le cambia esa palabra y escribe `0x20000000` en el VTOR. En el aviso siguiente la palabra se lee de `0x2000003C`, y desde entonces entra la función nueva.',
        ],
      },
      {
        titulo: 'Para qué se muda',
        parrafos: [
          'Cambiar algo en la flash tarda mucho más que leerlo, y además la gasta, porque solo aguanta un número limitado de borrados.{leeseshia §9.1.2, p. 238} Con la tabla en la SRAM, cambiar quién atiende a un aviso cuesta lo mismo que cambiar una variable, y el programa puede hacerlo tantas veces como quiera.',
          'El procesador se fía de lo que ponga el VTOR. Si apunta a un sitio donde no hay ninguna tabla, leerá la palabra que haya y saltará a donde salga.',
        ],
      },
    ],
  },

  'bus-privado/mpu': {
    apartados: [
      {
        parrafos: [
          'Entre el procesador y las puertas hay un circuito que mira cada dirección antes de dejarla salir. Tiene sitio para apuntar ocho trozos de memoria, cada uno con lo que se permite hacer en él.{arm §4.5, p. 4-37} Al encender está apagada y no prohíbe nada. Cuando el programa la pone en marcha, puede pedirle que lo que no esté apuntado siga con las reglas de siempre.{arm §4.5.2, p. 4-39}',
        ],
      },
      {
        titulo: 'Que el puntero nulo vuelva a fallar',
        parrafos: [
          'Con [un trozo prohibido en la dirección 0](caso:una-region-prohibida), el puntero nulo de [la flash](codigo/flash) ya no trae la primera palabra de la tabla. El acceso no llega a salir, y su dirección queda en el MMFAR. El trozo más pequeño que se puede apuntar es de 32 bytes,{arm §4.5.5, p. 4-43} y en esos 32 empieza la tabla que el procesador consulta en cada aviso. Aun así puede seguir consultándola, porque a él la MPU se la deja leer siempre.{arm §4.5.2, p. 4-40}',
          'La misma palabra pedida en `0x08000000` contesta como si nada. La MPU compara el número que se pide con los que tiene apuntados, y no sabe que los dos llevan a las mismas celdas.',
        ],
      },
      {
        titulo: 'Un tope para la pila',
        parrafos: [
          'Sin ella, la pila de [la SRAM](sram/memoria) puede pisar las variables y no se entera nadie. Si se prohíben unos cuantos bytes entre las dos, [el primer registro que caiga en ellos](caso:la-pila-llega-al-tope) provoca el fallo, con las variables todavía intactas.',
        ],
      },
      {
        titulo: 'Solo vigila al procesador',
        parrafos: [
          'El DMA es un circuito que copia datos de un sitio a otro sin ocupar al procesador, y pide sus propias direcciones, que no pasan por la MPU.{st §4.2.4, p. 199} Si lleva una equivocada, [escribe encima de `pasos`](caso:el-dma-no-pregunta) aunque ese trozo esté apuntado como de solo lectura.',
        ],
      },
    ],
  },

  fabricante: {
    apartados: [
      {
        parrafos: [
          'Lo que queda de los armarios E y F, 511 MiB, lo deja Arm para quien fabrica el chip.{arm §2.2.3, tabla 2-11, p. 2-14}',
        ],
      },
      {
        titulo: 'El mueble es el mismo y los hilos no',
        parrafos: [
          'Arm reparte los armarios, y el fabricante decide qué hay en ellos. En [el LM3S8962](caso:otro-chip) la flash empieza en la 0, mide 256 KiB y no llena ni una casilla.{leeseshia §9.2.1, p. 239} La SRAM empieza donde la del STM32F429, en `0x20000000`, y tiene 64 KiB.{leeseshia §9.2.1, p. 241} Un programa que lleve escrita a mano la dirección del puerto A de ST no encenderá ninguna luz en ese chip, porque sus puertos están en otra parte.',
        ],
      },
      {
        titulo: 'Cuántas llevan a algo',
        parrafos: [
          'Las dos memorias del STM32F429 suman 2 293 760 bytes, y direcciones hay 4 294 967 296, así que toca a un byte de memoria por cada 1872 direcciones. De los 256 cajones del dibujo, en nueve hay algo. En dos contesta la flash, en otros tres, la SRAM, el puerto A y los circuitos del procesador, y los cuatro que quedan son de teclas. Con los periféricos que no están dibujados saldría alguno más.',
          'Las direcciones miden 32 bits porque es lo que miden los registros del procesador,{leeseshia §9.2.1, p. 239} y con 32 bits salen todas esas, haya o no con qué llenarlas. Las que sobran no ocupan sitio en el chip. Por eso se le puede dar medio gigabyte a cada clase de cosa y gastar 64 MiB en [teclas](sram/alias).',
        ],
      },
    ],
  },
};
