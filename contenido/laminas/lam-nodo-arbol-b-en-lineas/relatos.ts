/**
 * Lo que se lee de cada pieza. Los tamaños salen de `arboles-para-la-cache/mas`, los ciclos de `arboles-para-la-cache/nodo` y
 * los de las claves en orden, de `arboles-equilibrados/ciclos`. Lo que hace el compilador, de mirar lo que genera GCC 15 con
 * `menores`. Lo demás se cuenta en el dibujo.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  rao: 'rao-ross-2000-csb',
  zen4: 'amd-2023-sog-zen4-57647',
  norma: '07-spec-2026-wg21-cpp26-n5050',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  nodo: {
    apartados: [
      {
        parrafos: [
          'Veinte claves y las direcciones de veintiún hijos, en 256 bytes seguidos. Las claves hacen de letreros, y así, entre el 36 y el 40 cuelga todo lo que va del 37 al 40. Hay un hijo más que claves porque también cuelga algo delante de la primera y detrás de la última.',
        ],
      },
      {
        titulo: 'Una espera para elegir entre 21',
        parrafos: [
          'Traer algo de la memoria son cientos de ciclos, y compararlo, uno. Un árbol con [una clave por nodo](binario) paga esa espera para descartar la mitad de lo que queda, mientras que aquí se paga para [quedarse con un camino de 21](caso:en-el-nodo). Con nodos de una clave harían falta entre cuatro y cinco esperas para llegar a lo mismo.',
        ],
      },
      {
        titulo: 'Las claves juntas, y los hijos aparte',
        parrafos: [
          'Las claves van del byte 0 al 79 y los hijos, del 88 al 255. Parecería más natural poner a cada clave su hijo al lado, pero cada pareja son 12 bytes, en una línea cabrían cinco, y para comparar las veinte claves habría que leer las cuatro líneas siempre. De esta manera se leen las dos primeras, y de las direcciones, solo la línea en la que esté la que toca.',
          'El nodo empieza donde empieza una línea, y así sus 256 bytes son cuatro justas. Si empezara en cualquier otra parte estarían repartidos en cinco.',
        ],
      },
      {
        titulo: 'Lleno, y llega otra',
        parrafos: [
          'Con veinte claves no cabe ninguna más, así que el nodo [se parte por la mitad](caso:no-cabe) y una clave sube al piso de arriba para separar las dos partes. Cada una nace con sitio para otras diez, de modo que tardará en volver a pasar.',
        ],
      },
      {
        titulo: 'Por qué cuatro líneas',
        parrafos: [
          'Con un millón de claves, buscar una cuesta 628 ciclos en el programa del capítulo. Con nodos de una sola línea son 1413, porque en 64 bytes caben cuatro claves con sus cinco hijos y el árbol sale mucho más alto. Con nodos de 4 KiB hay menos pisos y aun así son 1048, porque en cada uno de los de dentro caben 340 claves, que son 22 líneas que traer y comparar, y en la hoja, 1020, que son 64. De 256 bytes a 1024 apenas cambia.',
        ],
      },
    ],
  },

  'nodo/claves': {
    apartados: [
      {
        parrafos: [
          'Una línea de caché son los 64 bytes que la memoria entrega de una vez. En esta hay dieciséis claves de 4 bytes y nada más, y se usan todas.',
        ],
      },
      {
        titulo: 'Contando sale el hijo',
        parrafos: [
          'El programa [cuenta cuántas claves son menores](caso:en-el-nodo) que la que le han pedido. Con el 39 son nueve, del 4 al 36, y como el hijo que tiene nueve claves a su izquierda es [el décimo](nodo/hijos), por ahí se sigue.',
          'También sale bien por los extremos. Si la que se busca es [menor que todas](caso:los-extremos) la cuenta da 0 y toca el primer hijo, y si es mayor que las veinte, el último, así que no hacen falta casos aparte.',
        ],
      },
      {
        titulo: 'Por qué las mira todas',
        parrafos: [
          'El programa podría pararse en la primera clave que no sea menor, pero para eso haría falta un salto después de cada comparación, y el procesador tendría que adivinar en cuál se sale. Contándolas todas hace siempre lo mismo y no hay nada que adivinar.',
          'Además se pueden comparar varias de un golpe. Si no se le dice en qué procesador va a correr, GCC las mira de cuatro en cuatro. Con el `-mavx2` del capítulo van de ocho en ocho, y dejándole usar todo lo que tiene uno como este, la línea entera se compara con una sola instrucción.',
        ],
      },
      {
        titulo: 'Verla aquí no es haberla encontrado',
        parrafos: [
          '[El 36 está escrito en el nodo](caso:esta-escrita), y aun así hay que seguir bajando, porque en un árbol B+ las claves de verdad están todas en las hojas, con lo que las acompañe, y las de aquí arriba son copias que sirven para separar. Si el 36 se borra de su hoja, el letrero puede quedarse donde está, que separa igual de bien.',
        ],
      },
    ],
  },

  'nodo/mezcla': {
    apartados: [
      {
        parrafos: [
          'En la segunda línea van las cuatro claves que no cabían en la primera, la cuenta de las que hay y las direcciones de los cinco primeros hijos. Como lleva claves se lee en todas las búsquedas, y se pide a la vez que [la primera](nodo/claves), porque para saber dónde está basta con sumar 64 a la dirección del nodo.',
        ],
      },
      {
        titulo: 'Cuando con esta basta',
        parrafos: [
          'Cinco de los veintiún hijos ya han venido con ella. [Buscando el 10](caso:segun-la-clave) hay dos claves menores, toca el tercero y no hay que traer nada más. Con el nodo lleno pasa más o menos en una de cada cuatro búsquedas, y con él [a medio llenar](caso:a-medio-llenar), en casi la mitad, porque son cinco hijos de once.',
        ],
      },
      {
        titulo: 'La n y las casillas vacías',
        parrafos: [
          'La n es cuántas claves hay, y la búsqueda se las arregla sin mirarla. En las casillas que sobran está escrito el entero más grande que cabe en 4 bytes, el 2 147 483 647, que en el dibujo es un ∞ porque [no es menor que nada](caso:a-medio-llenar). Así la cuenta sale bien sin saber dónde acaban las claves. Es un truco que ya daban Rao y Ross.{rao p. 5}',
          'Quien la usa es la inserción, que tiene que saber [cuántas claves se corren](caso:meter-una) y si [queda sitio](caso:no-cabe).',
        ],
      },
      {
        titulo: 'Cuatro bytes en los que no se guarda nada',
        parrafos: [
          'La n acaba en el byte 83. Una dirección ocupa 8 y tiene que empezar en un múltiplo de 8, así que la primera no puede ir antes del 88, y los cuatro de en medio se quedan sin usar.',
        ],
      },
    ],
  },

  'nodo/hijos': {
    apartados: [
      {
        parrafos: [
          'Ocho direcciones, desde la del sexto hijo hasta la del decimotercero. Cada una es un número de 8 bytes que dice en qué byte de la memoria empieza un nodo del piso de abajo.',
        ],
      },
      {
        titulo: 'Dónde está la que toca',
        parrafos: [
          'Si ha salido el décimo hijo, delante de su dirección hay otras nueve, que son 72 bytes, y como la primera está en el byte 88 del nodo, la suya está en el 160. [Las dos primeras líneas](nodo/claves) llegan hasta el 127 y esta hasta el 191, así que [está aquí](caso:en-el-nodo). De los 64 bytes de la línea se usan 8.',
        ],
      },
      {
        titulo: '¿Hay que esperar otra vez?',
        parrafos: [
          'Hasta que no se han contado las claves no se sabe qué hijo toca, así que el programa pide esta línea más tarde que las otras dos. Suele estar ya de camino, porque el procesador lleva la cuenta de las líneas que se le piden y, cuando van seguidas, trae por adelantado las que vienen detrás.{zen4 §2.12.1, p. 41}',
        ],
      },
      {
        titulo: 'La que no se puede adelantar',
        parrafos: [
          'La primera línea del hijo sí que hay que esperarla. Dónde está solo lo pone aquí, y hasta que no se lee [no se puede pedir](caso:en-el-nodo). Por eso lo que cuesta una búsqueda depende de los pisos que tenga el árbol, y mucho menos de las líneas que se lean en cada uno.',
        ],
      },
    ],
  },

  'nodo/ultimos': {
    apartados: [
      {
        parrafos: [
          'Aquí están las direcciones de los ocho últimos hijos. Esta línea hace falta [cuando son menores trece claves o más](caso:segun-la-clave), y entonces la que sobra es [la tercera](nodo/hijos), porque en una búsqueda nunca se usan las dos.',
        ],
      },
      {
        titulo: 'Dos tercios de direcciones',
        parrafos: [
          'De los 256 bytes del nodo, 168 son direcciones, y en cada búsqueda se usa una. Jun Rao y Kenneth Ross encontraron la manera de quitar casi todas. [Si los hijos se guardan seguidos en la memoria](caso:un-solo-puntero), basta con saber dónde empieza el primero,{rao p. 4} y al décimo se llega sumando nueve nodos, que son 9 × 256 bytes. Con lo que se ahorra caben 61 claves donde había 20.',
          'Se paga al meter una clave. Los hermanos tienen que seguir juntos, así que cuando uno se parte hay que copiar el grupo entero a un sitio en el que quepa uno más.{rao p. 5} Con 62 hijos son casi 16 KiB, y en el nodo del dibujo basta con escribir un nodo nuevo y correr unas cuantas direcciones.',
        ],
      },
      {
        titulo: 'Cuando no lleva nada',
        parrafos: [
          'En un nodo [a medio llenar](caso:a-medio-llenar) hay once hijos, y ninguno llega hasta aquí. La línea ocupa sus 64 bytes de todas formas, porque es el sitio que se reserva para poder [meter más claves](caso:meter-una) sin tocar ningún otro nodo.',
        ],
      },
    ],
  },

  binario: {
    apartados: [
      {
        parrafos: [
          '`std::set` guarda cada clave en un nodo suyo, y a cada nodo le toca el sitio que `malloc` tuviera libre en ese momento. Estos cuatro son los que se leen [para buscar el 39](caso:en-el-binario) en un árbol con las quince primeras claves del [nodo de al lado](nodo).',
        ],
      },
      {
        titulo: 'El mismo trabajo, a trozos',
        parrafos: [
          'Cada nodo parte en dos lo que queda, y con cuatro se elige entre dieciséis caminos, casi los mismos que en el otro. Lo que cambia es cuándo se puede pedir cada cosa. Las líneas de al lado van seguidas, y con saber dónde empieza la primera se piden las demás, mientras que aquí la dirección de cada nodo está escrita dentro del anterior.',
        ],
      },
      {
        titulo: 'Lo que se trae y lo que se usa',
        parrafos: [
          'Un nodo son 40 bytes. El color, el padre y los dos hijos ocupan 32, la clave 4 y los 4 últimos van vacíos. Para buscar solo se miran la clave y uno de los hijos, que son 12, así que en las cuatro líneas han venido 256 bytes y se han usado 48. Del nodo de al lado vienen tres líneas, 192 bytes, y se usan 88.',
        ],
      },
      {
        titulo: 'Con un millón de claves',
        parrafos: [
          'El camino son unos veinte nodos. Los de arriba salen en todas las búsquedas y suelen estar ya en la caché, pero los demás hay que esperarlos, uno detrás de otro, y en el programa del capítulo se tarda más de cinco veces lo que con nodos de cuatro líneas.',
        ],
      },
      {
        titulo: 'A cambio, no se mueven',
        parrafos: [
          'Quien se guarde la dirección de una clave de `std::set` puede seguir usándola aunque después entren y salgan otras mil, porque lo garantiza la norma.{norma §23.2.7.1, párr. 175} En el nodo de al lado, [meter una clave](caso:meter-una) corre a las demás de sitio.',
        ],
      },
    ],
  },

  'binario/primero': {
    apartados: [
      {
        parrafos: [
          'La raíz del árbol. Su dirección está en el propio `std::set`, y por eso se puede pedir nada más empezar, que es algo que no se puede hacer con ninguno de los otros tres.',
        ],
      },
      {
        titulo: 'Lo que se saca de ella',
        parrafos: [
          'El 39 es mayor que 32, así que [se sigue por la derecha](caso:en-el-binario), hacia [el 48](binario/segundo), y de quince claves quedan siete. Se ha esperado un viaje entero a la memoria para hacer una comparación.',
        ],
      },
      {
        titulo: 'El resto de la línea',
        parrafos: [
          'Con los 40 bytes del nodo llegan los otros 24 de la línea, que son el principio de lo que haya puesto `malloc` a continuación. Como `malloc` reparte trozos que empiezan en un múltiplo de 16, un nodo que caiga al principio de una línea, o en su byte 16, cabe en ella. Si cae en el 32 o en el 48 se sale, y hay que traer dos líneas para leerlo.',
        ],
      },
    ],
  },

  'binario/segundo': {
    apartados: [
      {
        parrafos: [
          'El 48 está en cualquier otra parte de la memoria, y el sitio solo estaba escrito en [la raíz](binario/primero), así que hasta que no ha llegado esa línea [no se ha podido pedir esta](caso:en-el-binario).',
          'El 39 es menor que 48. Se sigue por la izquierda, y de siete claves quedan tres.',
        ],
      },
      {
        titulo: 'Aquí adivinar no ayuda',
        parrafos: [
          'Mientras espera, el procesador apuesta por qué lado se va a seguir. En un array ordenado eso le deja pedir ya la clave siguiente, porque su posición sale de una cuenta. En un árbol con punteros puede acertar el lado y no tener nada que pedir, porque la dirección está dentro de la línea que todavía no ha llegado.',
        ],
      },
    ],
  },

  'binario/tercero': {
    apartados: [
      {
        parrafos: [
          'El 40. El 39 es menor, se va otra vez a la izquierda y queda [una sola clave](binario/cuarto) por mirar. Es [la tercera espera](caso:en-el-binario).',
        ],
      },
      {
        titulo: 'Meterlas en orden no lo arregla',
        parrafos: [
          'Si las claves entran de menor a mayor, `malloc` deja los nodos uno detrás de otro, y con eso parece que se tendría que buscar más deprisa. Con un millón en un `std::map` se tarda más, 3894 ciclos por búsqueda en vez de 3466. En cada piso se salta por encima de la mitad de lo que queda, así que el siguiente cae casi siempre igual de lejos, y encima los nodos de arriba quedan separados por potencias de dos, van todos a parar al mismo conjunto de la caché y se echan unos a otros.',
        ],
      },
    ],
  },

  'binario/cuarto': {
    apartados: [
      {
        parrafos: [
          'El 36, y no hay más. El 39 es mayor, y a la derecha del 36, que es donde estaría si estuviera en el árbol, no cuelga nada. Con [cuatro esperas](caso:en-el-binario) queda un camino de dieciséis.',
        ],
      },
      {
        titulo: 'Qué contesta la búsqueda',
        parrafos: [
          '`lower_bound` da la primera clave que no es menor que la pedida, y con el 39 es [el 40](binario/tercero), el último nodo en el que se fue por la izquierda. El programa lo va apuntando mientras baja, para no tener que volver a subir a buscarlo.',
        ],
      },
      {
        titulo: 'Las esperas no se solapan',
        parrafos: [
          'Si las cuatro líneas se pudieran pedir a la vez se tardaría poco más que en traer una, que es lo que pasa en [el nodo de al lado](nodo). Hay búsquedas en las que se puede hacer algo parecido, y son las que no necesitan punteros porque la dirección de cada clave se calcula.',
        ],
      },
    ],
  },
};
