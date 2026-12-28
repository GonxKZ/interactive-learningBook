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
          'Un número de 64 bits que se calcula a partir de la clave. El de la 7 acaba en 1111011, y el de la 8, en 0101100. Las dos claves van seguidas y sus números no se parecen.',
        ],
      },
      {
        titulo: 'Para qué servía antes',
        parrafos: [
          'Para elegir la casilla, y nada más. En una tabla de un millón bastan veinte bits, y los otros cuarenta y cuatro se tiraban. Después había que leer claves hasta dar con la buscada o con un hueco. En el programa del capítulo, con la tabla a siete octavos, saber que una clave no está costaba leer casi treinta y dos.',
        ],
      },
      {
        titulo: 'En dos trozos',
        parrafos: [
          'Aquí se aprovechan los 64 bits.{abseil «Metadata Layout»} Los 57 de arriba son [H1](hash/h1), que elige [el grupo](grupos). Los 7 de abajo son [H2](hash/h2), que se guarda en la tabla y sirve para descartar. Con los dos [se encuentra la 7](caso:acierto) leyendo una sola clave de las once.',
        ],
      },
      {
        titulo: 'Qué se le pide a la cuenta',
        parrafos: [
          'Que un cambio pequeño en la clave se note en todos los bits del resultado.{abseil «Metadata Layout»} El hash de un entero, en la biblioteca de GCC, es el propio entero, y aquí no serviría. Con las claves 1, 2, 3…, cada 128 seguidas querrían el mismo grupo, donde caben dieciséis. Si van de 128 en 128, los siete bits de abajo son siempre cero, y entonces [no se descarta nada](caso:todos-iguales).',
        ],
      },
      {
        titulo: 'Cuándo se calcula',
        parrafos: [
          'Una vez en cada búsqueda. Cuando la tabla [crece](caso:crecer) se vuelve a calcular el de todas las claves, porque de cada uno solo se habían guardado siete bits.',
        ],
      },
      {
        titulo: 'Dos claves con el mismo número',
        parrafos: [
          'Puede ocurrir. Un texto tiene los bytes que quiera, y todos acaban en 64 bits. Que dos hash sean iguales no dice que las claves lo sean, y por eso lo último que se hace siempre es [comparar la clave entera](casillas/candidata).',
        ],
      },
    ],
  },

  'hash/h1': {
    apartados: [
      {
        parrafos: [
          'Los 57 bits de arriba. Dicen en qué grupo se empieza a buscar, y para eso se usan solo los últimos, los que hagan falta para numerar los grupos que haya.',
        ],
      },
      {
        titulo: 'Con cuatro grupos',
        parrafos: [
          'Bastan dos bits. El H1 de la 59 acaba en 01, y la 59 [quiere el grupo 1](caso:grupo-lleno). La tabla de las once claves tiene un solo grupo, así que no hace falta mirar ninguno y todas van al 0.',
          'Lo que se hace es dividir entre el número de grupos y quedarse con el resto. Como siempre son una potencia de dos, el resto son los bits de abajo. Se cogen con un AND y no hay que dividir.',
        ],
      },
      {
        titulo: 'Dentro del grupo',
        parrafos: [
          'La clave no tiene un sitio suyo. [Se queda la primera casilla libre](caso:meter) de las dieciséis, y al buscarla se miran todas de una vez.',
        ],
      },
      {
        titulo: 'Cuando hay más grupos',
        parrafos: [
          'Se mira un bit más. Al pasar de uno a dos, de las catorce claves [cuatro se quedan en el grupo 0 y diez van al 1](caso:crecer). H1 no se había guardado en ninguna parte, así que hay que volver a sacarlo de cada clave.',
        ],
      },
      {
        titulo: 'Si saliera siempre igual',
        parrafos: [
          'Todas las claves querrían el mismo grupo y llenarían uno detrás de otro. El programa del capítulo lo hace a propósito con 3072 claves, y para saber que una no está tiene que recorrer 193 grupos.',
        ],
      },
    ],
  },

  'hash/h2': {
    apartados: [
      {
        parrafos: [
          'Los 7 bits de abajo del hash. El de la 7 es 1111011, que en hexadecimal se escribe 7b. Se guarda en [el byte de control](control/con-clave) de la casilla donde entra la clave.',
        ],
      },
      {
        titulo: 'Para qué se guarda',
        parrafos: [
          'Para no tener que leer la clave. Al buscar se compara el H2 de la que se busca con los que hay guardados. Si son distintos, las claves también lo son, y [se han descartado sin leerlas](caso:fallo). Si son iguales hay que mirar.',
        ],
      },
      {
        titulo: 'Las que coinciden sin ser',
        parrafos: [
          'Con siete bits hay 128 valores, así que una clave cualquiera tiene el mismo H2 que la buscada una vez de cada 128. [A la 12 le pasa con la 2](caso:coincide-y-no-es). En un grupo con catorce claves se abre una casilla para nada, de media, cada nueve búsquedas.',
          'También puede haber dos iguales dentro del mismo grupo. [La 1 y la 6](caso:dos-unos) tienen 35, y no se estropea nada.',
        ],
      },
      {
        titulo: 'Por qué siete',
        parrafos: [
          'Un byte tiene ocho, y el octavo se gasta en decir si en la casilla hay clave.{abseil «Metadata Information»} Con seis bits coincidirían el doble de claves, y con cinco, cuatro veces más que ahora.',
        ],
      },
      {
        titulo: 'Por qué los de abajo',
        parrafos: [
          'Podrían ser otros, mientras no sean los que han elegido el grupo. Si fueran los mismos, todas las claves que quieren un grupo tendrían el mismo H2, y no serviría para distinguirlas.',
        ],
      },
      {
        titulo: 'Cuando no distingue',
        parrafos: [
          'Hay funciones hash que dejan esos siete bits a cero con ciertas claves. Entonces [los once bytes son iguales](caso:todos-iguales) y hay que leer las once. En el programa del capítulo, con la tabla a tres cuartos, una búsqueda que falla lee así 13,23 claves. Con una función que mezcla bien lee 0,09.',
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
          'Porque un registro de 128 bits tiene sitio para dieciséis bytes, y basta con uno por casilla. Todos los procesadores x86-64 tienen esos registros.',
        ],
      },
      {
        titulo: 'Cuando una clave no cabe',
        parrafos: [
          'A unos grupos los quieren más claves que a otros. [La 59 llega al suyo](caso:grupo-lleno), que ya tiene dieciséis, y se va a otro. Quien la busque después [tiene que dar los mismos saltos](caso:paso-de-largo).',
          'El primer salto es de un grupo, el segundo de dos y el tercero de tres. Con cuatro grupos, empezando por el 1, se pasa por el 1, el 2, el 0 y el 3. Si el número de grupos es una potencia de dos, siempre se pasa por todos antes de repetir.',
        ],
      },
      {
        titulo: 'Por qué no de uno en uno',
        parrafos: [
          'Porque un grupo lleno le mandaría al de al lado lo que no le cabe, ese se llenaría antes y mandaría más al siguiente. Se formarían tramos enteros de grupos llenos.',
        ],
      },
      {
        titulo: 'Cuándo crece',
        parrafos: [
          'Con siete casillas ocupadas de cada ocho. En un grupo caben catorce claves, y [la decimoquinta](caso:crecer) hace pedir una tabla con el doble de casillas. Las catorce se vuelven a meter una a una. Las [borradas](control/borrada) cuentan como ocupadas.',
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
        titulo: 'Lo que dice cada uno',
        parrafos: [
          'Si en su casilla [hay una clave](control/con-clave), si está [vacía](control/vacia) o si está [borrada](control/borrada).{abseil «Metadata Information»} En la fila van con dos cifras hexadecimales. Delante del todo hay uno de cada, escrito bit a bit.',
        ],
      },
      {
        titulo: 'Por qué van aparte',
        parrafos: [
          'Si cada byte estuviera al lado de su pareja, para reunir los dieciséis habría que recorrer las dieciséis casillas, que son cuatro líneas de caché. Juntos ocupan 16 bytes y se cargan en un registro de una vez. En una línea de 64 van los de cuatro grupos.',
        ],
      },
      {
        titulo: 'Cuándo cambian',
        parrafos: [
          'Al [meter una clave](caso:meter), que escribe el suyo, y al [quitarla](caso:quitar). Buscar solo los lee.',
        ],
      },
      {
        titulo: 'Lo que ocupan',
        parrafos: [
          'Un byte por casilla, y las vacías también lo llevan. Con parejas de 16 bytes, cada casilla gasta 17. Con la tabla a siete octavos son unos 19 bytes por clave, y recién crecida, 39.',
        ],
      },
      {
        titulo: 'Cuándo compensa',
        parrafos: [
          'Cuando la clave no está. [Se descarta el grupo entero](caso:fallo) y no se lee ninguna pareja. En el programa del capítulo, con una tabla grande y a siete octavos, se tarda la mitad que con sondeo lineal.',
          'Si la clave está hay que leer dos sitios, los bytes y después la casilla, y la segunda lectura no puede empezar hasta que la primera ha dicho cuál es. Ahí, en la tabla grande, el sondeo lineal es más rápido, porque suele acabar en la primera línea que lee.',
        ],
      },
    ],
  },

  'control/con-clave': {
    apartados: [
      {
        parrafos: [
          'Empieza por 0, y los otros siete bits son [el H2](hash/h2) de la clave que hay en esa casilla. El de la casilla 6 es 0 1111011, que en hexadecimal es 7b. Dentro está la 7.',
        ],
      },
      {
        titulo: 'Lo que se sabe con él',
        parrafos: [
          'Si no es igual que el buscado, la clave de esa casilla tampoco lo es. Si es igual, solo se sabe que puede ser. [El de la 2 es 6b](caso:coincide-y-no-es), el mismo que tendría la 12, y hasta que no se abre la casilla no se distinguen.',
        ],
      },
      {
        titulo: 'Cuándo se escribe',
        parrafos: [
          'Cuando [entra la clave](caso:meter), con el H2 que acaba de salir de su hash. No cambia mientras la clave siga en la tabla. Si la tabla crece, [en la nueva vale lo mismo](caso:crecer), porque H2 no depende de cuántos grupos haya.',
        ],
      },
      {
        titulo: 'Por qué no se guarda el hash entero',
        parrafos: [
          'Con los 64 bits casi nunca habría que abrir una casilla para nada. Pero cada una pasaría de 17 bytes a 24, y en el registro de 128 bits cabrían dos hash, así que se miraría la tabla de dos en dos.',
        ],
      },
    ],
  },

  'control/vacia': {
    apartados: [
      {
        parrafos: [
          'Vale 80, un 1 y siete ceros. En su casilla todavía no ha entrado ninguna clave, o había una y [se quitó sin peligro](caso:quitar).',
        ],
      },
      {
        titulo: 'Lo que le dice a quien busca',
        parrafos: [
          'Que puede parar. Una clave que quiere este grupo se queda en la primera casilla libre que haya. Si queda una vacía, nadie ha tenido que irse a otro grupo, y la clave que no esté aquí no está en la tabla. [Con la 13 se acaba así](caso:fallo), después de leer dieciséis bytes.',
          'Si no queda ninguna, la búsqueda [sigue en otro grupo](caso:paso-de-largo).',
        ],
      },
      {
        titulo: 'Cómo se pregunta',
        parrafos: [
          'Igual que se busca un H2. Se hacen [dieciséis copias](buscado) de 80, se comparan con el grupo y se mira si [la máscara](mascara) es cero. Da lo mismo cuántos unos tenga, porque con uno basta.',
        ],
      },
      {
        titulo: 'Por qué 80',
        parrafos: [
          'Porque empieza por 1. El byte de una clave empieza siempre por 0 y va de 00 a 7f, así que no se puede confundir con ninguna.',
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
        titulo: 'El problema que arregla',
        parrafos: [
          'La 59 quería el grupo 1, lo encontró lleno y [se fue al 2](caso:grupo-lleno). Después se quita la 9, que estaba en el 1. Si en su byte se escribiera 80, quien buscara la 59 vería una casilla vacía en el grupo 1 y [se pararía ahí](caso:vaciar-sin-mirar), con la 59 en el de al lado.',
        ],
      },
      {
        titulo: 'Lo que hace',
        parrafos: [
          'No es 80, así que [la búsqueda no se para en ella](caso:quitar-de-uno-lleno).{abseil «Metadata Lookup»} Empieza por 1, como las vacías, así que otra clave [la puede ocupar](caso:ocupar-una-borrada).',
        ],
      },
      {
        titulo: 'Cuándo no hace falta',
        parrafos: [
          'Cuando queda alguna vacía en el grupo. Las vacías se gastan al meter claves, y al quitar solo se recupera una si queda otra. Gastada la última, no vuelve a haber ninguna hasta que se rehaga la tabla. Por eso, si hay una, el grupo no se ha llenado nunca, nadie ha pasado de largo y [basta con escribir 80](caso:quitar).',
          'En el programa del capítulo, con la tabla a 0,4375, deja marca el 3,9 % de los borrados. A 0,75, más de la mitad.',
        ],
      },
      {
        titulo: 'Lo que cuesta',
        parrafos: [
          'Al contar si la tabla está llena vale como una clave más. Y las búsquedas que pasan por un grupo con borradas y sin vacías tienen que seguir en otro. Cuando se juntan muchas hay que rehacer la tabla, y en la nueva no queda ninguna.',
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
          'El procesador tiene una instrucción que compara dos registros byte a byte, el primero con el primero, el segundo con el segundo y así los dieciséis, todos a la vez. No sabe comparar uno con dieciséis. Por eso [se copia antes](caso:acierto), y cada casilla tiene su copia enfrente.',
        ],
      },
      {
        titulo: 'Qué byte es',
        parrafos: [
          'Al buscar, [el H2](hash/h2) de la clave. Para saber si queda alguna [vacía](control/vacia) se copia 80 y [se compara otra vez](caso:fallo). Al [meter una clave](caso:meter) no hay que copiar nada, porque para saber si una casilla está libre basta con el primer bit de su byte.',
        ],
      },
      {
        titulo: 'Lo que cuesta',
        parrafos: [
          'Con el x86-64 básico son tres pasos, que hacen primero dos copias, después cuatro y al final las dieciséis. AVX2 tiene una instrucción que lo hace de una vez. Se copia una vez por búsqueda, aunque haya que mirar varios grupos.',
        ],
      },
      {
        titulo: 'Cómo se escribe',
        parrafos: [
          'En C++, copiar es `_mm_set1_epi8` y comparar es `_mm_cmpeq_epi8`.{abseil «Metadata Lookup»} Sin ellas habría que hacer un bucle y mirar los bytes de uno en uno.',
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
        titulo: 'De dónde sale',
        parrafos: [
          'Comparar los dos registros deja otros dieciséis bytes, `ff` donde eran iguales y `00` donde no. Una instrucción más, `_mm_movemask_epi8`, coge el primer bit de cada uno y junta los dieciséis en un número.{abseil «Metadata Lookup»}',
        ],
      },
      {
        titulo: 'De qué lado se lee',
        parrafos: [
          'En el dibujo cada bit está entre su byte y su casilla, y la 0 queda a la izquierda. Escrito como número va al revés, con la 0 a la derecha. El de la búsqueda de la 7 es 0000000001000000, que vale 64.',
        ],
      },
      {
        titulo: 'Cómo se recorre',
        parrafos: [
          'Los ceros que hay a la derecha del último uno son el número de la casilla. Aquí son seis, y [se lee la 6](caso:acierto). Si la clave no era, se borra ese uno con `m & (m - 1)` y se sigue. Al buscar la 6 la máscara [tiene dos unos](caso:dos-unos) y vale 33. Borrado el primero queda 32, que es la casilla 5.',
        ],
      },
      {
        titulo: 'Cuántos unos tiene',
        parrafos: [
          'Lo normal es que tenga uno o ninguno. Con ninguno, [la clave no está en este grupo](caso:fallo) y no se ha leído nada. Si todos los bytes fueran iguales [saldrían once](caso:todos-iguales), y habría que leer once claves.',
        ],
      },
      {
        titulo: 'Las otras preguntas',
        parrafos: [
          'Comparando con 80 salen [las vacías](control/vacia). Y si se juntan los primeros bits de los bytes de control, [sin compararlos con nada](caso:meter), salen todas las casillas sin clave, las vacías y las borradas.',
        ],
      },
      {
        titulo: 'Si no la hubiera',
        parrafos: [
          'Se habrían comparado dieciséis bytes de una vez para mirar después los dieciséis resultados uno por uno.',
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
          'Porque nadie las ha leído. La búsqueda trabaja con los bytes de control y abre solo [la que señala la máscara](casillas/candidata). Las que siguen cerradas al acabar son las que se han descartado.',
        ],
      },
      {
        titulo: 'Dónde está cada una',
        parrafos: [
          'Se numeran seguidas por toda la tabla. La casilla 6 del grupo 2 es la 2 × 16 + 6, la 38, y con parejas de 16 bytes empieza 608 bytes después de la primera.',
        ],
      },
      {
        titulo: 'Lo que ocupan',
        parrafos: [
          'Un grupo, 256 bytes, que son cuatro líneas de caché. En el dibujo hay una bandeja por línea. Sus bytes de control ocupan 16, así que las casillas están dibujadas mucho más pequeñas de lo que son.',
        ],
      },
      {
        titulo: 'Las que no tienen clave',
        parrafos: [
          'Ocupan lo mismo, y lo que haya dentro no se lee nunca. Al [quitar una clave](caso:quitar) tampoco se borra la pareja. Se cambia su byte de control, y con eso ya no cuenta.',
        ],
      },
      {
        titulo: 'Se mudan',
        parrafos: [
          'Cuando la tabla [crece](caso:crecer) se pide otro array y las parejas se copian en él. Un puntero a un valor, guardado de antes, apunta entonces a memoria liberada. En `std::unordered_map` no pasa, porque cada pareja está en un nodo aparte que no se mueve. Se paga al leer, porque para llegar a una clave hacen falta tres lecturas seguidas y aquí son dos.',
        ],
      },
    ],
  },

  'casillas/candidata': {
    apartados: [
      {
        parrafos: [
          'La que señala un uno de [la máscara](mascara). Su byte de control es igual que el buscado, así que dentro puede estar la clave. Hay que abrirla para saberlo.',
        ],
      },
      {
        titulo: 'Qué se compara',
        parrafos: [
          'La clave entera, con todos sus bytes.{abseil «Metadata Lookup»} [Es la 7](caso:acierto), y la búsqueda acaba. El valor está al lado, en la misma línea de caché, y ya se ha leído con ella.',
        ],
      },
      {
        titulo: 'Cuando es otra',
        parrafos: [
          'Al buscar la 12 se abre la casilla 1 y [dentro está la 2](caso:coincide-y-no-es). Se ha hecho una lectura para nada, y se pasa al uno siguiente, si lo hay.',
        ],
      },
      {
        titulo: 'Cuántas se abren',
        parrafos: [
          'Con la tabla a siete octavos, una búsqueda que falla abre 0,24 de media. De cada cuatro, al menos tres acaban sin abrir ninguna. Si la clave está se abre la suya, y otra más siete veces de cada cien.',
        ],
      },
      {
        titulo: 'Al meter una clave',
        parrafos: [
          'La casilla que se abre es [la primera libre](caso:meter) del grupo. Se escriben dentro la clave y el valor, y en su byte de control, el H2.',
        ],
      },
      {
        titulo: 'Si se diera por buena sin mirar',
        parrafos: [
          'Quien preguntara por la 12 recibiría el valor de la 2. Los bytes de control sirven para descartar, y para acertar hace falta la clave.',
        ],
      },
    ],
  },
};
