/**
 * Lo que se lee de cada pieza. Las casillas salen de `colas-de-prioridad/monticulo`, las comparaciones de `niveles` y de
 * `construir`, y los ciclos, de `aridad`, con las dos filas que eligen al menor hermano sin saltar. Lo que contesta una cola
 * vacía está probado con `std::priority_queue`, la de GCC 15, y cuántos se quedan donde caen, contado con un millón de números
 * al azar.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  mit: 'mit-6006-2020-lec08',
  dpv: 'dpv-2006-ch04',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  dos: {
    apartados: [
      {
        parrafos: [
          'Doce números en un array, mirados como si fueran un árbol. [El primero](dos/raiz) está arriba, de él cuelgan los dos siguientes, de esos dos los cuatro que van detrás, y así hasta que se acaban.',
          'El árbol de alambre no está en la memoria. Solo están las doce casillas de abajo, y quién cuelga de quién [se calcula](caso:de-padre-en-padre).',
        ],
      },
      {
        titulo: 'La regla',
        parrafos: [
          'Ningún número es mayor que los que cuelgan de él.{mit p. 4} Eso es todo lo que se pide, así que entre dos hermanos puede haber cualquier cosa y [el array no está ordenado](caso:no-esta-ordenado). Es menos de lo que promete una lista ordenada, y por eso cuesta mucho menos mantenerlo.',
        ],
      },
      {
        titulo: 'El menor, siempre a mano',
        parrafos: [
          'Aunque sigan llegando números, para saber cuál es el menor basta con mirar el primero. [Sacarlo](caso:sacar) y [meter otro](caso:meter-el-5) mueven como mucho un número por piso, que con un millón son veinte pisos. En una lista ordenada, meter uno puede obligar a correr a un millón, y en una sin ordenar hay que mirarlos todos para encontrar el menor.',
        ],
      },
      {
        titulo: 'Si ya están todos',
        parrafos: [
          'No hace falta meterlos de uno en uno, porque [se pueden dejar como estén](caso:todos-de-golpe) e ir corrigiendo a cada padre, empezando por el último. Con un millón de números al azar sale a 0,74 intercambios por número, cuando metiéndolos son 1,28, y si vienen de mayor a menor la diferencia es enorme, uno por número contra casi dieciocho.',
        ],
      },
      {
        titulo: 'Para buscar no sirve',
        parrafos: [
          'La regla solo descarta lo que está debajo de uno mayor que el que se busca, y así [encontrar el 22](caso:buscar-el-22) obliga a mirar once casillas de doce. Quien necesite saber dónde está cada número tiene que apuntar aparte su casilla y corregirla cada vez que alguien se mueva.',
        ],
      },
    ],
  },

  'dos/raiz': {
    apartados: [
      {
        parrafos: [
          'La casilla 0, con el 3. Cualquier otro número tiene encima a uno que no es mayor que él, ese tiene encima a otro, y siguiendo se llega siempre aquí. El menor de todos no puede estar en ningún otro sitio, así que para saber cuál es basta con leer una casilla.',
        ],
      },
      {
        titulo: 'Cuando se va',
        parrafos: [
          'Queda un hueco delante. Correr a los demás una casilla no vale, porque a casi todos les tocaría otro padre y habría que volver a empezar. Lo que se puede quitar sin que cambie nada es [la última](dos/ultimo), de modo que [se vacía esa](caso:sacar), y al número que había en ella se le busca un sitio empezando por aquí.',
        ],
      },
      {
        titulo: 'Preguntarle a una cola vacía',
        parrafos: [
          '[Al sacar el último](caso:el-ultimo-que-queda) ya no hay casilla 0 que leer, y `std::priority_queue` no avisa. Le he pedido el menor a una cola recién vaciada y me ha contestado 0, que nadie había metido, y al pedírselo a otra que no se había usado nunca el programa se ha caído. Antes hay que mirar si está vacía.',
        ],
      },
    ],
  },

  'dos/segundo': {
    apartados: [
      {
        parrafos: [
          'El 7 y el 12, en las casillas 1 y 2. Uno de los dos es siempre el segundo menor, y del otro no se sabe nada. El tercero menor es aquí el 9, que [está un piso más abajo](caso:no-esta-ordenado).',
        ],
      },
      {
        titulo: 'Por qué sube el menor de los dos',
        parrafos: [
          'Al irse [el 3](dos/raiz) hay que poner a uno arriba. Si subiera el 12 quedaría por encima del 7, y ya no se cumpliría la regla. [Subiendo el 7](caso:sacar) el 12 sigue debajo de uno menor que él, y no hay que tocar ni a él ni a nada de lo que le cuelga.',
          'El hueco baja a la casilla del 7 y allí se repite lo mismo con sus hijos, así que en cada piso son dos comparaciones, una entre los hermanos y otra con el que espera.',
        ],
      },
    ],
  },

  'dos/tercero': {
    apartados: [
      {
        parrafos: [
          'El 18, el 9, el 40 y el 60, en las casillas de la 3 a la 6. Los dos primeros cuelgan del 7 y los otros dos, del 12, que son [los de encima](dos/segundo).',
        ],
      },
      {
        titulo: 'La cuenta, hacia abajo y hacia arriba',
        parrafos: [
          'Los hijos de la casilla i están en la 2i + 1 y en la 2i + 2, y así de la 1 salen la 3 y la 4, y de la 2, la 5 y la 6. Para subir se le quita 1 y se divide entre 2, y si sobra algo se tira.{mit p. 3} Como la 3 y la 4 dan las dos 1, no hay que saber si se es el hijo de la izquierda o el de la derecha. [Desde la casilla 9](caso:de-padre-en-padre) se llega a la 0 con tres de estas cuentas.',
        ],
      },
      {
        titulo: 'Quién puede estar aquí',
        parrafos: [
          'Casi cualquiera. En este piso están el tercero menor, que es el 9, y [el mayor de todos](caso:no-esta-ordenado), el 60. De un número solo se sabe que no es menor que los que tiene encima ni mayor que los que le cuelgan.',
        ],
      },
    ],
  },

  'dos/ultimo': {
    apartados: [
      {
        parrafos: [
          'De la casilla 7 a la 11. Es el único piso que puede estar a medias, y como se llena de izquierda a derecha, en el array nunca queda un hueco en medio.',
        ],
      },
      {
        titulo: 'Por aquí se entra',
        parrafos: [
          'Un número nuevo solo puede ir a la primera casilla libre, que es la que mantiene la forma. Después se compara con su padre, y si es menor cambian de sitio. [El 5](caso:meter-el-5) sube así hasta [la casilla 0](dos/raiz), y [el 42](caso:meter-el-42) se queda donde ha caído.',
          'Lo corriente es subir poco. Los números pequeños se han ido quedando arriba y en este piso, cuando está lleno, está la mitad de todos, así que uno que llega al azar encuentra enseguida a otro menor. Metiendo un millón, 39 de cada cien no se mueven y otros 29 suben un piso. La media son 1,28 pisos de los veinte que hay.',
        ],
      },
      {
        titulo: 'Y por aquí se sale',
        parrafos: [
          'La última casilla es la que se quita al [sacar el menor](caso:sacar). El número que tenía viene del fondo, suele ser de los grandes y casi siempre acaba otra vez en el fondo. La cola de la biblioteca de C++ cuenta con eso y baja el hueco hasta abajo sin preguntar por él, con lo que hace 18,6 comparaciones por número, cuando son un millón, en lugar de 34,9.',
        ],
      },
    ],
  },

  cuatro: {
    apartados: [
      {
        parrafos: [
          'Los mismos doce números que [en el de al lado](dos), y la misma regla. Solo cambia la cuenta, porque los hijos de la casilla i van de la 4i + 1 a la 4i + 4, y para subir se quita 1 y se divide entre 4.',
        ],
      },
      {
        titulo: 'Subir es más corto',
        parrafos: [
          'Hay menos pisos, tres en lugar de cuatro, y con un millón de números, once en lugar de veinte. Un número que sube solo se compara con su padre, así que [meter el 5](caso:meter-el-5) son dos comparaciones donde antes eran tres.',
        ],
      },
      {
        titulo: 'Bajar cuesta lo mismo',
        parrafos: [
          '[Al sacar](caso:sacar-con-cuatro) hay que encontrar en cada piso al menor de cuatro hermanos, que son cuatro comparaciones en lugar de dos, pero como hay la mitad de pisos se queda en tablas. Con un millón de números salen 36,2 comparaciones por cada uno, y con dos hijos, 34,9.',
        ],
      },
      {
        titulo: 'Cuál va más deprisa',
        parrafos: [
          'Con mil números, que caben en la primera caché, el de dos hijos, a 103 ciclos por número contra 133. Con ocho millones, el de cuatro, a 1232 contra 2134, porque cada piso obliga a esperar a la memoria y aquí hay la mitad.',
          'También importa cuántas veces se sube por cada una que se baja. En el algoritmo de Dijkstra se sube mucho, y la recomendación es poner tantos hijos como aristas salen de media de cada vértice.{dpv p. 125}',
        ],
      },
    ],
  },

  'cuatro/raiz': {
    apartados: [
      {
        parrafos: [
          'La casilla 0, y otra vez el 3, porque da lo mismo cuántos hijos tenga cada uno y el menor solo puede estar aquí. Lo que cambia es que, [al irse](caso:sacar-con-cuatro), el que lo sustituye sale de [cuatro candidatos](cuatro/hermanos) y no de dos.',
        ],
      },
      {
        titulo: 'Tres casillas delante',
        parrafos: [
          'Los hermanos van de cuatro en cuatro, y el primer grupo empieza en la casilla 1. En una línea de caché caben dieciséis números de 4 bytes, y si la casilla 0 está al principio de una, en ella caen las casillas de la 0 a la 15. El grupo que va de la 13 a la 16 queda entonces repartido entre dos líneas, y cada vez que toque mirarlo habrá que traer las dos.',
          'Se arregla dejando tres casillas sin usar delante de la raíz, con lo que todos los grupos empiezan en un múltiplo de cuatro y ninguno se parte.',
        ],
      },
    ],
  },

  'cuatro/hermanos': {
    apartados: [
      {
        parrafos: [
          'El 7, el 9, el 18 y el 25, en las casillas de la 1 a la 4. Que estén de menor a mayor es casualidad, porque en [el grupo de abajo](cuatro/nietos) van el 31, el 60, el 12 y el 45.',
        ],
      },
      {
        titulo: 'Traer uno es traerlos todos',
        parrafos: [
          'Los cuatro ocupan 16 bytes seguidos, y como la memoria entrega 64 de una vez, la espera es la misma para uno que para cuatro. [Encontrar al menor](caso:sacar-con-cuatro) son después tres comparaciones, que al lado de lo que se ha esperado no se notan.',
        ],
      },
      {
        titulo: '¿Y si fueran dieciséis?',
        parrafos: [
          'Llenarían la línea entera, y se puede. Comparados de uno en uno saldría caro, pero este procesador los compara a la vez y le bastan cuatro comparaciones para quedarse con el menor. Con ocho millones de números tarda 568 ciclos por cada uno, la cuarta parte que `std::priority_queue`.',
        ],
      },
    ],
  },

  'cuatro/nietos': {
    apartados: [
      {
        parrafos: [
          'De la casilla 5 a la 11. Los cuatro primeros cuelgan del 7 y los otros tres, del 9. [El 18 y el 25](cuatro/hermanos) no tienen a nadie todavía, porque las casillas se llenan en orden y sus hijos irían de la 13 a la 20.',
        ],
      },
      {
        titulo: 'Un grupo sin completar',
        parrafos: [
          'Al 9 le falta un hijo. Solo le puede pasar al último padre, y el programa tiene que contarlo, porque si mirara siempre a cuatro hermanos leería aquí la casilla 12, que no es del montículo, y podría subir un número que no ha metido nadie.',
        ],
      },
      {
        titulo: 'Ya es el fondo',
        parrafos: [
          '[Sacando el 3](caso:sacar-con-cuatro) el hueco llega aquí en dos pasos, cuando en el árbol de al lado hacen falta tres. En cada piso caben cuatro veces más que en el de encima, 1, 4 y 16, y así en tres pisos hay sitio para 21 números y en cuatro del otro, para 15.',
        ],
      },
    ],
  },
};
