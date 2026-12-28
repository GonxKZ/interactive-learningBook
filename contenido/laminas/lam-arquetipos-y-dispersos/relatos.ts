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
          'Las seis cosas de la sala están repartidas según lo que lleva cada una. Los duendes y el barril que rueda tienen los mismos cuatro componentes y comparten [la A](tablas/duendes), mientras que el tonel, que no se mueve, se ha quedado en [la B](tablas/barriles). La flecha está en [la C](tablas/flechas), porque no tiene vida, y el árbol en [la D](tablas/arboles), con su posición y su dibujo.',
        ],
      },
      {
        titulo: 'Los huecos que había antes',
        parrafos: [
          'Con un array por componente y un sitio reservado para cada entidad, el árbol tenía 8 bytes de velocidad que no usaba nadie, y había que mirar una por una cuáles de los datos valían. En una tabla con columna de velocidades la tienen todas las filas, así que no sobra ningún byte ni queda nada que comprobar.',
        ],
      },
      {
        titulo: 'Se pregunta una vez por tabla',
        parrafos: [
          'Quien mueve las cosas pide posición y velocidad, y con eso ya sabe que [le valen la A y la C](caso:avanzar) y que las otras dos no hay que abrirlas. Dentro de una tabla no vuelve a preguntar, aunque tenga mil filas. A [quien dibuja](caso:dibujar) le valen las cuatro.',
        ],
      },
      {
        titulo: 'Nacen cuando alguien las estrena',
        parrafos: [
          'La C no existía hasta que [dispararon la primera flecha](caso:una-flecha-nueva), que fue la primera cosa con esos tres componentes y ninguno más. En un juego hay unas cuantas combinaciones, y casi todas aparecen al cargar la partida.{flecs «Caching: what is it?»}',
        ],
      },
      {
        titulo: 'Muchas tablas y casi vacías',
        parrafos: [
          'Si cada cosa lleva algo distinto de las demás, acaba habiendo una tabla para cada una, y el bucle se pasa el tiempo saltando de una a otra en vez de bajar por columnas largas. Caini lo llama fragmentación, y para él es el mayor inconveniente de guardar así las cosas.{caini «Archetypes»}',
        ],
      },
    ],
  },

  'tablas/duendes': {
    apartados: [
      {
        parrafos: [
          'Las dos primeras filas son las de los duendes 1 y 3, y la tercera, la del [barril que rueda](tablas/duendes/nueva). En cada una hay 8 bytes de posición, 8 de velocidad, 4 de vida y 16 de dibujo, que hacen 36.',
        ],
      },
      {
        titulo: 'La fila no está escrita en ninguna parte',
        parrafos: [
          'Cada columna es un array aparte, con todas las posiciones seguidas en un sitio de la memoria y todas las velocidades seguidas en otro. Los dados de una misma fila se han dibujado juntos para que se vea de quién son, pero lo único que los une es un número. El duende 3 está en la fila 1, así que sus datos son los que haya en el lugar 1 de los cuatro arrays.',
        ],
      },
      {
        titulo: 'Cuatro filas por línea de caché',
        parrafos: [
          'Al [avanzar un fotograma](caso:avanzar) se baja a la vez por la columna de las posiciones y por la de las velocidades, que van en el mismo orden, y no hay que buscar nada. Son 16 bytes por fila. En una línea de caché caben 64, y sale a una línea por cada cuatro filas, que es lo que se mide en el programa del capítulo. La vida y el dibujo están en otros dos arrays y no se tocan.',
        ],
      },
      {
        titulo: 'El orden de hoy no vale mañana',
        parrafos: [
          'Cuando [el duende 1 se duerme](caso:se-duerme-un-duende) deja de tener velocidad y se muda a [la B](tablas/barriles). Su fila era la primera, y para que no quede un hueco sube a ella la última, de manera que el barril, que era el tercero, pasa a ser el primero. Por eso [la lista de los sitios](sitio) se corrige en cada mudanza.',
        ],
      },
    ],
  },

  'tablas/duendes/nueva': {
    apartados: [
      {
        parrafos: [
          'Un barril que rueda lleva lo mismo que un duende, y para la tabla no hay más diferencia. Su fila es la 2, la que ha estrenado con la patada.',
        ],
      },
      {
        titulo: 'Lo que trae y lo que se escribe aquí',
        parrafos: [
          'De [su tabla de antes](tablas/barriles) [se copian](caso:la-patada) los 8 bytes de la posición, los 4 de la vida y los 16 del dibujo, 28 en total. Los 8 de la velocidad se escriben por primera vez, porque allí no la tenía.',
        ],
      },
      {
        titulo: 'Detrás de la última, mientras quepa',
        parrafos: [
          'Se añade al final para no apartar a ningún duende. De vez en cuando el array se queda sin sitio, y entonces hay que pedir otro más grande y copiar todas las filas. Esa copia no está en los números de esta página.',
        ],
      },
      {
        titulo: 'Rodar un momento sale caro',
        parrafos: [
          'Cuando [se para](caso:se-para) pierde la velocidad y vuelve a la B con otros 28 bytes, y después de la ida y la vuelta tiene los mismos datos que al principio, en otra fila. Una cosa que arrancase y se parase en cada fotograma estaría siempre de mudanza. A esa le conviene quedarse aquí, con la velocidad a cero.',
        ],
      },
      {
        titulo: 'Le toca tapar los huecos de los demás',
        parrafos: [
          'Es la última, y por eso es la que se mueve cuando se va otra. [Si se va el duende 1](caso:se-duerme-un-duende), sube a la primera fila, y como en esta tabla hay cuatro columnas viajan las cuatro, 36 bytes.',
        ],
      },
    ],
  },

  'tablas/barriles': {
    apartados: [
      {
        parrafos: [
          'Aquí van las cosas que se rompen y no se mueven, con posición, vida y dibujo. Antes de la patada eran dos, el barril en la fila 0 y el tonel en la 1.',
        ],
      },
      {
        titulo: 'No hay columna de velocidades',
        parrafos: [
          'Ni siquiera hay dónde poner un cero. Por eso [quien mueve las cosas](caso:avanzar) no pasa nunca por esta tabla, y por eso también, para darle velocidad a una de sus filas, hay que [llevársela a otra](tablas/duendes/nueva).',
        ],
      },
      {
        titulo: 'Quien vuelve no recupera su fila',
        parrafos: [
          'El que se va deja [un hueco](tablas/barriles/hueco) que se tapa enseguida, y el que llega se pone detrás del último. El barril estaba en la fila 0, y [al pararse](caso:se-para) acaba en la 1.',
        ],
      },
      {
        titulo: 'Con cero filas sigue en la lista',
        parrafos: [
          '[Si se rompen el barril y el tonel](caso:se-rompe-el-barril), la tabla se queda vacía, pero no se borra. El bucle que llega a ella da cero vueltas, y cuando nazca otro barril ya estará hecha. Flecs pone las vacías en una lista aparte, porque un juego puede tener muchas y se perdería tiempo pasando por ellas.{flecs «Empty archetype optimization»}',
        ],
      },
    ],
  },

  'tablas/barriles/hueco': {
    apartados: [
      {
        parrafos: [
          'El barril se ha ido de la fila 0, y sus datos siguen escritos en ella: 8 bytes en la columna de las posiciones, 4 en la de las vidas y 16 en la de los dibujos. Ya no son de nadie.',
        ],
      },
      {
        titulo: 'El bucle dibujaría un barril que no está',
        parrafos: [
          'Va de la primera fila a la última y se cree todo lo que encuentra. Se podría marcar la fila como vacía, pero entonces habría que mirar la marca en todas, y para no tener que mirar nada se habían hecho [las tablas](tablas).',
        ],
      },
      {
        titulo: 'Se mueve una fila, no 999',
        parrafos: [
          'Lo tapa [la última](tablas/barriles/tonel), y [son 28 bytes](caso:la-patada) tanto si la tabla tiene dos filas como si tiene dos mil. También valdría subir un puesto a todas las de detrás, que así conservarían el orden, pero en una tabla de mil filas serían 999 × 28 = 27 972 bytes cada vez que se fuera la primera.',
        ],
      },
      {
        titulo: 'A veces no llega a haberlo',
        parrafos: [
          'Detrás del último no hay nadie a quien mover. Por eso [la patada al tonel](caso:la-patada-al-tonel) cuesta 28 bytes y la del barril, 56.',
        ],
      },
    ],
  },

  'tablas/barriles/tonel': {
    apartados: [
      {
        parrafos: [
          'Al tonel no le ha dado nadie, y aun así [sus 28 bytes cambian de sitio](caso:la-patada). Era la última fila de la tabla y ahora es la primera, porque el barril ha dejado libre la suya.',
        ],
      },
      {
        titulo: 'Apuntarse su dirección no sirve',
        parrafos: [
          'Quien se hubiera guardado la dirección de la vida del tonel seguiría apuntando a la fila 1, que ya no es de nadie y donde aún se leen los puntos de antes. Puede leerlos y hasta restarles algo sin que el programa se queje, igual que [cuando nadie corrige su casilla](caso:sin-corregir). De cada cosa se guarda el número, y cada vez que hace falta se mira [dónde está](sitio).',
        ],
      },
      {
        titulo: 'La mitad de la patada es suya',
        parrafos: [
          'De los 56 bytes, 28 los pone él, y si las filas fueran más anchas pagaría más. Con un dibujo de 64 bytes en vez de 16, cada fila sería de 76, y mover al barril de tabla costaría 152.',
        ],
      },
      {
        titulo: 'La misma patada, cuando es para él',
        parrafos: [
          '[Se va con los duendes](caso:la-patada-al-tonel) y no deja nada que tapar. El cambio es el mismo y la tabla también. Cuesta la mitad porque estaba el último.',
        ],
      },
    ],
  },

  'tablas/arboles': {
    apartados: [
      {
        parrafos: [
          'Una tabla para un árbol solo, con su posición y su dibujo, parece mucho. Si fuera un bosque de diez mil seguiría siendo una, con 24 bytes por árbol y 240 000 en total, repartidos en dos columnas y sin ninguna velocidad por en medio.',
        ],
      },
      {
        titulo: 'Quién la abre',
        parrafos: [
          'El sistema que dibuja, que pide posición y dibujo. [Le valen las cuatro tablas](caso:dibujar), porque a una tabla se le pide que tenga por lo menos esas columnas, y que tenga más da igual.{caini «Archetypes»} En cambio, [el que mueve](caso:avanzar) la deja cerrada.',
        ],
      },
      {
        titulo: 'Un árbol que se pueda quemar',
        parrafos: [
          'Le haría falta vida, y al ponérsela se iría a [la B](tablas/barriles) con el tonel, y esta tabla se quedaría vacía. No habría que escribir ninguna clase nueva para los árboles que arden.',
        ],
      },
    ],
  },

  'tablas/flechas': {
    apartados: [
      {
        parrafos: [
          'La flecha tiene posición, velocidad y dibujo, que son 32 bytes. Vida no lleva, porque a una flecha no hay quien la mate, y como nadie más tiene solo esas tres cosas, está sola.',
        ],
      },
      {
        titulo: 'Con los duendes la contarían como herida',
        parrafos: [
          'Se mueve igual que ellos, y al sistema que mueve le daría lo mismo encontrarla en [la A](tablas/duendes). Pero allí hay una columna de vida, y en su fila habría que escribir algún número. El sistema que cuenta heridos lo leería como el de cualquiera.',
        ],
      },
      {
        titulo: 'Al nacer una tabla hay que avisar',
        parrafos: [
          '[Con el primer disparo](caso:una-flecha-nueva) se crea la tabla y se avisa a las consultas a las que les vale, la de mover y la de dibujar, para que la apunten en su lista. Con la segunda flecha ya no hay que avisar a nadie.',
          'En el dibujo nace con los tres componentes puestos. Si se los pusieran de uno en uno pasaría antes por la tabla de solo posición y por la de posición y velocidad, y serían dos mudanzas para acabar en el mismo sitio.',
        ],
      },
      {
        titulo: 'Un salto no se nota, y mil sí',
        parrafos: [
          'El bucle de mover [acaba con la A y salta aquí](caso:avanzar) para una sola fila. Si hubiera mil tablas como esta, daría un salto por cada cosa que mueve.',
        ],
      },
    ],
  },

  sitio: {
    apartados: [
      {
        parrafos: [
          'El resto del juego solo conoce a cada cosa por su número, y esta lista es la que dice dónde están sus datos. En la casilla 2, la del barril, pone A 2, tabla A y fila 2.',
        ],
      },
      {
        titulo: 'El número no cambia y la fila sí',
        parrafos: [
          'Un misil persigue al barril y se ha guardado un 2. Mientras vuela, el barril puede cambiar de tabla las veces que quiera, porque el misil [viene aquí cada vez](caso:buscar), lee la casilla y va derecho a la fila. Sin la lista tendría que buscarlo por las cuatro [tablas](tablas).',
        ],
      },
      {
        titulo: 'La casilla que se olvida',
        parrafos: [
          '[Con la patada](caso:la-patada) hay que corregir dos, la del barril y la de [quien ha tapado su hueco](tablas/barriles/tonel), aunque [si se va el último](caso:la-patada-al-tonel) basta con la suya. La segunda es una sola línea, `sitio[ultima] = {origen, fila}`. Sin ella el barril se encuentra bien, y el fallo le sale a quien no ha tocado nada: [el tonel deja de notar los golpes](caso:sin-corregir), y en cuanto el barril vuelve a la B los empieza a notar él.',
          'La biblioteca de GCC puede comprobar los índices de los vectores si se compila con `-D_GLIBCXX_ASSERTIONS`. Entonces el programa se para en el primer golpe, porque la fila 1 se sale de la columna. El segundo no lo detecta, porque esa fila ya existe y es de otro.',
        ],
      },
      {
        titulo: 'Números que se vuelven a usar',
        parrafos: [
          'Si [el barril se rompe](caso:se-rompe-el-barril), la casilla 2 queda libre y le tocará a lo próximo que nazca, que puede ser un globo. Para que el misil no se vaya detrás del globo, el número lleva además una versión, que sube cada vez que la casilla cambia de dueño.',
        ],
      },
    ],
  },

  almacenes: {
    apartados: [
      {
        parrafos: [
          'Las mismas seis cosas, ordenadas al revés. En vez de juntar todo lo de cada una, hay un almacén para cada componente, y en él van seguidos los valores de quienes lo tienen. El número que lleva cada dado dice de quién es.',
        ],
      },
      {
        titulo: 'La velocidad y la posición no se conocen',
        parrafos: [
          'En [las tablas](tablas) están en la misma fila y se mudan juntas. Aquí, ponerle velocidad al barril es añadir un dato al almacén de las velocidades, y [los otros tres se quedan como estaban](caso:la-patada).',
        ],
      },
      {
        titulo: 'Nacer son tres apuntes',
        parrafos: [
          '[Una flecha nueva](caso:una-flecha-nueva) lleva tres componentes, y cada uno va al final de su almacén. Que nadie hubiera tenido antes justo esos tres da igual, porque aquí no hay combinaciones que crear.',
        ],
      },
      {
        titulo: 'Romperse cuesta lo mismo en los dos sitios',
        parrafos: [
          'Lo barato era cambiar un componente sin mover los demás, y cuando algo desaparece se van todos. [El barril roto](caso:se-rompe-el-barril) deja un hueco en cada uno de los tres almacenes en los que estaba, y el último de cada almacén tapa el suyo. Se copian 8, 4 y 16 bytes, los mismos 28 que al otro lado.',
        ],
      },
      {
        titulo: 'Seis veces más líneas de caché',
        parrafos: [
          'Un sistema que quiere dos componentes recorre el almacén más corto, y por cada entidad pregunta en el otro,{caini «Independent sparse sets»} como se ve [al avanzar un fotograma](caso:avanzar). Con 10 000 entidades, el programa del capítulo trae 1,51 líneas de caché por cada una que mueve. Con las tablas son 0,25.',
        ],
      },
    ],
  },

  'almacenes/velocidad': {
    apartados: [
      {
        parrafos: [
          'Van en el orden en que han ido llegando, que es el de los duendes 1 y 3, la flecha y, desde la patada, el barril. Al árbol y al tonel, que no se mueven, no se les guarda ningún sitio.',
        ],
      },
      {
        titulo: 'Con los valores solos no se sabría a quién mover',
        parrafos: [
          'Por eso son dos arrays que van a la par, uno con las velocidades y otro con los números de sus dueños. En el dibujo es el número que lleva escrito cada dado. Para sumarlas todas bastaría con el primero.',
        ],
      },
      {
        titulo: 'El viento las recorre sin preguntar',
        parrafos: [
          'Cambia todas las velocidades y no necesita nada más, así que va de la primera a la última de un tirón. [Quien mueve las cosas](caso:avanzar) necesita además [las posiciones](almacenes/posicion), que están en otro orden, y por cada velocidad tiene que ir a buscar la suya.',
        ],
      },
      {
        titulo: '8 bytes donde las tablas mueven 64',
        parrafos: [
          'Al [dormirse el duende 1](caso:se-duerme-un-duende) se borra su velocidad y la última ocupa el sitio. Es lo único que se copia, porque la vida y el dibujo del duende están en otros almacenes y allí siguen. En las tablas, el mismo cambio se lleva los 28 bytes que le quedan a él y los 36 de la fila que tapa su hueco.',
        ],
      },
      {
        titulo: 'Guardarse la dirección de una',
        parrafos: [
          'EnTT reparte este array en páginas, y añadir una velocidad no mueve las que ya había. Al borrar sí se mueve la última, aunque a quien no le convenga se le deja pedir que el hueco se quede sin tapar.{entt «Pointer stability»}',
        ],
      },
    ],
  },

  'almacenes/velocidad/nueva': {
    apartados: [
      {
        parrafos: [
          'De este lado de la página, [la patada](caso:la-patada) son estos 8 bytes en el lugar 3, con el número del barril, y una casilla en [la lista de los lugares](almacenes/lugar). No se copia nada que ya estuviera escrito.',
        ],
      },
      {
        titulo: 'La misma velocidad, 56 bytes más cara',
        parrafos: [
          'También está en [la fila nueva de la A](tablas/duendes/nueva). Para poder ponerla allí ha habido que copiar los 28 bytes del barril y los 28 del tonel.',
        ],
      },
      {
        titulo: 'Un orden que no le importa a nadie',
        parrafos: [
          'Va al final porque es donde no hay que apartar a ninguna, y si la patada se la hubiera llevado [el tonel](caso:la-patada-al-tonel), la suya habría caído en este mismo lugar. El orden solo empieza a contar [si se pide un grupo](caso:con-un-grupo), porque entonces las posiciones tienen que ir en el mismo que las velocidades.',
        ],
      },
      {
        titulo: 'Cambia de lugar sin que el barril se entere',
        parrafos: [
          'Si [el barril se para](caso:se-para) se borra, y como es la última no deja hueco. Si quien pierde la suya es otro, sube a ocupar su lugar. Al [dormirse el duende 1](caso:se-duerme-un-duende) pasa del 3 al 0, y el barril sigue rodando igual.',
        ],
      },
    ],
  },

  'almacenes/lugar': {
    apartados: [
      {
        parrafos: [
          'Se parece a [la lista de las tablas](sitio), con una casilla por entidad, pero aquella es una para todo y de estas hay una en cada almacén. Esta es la de las velocidades. En la casilla del barril pone 3, el lugar en el que está la suya, y donde hay una raya es que no tiene.',
        ],
      },
      {
        titulo: 'Dos preguntas y una sola lectura',
        parrafos: [
          'Si el barril tiene velocidad y dónde está [se contesta mirando la misma casilla](caso:buscar). Con el árbol basta la raya para dejarlo y pasar a otra cosa.',
        ],
      },
      {
        titulo: 'Del dueño al lugar, y del lugar al dueño',
        parrafos: [
          'En [las velocidades](almacenes/velocidad), por el lugar se sabe de quién es cada una, y aquí es al revés, así que las dos listas tienen que decir lo mismo. Si en el lugar 3 está la del 2, en la casilla 2 tiene que poner 3. [Al borrar una de en medio](caso:se-duerme-un-duende) se corrigen dos casillas, la de quien la pierde y la de quien ocupa su lugar.',
        ],
      },
      {
        titulo: 'Una corona y 200 000 casillas',
        parrafos: [
          'La lista va por número de entidad, aunque casi ninguna tenga el componente. Si en un juego hay 200 000 y la única corona la lleva la última, el almacén de las coronas guarda un valor y 200 000 casillas, que a 4 bytes cada una son 800 000. EnTT la parte en páginas para no gastar tanto.{entt «Storage»}',
        ],
      },
    ],
  },

  'almacenes/posicion': {
    apartados: [
      {
        parrafos: [
          'Las seis cosas tienen posición, y se la pusieron al nacer, así que están en orden, de la 0 a la 5.',
        ],
      },
      {
        titulo: 'La patada no llega hasta aquí',
        parrafos: [
          'La del barril sigue en el lugar 2, porque [su velocidad](almacenes/velocidad/nueva) se ha escrito en otro almacén. En las tablas, estos mismos 8 bytes han ido de la B a la A.',
        ],
      },
      {
        titulo: 'Hacia delante y hacia atrás',
        parrafos: [
          'Las velocidades van 1, 3, 5, 2, y [al mover](caso:avanzar) se viene a por la posición de cada una en ese orden. Con seis cosas no se nota. Con un millón, las posiciones ocupan 8 millones de bytes y no caben en las cachés más cercanas, de modo que los saltos van a buscarlas lejos y mover una cuesta 32 ns. Con las tablas son 1,2.',
        ],
      },
      {
        titulo: 'Ponerlas en el orden de las velocidades',
        parrafos: [
          'A EnTT se le puede pedir un grupo, que mantiene a las que tienen las dos cosas al principio de los dos almacenes y en el mismo orden.{entt «Full-owning groups»} [Entonces se baja por los dos a la vez](caso:con-un-grupo), sin preguntas y sin saltos, y en el programa del capítulo salen las mismas 0,25 líneas que con las tablas. A cambio, cada vez que una entra o sale hay que recolocar sus dos datos, que con la patada son 16 bytes.',
        ],
      },
      {
        titulo: 'El orden de nacer tampoco dura',
        parrafos: [
          'En cuanto [se rompe el barril](caso:se-rompe-el-barril), su hueco lo tapa la última, la de la flecha, y quedan 0, 1, 5, 3, 4. Con los dibujos pasa lo mismo, y por eso [quien dibuja](caso:dibujar) los sigue encontrando en el mismo orden que las posiciones.',
        ],
      },
    ],
  },
};
