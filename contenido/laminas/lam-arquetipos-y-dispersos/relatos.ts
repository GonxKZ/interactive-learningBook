/**
 * Lo que se lee de cada pieza. Los órdenes y los bytes son los que escribe `ecs/mundo` y los que cuenta el motor del
 * laboratorio, y los tiempos, los de `ecs/reloj`. Lo demás se puede rehacer con lápiz.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  caini: '15_gui_2019_caini_ecs_back_and_forth_part2_sparse_sets',
  flecs: '15_esp_2026_flecs_queries',
  entt: '15_esp_2026_entt_entity_registry_docs',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  tablas: {
    apartados: [
      {
        parrafos: [
          'Las seis cosas de la sala, repartidas en cuatro tablas. Las que llevan los mismos componentes van en la misma. Los duendes están en [la A](tablas/duendes), con el barril que rueda. El tonel, en [la B](tablas/barriles). La flecha, en [la C](tablas/flechas), y el árbol, en [la D](tablas/arboles).',
        ],
      },
      {
        titulo: 'Qué se gana',
        parrafos: [
          'Con un array por componente y un sitio para cada entidad, el árbol tenía 8 bytes de velocidad que no eran de nadie, y había que mirar en cada una qué datos valían. En una tabla no sobra ninguno. Si tiene columna de velocidades, la tienen todas sus filas.',
        ],
      },
      {
        titulo: 'Cómo las usa un sistema',
        parrafos: [
          'El que mueve las cosas pide posición y velocidad. [La A y la C le valen](caso:avanzar), y las otras dos no las abre. Dentro de una tabla ya no pregunta nada.',
        ],
      },
      {
        titulo: 'De dónde salen',
        parrafos: [
          'Se crean sobre la marcha, la primera vez que alguien lleva unos componentes que no llevaba nadie. [La C aparece con la primera flecha](caso:una-flecha-nueva). Un juego usa unas cuantas combinaciones, y casi todas salen al cargar la partida.{flecs «Caching: what is it?»}',
        ],
      },
      {
        titulo: 'Cuando hay demasiadas',
        parrafos: [
          'Si cada cosa lleva algo distinto acaba habiendo una tabla para cada una, y el bucle se pasa el tiempo saltando de tabla en tabla. Caini lo llama fragmentación, y para él es el inconveniente mayor.{caini «Archetypes»}',
        ],
      },
    ],
  },

  'tablas/duendes': {
    apartados: [
      {
        parrafos: [
          'La tabla A. Tiene cuatro columnas, y al empezar, dos filas, las de los duendes 1 y 3. Cada fila son 8 bytes de posición, 8 de velocidad, 4 de vida y 16 de dibujo. En total, 36.',
        ],
      },
      {
        titulo: 'Cómo está en la memoria',
        parrafos: [
          'Cada columna es un array aparte. Todas las posiciones van seguidas, y las velocidades, seguidas también, en otro sitio. Aquí los dados de una fila se dibujan al lado para ver de quién son.',
          'La fila no está escrita en ninguna parte. Es un número. El 3 está en la fila 1, y sus datos son los que hay en el lugar 1 de los cuatro arrays.',
        ],
      },
      {
        titulo: 'Leerla de arriba abajo',
        parrafos: [
          '[Para mover](caso:avanzar) se baja a la vez por dos columnas. Como van en el mismo orden, la velocidad de la fila 0 es la de la posición de la fila 0. Las otras dos columnas se quedan donde están y no pasan por la caché.',
        ],
      },
      {
        titulo: 'Si se va uno de en medio',
        parrafos: [
          'Un duende [se duerme](caso:se-duerme-un-duende) y deja de tener velocidad. Se muda a [la B](tablas/barriles), y la última fila de esta sube a tapar su hueco. Por eso el orden de las filas no quiere decir nada, y el que hoy es el tercero mañana puede ser el primero.',
        ],
      },
    ],
  },

  'tablas/duendes/nueva': {
    apartados: [
      {
        parrafos: [
          'La fila 2, la que estrena el barril cuando le dan la patada. Un barril que rueda lleva lo mismo que un duende, y para la tabla no hay más diferencia.',
        ],
      },
      {
        titulo: 'Qué se copia y qué se escribe',
        parrafos: [
          'De [su tabla de antes](tablas/barriles) se trae la posición, la vida y el dibujo. [Son 8, 4 y 16 bytes](caso:la-patada), 28 en total. Los 8 de la velocidad no vienen de ningún sitio, porque no los tenía.',
        ],
      },
      {
        titulo: 'Por qué al final',
        parrafos: [
          'Es donde se puede añadir sin mover a los duendes. De vez en cuando el array se queda sin sitio, se pide otro más grande y se copian todas las filas. Esa copia no está en los números de esta página.',
        ],
      },
      {
        titulo: 'Cuando se para',
        parrafos: [
          '[Se le quita la velocidad](caso:se-para) y se vuelve a la B con otros 28 bytes. Ida y vuelta, y ha acabado con los mismos datos que tenía y en otra fila.',
          'Una cosa que se parase y arrancase en cada fotograma estaría siempre de mudanza. Para algo así sale mejor dejarle la velocidad puesta, con un cero.',
        ],
      },
      {
        titulo: 'Cuando se va otro',
        parrafos: [
          'Al ser la última, es la que tapa los huecos. [Si se va el duende 1](caso:se-duerme-un-duende), esta fila sube a la primera, y esta vez viajan las cuatro columnas, 36 bytes.',
        ],
      },
    ],
  },

  'tablas/barriles': {
    apartados: [
      {
        parrafos: [
          'La tabla B, con posición, vida y dibujo. Son las cosas que se rompen y no se mueven. Antes de la patada había dos, el barril en la fila 0 y el tonel en la 1.',
        ],
      },
      {
        titulo: 'Lo que no hay',
        parrafos: [
          'Una columna de velocidades. No es que esté a cero. No existe, y por eso darle velocidad a uno de estos obliga a [llevárselo a otra tabla](tablas/duendes/nueva). También por eso [quien mueve las cosas](caso:avanzar) no pasa por aquí.',
        ],
      },
      {
        titulo: 'De qué se entera',
        parrafos: [
          'De que alguien se va, de que alguien llega y de que alguien desaparece. Cuando se va o [se rompe](caso:se-rompe-el-barril), queda [un hueco](tablas/barriles/hueco) que hay que tapar. Cuando llega, como [el barril al pararse](caso:se-para), se pone detrás del último.',
        ],
      },
      {
        titulo: 'Si se queda sin nadie',
        parrafos: [
          'Con una patada a cada uno, la tabla tendría cero filas. En el programa del capítulo sigue en la lista, y el bucle que llega a ella da cero vueltas. Cuando vuelva a hacer falta ya estará hecha.',
        ],
      },
    ],
  },

  'tablas/barriles/hueco': {
    apartados: [
      {
        parrafos: [
          'El sitio que deja el barril en la fila 0. Son tres trozos, de 8, 4 y 16 bytes, uno en cada columna, con datos viejos que ya no son de nadie.',
        ],
      },
      {
        titulo: 'Por qué no se deja así',
        parrafos: [
          'Los bucles van de la primera fila a la última y se creen todo lo que hay. Con un hueco en medio dibujarían un barril que ya no está. Se podría marcar la fila como vacía, y entonces habría que mirar la marca en todas, que es lo que se había quitado al hacer [las tablas](tablas).',
        ],
      },
      {
        titulo: 'Cómo se tapa',
        parrafos: [
          'Con [la última fila](tablas/barriles/tonel). Correr un puesto a todas las de detrás también valdría, y guardaría el orden. En una tabla de mil filas serían 999 × 28 = 27 972 bytes. Con la última son [28](caso:la-patada), tenga las filas que tenga.',
        ],
      },
      {
        titulo: 'Cuando no llega a haberlo',
        parrafos: [
          'Si quien se va es el último, detrás no hay nadie. [Con la patada al tonel](caso:la-patada-al-tonel) se copian 28 bytes en total, y con la del barril, 56.',
        ],
      },
    ],
  },

  'tablas/barriles/tonel': {
    apartados: [
      {
        parrafos: [
          'La última fila de la B, que pasa a ser la primera. Al tonel no le ha dado nadie, y aun así [sus 28 bytes cambian de sitio](caso:la-patada).',
        ],
      },
      {
        titulo: 'Quién se puede llevar un susto',
        parrafos: [
          'Quien se hubiera guardado la dirección de la vida del tonel. Apunta a la fila 1, que ya no es de nadie, y ahí siguen los puntos de antes. El programa los lee y no se queja. Por eso de una cosa se guarda su número, y cada vez se mira [dónde está](sitio).',
        ],
      },
      {
        titulo: 'La mitad de la cuenta',
        parrafos: [
          'La patada son dos copias, y una es suya. Con filas más anchas crecen las dos. Si el dibujo ocupara 64 bytes, serían 76 y 76.',
        ],
      },
      {
        titulo: 'Cuando la patada es para él',
        parrafos: [
          '[Se va y no deja nada que tapar](caso:la-patada-al-tonel). Es el mismo cambio, en la misma tabla, y cuesta la mitad por el sitio en el que estaba.',
        ],
      },
    ],
  },

  'tablas/arboles': {
    apartados: [
      {
        parrafos: [
          'La tabla D, con el árbol y nadie más. Lleva posición y dibujo, 24 bytes. No se mueve y no se rompe.',
        ],
      },
      {
        titulo: 'Una tabla para uno solo',
        parrafos: [
          'Con un árbol parece mucho. Con un bosque de diez mil sigue siendo una, con diez mil filas, y es cuando se nota: 240 000 bytes en dos columnas, sin ninguna velocidad por en medio.',
        ],
      },
      {
        titulo: 'Quién la abre',
        parrafos: [
          'El sistema que dibuja. Pide posición y dibujo, y le valen las cuatro tablas, porque a una tabla se le pide que tenga por lo menos esas columnas. Que tenga más da igual.{caini «Archetypes»} El que mueve [la deja cerrada](caso:avanzar).',
        ],
      },
      {
        titulo: 'Si el árbol se pudiera quemar',
        parrafos: [
          'Le haría falta vida, y se iría a [la B](tablas/barriles) con el tonel. Esta se quedaría vacía. No hay que escribir ninguna clase nueva para un árbol que arde.',
        ],
      },
    ],
  },

  'tablas/flechas': {
    apartados: [
      {
        parrafos: [
          'La tabla C, con la flecha. Posición, velocidad y dibujo, 32 bytes. Vida no, porque a una flecha no hay quien la mate.',
        ],
      },
      {
        titulo: 'Por qué no va con los duendes',
        parrafos: [
          'Se mueve como ellos, y para el que mueve sería lo mismo. Pero en [la A](tablas/duendes) hay una columna de vida, y habría que ponerle algo. El sistema que cuenta heridos la contaría.',
        ],
      },
      {
        titulo: 'Cómo nace la tabla',
        parrafos: [
          '[Con el primer disparo](caso:una-flecha-nueva). Al crearla hay que avisar a las consultas a las que les vale, la de mover y la de dibujar, para que la apunten en su lista. Con la segunda flecha ya no hay nada que avisar.',
          'Si a la flecha le ponen los componentes de uno en uno, pasa antes por la tabla de solo posición y por la de posición y velocidad. Son dos mudanzas para llegar al mismo sitio.',
        ],
      },
      {
        titulo: 'Lo que cuesta que esté aparte',
        parrafos: [
          'El bucle de mover [acaba con la A y salta aquí](caso:avanzar). Un salto no se nota. Con mil tablas de una fila habría mil.',
        ],
      },
    ],
  },

  sitio: {
    apartados: [
      {
        parrafos: ['Una lista con una casilla por entidad. En la del barril pone A 2, tabla A y fila 2.'],
      },
      {
        titulo: 'Para qué hace falta',
        parrafos: [
          'Un misil que persigue al barril se ha guardado su número, el 2, que no cambia aunque el barril cambie de tabla. [Con el número se viene aquí](caso:buscar), y de aquí se va a la fila. Sin la lista habría que buscarlo en las cuatro [tablas](tablas).',
        ],
      },
      {
        titulo: 'Quién la corrige',
        parrafos: [
          'Quien muda. [Con la patada](caso:la-patada) son dos casillas, la del barril y la de [quien tapa su hueco](tablas/barriles/tonel). Si se va [el último de su tabla](caso:la-patada-al-tonel), una.',
          'La que se olvida es la segunda. El barril se encontraría bien, y la casilla del tonel seguiría diciendo B 1, donde ya no hay nadie. El fallo le sale a quien no ha tocado nada.',
        ],
      },
      {
        titulo: 'Cuando alguien desaparece',
        parrafos: [
          'Si [el barril se rompe](caso:se-rompe-el-barril), la casilla 2 queda libre y le tocará a lo próximo que nazca. Para que el misil no persiga entonces a otra cosa, el número lleva además una versión, que sube cada vez que la casilla cambia de dueño.',
        ],
      },
    ],
  },

  almacenes: {
    apartados: [
      {
        parrafos: [
          'Las mismas seis cosas, guardadas de otra manera. Hay un almacén para cada componente, y dentro van los valores de quien lo tiene, seguidos. El número de cada dado dice de quién es.',
        ],
      },
      {
        titulo: 'Qué cambia respecto a las tablas',
        parrafos: [
          'En [las tablas](tablas), la posición del barril y su velocidad están en la misma fila y se mudan juntas. Aquí no se conocen. Poner una velocidad es cosa del almacén de las velocidades, y [de los demás no se toca nada](caso:la-patada).',
        ],
      },
      {
        titulo: 'Cuando nace algo',
        parrafos: [
          '[La flecha](caso:una-flecha-nueva) lleva tres componentes, y son tres apuntes, cada uno al final de su almacén. Da igual si alguien había tenido antes esos tres.',
        ],
      },
      {
        titulo: 'Cuando algo desaparece',
        parrafos: [
          'Se le borra de todos los almacenes en los que esté. [Con el barril roto](caso:se-rompe-el-barril) son tres huecos, y cada uno lo tapa el último de ese almacén. Se copian 8, 4 y 16 bytes, los mismos 28 que en las tablas. La ventaja estaba en cambiar un componente, y aquí se van todos.',
        ],
      },
      {
        titulo: 'Lo que se paga',
        parrafos: [
          'Un sistema que quiere dos componentes recorre el almacén más corto, y por cada entidad pregunta en el otro.{caini «Independent sparse sets»} [Se ve al avanzar un fotograma](caso:avanzar). Con 10 000 entidades, el programa del capítulo trae 1,51 líneas de caché por cada una que mueve, y con las tablas, 0,25.',
        ],
      },
    ],
  },

  'almacenes/velocidad': {
    apartados: [
      {
        parrafos: [
          'Las velocidades, una detrás de otra, en el orden en que han ido llegando: la del 1, la del 3, la de la flecha y la del barril. Al árbol y al tonel no se les guarda ningún sitio.',
        ],
      },
      {
        titulo: 'Son dos arrays',
        parrafos: [
          'Uno con los valores y otro, en el mismo orden, con los números de sus dueños. En el dibujo es el número que lleva cada dado. Sin él se podrían sumar todas las velocidades, pero no se sabría a quién mover.',
        ],
      },
      {
        titulo: 'A quién le viene bien',
        parrafos: [
          'A quien solo quiera esto. El viento las recorre de principio a fin y no pregunta nada. [Quien mueve las cosas](caso:avanzar) necesita además [las posiciones](almacenes/posicion), y ahí empiezan los saltos.',
        ],
      },
      {
        titulo: 'Si se quita la de en medio',
        parrafos: [
          'Al [dormirse el duende 1](caso:se-duerme-un-duende), la suya se borra y la última tapa el hueco. Son 8 bytes. En las tablas ha habido que mover 64.',
        ],
      },
      {
        titulo: 'Guardarse la dirección de una',
        parrafos: [
          'En EnTT este array va por páginas, y añadir otra velocidad no mueve las que ya estaban. Borrar sí, porque la última cambia de sitio. A quien no le convenga se le deja pedir que el hueco se quede sin tapar.{entt «Pointer stability»}',
        ],
      },
    ],
  },

  'almacenes/velocidad/nueva': {
    apartados: [
      {
        parrafos: [
          'La velocidad que le ha dado la patada al barril, 8 bytes, en el lugar 3. De este lado de la página [es todo lo que se escribe](caso:la-patada), con una casilla en [la lista de los lugares](almacenes/lugar).',
        ],
      },
      {
        titulo: 'La misma, al otro lado',
        parrafos: [
          'En [la fila nueva de la A](tablas/duendes/nueva) está esta misma velocidad, y para ponerla allí se han copiado 56 bytes, los 28 del barril y los 28 del tonel. Aquí, ninguno.',
        ],
      },
      {
        titulo: 'Por qué al final',
        parrafos: [
          'El orden no le importa a nadie, así que se pone donde no hay que apartar a otra. [Con el tonel](caso:la-patada-al-tonel) habría sido en el mismo lugar.',
        ],
      },
      {
        titulo: 'Qué le pasa después',
        parrafos: [
          'Si [el barril se para](caso:se-para), se borra. Como es la última, no hay hueco. Y si quien pierde la suya es otro, le toca moverse. [Cuando se duerme el 1](caso:se-duerme-un-duende) pasa del lugar 3 al 0, y el barril sigue rodando igual.',
        ],
      },
    ],
  },

  'almacenes/lugar': {
    apartados: [
      {
        parrafos: [
          'Otra lista con una casilla por entidad, y esta es solo del almacén de las velocidades. En la del barril pone 3, el lugar en el que está la suya. Una raya quiere decir que no tiene.',
        ],
      },
      {
        titulo: 'Dos preguntas y una lectura',
        parrafos: [
          'Si el barril tiene velocidad y dónde está [se contesta mirando la misma casilla](caso:buscar). Con el árbol, la raya basta para dejarlo.',
        ],
      },
      {
        titulo: 'Va al revés que el almacén',
        parrafos: [
          'En [las velocidades](almacenes/velocidad), por el lugar se sabe de quién es. Aquí, por el dueño se sabe el lugar. Las dos tienen que decir lo mismo. En el lugar 3 está la del 2, y en la casilla 2 pone 3.',
        ],
      },
      {
        titulo: 'Se parece a la otra lista',
        parrafos: [
          'A [la de las tablas](sitio), que es una para todo. De estas hay una por componente. Corregirlas también se parece. Cuando [se borra una de en medio](caso:se-duerme-un-duende) son dos casillas, la de quien la pierde y la de quien tapa.',
        ],
      },
      {
        titulo: 'Lo que ocupa',
        parrafos: [
          'Una casilla por entidad, aunque casi ninguna tenga velocidad. Con 200 000 entidades y una sola corona, el almacén de las coronas guarda un valor y 200 000 casillas. EnTT parte la lista en páginas para no gastar tanto.{entt «Storage»}',
        ],
      },
    ],
  },

  'almacenes/posicion': {
    apartados: [
      {
        parrafos: [
          'Las seis posiciones. Todas las cosas tienen una, y se la pusieron al nacer, así que están en orden, de la 0 a la 5.',
        ],
      },
      {
        titulo: 'De la patada no se entera',
        parrafos: [
          'La posición del barril sigue en el lugar 2, y [la velocidad](almacenes/velocidad/nueva) se ha escrito en otro almacén. En las tablas, estos 8 bytes han ido de la B a la A.',
        ],
      },
      {
        titulo: 'El problema del orden',
        parrafos: [
          'Las velocidades van 1, 3, 5, 2. Al moverlas, [se viene aquí a por la posición de cada una](caso:avanzar), y se va hacia delante y hacia atrás. Con seis cosas no se nota. Con un millón, casi cada salto acaba en la memoria, y mover una cuesta 32 ns. Con las tablas, 1,2.',
        ],
      },
      {
        titulo: 'Cómo se arregla',
        parrafos: [
          'Poniendo en los dos almacenes, al principio y en el mismo orden, a las que tienen las dos cosas. EnTT lo llama grupo. Entonces no hay saltos, y cada vez que una entra o sale hay que mover su posición y su velocidad.',
        ],
      },
      {
        titulo: 'El orden de nacer tampoco dura',
        parrafos: [
          'En cuanto [se rompe el barril](caso:se-rompe-el-barril), su hueco lo tapa la última, la de la flecha, y quedan 0, 1, 5, 3, 4.',
        ],
      },
    ],
  },
};
