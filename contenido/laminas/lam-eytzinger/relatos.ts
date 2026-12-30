/**
 * Lo que se lee de cada pieza. Las casillas y los caminos salen de `arboles-para-la-cache/eytzinger` y los ciclos, de
 * `arboles-para-la-cache/busquedas`.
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
          'Un array con quince claves de menor a mayor. No lleva punteros ni nada que no sean las claves, y aun así se busca en él como en un árbol, con la raíz en la clave del centro y sus dos hijas en el centro de cada mitad.',
          '[Buscando el 13](caso:en-el-ordenado) se mira el 16, luego el 8, el 12 y el 14, y cada salto es la mitad de largo que el de antes.',
        ],
      },
      {
        titulo: 'Las vecinas no sirven',
        parrafos: [
          'La memoria entrega líneas de 64 bytes, que son dieciséis claves de estas. En un array de millones los primeros saltos son enormes, así que cada clave que se mira está en una línea distinta, y de las dieciséis que llegan se usa una. Las otras quince son sus vecinas en el orden, que [casi nunca se miran](caso:las-que-mas-se-miran).{slotin «Optimizing the Layout»}',
          'Solo cambia al final, cuando los saltos son ya de unas pocas casillas y las tres o cuatro últimas preguntas suelen caer en la misma línea.{slotin «Optimizing the Layout»}',
        ],
      },
      {
        titulo: 'Para qué es mejor este',
        parrafos: [
          'Si se quieren leer todas las claves que hay entre dos valores, aquí están seguidas, y para añadir una mayor que todas no hay que tocar ninguna otra. Al [colocarlas de la otra manera](pisos) se pierden las dos cosas, y eso solo compensa si se va a buscar mucho y las claves no van a cambiar.',
        ],
      },
    ],
  },

  'orden/centro': {
    apartados: [
      {
        parrafos: [
          'El 16, el octavo de quince. Todas las búsquedas empiezan por él, así que es la clave que más se lee. El 8 y el 24 se miran en la mitad de ellas, y [así hacia abajo](caso:las-que-mas-se-miran), hasta las que están en los puestos impares, que salen en una de cada ocho.',
        ],
      },
      {
        titulo: 'La más usada, entre las que menos',
        parrafos: [
          'A sus lados están el 14 y el 18, que son de esas últimas. Con quince claves da lo mismo, pero en un array de un millón las dos de al lado del centro se miran una vez de cada medio millón y, como en la memoria están pegadas a él, vienen en su misma línea todas las veces.',
        ],
      },
      {
        titulo: 'En el otro array va la primera',
        parrafos: [
          'En el array por pisos, el 16 está en [la casilla 1](pisos/uno), y a su lado se ponen [las que más se usan después de él](caso:colocar).',
        ],
      },
    ],
  },

  pisos: {
    apartados: [
      {
        parrafos: [
          'Las mismas quince claves, sin una más ni una menos, puestas en el orden en que se las va encontrando una búsqueda. Primero va la del centro, detrás las dos que pueden tocar después, luego las cuatro siguientes, y al final las ocho que quedan.',
        ],
      },
      {
        titulo: 'Bajar sin punteros',
        parrafos: [
          'Desde la casilla k se va a la 2k si su clave no es menor que la que se busca, y a la 2k + 1 si lo es. [Con el 13](caso:buscar) se pasa por la 1, la 2, la 5 y la 11. En ningún sitio está escrito dónde está la siguiente, porque sale de una cuenta, y por eso se puede [pedir antes de tiempo](linea), que es de donde viene la ventaja.',
          'Eytzinger usaba estos números en el siglo XVI para los antepasados, y en su tabla el padre de la persona k es la 2k y la madre, la 2k + 1.{slotin «Eytzinger Layout»}',
        ],
      },
      {
        titulo: 'Cómo se llena',
        parrafos: [
          'El programa lee el array ordenado una sola vez, de principio a fin, y [va saltando de casilla](caso:como-lo-llena). Antes de rellenar una, rellena todo lo que cuelga a su izquierda, de modo que cuando le llega el turno ya se han gastado las claves menores que la suya, y la siguiente es justo la que le toca.',
        ],
      },
      {
        titulo: 'Con diez tampoco quedan huecos',
        parrafos: [
          'Al último piso le faltan claves, pero las que hay van siempre a la izquierda. [Con diez](caso:diez-claves) tiene tres, en las casillas 8, 9 y 10, y con n claves se usan las que van de la 1 a la n.',
        ],
      },
      {
        titulo: 'Una más lo descoloca',
        parrafos: [
          'Con diez claves dentro, prueba a [meter el 22](caso:meter-una), que es mayor que todas. En el array ordenado iría al final y no molestaría a nadie, y aquí cuatro de las diez cambian de casilla. En general hay que volver a colocarlas desde el principio.{slotin «Construction»}',
        ],
      },
    ],
  },

  'pisos/uno': {
    apartados: [
      {
        parrafos: [
          'Todas las búsquedas empiezan por el 16, que está en la casilla 1, y según lo que salga se va a [la 2 o a la 3](pisos/dos).',
        ],
      },
      {
        titulo: 'Por qué no la 0',
        parrafos: [
          'El doble de 0 es 0, así que con esa cuenta no se saldría nunca de ella. Se puede empezar en la 0 si la cuenta se cambia a 2k + 1 y 2k + 2, y los montículos de la biblioteca de C++ se guardan así. Pero empezando en la 1 cada piso arranca en una potencia de dos, en la 1, la 2, la 4 y la 8, y gracias a eso salen los otros dos trucos, el de [saber la respuesta](pisos/cuatro) y el de [pedir una línea](linea) que contenga justo lo que hace falta.',
        ],
      },
      {
        titulo: 'La casilla que sobra',
        parrafos: [
          'La 0 se queda libre, y también se aprovecha. [Buscando el 31](caso:buscar-el-31), que es mayor que todas, el resultado es la casilla 0, y si en ella está escrito lo que hay que contestar cuando no hay ninguna, el programa la lee como cualquier otra y no tiene que preguntar nada.{slotin «Construction»}',
        ],
      },
    ],
  },

  'pisos/dos': {
    apartados: [
      {
        parrafos: [
          'Después del 16 toca el 8 o el 24, que son los centros de las dos mitades y están en las casillas 2 y 3. Cada búsqueda mira uno de los dos.',
        ],
      },
      {
        titulo: 'Da igual cuál toque',
        parrafos: [
          'En [el array ordenado](caso:en-el-ordenado) el 8 y el 24 están a ocho puestos uno del otro, y con más claves estarían a millones, así que mientras no se supiera cuál va a hacer falta habría que traer las dos líneas y tirar una. Aquí están juntas, y con traer una línea vienen las dos.',
        ],
      },
      {
        titulo: 'El camino se va escribiendo solo',
        parrafos: [
          'Multiplicar por dos en binario es añadir un 0 por la derecha, y sumarle uno lo cambia por un 1. Desde [la casilla 1](pisos/uno) se va entonces a la 10 o a la 11, que son la 2 y la 3, y en el número de la casilla queda apuntado por dónde se ha ido, un 0 por cada paso a la izquierda y un 1 por cada paso a la derecha.',
        ],
      },
    ],
  },

  'pisos/tres': {
    apartados: [
      {
        parrafos: [
          'El 4, el 12, el 20 y el 28 son las cuatro nietas del 16, y también van seguidas, de la casilla 4 a la 7.',
        ],
      },
      {
        titulo: 'Pasar por delante y no pararse',
        parrafos: [
          '[Buscando el 12](caso:buscar-el-12) se llega a la casilla 5, y ahí está, pero la búsqueda sigue hasta abajo, porque solo pregunta si la clave es menor. Preguntar además si es igual sería otra comparación y otro salto en cada piso, y no se ganaría casi nada, ya que más de la mitad de las claves están en [el último](pisos/cuatro) y lo normal es tener que llegar hasta allí.',
        ],
      },
      {
        titulo: 'Los pisos de arriba salen gratis',
        parrafos: [
          'Una línea de caché son dieciséis casillas. En la primera del array caben los cuatro primeros pisos, y en las quince siguientes, los cuatro que van detrás. Con 1 KiB se tienen los ocho por los que pasan todas las búsquedas, y casi nunca salen de la caché. En un array ordenado de millones de claves, esas mismas están cada una en una línea.',
        ],
      },
    ],
  },

  'pisos/cuatro': {
    apartados: [
      {
        parrafos: [
          'En el último piso están ocho de las quince claves, las que en el array ordenado ocupan los puestos impares. Aquí van de la casilla 8 a la 15.',
        ],
      },
      {
        titulo: 'La respuesta no es la última que se mira',
        parrafos: [
          'La búsqueda acaba al salirse del array. [Con el 13](caso:buscar) se sale por la 22, que en binario es 10110, y quitando el 1 del principio, que es la casilla de salida, queda el camino: izquierda, derecha, derecha, izquierda. Lo que se busca es la primera clave que no sea menor que 13, que es la última en la que se fue a la izquierda. Para volver a ella se quitan los unos del final, que aquí no hay, y un 0, y queda 1011, la casilla 11.',
          'Con [el 12](caso:buscar-el-12) sale 10101. Al quitar el 1 y el 0 del final se ve que la respuesta estaba dos pasos más arriba, en la casilla 5. Con el 15 sale 10111 y hay que volver hasta la 1.',
        ],
      },
      {
        titulo: 'Lo que se pierde aquí',
        parrafos: [
          'En [el array ordenado](orden) las tres o cuatro últimas preguntas solían caer en la misma línea, mientras que en los pisos de abajo cada una cae en una distinta. Lo que se gana arriba se va por aquí. Con diez millones de claves, y buscando en los dos sin saltos que adivinar, este tarda 2379 ciclos por búsqueda y el ordenado 2565, que es casi lo mismo. Falta [pedir las líneas con tiempo](caso:pedir-la-linea).',
        ],
      },
      {
        titulo: 'Un piso a medias',
        parrafos: [
          'Si el número de claves no llena el último piso, [unas búsquedas dan un paso más que otras](caso:diez-claves), y el procesador, que tiene que adivinar en cuál se acaba el bucle, a veces falla. Se arregla dando siempre los mismos pasos y comparando en el último con una clave que no cambie el resultado.{slotin «Removing the Last Branch»}',
        ],
      },
    ],
  },

  linea: {
    apartados: [
      {
        parrafos: [
          'Un trozo de un array mucho más largo que [el de arriba](pisos), las dieciséis casillas que van de la 16 a la 31. A 4 bytes cada una son 64, lo que la memoria entrega de una vez, y todas cuelgan de la casilla 1, cuatro pisos más abajo.',
        ],
      },
      {
        titulo: 'Pedir sin saber cuál',
        parrafos: [
          'Las hijas de la casilla k son la 2k y la 2k + 1, sus nietas van de la 4k a la 4k + 3, y las que están cuatro pisos más abajo, de la 16k a la 16k + 15. Estando en la 1 no hay manera de saber a cuál de las dieciséis se llegará, pero será a una de ellas, y como están todas en la misma línea, [se pide y ya está](caso:pedir-la-linea).{slotin «Prefetching»}',
        ],
      },
      {
        titulo: 'Cuatro viajes a la vez',
        parrafos: [
          'Después de pedir una línea el programa sigue bajando sin esperarla, y en cada casilla pide otra. Cuando llega a la 22, la suya lleva cuatro pasos de camino. Con diez millones de claves la búsqueda baja de 2379 ciclos a 678. En [el array ordenado](orden) también se puede pedir por adelantado, pero las dos claves que pueden tocar están lejos una de otra, hay que traer las dos líneas y se queda en 1252.',
          'Con más adelanto no va mejor. Seis pisos más abajo son sesenta y cuatro casillas, que ocupan cuatro líneas, y como se pide solo la primera, tres veces de cada cuatro la que hace falta es otra. Tarda 1602.',
        ],
      },
      {
        titulo: 'Si el array no empieza donde una línea',
        parrafos: [
          'Las dieciséis solo caben en una línea si la casilla 0 está al principio de otra, y eso hay que pedirlo, porque `malloc` da direcciones que son múltiplos de 16. Un `std::vector` de diez millones de enteros me empieza [16 bytes después](caso:mal-alineado), y entonces, de cada dieciséis descendientes, cuatro caen en la línea siguiente, que nadie ha pedido. El resultado sale bien de todas formas, y lo único que se nota es que tarda más.',
        ],
      },
      {
        titulo: 'Se gasta memoria para ahorrar espera',
        parrafos: [
          'De cada línea que se trae se usa una clave, y si hay otros programas leyendo a la vez, se nota.{slotin «Prefetching»} En los últimos pisos se piden casillas que ni siquiera existen, pero no pasa nada, porque es solo un aviso al procesador, que lo descarta si la dirección no vale.',
        ],
      },
    ],
  },
};
