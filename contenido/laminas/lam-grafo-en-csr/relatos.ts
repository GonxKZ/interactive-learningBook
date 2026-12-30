/**
 * Lo que se lee de cada pieza. Los números de los dos arrays son los que escribe `grafos/construir`, y también lo que ocupa
 * el grafo de cuatro millones de vértices guardado de cada manera. Lo que tarda la ciudad con los números barajados lo mide
 * `grafos/rejilla`. Lo demás se puede rehacer con lápiz.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  shun: 'mit-6172-2018-lec22',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  dibujo: {
    apartados: [
      {
        parrafos: [
          'Seis vértices, con los números del 0 al 5, y nueve aristas. Cada arista va en un sentido, así que del 0 se puede pasar al 4 y del 4 al 0, no. Para guardar el grafo basta con apuntar adónde se va desde cada vértice, y eso es lo que hay en los dos arrays de delante, [`inicio`](inicio) y [`vecinos`](vecinos). [Los vecinos del 3](caso:los-del-tres), por ejemplo, se encuentran leyendo cuatro números.',
        ],
      },
      {
        titulo: 'La forma no se guarda',
        parrafos: [
          'Si el 4 estuviera arriba y el 2 abajo, los dos arrays serían los mismos, porque solo dicen quién va con quién. Un mapa que quiera recordar dónde está cada esquina necesita otro array, con la posición de cada una en la casilla de su número.',
        ],
      },
      {
        titulo: 'Por qué tienen número y no nombre',
        parrafos: [
          'El número dice también en qué casilla hay que mirar. Con los nombres de las calles, antes de dar un paso habría que buscar cada esquina en una tabla. Si se numeran desde el 0 y sin saltarse ninguno,{shun p. 13} lo que se sabe del vértice 3 está en la casilla 3, y se llega con una cuenta.',
        ],
      },
      {
        titulo: 'Podrían apuntarse todas las parejas',
        parrafos: [
          'Con seis vértices hay 36 parejas, contando los dos sentidos y también la de cada vértice consigo mismo. [Una casilla para cada una](caso:la-tabla) es lo primero que se ocurre, y aquí no estaría mal. Con los cuatro millones de esquinas del principio del capítulo harían falta 2 TiB, aunque cada casilla fuera de un solo bit, y casi todo serían ceros.',
        ],
      },
      {
        titulo: 'Los mismos vértices con otros números',
        parrafos: [
          'Al repartir los números de otra manera el grafo es el mismo, pero los arrays salen distintos. Al resultado le da igual y al tiempo no, porque los vértices con números parecidos tienen a sus vecinos cerca en la memoria. Con las mismas calles y los números barajados, el recorrido del principio del capítulo tarda más de diez veces lo que tarda con los mejores.',
        ],
      },
    ],
  },

  'dibujo/v0': {
    apartados: [
      {
        parrafos: [
          'Del 0 salen tres flechas, al 1, al 3 y al 4. Como tiene el número más bajo, sus vecinos son los primeros del array y ocupan las casillas 0, 1 y 2.',
        ],
      },
      {
        titulo: 'Cuántos tiene, sin contarlos',
        parrafos: [
          'En su casilla de `inicio` hay un 0 y en la siguiente un 3. Si se restan sale cuántos vecinos tiene, lo que se llama su *grado*,{shun p. 22} y la resta cuesta lo mismo con tres que con tres millones, porque no se ha leído ninguno.',
        ],
      },
      {
        titulo: 'Buscar a uno entre ellos',
        parrafos: [
          'Para saber [si hay una arista del 0 al 4](caso:estan-unidos) sí hay que leer los vecinos, y aquí el 4 es el último. Cuando un vértice tiene un millón de vecinos conviene que estén ordenados de menor a mayor, porque entonces se puede mirar el de en medio y descartar la mitad, y con veinte lecturas se sabe. En [una tabla con todas las parejas](tabla) basta una.',
        ],
      },
      {
        titulo: 'Unos con muchos y otros con ninguno',
        parrafos: [
          'En este grafo los vértices tienen entre cero y tres vecinos. En una red en la que se apunte quién sigue a cada persona, casi todas tienen pocos seguidores y unas cuantas famosas, muchísimos.{shun p. 18} Con el mismo sitio reservado para cada una sobraría casi todo, o a las famosas les faltaría. Por eso los vecinos van [todos seguidos](vecinos), cada vértice ocupa solo lo que necesita y en [otro array](inicio) se apunta dónde empieza cada uno.',
        ],
      },
    ],
  },

  'dibujo/v1': {
    apartados: [
      {
        parrafos: [
          'Los vecinos del 1 son el 2 y el 4. Van detrás de los tres del 0, en las casillas 3 y 4 de `vecinos`. Que el 4 esté en la casilla 4 es casualidad.',
        ],
      },
      {
        titulo: 'Una flecha más',
        parrafos: [
          'Para [añadir la que va del 1 al 5](caso:anadir-una) haría falta un sitio libre detrás de los suyos, y la casilla 5 ya es del 3. Hay que correr las cuatro aristas que quedan a la derecha y sumar uno a los cinco números de `inicio` que vienen después. Quitar una es lo mismo hacia el otro lado.',
        ],
      },
      {
        titulo: 'Cuando el grafo es grande',
        parrafos: [
          'Con cien millones de aristas se mueve de media la mitad, cincuenta millones de números para añadir uno. Julian Shun apunta este coste como n + m, los vértices más las aristas,{shun p. 16} porque en el peor caso hay que tocar los dos arrays enteros, y aconseja guardarlo así cuando el grafo ya no va a cambiar.{shun p. 17}',
        ],
      },
      {
        titulo: 'Apuntar aparte las nuevas',
        parrafos: [
          'Cuando el grafo cambia de vez en cuando, las aristas nuevas se dejan aparte, en una lista corta que también hay que mirar cada vez que se buscan vecinos, y cuando se ha hecho larga se [construye todo otra vez](caso:construir). Si el grafo cambia a cada momento sale mejor [un vector por vértice](vectores), que solo mueve lo suyo.',
        ],
      },
    ],
  },

  'dibujo/v2': {
    apartados: [
      {
        parrafos: [
          'Al 2 se llega desde el 1 y desde el 4, pero no se puede salir. En el array de los vecinos no hay nada suyo, y aun así tiene [casilla en `inicio`](inicio/empieza), porque el número de cada vértice es el de su casilla, y si faltara esta, las del 3 en adelante quedarían corridas.',
        ],
      },
      {
        titulo: 'Dos cincos seguidos',
        parrafos: [
          'En la casilla del 2 pone 5 y en la del 3 también, o sea que [los suyos acaban donde empiezan](caso:uno-sin-nadie). Un bucle que va de la casilla 5 hasta antes de la 5 no da ninguna vuelta, así que el programa trata al 2 como a cualquier otro y no tiene que preguntar antes si hay alguien.',
        ],
      },
      {
        titulo: 'Aparece entre los vecinos de otros',
        parrafos: [
          'En `vecinos` hay un 2 en la casilla 3 y otro en la 8, uno por cada flecha que le llega. A un vértice sin ninguna flecha, ni de entrada ni de salida, no se le vería en todo el array, y de él solo quedaría su casilla de `inicio`.',
        ],
      },
      {
        titulo: 'Un grafo sin aristas',
        parrafos: [
          'Si no hubiera ninguna flecha, `inicio` serían siete ceros y `vecinos` no tendría ninguna casilla. Todos los vértices estarían como el 2, y los programas que recorren el grafo seguirían funcionando sin cambiarles nada.',
        ],
      },
    ],
  },

  'dibujo/v3': {
    apartados: [
      {
        parrafos: [
          'Del 3 se va al 0 y al 4. Sin mirar el dibujo [se averigua con cuatro lecturas](caso:los-del-tres). Dos son de `inicio`, y dicen de qué casilla a qué casilla hay que mirar, y las otras dos son [los vecinos](vecinos/arista).',
        ],
      },
      {
        titulo: 'De quién es la casilla 5',
        parrafos: [
          'El 2 y el 3 tienen los dos un 5 en `inicio`, y la casilla solo puede ser de uno. Es del 3, porque los del 2 acaban antes de empezarla. Cuando varios vértices seguidos tienen el mismo número, de todos ellos solo el último puede tener vecinos.',
        ],
      },
      {
        titulo: 'Una calle de doble sentido',
        parrafos: [
          'Entre el 0 y el 3 hay [una flecha para la ida y otra para la vuelta](caso:ida-y-vuelta), cada una guardada con los vecinos del vértice del que sale. Las calles de la ciudad del capítulo están todas así. Cada una ocupa dos casillas, y a cambio, desde cualquiera de sus dos esquinas se ve la otra.',
        ],
      },
    ],
  },

  'dibujo/v4': {
    apartados: [
      {
        parrafos: [
          'Del 4 se va al 5 y al 2, y están en ese orden porque así venían en la lista [con la que se construyeron los arrays](caso:construir). Son los dos últimos vecinos, los de las casillas 7 y 8.',
        ],
      },
      {
        titulo: 'Los que llegan están repartidos',
        parrafos: [
          'Al 4 llegan tres flechas, más que a ningún otro. En `vecinos` hay un 4 por cada uno, en las casillas 2, 4 y 6, y [para dar con ellos](caso:quien-llega) hay que leer el array entero. En un grafo con dieciséis millones de aristas habría que leerlas todas, aunque al final no llegara ninguna.',
        ],
      },
      {
        titulo: 'Guardarlo también del revés',
        parrafos: [
          'Quien necesita saber a menudo quién llega a cada vértice tiene otros dos arrays con las flechas dadas la vuelta, y en ellos los que llegan al 4 ocupan casillas seguidas. Es el doble de memoria. Con las calles de doble sentido no hace falta, porque se llega desde los mismos sitios a los que se va.',
        ],
      },
      {
        titulo: 'El 5 antes que el 2',
        parrafos: [
          'Quien recorre el grafo mira los vecinos en el orden en que están, así que desde el 4 pasa antes por el 5. Al revés también valdría, pero el recorrido saldría distinto. Para que salga siempre igual, vengan como vengan las aristas, se ordenan [los vecinos de cada vértice](vecinos).',
        ],
      },
    ],
  },

  'dibujo/v5': {
    apartados: [
      {
        parrafos: [
          'Con el 5 se acaban los vértices. No sale de él ninguna flecha, como del 2, y en su casilla de `inicio` hay un 9, aunque la última de `vecinos` es la 8.',
        ],
      },
      {
        titulo: 'Un 9 que no lleva a ningún sitio',
        parrafos: [
          'Parece que el programa va a leer fuera del array. No llega a hacerlo, porque antes mira [la casilla de más](caso:el-ultimo), que le dice dónde acaban los vecinos del 5. También pone 9, y ya no queda nada que leer.',
        ],
      },
      {
        titulo: 'Por el final se añade sin mover nada',
        parrafos: [
          'Si al 5 se le da una flecha, se escribe detrás de todas y solo cambia [el total](inicio/total). Con un vértice nuevo pasa lo mismo. Se repite el último número de `inicio` en una casilla más, y ya hay un vértice 6 sin vecinos.',
        ],
      },
      {
        titulo: 'Cuando las aristas vienen agrupadas',
        parrafos: [
          'Si llegan primero todas las del 0, después todas las del 1 y así hasta el 5, los dos arrays se van escribiendo de izquierda a derecha y no hace falta contar nada antes. Solo hay que apuntar por qué casilla se va cada vez que se cambia de vértice.',
        ],
      },
    ],
  },

  inicio: {
    apartados: [
      {
        parrafos: [
          'Los vecinos de todos van seguidos en el otro array, así que hay que apuntar en qué casilla empiezan los de cada uno. En la 3 hay un 5, y quiere decir que los del 3 empiezan en la casilla 5. En inglés estos números se llaman *offsets*.{shun p. 15}',
        ],
      },
      {
        titulo: 'El final de uno es el principio del siguiente',
        parrafos: [
          'Con un solo número por vértice se saben las dos cosas, dónde empiezan los suyos y dónde acaban. Si se apuntaran por separado el array sería casi el doble de largo, y casi todos los números estarían dos veces.',
        ],
      },
      {
        titulo: 'Cuántas van delante',
        parrafos: [
          'Cada número es también una cuenta, la de las aristas que salen de todos los vértices anteriores. Delante del 3 están las tres del 0 y las dos del 1, y como el 2 no tiene ninguna, son 5. Por eso, aunque las aristas lleguen desordenadas, basta con [contarlas y sumar](caso:construir) para saber dónde va cada una, sin compararlas entre ellas.',
        ],
      },
      {
        titulo: 'Nunca bajan',
        parrafos: [
          'Ningún vértice tiene menos de cero vecinos, así que un número puede repetirse, pero no ser menor que el anterior. Un programa que lea el grafo de un archivo puede comprobarlo antes de fiarse. Si el primero es un 0, ninguno baja y el último es lo que mide `vecinos`, no se va a leer nada de fuera del array.',
        ],
      },
      {
        titulo: 'Lo que ocupa',
        parrafos: [
          'Son cuatro bytes por vértice. En un grafo de 4 194 304 vértices y 16 777 216 aristas este array mide 16 MiB, y el de los vecinos, 64. En total, 80 MiB, contra los 251 que ocupa el mismo grafo con [un vector por vértice](vectores).',
        ],
      },
    ],
  },

  'inicio/empieza': {
    apartados: [
      {
        parrafos: [
          'Cada casilla se lee junto con la siguiente. La 3 dice que los vecinos del 3 empiezan en la casilla 5 del otro array, y la 4, que los del 4 empiezan en la 7. Los del 3 están, por tanto, [en la 5 y en la 6](caso:los-del-tres).',
        ],
      },
      {
        titulo: 'Un 7 que no es ningún vértice',
        parrafos: [
          'En la casilla 4 hay un 7, y en este grafo los vértices acaban en el 5. Los números de `inicio` son sitios y los de [`vecinos`](vecinos/arista) son vértices. En el programa todos son enteros de 32 bits, así que el compilador no dice nada si se usan cambiados, y el error se descubre cuando los resultados salen raros.',
        ],
      },
      {
        titulo: 'Dos lecturas que casi siempre valen por una',
        parrafos: [
          'Para llegar a la casilla de un vértice se multiplica su número por 4 y se suma a la dirección del array, y da igual que sea el primero o el último. La de al lado viene con ella quince de cada dieciséis veces, porque en una línea de caché de 64 bytes caben dieciséis números{shun p. 23} y solo el último de cada línea tiene al siguiente en otra.',
        ],
      },
      {
        titulo: 'Hasta cuántas aristas se puede contar',
        parrafos: [
          'Un entero de 32 bits sin signo llega a 4 294 967 295. Si el grafo tiene más aristas, cada casilla de `inicio` necesita 8 bytes, mientras que las de `vecinos` pueden seguir con 4, porque en ellas solo tiene que caber el número de un vértice.',
        ],
      },
    ],
  },

  'inicio/total': {
    apartados: [
      {
        parrafos: [
          'Hay seis vértices y siete casillas. La última no es de ninguno, y en ella pone cuántas aristas hay en todo el grafo, 9.{shun p. 22}',
        ],
      },
      {
        titulo: 'Quién la necesita',
        parrafos: [
          'Los vecinos de cada vértice acaban donde empiezan los del siguiente, y detrás del 5 no hay ninguno. Con esta casilla [se lee como los demás](caso:el-ultimo). Sin ella, el programa tendría que preguntar en cada vértice si es el último, y en la ciudad del capítulo lo preguntaría cuatro millones de veces para acertar una.',
        ],
      },
      {
        titulo: 'El error de no reservarla',
        parrafos: [
          'Si se pide una casilla por vértice todo parece ir bien hasta que se llega al último. Entonces se lee lo que haya en la memoria detrás del array, y con ese número el programa se cree que tiene cero vecinos, o unos cuantos millones.',
        ],
      },
      {
        titulo: 'En la otra punta sobra una',
        parrafos: [
          'La casilla 0 tiene siempre un 0, porque delante del primer vértice no hay ninguna arista, y no haría falta guardarlo. Se guarda para que el 0 tampoco sea un caso aparte y todos los vértices se lean con las mismas instrucciones.',
        ],
      },
    ],
  },

  marca: {
    apartados: [
      {
        parrafos: [
          'Cada marca señala el sitio al que lleva un número de `inicio`. La de la casilla 3 cae delante de la 5 de `vecinos`, la de la 4 cae delante de la 7, y lo que queda entre las dos son los vecinos del 3.',
        ],
      },
      {
        titulo: 'En la memoria no hay nada',
        parrafos: [
          'Los vecinos del 1 y los del 3 están pegados, y mirando solo ese array no se puede saber dónde acaban unos y empiezan los otros. Las marcas se han dibujado para verlo. Lo que hay de verdad es el número, guardado en el otro array.',
        ],
      },
      {
        titulo: 'Por qué no es un puntero',
        parrafos: [
          'Con la dirección de la casilla también se llegaría, pero son 8 bytes en vez de 4. Además, si el array se copia a otro sitio o se guarda en un archivo, las direcciones dejan de valer y habría que cambiarlas todas. El 5 sigue valiendo, porque se cuenta desde el principio del array, esté donde esté.',
        ],
      },
      {
        titulo: 'Cuando dos caen juntas',
        parrafos: [
          'Entre la marca del 2 y la del 3 no hay sitio para nadie, y así se sabe [que el 2 no tiene vecinos](caso:uno-sin-nadie). Al final del array hay otras dos pegadas, la del 5 y la de la casilla de más.',
        ],
      },
    ],
  },

  vecinos: {
    apartados: [
      {
        parrafos: [
          'Nueve casillas, una por arista, y en cada una el número del vértice al que llega.{shun p. 15} Primero están las que salen del 0, después las del 1 y las del 3, y al final las del 4.',
        ],
      },
      {
        titulo: 'Por qué se leen deprisa',
        parrafos: [
          'La memoria llega al procesador en líneas de 64 bytes, en las que caben dieciséis números de 4,{shun p. 23} así que con el primer vecino de un vértice pueden venir ya los quince siguientes. Al acabar con él, los del próximo están justo detrás, y quien recorre el grafo entero lee este array de corrido.',
        ],
      },
      {
        titulo: 'En qué orden van los de uno',
        parrafos: [
          'Los vecinos de un mismo vértice pueden ir como se quiera. El 4 tiene el 5 delante del 2, y al revés sería el mismo grafo. Si se ordenan de menor a mayor se puede buscar uno por mitades, y para saber qué vecinos tienen en común dos vértices basta con ir leyendo los dos trozos a la vez.',
        ],
      },
      {
        titulo: 'Si cada carretera tiene sus kilómetros',
        parrafos: [
          'En un plano de carreteras hace falta otro número por arista. Puede ir en un tercer array, en la misma casilla que su vecino, o en este, cada vecino con sus kilómetros al lado.{shun p. 15} De la segunda manera vienen juntos en la misma línea, que es lo que interesa si siempre se leen los dos. Pero un recorrido que no mira los kilómetros se los traería igual, y ahí va mejor la primera.',
        ],
      },
    ],
  },

  'vecinos/arista': {
    apartados: [
      {
        parrafos: [
          'Cada arista es un solo número. El 2 de la casilla 3 es la flecha que va del 1 al 2, y lo único que está escrito es adónde llega.',
        ],
      },
      {
        titulo: 'De dónde sale no hace falta escribirlo',
        parrafos: [
          'Quien está leyendo los vecinos del 1 ya sabe que esas flechas salen todas del 1. Con los dos números en cada casilla las aristas podrían estar en cualquier orden, sin `inicio`, pero las 16 777 216 de un grafo grande ocuparían 128 MiB en vez de 80, y para ver los vecinos de un vértice habría que pasar por todas.{shun p. 16}',
        ],
      },
      {
        titulo: 'Llegar por la casilla',
        parrafos: [
          'A veces se tiene el número de la casilla y se quiere saber [de qué vértice sale esa arista](caso:de-quien-es). Se busca en `inicio` el último número que no lo pase, y como están en orden se puede mirar el de en medio y descartar la mitad cada vez. Con cuatro millones de vértices son unas 22 comparaciones.',
        ],
      },
      {
        titulo: 'Quitar muchas',
        parrafos: [
          'Cerrar el hueco que deja una arista obliga a mover todas las que van detrás, y hacerlo una y otra vez es muy lento. Se puede escribir en su casilla un número que no sea de ningún vértice, saltárselo al leer y, cuando ya hay demasiados, [construir los arrays otra vez](caso:construir) sin ellos.',
        ],
      },
    ],
  },

  tabla: {
    apartados: [
      {
        parrafos: [
          '[Una casilla por cada pareja de vértices](caso:la-tabla) guarda el mismo grafo de otra manera. La fila es el vértice del que se sale y la columna, el vértice al que se llega, y donde se cruzan hay un 1 si esa arista existe y un 0 si no.{shun p. 13}',
        ],
      },
      {
        titulo: 'Lo que hace en una lectura',
        parrafos: [
          'Para saber si dos vértices están unidos se mira una casilla, tengan los vecinos que tengan, y añadir una arista o quitarla es cambiar un número.{shun p. 16} Con los dos arrays, para lo primero hay que leer los vecinos de uno, y para lo segundo, mover los de todos los que van detrás.',
        ],
      },
      {
        titulo: 'Cuatro unos en una fila de cuatro millones',
        parrafos: [
          'Lo que ocupa depende solo de los vértices. Con 4 194 304 hay 17,6 billones de parejas, que a un bit cada una son 2 TiB. De una esquina de la ciudad salen cuatro calles como mucho, y para encontrarlas habría que leer su fila entera, 512 KiB en los que casi todo son ceros.',
        ],
      },
      {
        titulo: 'Cuándo ocupa menos que los arrays',
        parrafos: [
          'En `vecinos` cada arista que existe gasta 32 bits, y en la tabla gasta uno cada pareja, exista o no. En cuanto hay más de una arista por cada 32 parejas la tabla es más pequeña. Ocurre en grupos de unos cientos de vértices en los que casi todos van a casi todos.',
        ],
      },
      {
        titulo: 'De dónde viene el nombre de los dos arrays',
        parrafos: [
          '[Quita los ceros](caso:sin-los-ceros), escribe en vez de cada 1 el número de su columna, pon las filas una detrás de otra y apunta dónde empieza cada una. Son los dos arrays. En inglés, a una tabla en la que casi todo son ceros se le dice *sparse*, y lo que se ha comprimido son sus filas, *row*. De ahí sale *compressed sparse row*, CSR.',
        ],
      },
    ],
    seVeEn: 'vecinos',
  },

  vectores: {
    apartados: [
      {
        parrafos: [
          'Cada vértice puede guardar sus vecinos por su cuenta, [en un `std::vector` con su propio trozo de memoria](caso:un-vector-por-vertice). Es una lista de adyacencia. También se puede hacer con un nodo por vecino, enlazados uno con otro, pero con arrays se aprovecha mejor la caché.{shun p. 14}',
        ],
      },
      {
        titulo: 'Añadir un vecino sin tocar a los demás',
        parrafos: [
          'Al 1 le caben dos y tiene dos. Para darle otro, su vector pide un trozo el doble de grande, copia los que tenía y libera el de antes. Son dos números copiados, haya las aristas que haya en el resto del grafo, y la próxima vez queda sitio y no hay que copiar nada.',
        ],
      },
      {
        titulo: 'Lo que gasta un vértice sin vecinos',
        parrafos: [
          'El vector del 2 está vacío y ocupa 24 bytes, tres direcciones de 8 para saber dónde empieza su trozo, dónde acaban los vecinos que hay y dónde acaba lo reservado. En los dos arrays, un vértice sin vecinos gasta 4.',
        ],
      },
      {
        titulo: 'El triple de memoria',
        parrafos: [
          'A los 24 bytes de cada vector se suman los que `malloc` se guarda en cada trozo para llevar sus cuentas, y las casillas que sobran al crecer al doble, como la cuarta del 0. Con 4 194 304 vértices y cuatro aristas de media, los vectores ocupan 251 MiB, y los dos arrays, 80.',
        ],
      },
      {
        titulo: 'Pasar de un vértice al siguiente',
        parrafos: [
          'Los trozos pueden estar lejos unos de otros, y hasta que no se lee en el vector dónde está el suyo no se puede pedir lo que hay en él. En los dos arrays, los vecinos del siguiente empiezan donde acaban los de este, y muchas veces ya han venido en la misma línea.',
        ],
      },
    ],
    seVeEn: 'inicio',
  },
};
