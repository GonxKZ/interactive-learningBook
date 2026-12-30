/**
 * Lo que se lee de cada pieza, en el orden en que se explica: el hash, los nodos por los que se baja con él y la versión de
 * antes. Los bytes y los nodos son los de CPython y salen de `ejemplos/inmutabilidad/arbol-de-palabras`. La prueba de la
 * lámina comprueba que los números que se dicen aquí sigan siendo los que da el árbol.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  nystrom: '06-2021-nystrom-crafting-interpreters-20-hash-tables',
  contar: 'mula-lemire-2018-avx2-popcnt',
  datos: '08-guide-2026-python-datamodel',
  cpython: '09-2026-cpython-objects-object',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  hash: {
    apartados: [
      {
        parrafos: [
          'Arriba a la izquierda entra una palabra, y por la derecha salen 32 bits. En la tira, un bit levantado es un 1, y uno bajo, un 0. La cuenta la hace `crc32`, que va pasando por todas las letras y mezclándolas, y por eso con cambiar una sola sale otro número. «silla» empieza por la rama 10, «sella» por la 18 y «villa» por la 26.',
          '[Busca «silla»](caso:buscar-silla) y verás que la palabra se lee entera una vez, al principio, y que a partir de ahí se baja mirando bits, [cinco cada vez](primeros), y no vuelve a hacer falta hasta el final.',
        ],
      },
      {
        titulo: 'Bajar comparando palabras sale más caro',
        parrafos: [
          'En un árbol ordenado por el alfabeto tampoco hay que recorrerlo todo, pero en cada nodo se compara la palabra con otra para saber por qué lado seguir. Con cien mil claves son unas diecisiete comparaciones, y cada una obliga a ir a leer una palabra que está en otro sitio de la memoria, mientras que el hash se calcula con la que ya se tiene delante.',
        ],
      },
      {
        titulo: 'Lo que se le pide',
        parrafos: [
          'Robert Nystrom lo deja en tres condiciones. Si la palabra es la misma, el número también, porque con otro se bajaría por otra rama y no se encontraría lo que está guardado. Tiene que repartir las palabras sin que se amontonen en unas pocas ramas. Y tiene que ser rápido, ya que todo lo que se hace con el árbol empieza por él.{nystrom §20.3}',
          '[Prueba con uno que da siempre 7](caso:el-mismo-para-todas) y mira dónde acaban todas.',
        ],
      },
      {
        titulo: 'El de Python cambia cada vez que se abre',
        parrafos: [
          'Abre Python en dos terminales y escribe `hash("silla")` en cada una. Salen dos números distintos, aunque en cada una sea siempre el mismo mientras no salgas de Python. A los textos les mezcla un número al azar,{datos `object.__hash__`} y el motivo está en [la fila de parejas](iguales). Con ese hash, esta página diría una cosa hoy y otra mañana. En `crc32` no hay nada de azar, y «silla» da 2 353 959 594 en cualquier ordenador.',
        ],
      },
    ],
  },

  primeros: {
    apartados: [
      {
        parrafos: [
          'Para empezar, de los 32 bits solo se usan estos. El último vale 1 y, hacia la izquierda, los demás valen 2, 4, 8 y 16. Los de «silla» son 01010, así que se suman el 8 y el 2 y sale la rama 10. Con los cinco a 0 saldría la 0, y con los cinco a 1, la 31.',
          'Es todo lo que la raíz llega a saber de la palabra. Con ese número se mira [un bit del mapa](mapa), y si la rama existe, se sigue por ella.',
        ],
      },
      {
        titulo: 'De cinco en cinco',
        parrafos: [
          'Con cien mil claves, los grupos de cinco dan cuatro niveles de treinta y dos ramas, y al cambiar algo se copian como mucho 128 huecos. De cuatro en cuatro serían cinco niveles de dieciséis ramas y 80 huecos, así que se copia menos y se baja más. De seis en seis, tres niveles de sesenta y cuatro ramas, y 192 huecos. Cinco queda en medio, y además el mapa de treinta y dos ramas cabe justo en un número de 32 bits.',
        ],
      },
      {
        titulo: 'Coincidir es fácil',
        parrafos: [
          '[Busca «pantalla»](caso:buscar-pantalla), que acaba en los mismos cinco bits que «silla». Con tantas ramas para elegir parece mala suerte, pero pasa enseguida.{nystrom §20.2} En una clase de veintitrés personas ya es más probable que dos cumplan años el mismo día que lo contrario. Aquí hay treinta y dos ramas en lugar de 365 días, y basta con siete palabras.',
        ],
      },
      {
        titulo: 'Por qué se empieza por la derecha',
        parrafos: [
          'Con palabras daría lo mismo empezar por el otro lado, porque `crc32` las reparte igual de bien. Con números no, porque en Python el hash de un número pequeño es el propio número, y en él los bits de la izquierda son todos ceros. Los que cambian de uno al siguiente son los de la derecha, y gracias a eso los números del 0 al 15 [van cada uno por su rama](caso:diecisiete-ramas). Por la izquierda irían todos por la 0.',
        ],
      },
    ],
  },

  segundos: {
    apartados: [
      {
        parrafos: [
          'A «silla» no le hacen falta, porque por la rama 10 no va nadie más. Se usan cuando [dos palabras](hijo) han coincidido en los primeros, y entonces bajan las dos un nivel y en el nodo de abajo se elige otra vez con estos. «mesa» y «taza» tienen un 18 en los de la derecha, y aquí la primera tiene un 23 y la segunda un 11.',
        ],
      },
      {
        titulo: 'Y si vuelven a coincidir',
        parrafos: [
          'Se pasa a los cinco de después. [«mesa» y «mancha»](caso:buscar-mancha) van las dos por la 18 y luego por la 23, y en el tercer grupo una tiene un 0 y la otra un 9. Cada vez es más raro. Con un hash que reparta bien, dos palabras comparten el primer grupo una vez de cada 32, los dos primeros, una de cada 1024, y los tres primeros, una de cada 32 768.',
          'Por eso, en un árbol de cien mil claves, con cuatro grupos basta en nueve de cada diez búsquedas, y los otros doce bits del hash no llegan a usarse.',
        ],
      },
      {
        titulo: 'Tirar lo que ya se ha mirado',
        parrafos: [
          'En el programa del capítulo, bajar un nivel es escribir `h >> 5`. Todo el hash se corre cinco sitios a la derecha, los bits usados desaparecen por ese lado y los siguientes ocupan su lugar, de manera que el nodo de abajo hace lo mismo que [la raíz](raiz) sin tener que saber en qué nivel está.',
        ],
      },
      {
        titulo: 'Sobran dos bits',
        parrafos: [
          'De 32 salen seis grupos de cinco, y quedan los dos de la izquierda del todo. En el séptimo nivel solo hay entonces cuatro ramas. Si dos palabras llegaran hasta allí y también tuvieran iguales esos dos bits, su hash sería el mismo número, y [no quedaría nada con lo que separarlas](caso:mismo-hash).',
        ],
      },
    ],
  },

  raiz: {
    apartados: [
      {
        parrafos: [
          'Con el hash ya hecho, todas las búsquedas salen de aquí. Arriba está [el mapa](mapa), que dice qué ramas existen, y debajo hay un hueco de cobre por cada una, con una dirección. Tres llevan a [una pareja](pareja), y la otra, a [un nodo](hijo) en el que hay dos. Desde la raíz se llega a todo lo demás, así que guardar una versión del árbol es guardar la dirección de su raíz, 8 bytes.',
        ],
      },
      {
        titulo: 'Para cada cambio se hace otra',
        parrafos: [
          '[Pon «plato»](caso:meter-plato). Va por la rama 5, que estaba libre, y hace falta un hueco más. A la raíz que hay no se le añade, porque puede que alguien la esté usando, así que se hace otra con cinco huecos, en la que se copia lo que había en los cuatro y se pone «plato» en el suyo.',
          '[Con «taza»](caso:meter-taza) los huecos siguen siendo cuatro, pero uno tiene que llevar a un nodo nuevo, y eso también obliga a hacer otra raíz. Cualquier cambio, por muy abajo que ocurra, acaba subiendo hasta aquí.',
        ],
      },
      {
        titulo: 'La palabra que se pierde sin avisar',
        parrafos: [
          'En un diccionario se escribe `d["taza"] = 4` y la palabra ya está dentro. Aquí, la función que la pone devuelve otra raíz, y solo está en esa. Si se escribe `pone(arbol, "taza", 4)` y no se guarda lo que devuelve, [se hace todo el trabajo y se tira](caso:no-guardar-la-nueva), y `arbol` se queda con sus cuatro palabras. No sale ningún error, y es un despiste muy corriente en quien viene de los diccionarios.',
        ],
      },
      {
        titulo: 'Lo que ocupa',
        parrafos: [
          'En CPython, [la raíz de un árbol vacío](caso:arbol-vacio) son 48 bytes. Allí la pareja va dentro del propio hueco, con la dirección de la clave y la del valor, y por eso cada uno añade 16. Con cuatro palabras son 112, y con «plato», 128. La vacía no cambia al poner la primera palabra, así que puede servir para todos los árboles que empiecen, y CPython tiene una sola.',
        ],
      },
    ],
  },

  mapa: {
    apartados: [
      {
        parrafos: [
          'Hay treinta y dos bits, uno por cada rama posible, con la 0 a la derecha, igual que en el hash. Los levantados son los de las ramas que existen, la 2, la 10, la 13 y la 18. Los huecos van debajo en ese mismo orden, sin dejar sitio para las que faltan, y para encontrar el de una rama se cuentan los unos que tiene a su derecha.',
          '[Busca «silla»](caso:buscar-silla) y fíjate en la regla gris que sale del bit 10 y llega hasta el borde. Abarca un solo 1, el del 2, y por eso el hueco es el 1. La rama 2 no tiene ninguno a la derecha, y el suyo es el 0.',
        ],
      },
      {
        titulo: 'Con un 0 se acaba la búsqueda',
        parrafos: [
          '«alfombra» va por la rama 12, y [ese bit está a 0](caso:buscar-alfombra). Si alguien la hubiera puesto estaría a 1, de modo que no está, y se sabe sin haber leído ninguna clave. [En un árbol vacío](caso:arbol-vacio) pasa lo mismo con cualquier palabra.',
        ],
      },
      {
        titulo: 'La rama es fija y el hueco no',
        parrafos: [
          'Es fácil tomar un número por el otro. La rama de «silla» es la 10 en todos los árboles, porque sale de su hash, mientras que su hueco depende de qué otras ramas haya. [Al poner «plato»](caso:meter-plato) aparece un 1 en el bit 5, y «silla» pasa del hueco 1 al 2. Como puede cambiar con cada palabra que llega, no se apunta en ningún sitio y se cuenta cada vez.',
        ],
      },
      {
        titulo: 'Contar unos cuesta muy poco',
        parrafos: [
          'En un procesador de Intel, la instrucción que cuenta los unos de un número tiene listo el resultado en tres ciclos. Casi todos los procesadores tienen una, y en Java se llega a ella con `Long.bitCount`.{contar p. 1} Antes hay que borrar los unos que no interesan, los de la izquierda, y de eso se encarga `mapa & (bit - 1)` en el programa del capítulo.',
        ],
      },
      {
        titulo: 'Una rama vacía ocupa un bit',
        parrafos: [
          'El mapa entero es un solo número, el 271 364. En esta raíz faltan veintiocho ramas, y si cada una tuviera su hueco de 16 bytes serían 448 bytes más, que habría que copiar en cada cambio aunque estuvieran vacíos. Según se van ocupando ramas el ahorro es menor, y cuando son muchas CPython usa [otra clase de nodo](completo).',
        ],
      },
    ],
  },

  pareja: {
    apartados: [
      {
        parrafos: [
          'Al final del camino hay una clave con su valor, que aquí es el número de letras. Hasta llegar solo se han mirado unos pocos bits, y la palabra que hay puede ser otra que los tenga iguales. [«pantalla»](caso:buscar-pantalla) lleva hasta «silla», y es al compararlas cuando se ve que no está. Sin esa comparación, el árbol contestaría que vale 5.',
        ],
      },
      {
        titulo: 'Una comparación y ya está',
        parrafos: [
          'Si la clave no coincide no hay que seguir buscando, porque una palabra solo puede estar en el sitio que dicen sus bits, y si allí hay otra es que no está. Da lo mismo que el árbol tenga cinco claves o cien mil. Las únicas que piden más son [las que tienen el mismo hash](iguales).',
        ],
      },
      {
        titulo: 'Otro valor es otra pareja',
        parrafos: [
          '[Haz que «silla» valga 6](caso:cambiar-silla). La que tiene el 5 se queda como está, porque desde [la raíz de antes](antes) se sigue llegando a ella. Se hace otra con el 6 y una raíz que la señala, y las otras tres palabras no se mueven.',
        ],
      },
      {
        titulo: 'Cuando ya valía eso',
        parrafos: [
          '[Poner «taza» con un 4](caso:poner-lo-mismo), que es lo que tenía, no crea nada. CPython ve que el valor es el mismo objeto y devuelve la raíz de siempre, así que a quien lo ha pedido le basta con comparar dos direcciones para saber que todo sigue igual. Con una lista por valor no le serviría, porque otra lista con lo mismo dentro es otro objeto, y CPython haría un árbol nuevo.',
        ],
      },
    ],
  },

  hijo: {
    apartados: [
      {
        parrafos: [
          'Por la rama 18 van dos palabras, y en el hueco de la raíz cabe una sola dirección. Es la de este nodo, que está hecho igual que [la raíz](raiz), con su mapa y sus huecos, y en el que «mesa» y «taza» se separan con [los cinco bits siguientes](segundos). [Busca «taza»](caso:buscar-taza) y verás que abajo se repite lo que se ha hecho arriba.',
        ],
      },
      {
        titulo: 'Aparece con la segunda palabra',
        parrafos: [
          'Mientras por la 18 solo iba «mesa», su dirección estaba en la raíz. [Al poner «taza»](caso:meter-taza) se hace este nodo para las dos, de 80 bytes. Si además coincidieran en los cinco siguientes haría falta otro debajo, y es lo que ocurre [con «mancha»](caso:buscar-mancha), que obliga a pasar por tres nodos.',
        ],
      },
      {
        titulo: 'Y desaparece cuando queda una',
        parrafos: [
          '[Quita «taza»](caso:quitar-taza). En el nodo se quedaría «mesa» sola, y para llegar a ella habría que pasar por un mapa que ya no separa nada. La raíz nueva se lo salta y lleva directamente a la pareja. Queda el mismo árbol que si «taza» no hubiera entrado nunca, así que se pueden poner y quitar palabras todo el día sin que se vaya llenando de nodos inútiles.',
        ],
      },
      {
        titulo: 'Lo que se nota es bajar',
        parrafos: [
          'Los nodos se crean en momentos distintos y acaban repartidos por la memoria, y Nystrom, que avisa de lo mismo al hablar de listas enlazadas, dice que a la caché no le sienta bien.{nystrom §20.2.1} Contar los unos de un mapa es rapidísimo, y lo que se paga al buscar es ir a por el siguiente nodo. Con cien mil claves hay que ir a por unos cuatro.',
        ],
      },
    ],
  },

  iguales: {
    apartados: [
      {
        parrafos: [
          'Estas dos palabras tienen [los 32 bits iguales](caso:mismo-hash). Irían juntas por la rama 16, la 5, la 4, la 30, la 17, la 10 y la 3, y ahí se acaba el hash. Se guardan una detrás de otra en un nodo sin mapa, y para encontrar una hay que ir comparando claves hasta dar con ella. «descosido» sale a la primera, y «limosnador», a la segunda.',
          'CPython no espera a gastar los siete grupos. Al poner la segunda ve que los dos hash son el mismo número, y cuelga la fila del hueco en el que se han encontrado, que en este caso es de la raíz.',
        ],
      },
      {
        titulo: 'Si acabaran todas aquí',
        parrafos: [
          '[Con un hash que da siempre 7](caso:el-mismo-para-todas) no hay más que una fila, y el árbol se convierte en una lista. Para llegar a «taza», que es la última, se comparan cinco claves, y con mil palabras la última costaría mil. El programa sigue dando la respuesta buena, y con cada palabra que llega tarda un poco más.',
        ],
      },
      {
        titulo: 'Hay quien lo hace adrede',
        parrafos: [
          'Un servidor que guarda en un diccionario los nombres que le mandan puede recibir diez mil escogidos para que choquen. Cada uno se compara con todos los que llegaron antes, y en total son casi 50 millones de comparaciones. Por eso Python mezcla en el hash de los textos un número al azar que nadie de fuera puede conocer, y que es otro cada vez que se abre.{datos `object.__hash__`}',
        ],
      },
      {
        titulo: 'Más palabras que números',
        parrafos: [
          'Un hash de 32 bits puede dar 4 294 967 296 números, y palabras se pueden escribir todas las que se quiera. Por bien que las reparta, alguna vez dos darán el mismo,{nystrom §20.2} y la fila está para que entonces el árbol no confunda una con otra. Tener el mismo hash solo quiere decir que hay que compararlas.',
        ],
      },
    ],
  },

  completo: {
    apartados: [
      {
        parrafos: [
          'Aquí hay un hueco para cada rama, exista o no. Los cuatro de cobre son los de [la raíz de antes](antes), y están en el 2, el 10, el 13 y el 18. Como el número del hueco es el de la rama, no hace falta [mapa](mapa) ni contar nada. CPython tiene tres clases de nodo, la que lleva mapa, [la fila](iguales) y esta.{cpython líneas 2652 a 2658}',
        ],
      },
      {
        titulo: 'A partir de la rama diecisiete',
        parrafos: [
          'En cada hueco va una sola dirección, y el nodo entero ocupa siempre 296 bytes. Para cuatro ramas es mucho, porque con mapa son 112, pero los de mapa crecen 16 bytes con cada una, y al llegar a dieciséis ya ocupan 304. Cuando entra la siguiente, CPython [cambia la raíz por un nodo de estos](caso:diecisiete-ramas).',
        ],
      },
      {
        titulo: 'Dieciocho nodos por una clave',
        parrafos: [
          'Una pareja son dos direcciones y en un hueco de estos no cabe, así que al hacer el cambio cada una de las diecisiete pasa a un nodo propio de los de mapa. Con la raíz son dieciocho, cuando poner una clave suele costar uno por nivel. A un nodo que crece le pasa una sola vez, y la palabra siguiente vuelve a costar lo de siempre.',
        ],
      },
      {
        titulo: 'A la vuelta tarda un poco más',
        parrafos: [
          'Al ir quitando claves, [el mapa vuelve cuando quedan quince ramas](caso:volver-a-quince), y con dieciséis todavía no. Si el límite fuera el mismo en los dos sentidos, un programa que pusiera y quitara una y otra vez la misma clave podría hacer dieciocho nodos en cada vuelta. De paso, dos árboles con las mismas dieciséis claves pueden tener raíces de distinta clase, según se haya llegado a dieciséis poniendo o quitando. Al compararlos, CPython dice que son iguales.',
        ],
      },
    ],
  },

  antes: {
    apartados: [
      {
        parrafos: [
          'El árbol de cuatro palabras empezaba aquí. Al poner «taza» no se tocó nada de lo que había, y sus huecos siguen llevando a las mismas parejas. En el dibujo sus hilos salen hacia atrás, y los de [la raíz de ahora](raiz), hacia delante, de modo que a «lámpara», «silla» y «cama» les llega uno por cada lado. Son de las dos versiones a la vez, y podrían ser de cien.',
        ],
      },
      {
        titulo: 'Dos árboles por poco más que uno',
        parrafos: [
          'Para tener el segundo solo han hecho falta [una pareja, un nodo y una raíz](caso:meter-taza). En CPython los dos nodos suman 192 bytes. Con cinco palabras no se gana mucho respecto a copiarlo todo, pero con cien mil cada versión nueva son unos cuatro nodos, y todo lo demás lo comparte con la anterior.',
        ],
      },
      {
        titulo: 'Sigue contestando lo mismo',
        parrafos: [
          '[Haz que «silla» valga 6](caso:cambiar-silla) y búscala desde aquí. Sale el 5. A quien se quedó con esta raíz no le llegan los cambios de nadie, y por eso dos hilos pueden leerla a la vez sin ponerse de acuerdo. Si uno pone una palabra se lleva una raíz nueva, y el otro ni se entera.',
        ],
      },
      {
        titulo: 'Volver atrás es gratis',
        parrafos: [
          'Nadie tuvo que guardar una copia por si acaso antes de poner «taza». Esta es la raíz que había, en su dirección de siempre, y la que se ha fabricado es la otra, así que para deshacer el cambio basta con seguir usando la dirección que ya se tenía.',
        ],
      },
      {
        titulo: 'Cuándo se libera',
        parrafos: [
          'CPython apunta en cada objeto cuántos lo usan, y [al soltar la de antes](caso:quitar-taza), después de haber quitado «taza», a esa pareja y al nodo de abajo no les queda nadie y se van con ella. «mesa» se queda, porque la raíz de ahora también la señala. Y si una variable se olvida con una raíz antigua dentro, todo lo que cuelga de ella sigue ocupando memoria hasta que alguien la suelte.',
        ],
      },
    ],
  },
};
