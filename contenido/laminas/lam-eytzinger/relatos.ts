/**
 * Lo que se lee de cada pieza. Las casillas y los caminos salen de `arboles-para-la-cache/eytzinger` y los ciclos, de
 * `arboles-para-la-cache/busquedas`. Lo que cuesta empezar fuera de sitio está medido con esa misma búsqueda y el array
 * corrido 16 bytes.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  slotin: 'slotin-2022-alg-10_binary_search_eytzinger',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  orden: {
    apartados: [
      {
        parrafos: [
          'Quince claves de menor a mayor, una detrás de otra. No hay punteros ni nada que no sean las claves, y aun así se busca en él como en un árbol. La raíz es la que está en el centro, y sus hijas, las que están en el centro de cada mitad.',
          '[Buscando el 13](caso:en-el-ordenado) se mira el 16, luego el 8, luego el 12 y luego el 14. Cada salto es la mitad de largo que el de antes.',
        ],
      },
      {
        titulo: 'Las vecinas no sirven',
        parrafos: [
          'La memoria entrega líneas de 64 bytes, que son dieciséis claves de estas. En un array de millones, los primeros saltos son enormes y cada clave que se mira está en una línea distinta. De cada línea se usa una clave, y las otras quince son sus vecinas en el orden, que [casi nunca se miran](caso:las-que-mas-se-miran).{slotin «Optimizing the Layout»}',
          'Solo cambia al final. Cuando los saltos son ya de unas pocas casillas, las cuatro últimas preguntas caen en la misma línea.',
        ],
      },
      {
        titulo: 'Para qué es mejor este',
        parrafos: [
          'Si se quieren leer todas las claves que hay entre dos valores, aquí están seguidas. También se le puede añadir una clave mayor que todas sin tocar ninguna otra. Al [colocarlas de la otra manera](pisos) se pierden las dos cosas, y eso solo compensa si se va a buscar mucho y las claves no van a cambiar.',
        ],
      },
    ],
  },

  'orden/centro': {
    apartados: [
      {
        parrafos: [
          'El 16, el octavo de quince. Todas las búsquedas empiezan por él, así que es la clave que más se lee. El 8 y el 24 se miran en la mitad de ellas, y [así hacia abajo](caso:las-que-mas-se-miran). Las que están en los puestos impares salen en una de cada ocho.',
        ],
      },
      {
        titulo: 'La más usada, entre las que menos',
        parrafos: [
          'A sus lados están el 14 y el 18, que son de esas últimas. Con quince claves da lo mismo. En un array de un millón, las dos de al lado del centro se miran una vez de cada medio millón, y vienen en la misma línea que él todas las veces, porque en la memoria están pegadas.',
        ],
      },
      {
        titulo: 'Adónde va',
        parrafos: [
          'En el otro array es [la casilla 1](pisos/uno), y a su lado se ponen [las que más se usan después de ella](caso:colocar).',
        ],
      },
    ],
  },

  pisos: {
    apartados: [
      {
        parrafos: [
          'Las mismas quince claves, sin una más ni una menos, puestas en el orden en que se las va encontrando una búsqueda. Primero la del centro. Detrás, las dos que pueden tocar después. Detrás, las cuatro siguientes, y al final las ocho que quedan.',
        ],
      },
      {
        titulo: 'Bajar sin punteros',
        parrafos: [
          'Desde la casilla k se va a la 2k si su clave no es menor que la que se busca, y a la 2k + 1 si lo es. [Con el 13](caso:buscar) se pasa por la 1, la 2, la 5 y la 11. En ningún sitio está escrito dónde está la siguiente, porque sale de una cuenta. Por eso se puede [pedir antes de tiempo](linea), que es de donde viene la ventaja.',
          'Eytzinger usaba estos números en el siglo XVI para los antepasados. El padre de la persona k es la 2k y la madre, la 2k + 1.{slotin «Eytzinger Layout»}',
        ],
      },
      {
        titulo: 'Cómo se llena',
        parrafos: [
          'El programa lee el array ordenado una sola vez, de principio a fin, y [va saltando de casilla](caso:como-lo-llena). Antes de rellenar una, rellena todo lo que cuelga a su izquierda. Cuando le llega el turno ya se han gastado las claves menores que la suya, y la siguiente es justo la que le toca.',
        ],
      },
      {
        titulo: 'Si no son quince',
        parrafos: [
          'Al último piso le faltan claves. [Con diez](caso:diez-claves) tiene tres, y van siempre a la izquierda, así que no queda ningún hueco en medio. Con n claves se usan las casillas de la 1 a la n.',
        ],
      },
      {
        titulo: 'Una más lo descoloca',
        parrafos: [
          'Prueba a [meter el 22](caso:meter-una), que es mayor que todas. Cuatro de las diez que había cambian de casilla. En general hay que volver a colocarlas desde el principio.{slotin «Construction»}',
        ],
      },
    ],
  },

  'pisos/uno': {
    apartados: [
      {
        parrafos: [
          'La casilla 1, con el 16. Por aquí empiezan todas las búsquedas, y según lo que salga se va a [la 2 o a la 3](pisos/dos).',
        ],
      },
      {
        titulo: 'Por qué no la 0',
        parrafos: [
          'Porque el doble de 0 es 0, y con esa cuenta no se saldría de ella. Se puede empezar en la 0 cambiando la cuenta a 2k + 1 y 2k + 2. Funciona, y los montículos de la biblioteca de C++ se guardan así. Pero empezando en la 1 cada piso arranca en una potencia de dos, en la 1, la 2, la 4 y la 8, y gracias a eso salen los otros dos trucos, el de [saber la respuesta](pisos/cuatro) y el de [pedir una línea](linea) que contenga justo lo que hace falta.',
        ],
      },
      {
        titulo: 'La casilla que sobra',
        parrafos: [
          'Tampoco se desperdicia. [Buscando el 31](caso:buscar-el-31), que es mayor que todas, el resultado es la casilla 0. Si en ella está escrito lo que hay que contestar cuando no hay ninguna, el programa la lee como cualquier otra y no tiene que preguntar nada.{slotin «Construction»}',
        ],
      },
    ],
  },

  'pisos/dos': {
    apartados: [
      {
        parrafos: [
          'Las casillas 2 y 3, con el 8 y el 24, que son los centros de las dos mitades. Cada búsqueda mira una de las dos.',
        ],
      },
      {
        titulo: 'Da igual cuál toque',
        parrafos: [
          'En [el array ordenado](caso:en-el-ordenado) el 8 y el 24 están a ocho puestos uno del otro, y con más claves estarían a millones. Mientras no se sepa cuál va a hacer falta habría que traer las dos líneas y tirar una. Aquí están juntas, y con traer una línea vienen las dos.',
        ],
      },
      {
        titulo: 'El camino se va escribiendo solo',
        parrafos: [
          'Multiplicar por dos en binario es añadir un 0 por la derecha, y sumarle uno lo cambia por un 1. Así, desde [la casilla 1](pisos/uno) se va a la 10 o a la 11, que son la 2 y la 3. En el número de la casilla queda apuntado por dónde se ha ido, un 0 por cada paso a la izquierda y un 1 por cada paso a la derecha.',
        ],
      },
    ],
  },

  'pisos/tres': {
    apartados: [
      {
        parrafos: [
          'De la 4 a la 7, con el 4, el 12, el 20 y el 28. Son las cuatro nietas de la casilla 1, y también van seguidas.',
        ],
      },
      {
        titulo: 'Pasar por delante y no pararse',
        parrafos: [
          '[Buscando el 12](caso:buscar-el-12) se llega a la casilla 5, y ahí está. La búsqueda sigue hasta abajo, porque solo pregunta si la clave es menor. Preguntar además si es igual sería otra comparación y otro salto en cada piso, y no se ganaría casi nada. Más de la mitad de las claves están en [el último](pisos/cuatro), así que lo normal es tener que llegar hasta allí.',
        ],
      },
      {
        titulo: 'Los pisos de arriba salen gratis',
        parrafos: [
          'Una línea de caché son dieciséis casillas. En la primera del array caben los cuatro primeros pisos, y en las quince siguientes, los cuatro que van detrás. Se usan en todas las búsquedas y casi nunca salen de la caché. En un array ordenado de millones de claves, esas mismas están cada una en una línea.',
        ],
      },
    ],
  },

  'pisos/cuatro': {
    apartados: [
      {
        parrafos: [
          'De la 8 a la 15. Son ocho claves de quince, las que en el array ordenado ocupan los puestos impares.',
        ],
      },
      {
        titulo: 'La respuesta no es la última que se mira',
        parrafos: [
          'La búsqueda acaba al salirse del array. [Con el 13](caso:buscar) se sale por la 22, que en binario es 10110. Quitando el 1 del principio, que es la casilla de salida, queda el camino: izquierda, derecha, derecha, izquierda. Se busca la primera clave que no sea menor que 13, y esa es la última en la que se fue a la izquierda. Para volver a ella se quitan los unos del final, que aquí no hay, y un 0. Queda 1011, la casilla 11.',
          'Con [el 12](caso:buscar-el-12) sale 10101. Se quitan el 1 y el 0 del final, y la respuesta estaba dos pasos más arriba, en la casilla 5. Con el 15 sale 10111 y hay que volver hasta la 1.',
        ],
      },
      {
        titulo: 'Lo que se pierde aquí',
        parrafos: [
          'En [el array ordenado](orden) las cuatro últimas preguntas caían en la misma línea. En los pisos de abajo cada una cae en una distinta. Lo que se gana arriba se va por aquí, y con diez millones de claves este array tarda 2379 ciclos por búsqueda, casi lo mismo que los 2565 del ordenado. Falta [pedir las líneas con tiempo](caso:pedir-la-linea).',
        ],
      },
      {
        titulo: 'Un piso a medias',
        parrafos: [
          'Si el número de claves no llena el último piso, [unas búsquedas dan un paso más que otras](caso:diez-claves). El procesador tiene que adivinar en cuál se acaba el bucle, y a veces falla. Se arregla dando siempre los mismos pasos y comparando en el último con una clave que no cambie el resultado.{slotin «Removing the Last Branch»}',
        ],
      },
    ],
  },

  linea: {
    apartados: [
      {
        parrafos: [
          'Un trozo de un array mucho más largo que [el de arriba](pisos), las dieciséis casillas que van de la 16 a la 31. A 4 bytes cada una son 64, lo que la memoria entrega de una vez. Todas cuelgan de la casilla 1, cuatro pisos más abajo.',
        ],
      },
      {
        titulo: 'Pedir sin saber cuál',
        parrafos: [
          'Las hijas de la casilla k son la 2k y la 2k + 1. Sus nietas van de la 4k a la 4k + 3, y cuatro pisos más abajo, de la 16k a la 16k + 15. Estando en la 1 no hay manera de saber a cuál de las dieciséis se llegará, pero será a una de ellas. Y como están todas en la misma línea, [se pide y ya está](caso:pedir-la-linea).{slotin «Prefetching»}',
        ],
      },
      {
        titulo: 'Cuatro viajes a la vez',
        parrafos: [
          'Pedir no es esperar. El programa sigue bajando y en cada casilla pide otra línea. Cuando llega a la 22, la suya lleva cuatro pasos de camino. Con diez millones de claves la búsqueda baja de 2379 ciclos a 678.',
          'Pedir con más adelanto no va mejor. Seis pisos más abajo son sesenta y cuatro casillas, que ocupan cuatro líneas, y se pide solo la primera. Tarda 1602.',
        ],
      },
      {
        titulo: 'Si el array no empieza donde una línea',
        parrafos: [
          'Las dieciséis solo caben en una línea si la casilla 0 está al principio de otra, y eso hay que pedirlo. `malloc` da direcciones que son múltiplos de 16, y un `std::vector` de diez millones de enteros me empieza [16 bytes después](caso:mal-alineado). De cada dieciséis descendientes, cuatro caen en la línea siguiente. Lo he medido con esta misma búsqueda y tarda alrededor de un 15 % más. El resultado es correcto, así que nadie se entera.',
        ],
      },
      {
        titulo: 'Lo que cuesta',
        parrafos: [
          'De cada línea que se trae se usa una clave. Se gasta memoria para ahorrar espera, y si hay otros programas leyendo a la vez, se nota.{slotin «Prefetching»} En los últimos pisos se piden casillas que ni siquiera existen. No pasa nada, porque es solo un aviso al procesador, y si la dirección no vale lo descarta.',
        ],
      },
    ],
  },
};
