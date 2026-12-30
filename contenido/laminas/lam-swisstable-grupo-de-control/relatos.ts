/**
 * Lo que se lee de cada pieza. Los bytes, los grupos y los saltos son los que salen de `swisstables/suiza.hpp` con esas
 * claves. Las medias son las de `swisstables/suiza`, y los tiempos, los de `swisstables/ciclos`. Lo demás se puede rehacer
 * con lápiz.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  abseil: 'abseil-2026-swisstables',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  hash: {
    apartados: [
      {
        parrafos: [
          'Un número de 64 bits que se calcula a partir de la clave. El de la 7 acaba en 1111011 y el de la 8 en 0101100, y aunque las dos claves van seguidas, sus números no se parecen.',
        ],
      },
      {
        titulo: 'Antes se tiraban cuarenta y cuatro bits',
        parrafos: [
          'Con sondeo lineal el hash solo elige la casilla. En una tabla de un millón bastan veinte bits, y como los demás no se usan para nada, después hay que ir leyendo claves hasta dar con la buscada o con un hueco. En el programa del capítulo, con la tabla a siete octavos, saber que una clave no está costaba leer casi treinta y dos.',
        ],
      },
      {
        titulo: 'En dos trozos',
        parrafos: [
          'Aquí se aprovechan los 64 bits.{abseil «Metadata Layout»} Los 57 de arriba son [H1](hash/h1), que elige [el grupo](grupos), y los 7 de abajo son [H2](hash/h2), que se guarda en la tabla y sirve para descartar. Con los dos [se encuentra la 7](caso:acierto) leyendo una sola clave de las once.',
        ],
      },
      {
        titulo: 'Una cuenta que mezcle bien',
        parrafos: [
          'Un cambio pequeño en la clave se tiene que notar en todos los bits del resultado.{abseil «Metadata Layout»} En la biblioteca de GCC el hash de un entero es el propio entero, y aquí no serviría, porque con las claves 1, 2, 3 y siguientes, cada 128 seguidas querrían el mismo grupo, donde caben dieciséis. Si van de 128 en 128, los siete bits de abajo son siempre cero, y entonces [no se descarta nada](caso:todos-iguales).',
        ],
      },
      {
        titulo: 'Se calcula una vez y se tira',
        parrafos: [
          'En cada búsqueda se saca el de la clave que se busca, y al acabar ya no hace falta. Cuando la tabla [crece](caso:crecer) hay que volver a calcular el de todas las claves que tiene, porque de cada uno solo se habían guardado siete bits.',
        ],
      },
      {
        titulo: 'Dos claves con el mismo número',
        parrafos: [
          'Puede ocurrir, porque un texto tiene los bytes que quiera y todos acaban en 64 bits. Que dos hash sean iguales no dice que las claves lo sean, y por eso lo último que se hace siempre es [comparar la clave entera](casillas/candidata).',
        ],
      },
    ],
  },

  'hash/h1': {
    apartados: [
      {
        parrafos: [
          'Los 57 bits de arriba. Dicen en qué [grupo](grupos) se empieza a buscar, y para eso se usan solo los últimos, los que hagan falta para numerar los grupos que haya.',
        ],
      },
      {
        titulo: 'Con cuatro grupos bastan dos bits',
        parrafos: [
          'El H1 de la 59 acaba en 01, y la 59 [quiere el grupo 1](caso:grupo-lleno). La tabla de las once claves tiene un solo grupo, así que no hace falta mirar ninguno y todas van al 0.',
          'La cuenta que se hace es dividir entre el número de grupos y quedarse con el resto, pero como los grupos son siempre una potencia de dos, el resto son los bits de abajo y se sacan con un AND, sin dividir nada.',
        ],
      },
      {
        titulo: 'Dentro del grupo no hay sitio fijo',
        parrafos: [
          'La clave [se queda con la primera casilla libre](caso:meter) de las dieciséis, y no importa cuál sea, porque al buscarla se miran todas de una vez.',
        ],
      },
      {
        titulo: 'El doble de grupos, un bit más',
        parrafos: [
          'Al pasar de un grupo a dos se mira el último bit de H1, y de las catorce claves [cuatro se quedan en el 0 y diez van al 1](caso:crecer). Como H1 no se había guardado en ninguna parte, hay que volver a sacarlo de cada clave.',
        ],
      },
      {
        titulo: 'Todas al mismo grupo',
        parrafos: [
          'Si saliera siempre el mismo H1, las claves llenarían un grupo, después otro y después otro, siempre en el mismo orden, y quien buscara una que no está tendría que pasar por todos los que hubiera llenos. El programa del capítulo lo hace a propósito con 3072 claves, y en cada una de esas búsquedas recorre 193 grupos.',
        ],
      },
    ],
  },

  'hash/h2': {
    apartados: [
      {
        parrafos: [
          'Los 7 bits de abajo del hash. El de la 7 es 1111011, que en hexadecimal se escribe 7b, y se guarda en [el byte de control](control/con-clave) de la casilla donde entra la clave.',
        ],
      },
      {
        titulo: 'Descartar sin leer',
        parrafos: [
          'Al buscar se compara el H2 de la que se busca con los que hay en la tabla. Si son distintos, las claves también lo son y [no hace falta abrir la casilla](caso:fallo). Si son iguales hay que mirar.',
        ],
      },
      {
        titulo: 'Coincidir no es ser la misma',
        parrafos: [
          'Con siete bits hay 128 valores, así que una clave cualquiera tiene el mismo H2 que la buscada una vez de cada 128. [A la 12 le pasa con la 2](caso:coincide-y-no-es). En un grupo con catorce claves se abre una casilla para nada, de media, cada nueve búsquedas.',
          'También puede haber dos iguales dentro del mismo grupo. [La 1 y la 6](caso:dos-unos) tienen 35 las dos, y no se estropea nada, porque se miran una detrás de otra.',
        ],
      },
      {
        titulo: 'Por qué siete',
        parrafos: [
          'Un byte tiene ocho bits, y el octavo se gasta en decir si en la casilla hay clave.{abseil «Metadata Information»} Con seis coincidirían el doble de claves, y con cinco, el cuádruple.',
        ],
      },
      {
        titulo: 'Dos trozos que no se pisan',
        parrafos: [
          'Para H2 servirían otros siete bits cualesquiera, pero no los que han elegido el grupo, porque todas las claves que quieren el mismo grupo tendrían también el mismo H2 y no se podrían distinguir con él.',
        ],
      },
      {
        titulo: 'Cuando no distingue',
        parrafos: [
          'Hay funciones hash que con ciertas claves dejan esos siete bits a cero. Entonces [los once bytes son iguales](caso:todos-iguales) y hay que leer las once claves. En el programa del capítulo, con la tabla a tres cuartos, una búsqueda que falla lee así 13,23 claves, mientras que con una función que mezcla bien lee 0,09.',
        ],
      },
    ],
  },

  grupos: {
    apartados: [
      {
        parrafos: [
          'La tabla entera, repartida de dieciséis en dieciséis casillas. Cada grupo tiene [sus bytes de control](control) y [sus casillas](casillas), y se mira de una vez. Los cuadritos dicen cuáles están ocupadas.',
        ],
      },
      {
        titulo: 'Por qué dieciséis',
        parrafos: [
          'Un registro de 128 bits tiene sitio para dieciséis bytes, y basta con uno por casilla. Esos registros los tienen todos los procesadores x86-64.',
        ],
      },
      {
        titulo: 'Cuando una clave no cabe',
        parrafos: [
          'A unos grupos los quieren más claves que a otros. [La 59 llega al suyo](caso:grupo-lleno), que ya tiene dieciséis, y se va a otro, así que quien la busque después [tiene que dar los mismos saltos](caso:paso-de-largo).',
          'El primer salto es de un grupo, el segundo de dos y el tercero de tres. Con cuatro grupos, empezando por el 1, se pasa por el 1, el 2, el 0 y el 3, y siempre que el número de grupos sea una potencia de dos se pasa por todos antes de repetir.',
        ],
      },
      {
        titulo: 'Tramos de grupos llenos',
        parrafos: [
          'Si se pasara siempre al de al lado, un grupo lleno le mandaría al siguiente lo que no le cabe, y ese se llenaría antes y mandaría todavía más al que viene detrás, hasta dejar varios llenos seguidos.',
        ],
      },
      {
        titulo: 'A siete octavos, la tabla crece',
        parrafos: [
          'Con un solo grupo, eso son catorce claves, y [la decimoquinta](caso:crecer) hace pedir una tabla con el doble de casillas, en la que las catorce se vuelven a meter una a una. Al hacer la cuenta, las [borradas](control/borrada) valen como ocupadas.',
        ],
      },
      {
        titulo: 'Lo que cuesta llenarla tanto',
        parrafos: [
          'Con la tabla a siete octavos están llenos el 47,2 % de los grupos, y una búsqueda que falla mira 2,12 de media. Recién crecida, con la mitad de claves, mira uno solo.',
        ],
      },
    ],
  },

  control: {
    apartados: [
      {
        parrafos: [
          'Dieciséis bytes seguidos, uno por casilla y en el mismo orden. Es lo primero que se lee de un grupo y, muchas veces, lo único.',
        ],
      },
      {
        titulo: 'Con clave, vacía o borrada',
        parrafos: [
          'Cada byte dice si en su casilla [hay una clave](control/con-clave), si está [vacía](control/vacia) o si está [borrada](control/borrada).{abseil «Metadata Information»} En la fila van con dos cifras hexadecimales, y delante del todo hay uno de cada, escrito bit a bit.',
        ],
      },
      {
        titulo: 'Por qué van aparte',
        parrafos: [
          'Si cada byte estuviera al lado de su pareja, para reunir los dieciséis habría que recorrer las dieciséis casillas, que son cuatro líneas de caché. Juntos ocupan 16 bytes y se cargan en un registro de una vez, y en una línea de 64 van los de cuatro grupos.',
        ],
      },
      {
        titulo: 'Buscar no los cambia',
        parrafos: [
          'Al [meter una clave](caso:meter) se escribe el suyo, y al [quitarla](caso:quitar) se vuelve a escribir. Lo demás son lecturas.',
        ],
      },
      {
        titulo: 'Las vacías también lo llevan',
        parrafos: [
          'Con parejas de 16 bytes cada casilla gasta 17. Repartido entre las claves que hay, salen unos 19 bytes por clave con la tabla a siete octavos, y 39 cuando acaba de crecer.',
        ],
      },
      {
        titulo: 'Gana cuando la clave no está',
        parrafos: [
          '[Se descarta el grupo entero](caso:fallo) y no se lee ninguna pareja. En el programa del capítulo, con una tabla grande y a siete octavos, se tarda la mitad que con sondeo lineal.',
          'Si la clave está hay que leer dos sitios, los bytes y después la casilla, y la segunda lectura no puede empezar hasta que la primera ha dicho cuál es. Ahí, en la tabla grande, el sondeo lineal es más rápido, porque suele acabar en la primera línea que lee.',
        ],
      },
    ],
  },

  'control/con-clave': {
    apartados: [
      {
        parrafos: [
          'Empieza por 0, y los otros siete bits son [el H2](hash/h2) de la clave que hay en esa casilla. El de la casilla 6, donde está la 7, es 0 1111011, que en hexadecimal es 7b.',
        ],
      },
      {
        titulo: 'Distinto descarta, igual no confirma',
        parrafos: [
          'Si no es igual que el buscado, la clave de esa casilla tampoco lo es. Si es igual, solo se sabe que puede ser. [El de la 2 es 6b](caso:coincide-y-no-es), el mismo que tendría la 12, y hasta que no se abre la casilla no se distinguen.',
        ],
      },
      {
        titulo: 'Sigue igual aunque la tabla crezca',
        parrafos: [
          'Se escribe cuando [entra la clave](caso:meter), con el H2 que acaba de salir de su hash. En una tabla más grande [vale lo mismo](caso:crecer), porque H2 no depende de cuántos grupos haya.',
        ],
      },
      {
        titulo: 'Por qué no se guarda el hash entero',
        parrafos: [
          'Con los 64 bits casi nunca habría que abrir una casilla para nada. A cambio, cada una pasaría de 17 bytes a 24, y como en el registro de 128 bits solo cabrían dos hash, la tabla se miraría de dos en dos.',
        ],
      },
    ],
  },

  'control/vacia': {
    apartados: [
      {
        parrafos: [
          'Vale 80 en hexadecimal, que son un 1 y siete ceros. En su casilla todavía no ha entrado ninguna clave, o había una y [se quitó sin peligro](caso:quitar).',
        ],
      },
      {
        titulo: 'Quien busca puede parar',
        parrafos: [
          'Una clave se queda en la primera casilla libre del grupo que quiere. Por eso, si todavía hay una vacía, nadie ha tenido que irse a otro, y la que se busca o está aquí o no está en la tabla. [Con la 13 se acaba así](caso:fallo), después de leer dieciséis bytes. Cuando no queda ninguna vacía, la búsqueda [sigue en otro grupo](caso:paso-de-largo).',
        ],
      },
      {
        titulo: 'Se busca igual que un H2',
        parrafos: [
          'Se hacen [dieciséis copias](buscado) de 80, se comparan con el grupo y se mira si [la máscara](mascara) es cero. Da lo mismo cuántos unos tenga, porque con uno basta.',
        ],
      },
      {
        titulo: 'Por qué 80',
        parrafos: [
          'El byte de una clave empieza siempre por 0 y va de 00 a 7f. Como 80 empieza por 1, no se puede confundir con ninguna.',
        ],
      },
      {
        titulo: 'Escrito donde no se debe',
        parrafos: [
          'Si se pone en un grupo que ha estado lleno, [se pierden claves que siguen en la tabla](caso:vaciar-sin-mirar). En esos hay que escribir [el de borrada](control/borrada).',
        ],
      },
    ],
  },

  'control/borrada': {
    apartados: [
      {
        parrafos: [
          'Vale fe, que en bits es 1 1111110. En su casilla hubo una clave y ya no está. A esta marca también se la llama lápida.',
        ],
      },
      {
        titulo: 'La 59 se quedaría perdida',
        parrafos: [
          'Quería el grupo 1, lo encontró lleno y [se fue al 2](caso:grupo-lleno). Después se quita la 9, que estaba en el 1. Si en su byte se escribiera 80, quien buscara la 59 vería una casilla vacía en el grupo 1 y [se pararía ahí](caso:vaciar-sin-mirar), con la 59 en el de al lado.',
        ],
      },
      {
        titulo: 'Ni vacía ni ocupada',
        parrafos: [
          'Como no es 80, [la búsqueda no se para en ella](caso:quitar-de-uno-lleno), y como empieza por 1, igual que las vacías, otra clave [la puede ocupar](caso:ocupar-una-borrada).{abseil «Metadata Lookup»}',
        ],
      },
      {
        titulo: 'Cuándo se puede dejar vacía otra vez',
        parrafos: [
          'Mientras en el grupo quede alguna [vacía](control/vacia) [basta con escribir 80](caso:quitar). Las vacías se gastan al meter claves, y al quitar solo se recupera una si queda otra, así que, gastada la última, no vuelve a haber ninguna hasta que se rehaga la tabla. Que haya una quiere decir que el grupo no se ha llenado nunca y que nadie ha pasado de largo.',
          'En el programa del capítulo, con la tabla a 0,4375, deja marca el 3,9 % de los borrados. A 0,75, más de la mitad.',
        ],
      },
      {
        titulo: 'Ocupa sitio como una clave',
        parrafos: [
          'Al contar si la tabla está llena vale como una más, y las búsquedas que pasan por un grupo con borradas y sin vacías tienen que seguir en otro. Cuando se juntan muchas hay que rehacer la tabla, y en la nueva no queda ninguna.',
        ],
      },
    ],
  },

  buscado: {
    apartados: [
      {
        parrafos: [
          'Un registro de 128 bits con el mismo byte repetido dieciséis veces. Las copias están detrás de los bytes de control, una por casilla.',
        ],
      },
      {
        titulo: 'Para qué tantas',
        parrafos: [
          'El procesador tiene una instrucción que compara dos registros byte a byte, el primero con el primero, el segundo con el segundo y así los dieciséis, todos a la vez. Lo que no sabe es comparar uno con dieciséis, y por eso [se copia antes](caso:acierto) y cada casilla tiene su copia enfrente.',
        ],
      },
      {
        titulo: 'Qué byte es',
        parrafos: [
          'Al buscar, [el H2](hash/h2) de la clave. Para saber si queda alguna [vacía](control/vacia) se copia 80 y [se compara otra vez](caso:fallo). Al [meter una clave](caso:meter) no hay que copiar nada, porque para saber si una casilla está libre basta con el primer bit de su byte.',
        ],
      },
      {
        titulo: 'Dos, cuatro, dieciséis',
        parrafos: [
          'Con el x86-64 básico hacen falta tres pasos, uno que hace dos copias, otro que hace cuatro y el último, las dieciséis. En AVX2 hay una instrucción que lo hace de una vez. De todas formas se copia una sola vez por búsqueda, aunque haya que mirar varios grupos.',
        ],
      },
      {
        titulo: 'En C++',
        parrafos: [
          'Copiar es `_mm_set1_epi8` y comparar es `_mm_cmpeq_epi8`.{abseil «Metadata Lookup»} Sin ellas habría que hacer un bucle y mirar los bytes de uno en uno.',
        ],
      },
    ],
  },

  mascara: {
    apartados: [
      {
        parrafos: [
          'Un número de 16 bits, uno por casilla. Hay un 1 donde el byte de control es igual que el buscado, y un 0 donde no.',
        ],
      },
      {
        titulo: 'De dieciséis bytes a dieciséis bits',
        parrafos: [
          'Comparar los dos registros deja otro igual de grande, con `ff` en los bytes que eran iguales y `00` en los que no. Una instrucción más, `_mm_movemask_epi8`, coge el primer bit de cada uno y junta los dieciséis en un número.{abseil «Metadata Lookup»} Sin ella se habrían comparado dieciséis bytes de una vez para acabar mirando los resultados uno por uno.',
        ],
      },
      {
        titulo: 'De qué lado se lee',
        parrafos: [
          'En el dibujo cada bit está entre su byte y su casilla, con la 0 a la izquierda, pero escrito como número va al revés y la 0 queda a la derecha. El de la búsqueda de la 7 es 0000000001000000, que vale 64.',
        ],
      },
      {
        titulo: 'Contando ceros sale la casilla',
        parrafos: [
          'Los ceros que hay a la derecha del último uno son el número de la casilla. Aquí son seis, y [se lee la 6](caso:acierto). Si la clave no era, se borra ese uno con `m & (m - 1)` y se sigue. Al buscar la 6, por ejemplo, la máscara [tiene dos unos](caso:dos-unos) y vale 33, y borrado el primero queda 32, que es la casilla 5.',
        ],
      },
      {
        titulo: 'Un uno o ninguno',
        parrafos: [
          'Casi siempre tiene uno, o ninguno. Con ninguno, [la clave no está en este grupo](caso:fallo), y se sabe sin haber leído ni una pareja. Si todos los bytes fueran iguales [saldrían once](caso:todos-iguales), y habría que leer once claves.',
        ],
      },
      {
        titulo: 'Las otras preguntas',
        parrafos: [
          'Comparando con 80 salen [las vacías](control/vacia). Y si se juntan los primeros bits de los bytes de control, [sin compararlos con nada](caso:meter), salen todas las casillas sin clave, tanto las vacías como las borradas.',
        ],
      },
    ],
  },

  casillas: {
    apartados: [
      {
        parrafos: [
          'Dieciséis parejas de clave y valor, en otro array y en el mismo orden que [los bytes](control). El byte 6 habla de la casilla 6.',
        ],
      },
      {
        titulo: 'Por qué están cerradas',
        parrafos: [
          'Nadie las ha leído. La búsqueda trabaja con los bytes de control y abre solo [la que señala la máscara](casillas/candidata), así que las que siguen cerradas al acabar son las que se han descartado.',
        ],
      },
      {
        titulo: 'De la casilla a la dirección',
        parrafos: [
          'Se numeran seguidas por toda la tabla. La casilla 6 del grupo 2 es la 2 × 16 + 6, la 38, y con parejas de 16 bytes empieza 608 bytes después de la primera.',
        ],
      },
      {
        titulo: 'Cuatro líneas de caché por grupo',
        parrafos: [
          'Dieciséis parejas de 16 bytes son 256. En el dibujo hay una bandeja por línea. Sus bytes de control ocupan 16, así que las casillas están dibujadas mucho más pequeñas de lo que son.',
        ],
      },
      {
        titulo: 'Las que no tienen clave',
        parrafos: [
          'Ocupan lo mismo, y lo que haya dentro no se lee nunca. Por eso al [quitar una clave](caso:quitar) no hace falta borrar la pareja, y basta con cambiar su byte de control para que deje de contar.',
        ],
      },
      {
        titulo: 'Un puntero que deja de valer',
        parrafos: [
          'Cuando la tabla [crece](caso:crecer) se pide otro array y las parejas se copian en él, de modo que un puntero guardado de antes apunta a memoria liberada. En `std::unordered_map` no pasa, porque cada pareja está en un nodo aparte que no se mueve. Allí se paga al leer, con tres lecturas seguidas para llegar a una clave, y aquí son dos.',
        ],
      },
    ],
  },

  'casillas/candidata': {
    apartados: [
      {
        parrafos: [
          'La que señala un uno de [la máscara](mascara). Su byte de control es igual que el buscado, así que dentro puede estar la clave, y hay que abrirla para saberlo.',
        ],
      },
      {
        titulo: 'La clave entera',
        parrafos: [
          'Se compara con todos sus bytes.{abseil «Metadata Lookup»} [Es la 7](caso:acierto), y la búsqueda acaba. El valor está al lado, en la misma línea de caché, y ya se ha leído con ella.',
        ],
      },
      {
        titulo: 'Cuando es otra',
        parrafos: [
          'Al buscar la 12 se abre la casilla 1 y [dentro está la 2](caso:coincide-y-no-es). Se ha hecho una lectura para nada, y se pasa al uno siguiente, si lo hay.',
        ],
      },
      {
        titulo: 'Tres de cada cuatro fallos no abren ninguna',
        parrafos: [
          'Con la tabla a siete octavos, una búsqueda que falla abre 0,24 casillas de media, así que por lo menos tres de cada cuatro no han tenido que abrir nada. Si la clave está se abre la suya, y otra más siete veces de cada cien.',
        ],
      },
      {
        titulo: 'Al meter una clave',
        parrafos: [
          'La casilla que se abre es [la primera libre](caso:meter) del grupo. Se escriben dentro la clave y el valor, y en su byte de control, el H2.',
        ],
      },
      {
        titulo: 'Fiarse del byte',
        parrafos: [
          'Sin abrir la casilla, quien preguntara por la 12 recibiría el valor de la 2, porque los bytes de control sirven para descartar y para acertar hace falta la clave.',
        ],
      },
    ],
  },
};
