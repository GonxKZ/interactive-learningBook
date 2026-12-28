/**
 * Lo que se lee de cada pieza. Lo que hace la tabla con listas es lo que hace `std::unordered_map<long, long>` en
 * libstdc++ 15 con esas mismas claves. Los tiempos y las medias son los de `tablas-hash/elegir-casilla`,
 * `lineas-y-ciclos`, `tres-sondeos`, `robin-hood`, `quitar`, `cuantas-mira` y `mitad-vacias`. Lo demás se puede rehacer
 * con lápiz.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  norma: '07-spec-2026-wg21-cpp26-n5050',
  clase: 'mit-6006-2020-lec04',
  morin: 'morin-ods-2015',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  clave: {
    apartados: [
      {
        parrafos: [
          'Un número de 8 bytes, el 17. Se quiere saber si está guardado y, si lo está, qué valor tiene al lado, que es lo que le interesa a quien pregunta.',
        ],
      },
      {
        titulo: 'Sin mirarlas todas',
        parrafos: [
          'Con las claves guardadas de cualquier manera habría que compararla con todas, y ordenadas hacen falta unas veinte comparaciones para encontrar una entre un millón. Aquí se echa [una cuenta](eleccion) con la clave, y de la cuenta sale el sitio donde hay que mirar.',
        ],
      },
      {
        titulo: 'Las mismas claves, dos veces',
        parrafos: [
          'Las dos tablas del dibujo guardan las mismas cuatro parejas. En la de arriba cada una va en [un nodo](nodo) aparte, y [encontrar la 17](caso:acierto-con-listas) son tres lecturas, una detrás de otra. En la de abajo van [dentro del array](abierta), y la 17 está en la primera casilla que se mira, aunque la 24 no tuvo tanta suerte y [sale a la segunda](caso:acierto-en-la-abierta).',
          'En las búsquedas, lo que sigue en blanco es lo que no se ha leído. El programa no sabe qué hay en un sitio hasta que va a mirarlo, y cada viaje a la memoria cuesta cientos de ciclos, así que de una búsqueda importa sobre todo cuántos hay que hacer.',
        ],
      },
      {
        titulo: 'Un texto también vale',
        parrafos: [
          'De un texto o de una fecha se saca primero un número, y con él se elige la casilla.{morin §5, p. 107} El texto se guarda entero de todas formas, porque dos distintos pueden dar el mismo número y al final [hay que compararlos](nodo/clave).',
        ],
      },
    ],
  },

  eleccion: {
    apartados: [
      {
        parrafos: [
          'Convierte la clave en un número de casilla. En la tabla de arriba se divide y se toma el resto: 17 entre 5 cabe a 3 y sobran 2, así que le toca la [casilla 2](casillas/llena). En la de abajo se multiplica y se toman los tres bits de arriba, y le toca la [1](abierta/suya).',
        ],
      },
      {
        titulo: 'Por qué no se usa la clave tal cual',
        parrafos: [
          'Se podría tener una casilla para cada clave posible, y entonces no habría nada que buscar, pero con claves de 8 bytes serían 2⁶⁴ casillas y no caben en ningún ordenador.{clase p. 2} La cuenta reparte todas las claves posibles entre las casillas que haya.',
        ],
      },
      {
        titulo: 'Dividir entre un número primo',
        parrafos: [
          'El resto de dividir entre 5 va siempre de 0 a 4 y nunca se sale del array. Se busca un primo para que cuente la clave entera, porque entre 10, por ejemplo, solo contaría la última cifra, y la 20, la 30 y la 40 irían a la misma casilla.',
        ],
      },
      {
        titulo: 'Multiplicar y quedarse con lo de arriba',
        parrafos: [
          'Se puede seguir con lápiz si en lugar de 64 bits se usan 8. 17 × 43 son 731, y en 8 bits solo cabe el resto de dividir entre 256, que es 219. En binario, 219 es 11011011, y sus tres primeros bits, 110, son un 6, que sería la casilla.',
          'El programa hace lo mismo con 64 bits y otro número impar, y para quedarse con los tres de arriba desplaza 61 a la derecha.{morin §5.1.1, p. 110}',
        ],
      },
      {
        titulo: 'Cuando dos claves dan lo mismo',
        parrafos: [
          'Arriba, la 24 y la 29 dejan 4 de resto las dos, y [comparten casilla](caso:fallo-con-listas). Abajo coinciden la 17 y la 24, y como en cada casilla cabe una sola, la segunda [se fue a la de al lado](abierta/ajena). No hay cuenta que lo evite, porque mientras haya más claves posibles que casillas siempre habrá dos que coincidan.{clase pp. 2-3}',
        ],
      },
      {
        titulo: 'Con once casillas sale otra cosa',
        parrafos: [
          '17 entre 5 deja 2, y entre 11 deja 6. Por eso, cuando una tabla crece, hay que [volver a dividir todas sus claves](caso:crecer-con-listas).',
        ],
      },
      {
        titulo: 'Dividir tarda casi el cuádruple',
        parrafos: [
          'En el programa del capítulo, unos quince ciclos la división y unos cuatro la multiplicación con su desplazamiento. Se nota en una tabla que cabe en la caché, y casi nada si cada búsqueda tiene que ir a la memoria, que son cientos de ciclos.',
        ],
      },
      {
        titulo: 'La peor cuenta',
        parrafos: [
          'Una que diera el mismo número a todas las claves las mandaría a la misma casilla, y buscar volvería a ser mirarlas una por una.{morin §5.1, p. 109}',
        ],
      },
    ],
  },

  casillas: {
    apartados: [
      {
        parrafos: [
          'Cinco direcciones de 8 bytes, una detrás de otra en la memoria y numeradas del 0 al 4. En ellas no hay ninguna clave. Cada una dice por dónde se llega a las suyas, que están [en nodos](nodo), fuera del array.',
        ],
      },
      {
        titulo: 'La última cuesta lo mismo que la primera',
        parrafos: [
          'La casilla 2 empieza 16 bytes después que la 0, que es lo que ocupan las dos de delante. A cualquiera se llega con una multiplicación y una suma, esté donde esté.',
        ],
      },
      {
        titulo: 'Cuatro claves para cinco casillas',
        parrafos: [
          'Son 0,8 por casilla, y a ese número se le llama factor de carga. En `std::unordered_map` no pasa de 1 mientras nadie pida otra cosa.{norma §23.5.3.2, párr. 1} Con cinco casillas caben cinco claves, así que al llegar la sexta la tabla de la biblioteca de GCC pasa a once.',
        ],
      },
      {
        titulo: 'Quién paga la mudanza',
        parrafos: [
          'Al crecer se pide un array mayor, se vuelve a dividir cada clave y se escriben las direcciones en él. [Los nodos se quedan donde estaban](caso:crecer-con-listas), así que quien tuviera guardada la dirección de un elemento la puede seguir usando.{norma §23.2.8.1, párr. 9}',
          'Todo eso lo paga la clave que ha llegado cuando ya no cabían más. Tarda en entrar lo que se tarda en recorrer la tabla entera, aunque las de después vuelven a ser rápidas.',
        ],
      },
      {
        titulo: 'Once megas y medio solo en direcciones',
        parrafos: [
          'Las del dibujo ocupan 40 bytes, pero en el programa del capítulo, para un millón de claves, hay 1 447 153 casillas, y a 8 bytes cada una son 11,6 MB.',
        ],
      },
      {
        titulo: 'Lo que quedaría sin ellas',
        parrafos: [
          'Una sola lista con todas las claves, y para encontrar una habría que recorrer la mitad, de media.',
        ],
      },
    ],
  },

  'casillas/llena': {
    apartados: [
      {
        parrafos: [
          'Lleva escrita la dirección de un nodo que no es suyo. La casilla 2 es la de la 17, y su dirección va a la 24, que es de la casilla 4, porque cada casilla guarda la del nodo que va justo delante del primero de los suyos.',
        ],
      },
      {
        titulo: 'De dónde viene esa rareza',
        parrafos: [
          'Lo más sencillo es que cada casilla tenga su propia lista y lleve a su primera clave, y así lo dibuja el libro de Morin.{morin §5.1, p. 108} Pero entonces, para recorrer la tabla entera habría que ir casilla por casilla, también por las vacías. La biblioteca de GCC enlaza todos los nodos en una sola lista, y la recorre [desde la cabeza](cabeza) sin mirar ninguna casilla.',
          'Una lista así solo se puede andar hacia delante, y para quitar un nodo hay que cambiar el que lo precede. Como desde un nodo no se sabe cuál lleva a él, la casilla guarda la dirección del de delante, y el cambio se hace sin buscar nada.',
        ],
      },
      {
        titulo: 'La 44 entra en medio',
        parrafos: [
          '[Le toca la casilla 4](caso:meter-con-listas), y su nodo se pone entre el de la 30 y el de la 29. Se escriben dos direcciones, una en el nodo nuevo y otra en el de la 30. La casilla se queda igual, porque el que va delante sigue siendo el de la 30.',
        ],
      },
      {
        titulo: 'Una casilla que se vacía',
        parrafos: [
          'Para quitar una clave suele bastar con cambiar el nodo de delante, pero si estaba sola en su casilla hay algo más que hacer. Al [quitar la 30](caso:quitar-con-listas) se vacía la casilla 0, y cambia también la 4, aunque nadie haya tocado sus claves, porque llevaba al nodo que se va.',
        ],
      },
      {
        titulo: 'Tres lecturas en vez de dos',
        parrafos: [
          'Casi todas las búsquedas [leen de paso un nodo](caso:acierto-con-listas) que no les interesa, y ninguna lectura se puede pedir antes de que llegue la anterior, que es la que trae la dirección. Con una lista por casilla la primera comparación llegaría un viaje antes.',
        ],
      },
    ],
  },

  'casillas/vacia': {
    apartados: [
      {
        parrafos: [
          'Ocho bytes a cero, que es como se escribe una dirección que no lleva a ninguna parte. Están vacías la 1 y la 3 porque ninguna de las cuatro claves deja 1 ni 3 de resto al dividirla entre 5.',
        ],
      },
      {
        titulo: 'La búsqueda más corta que hay',
        parrafos: [
          '[Si se busca la 13](caso:casilla-vacia-con-listas), que deja 3, con leer esta casilla ya se sabe que no está, y no se ha llegado a tocar ningún nodo.',
        ],
      },
      {
        titulo: 'Siempre hay muchas',
        parrafos: [
          'Una clave echada al azar cae fuera de una casilla dada cuatro veces de cada cinco. Para que la casilla acabe vacía tiene que pasar con las cuatro claves, y 4/5 × 4/5 × 4/5 × 4/5 son 0,41, así que de cinco casillas salen dos vacías, las mismas que en el dibujo.',
          'Con un millón de claves y un millón de casillas, el programa del capítulo ha contado 367 989.',
        ],
      },
      {
        titulo: 'Cuando llega su primera clave',
        parrafos: [
          '[Si se mete la 13](caso:estrenar-una-casilla), no encuentra aquí ningún nodo suyo junto al que ponerse, así que entra la primera de toda la lista, detrás de [la cabeza](cabeza), y la casilla 3 pasa a llevar a la cabeza. La 0, que llevaba allí, tiene que cambiar para llevar al nodo de la 13, que es el que ahora va delante de la 30.',
        ],
      },
    ],
  },

  cabeza: {
    apartados: [
      {
        parrafos: [
          'La dirección del primer nodo de todos, que ahora es el de la 30. Va aparte del array, en el propio objeto `std::unordered_map`, el que se declara en el programa.',
        ],
      },
      {
        titulo: 'Recorrer la tabla entera',
        parrafos: [
          'Un `for` que pasa por todos los elementos empieza aquí y sigue [de nodo en nodo](nodo/siguiente): 30, 29, 24 y 17. No mira ninguna casilla, así que da igual cuántas haya vacías.',
          'Las claves no salen de menor a mayor, y [cuando la tabla crece, el orden cambia](caso:crecer-con-listas).{norma §23.2.8.1, párr. 9} Un programa que cuente con él acertará hasta el día en que entre una clave de más.',
        ],
      },
      {
        titulo: 'Quién se pone el primero',
        parrafos: [
          'Al principio de la lista se pone la clave que [estrena una casilla](caso:estrenar-una-casilla). Así entraron la 17, la 24 y la 30, cada una delante de las anteriores, mientras que la 29, que comparte casilla con la 24, se puso justo delante de ella.',
        ],
      },
      {
        titulo: 'Hace de nodo de delante',
        parrafos: [
          'A la 30 no la precede ningún nodo, y por eso la casilla 0 lleva aquí. La cabeza guarda lo único que se lee del nodo de delante, a cuál lleva, de modo que la búsqueda sigue igual, sin preguntar si está al principio, y [al quitar la 30](caso:quitar-con-listas) se escribe en ella como se escribiría en cualquier otro. Sin la cabeza, el primer nodo sería un caso distinto de los demás, con su propio `if`.',
        ],
      },
    ],
  },

  nodo: {
    apartados: [
      {
        parrafos: [
          'Un trozo de memoria de 24 bytes con tres campos de 8: [a cuál lleva](nodo/siguiente), [una clave](nodo/clave) y [su valor](nodo/valor). Hay uno por cada pareja guardada.',
        ],
      },
      {
        titulo: 'Por qué no van las claves en las casillas',
        parrafos: [
          'La norma de C++ promete que, aunque la tabla crezca, los punteros y las referencias a sus elementos siguen valiendo.{norma §23.2.8.1, párr. 9} Como al crecer el array de casillas se cambia por otro, lo que hubiera en él tendría que mudarse, y un elemento que no se puede mover tiene que estar fuera.',
        ],
      },
      {
        titulo: 'Los pone el asignador donde puede',
        parrafos: [
          'En una tabla recién hecha suelen quedar seguidos, pero cuando el programa lleva un rato metiendo y quitando, el siguiente puede estar en cualquier parte, y [pasar de uno a otro](caso:fallo-con-listas) es un viaje a la memoria.',
        ],
      },
      {
        titulo: 'Cuándo aparece y cuándo se va',
        parrafos: [
          'Se pide al [meter su clave](caso:meter-con-listas) y se libera al [quitarla](caso:quitar-con-listas). Cuando la tabla crece [ni se pide ni se libera ninguno](caso:crecer-con-listas).',
        ],
      },
      {
        titulo: 'Cuarenta bytes para guardar dieciséis',
        parrafos: [
          'De los 24 del nodo, 16 son los datos. El asignador de glibc guarda otros 8 delante de cada trozo, y la casilla son 8 más, así que cada pareja sale por 40 bytes. En una [tabla abierta](abierta) con la mitad de las casillas vacías sale por 32.',
        ],
      },
      {
        titulo: 'Con valores grandes',
        parrafos: [
          'Si el valor midiera 1000 bytes, el nodo mediría 1016 y las casillas seguirían siendo de 8, mientras que en una tabla abierta cada casilla vacía serían 1008 bytes sin usar.',
        ],
      },
    ],
  },

  'nodo/siguiente': {
    apartados: [
      {
        parrafos: [
          'Los primeros 8 bytes del [nodo](nodo), con la dirección del que va detrás. El de la 24 lleva al de la 17, y el de la 17 está a cero, porque es el último.',
        ],
      },
      {
        titulo: 'Una lista para toda la tabla',
        parrafos: [
          'De la 24 a la 17 se pasa de la casilla 4 a la 2, y en el nodo no hay nada que avise. Las claves de una misma casilla están siempre seguidas, como la 29 y la 24, pero dónde acaban hay que averiguarlo mirando [la clave](nodo/clave) del que viene.',
        ],
      },
      {
        titulo: 'Un nodo del que solo se lee esto',
        parrafos: [
          'Al [buscar la 17](caso:acierto-con-listas) se pasa por el nodo de la 24 y su clave no se compara. Como [la casilla](casillas/llena) lleva al de delante, de ese nodo solo hace falta saber a cuál lleva.',
        ],
      },
      {
        titulo: 'Por qué no se puede adelantar nada',
        parrafos: [
          'La dirección del nodo de la 17 está escrita dentro del de la 24, y hasta que no llega uno no se puede pedir el otro. En un array, el procesador sabe dónde está el elemento siguiente sin haber leído este, y lo pide ya.',
          'En la tabla grande del capítulo, encontrar una clave así cuesta más del doble que en [la abierta](abierta).',
        ],
      },
      {
        titulo: 'Al crecer se escriben todos otra vez',
        parrafos: [
          'Lo normal es que cambie uno, al [meter una clave detrás](caso:meter-con-listas) o al quitar la que estaba. Cuando [la tabla crece](caso:crecer-con-listas) cambian los de todos los nodos, porque se recorre la lista de antes y cada nodo entra el primero de la nueva si nadie ha llegado aún a su casilla. En el dibujo les pasa a los cuatro, y la lista acaba al revés.',
        ],
      },
    ],
  },

  'nodo/clave': {
    apartados: [
      {
        parrafos: [
          'La que se compara con la buscada. Si son iguales ha acabado la búsqueda, y [el valor](nodo/valor) está al lado.',
        ],
      },
      {
        titulo: 'Por qué no basta con la casilla',
        parrafos: [
          'A la 34 le toca la casilla 4, lo mismo que a la 29 y a la 24, y eso no quiere decir que esté en ella. [Se comparan las dos](caso:fallo-con-listas) y ninguna es. Sin comparar, la búsqueda habría dado por buena la primera.',
        ],
      },
      {
        titulo: 'También dice dónde parar',
        parrafos: [
          'Detrás de la 24 viene la 17, y para saber si todavía es de la casilla 4 hay que dividir otra vez. 17 entre 5 deja 2, y ahí se para. Buscar la 34 son tres divisiones, la suya, la de la 24 y la de la 17. La 29 no hace falta dividirla, porque a la primera se llega desde la casilla.',
        ],
      },
      {
        titulo: 'Algo más de una comparación, de media',
        parrafos: [
          'Para encontrar la 30, la 29, la 24 y la 17 hacen falta 1, 1, 2 y 1 comparaciones, que son 1,25 de media, y en el programa del capítulo, con un millón de claves, salen 1,35. Depende de cuántas claves haya por casilla, y como la tabla crece al llenarse, de media no hay más de una por muchas que entren.',
        ],
      },
      {
        titulo: 'Por qué no se deja cambiar',
        parrafos: [
          'En `std::unordered_map<long, long>` la clave es un `const long`.{norma §23.2.8.1, párr. 7} Si alguien convirtiera la 17 en una 18 sin sacarla, seguiría en la casilla 2, y quien buscara la 18 iría a la 3.',
        ],
      },
      {
        titulo: 'Cuando es un texto',
        parrafos: [
          'El nodo guarda también el número que se sacó de él, en otros 8 bytes. Así, para saber de qué casilla es, no hay que leerlo entero otra vez.',
        ],
      },
    ],
  },

  'nodo/valor': {
    apartados: [
      {
        parrafos: ['Lo que se quería saber. En el nodo de la 17 es el 52.'],
      },
      {
        titulo: 'Casi siempre llega con la clave',
        parrafos: [
          'La memoria viene en [líneas de 64 bytes](abierta/linea), y como los nodos empiezan en direcciones múltiplos de 16, dentro de una línea pueden empezar en el byte 0, en el 16, en el 32 o en el 48. En los tres primeros casos la clave y el valor vienen juntos. En el último, la clave ocupa los bytes 56 a 63 y el valor cae ya en la línea siguiente.',
        ],
      },
      {
        titulo: 'Cambiarlo no mueve nada',
        parrafos: [
          'Si la tabla se llama `t`, con `t[17] = 60` se busca la 17 y [se escribe el 60 encima del 52](caso:cambiar-un-valor). Todas las direcciones siguen igual.',
        ],
      },
      {
        titulo: 'Los corchetes también meten',
        parrafos: [
          'Parece que `t[13]` pregunta por la 13 sin tocar nada, pero, si no está, [la mete](caso:estrenar-una-casilla) con un cero de valor y devuelve ese cero.{norma §23.5.3.3, párr. 1} Quien recorra después la tabla se encontrará una clave que nadie quiso guardar. Para preguntar sin meter están `find` y `contains`.',
        ],
      },
      {
        titulo: 'Un conjunto no lo lleva',
        parrafos: [
          '`std::unordered_set` solo dice si una clave está. Sus nodos llevan el siguiente y la clave, y miden 16 bytes.',
        ],
      },
    ],
  },

  abierta: {
    apartados: [
      {
        parrafos: [
          'Las mismas cuatro parejas, esta vez en un solo array de ocho casillas. En cada una caben la clave y el valor, 16 bytes, y en toda la tabla no hay ninguna dirección.{morin §5.2, p. 114}',
        ],
      },
      {
        titulo: 'Una dirección que no hay que esperar',
        parrafos: [
          'Se echa la cuenta y la clave está en esa casilla, o cerca, así que se puede pedir sin haber leído antes nada de la tabla. Con tres cuartos de las casillas ocupadas, encontrar una clave toca 1,38 [líneas](abierta/linea) de media, y en la tabla con listas, 3,10.',
        ],
      },
      {
        titulo: 'Cuando dos quieren la misma',
        parrafos: [
          'La segunda [prueba en la de al lado](abierta/ajena), y si también está ocupada, en la siguiente, hasta dar con una libre. A esa manera de ir probando se le llama sondeo lineal.',
        ],
      },
      {
        titulo: 'Casi llena va muy despacio',
        parrafos: [
          'Del todo no se puede llenar, porque [sin ninguna vacía](caso:llenar-la-abierta) una búsqueda no sabría cuándo parar, y mucho antes ya va mal. Para saber que una clave no está, con tres cuartos de las casillas ocupadas se miran 8,4, y con nueve décimas, 50. El libro de Morin la tiene a medias, como mucho.{morin §5.2, p. 115}',
        ],
      },
      {
        titulo: 'Quitar es más delicado que meter',
        parrafos: [
          '[Meter una clave](caso:juntar-dos-tramos) es buscarla, llegar a una vacía y dejarla en ella. Para quitarla no vale con [vaciar su casilla](caso:vaciar-sin-mas), porque se perderían otras claves. Hay que [dejar una marca](caso:dejar-una-lapida) o [cerrar el hueco](caso:borrar-en-la-abierta).',
        ],
      },
      {
        titulo: 'Las direcciones no duran',
        parrafos: [
          'Las parejas viven dentro del array, así que al crecer se copian a otro más grande, y quien tuviera guardada la dirección de una se queda con la de un sitio que ya no es de la tabla. `std::unordered_map` promete que eso no pasa, y por eso usa [nodos](nodo).',
        ],
      },
      {
        titulo: '128 bytes contra 136',
        parrafos: [
          'Ocho casillas de 16 son 128 bytes. La de arriba gasta 40 en casillas y 96 en nodos, 136, sin contar lo que añade el asignador.',
        ],
      },
    ],
  },

  'abierta/linea': {
    apartados: [
      {
        parrafos: [
          'Los 64 bytes que se traen de la memoria de una vez, aunque el programa pida uno solo. Caben cuatro casillas de 16, y llegan juntas.',
        ],
      },
      {
        titulo: 'Por qué conviene quedarse cerca',
        parrafos: [
          'Con la casilla 1 llegan también la 0, la 2 y la 3. [Encontrar la 24](caso:acierto-en-la-abierta) son dos casillas y una línea, y [saber que la 10 no está](caso:fallo-en-la-abierta), tres casillas y la misma línea.',
        ],
      },
      {
        titulo: 'Entre la casilla 3 y la 4 se cambia de línea',
        parrafos: [
          '[Con la 10 ya dentro](caso:juntar-dos-tramos), quien busque la 35 tiene que pasar por ahí, y entonces hacen falta dos.',
        ],
      },
      {
        titulo: 'Por qué salen 1,38',
        parrafos: [
          'La primera casilla puede ser cualquiera de las cuatro de su línea, así que cada paso a la de al lado cruza a otra una vez de cada cuatro. Mirando 2,5 casillas se dan 1,5 pasos, y salen 1 + 1,5 / 4 = 1,375 líneas. El programa del capítulo ha contado 1,38.',
        ],
      },
      {
        titulo: 'La segunda se hace esperar menos',
        parrafos: [
          'Está justo detrás de la primera, y el procesador la pide sin esperar a saber qué había en esta. En [la tabla con listas](nodo/siguiente) no la puede pedir, porque la dirección viene dentro de lo que todavía no ha llegado.',
        ],
      },
    ],
  },

  'abierta/suya': {
    apartados: [
      {
        parrafos: [
          'La que da [la cuenta](eleccion). A la 17 le toca la 1 y en ella está, así que se compara una vez y se ha terminado.',
        ],
      },
      {
        titulo: 'Toda búsqueda empieza aquí',
        parrafos: [
          'La tabla no tiene apuntado en ningún sitio dónde guardó la 17. Al meterla echó la cuenta y miró esta casilla, y al buscarla hace lo mismo otra vez.',
        ],
      },
      {
        titulo: 'Se la queda quien llega antes',
        parrafos: [
          'A la 24 también le toca la 1, pero entró después y [acabó en la 2](abierta/ajena). Si hubieran llegado en el otro orden, la desplazada sería la 17.',
        ],
      },
      {
        titulo: 'Detrás de la última va la primera',
        parrafos: [
          'A la 18 le toca la 7. Si está ocupada [se sigue por la 0](caso:llenar-la-abierta), como si el array diera la vuelta.{morin §5.2, p. 114}',
        ],
      },
      {
        titulo: 'Quitar lo que hay en ella',
        parrafos: [
          'Parece que basta con vaciarla, pero la 24 pasó por encima de la 17 al entrar, y [quien la busque se parará en el hueco](caso:vaciar-sin-mas). Se arregla [dejando una lápida](caso:dejar-una-lapida) o [trayendo la 24 a esta casilla](caso:borrar-en-la-abierta).',
        ],
      },
    ],
  },

  'abierta/ajena': {
    apartados: [
      {
        parrafos: [
          'La 24 está en la casilla 2, y le tocaba la 1. Cuando llegó, la 1 ya la tenía la 17, y se quedó en la primera libre que encontró detrás.',
        ],
      },
      {
        titulo: 'Se repite el camino que hizo al entrar',
        parrafos: [
          'Se empieza [en la 1](abierta/suya), está la 17, y se pasa a la 2, con lo que son [dos comparaciones](caso:acierto-en-la-abierta). Cuanto más lejos haya quedado una clave de su casilla, más cuesta encontrarla.',
        ],
      },
      {
        titulo: 'Ocupa el sitio de otra',
        parrafos: [
          'A la 13 le toca la casilla 2. Si llegara ahora la encontraría ocupada por la 24, que venía de la 1, y tendría que irse a la 3. En la tabla con listas no se cruzan, porque la 13 va a la casilla 3 y la 24 a la 4.',
        ],
      },
      {
        titulo: 'Los tramos largos se alargan más',
        parrafos: [
          'La próxima clave irá a la casilla 3 si le toca la 1, la 2 o la 3, que es tres veces de cada ocho. A la 0, que no tiene a nadie delante, solo irá si le toca la 0, una de cada ocho. Un tramo ocupado crece más deprisa cuanto más largo es, y acaba [juntándose con el siguiente](caso:juntar-dos-tramos).',
        ],
      },
      {
        titulo: 'Repartir la mala suerte',
        parrafos: [
          'La regla de Robin Hood mira cuánto se ha alejado cada clave y le deja la casilla a la que esté más lejos de la suya. De media se miran las mismas casillas, y quien gana es la clave que había salido peor parada. En la tabla del capítulo, llena al 90 %, había que mirar 975 para encontrarla, y con la regla, 52.',
        ],
      },
    ],
  },

  'abierta/vacia': {
    apartados: [
      {
        parrafos: [
          'Aquí acaba una búsqueda que no encuentra nada. [La 10 quiere la 1](caso:fallo-en-la-abierta), y se miran la 1 y la 2, ocupadas por otras, hasta llegar a la 3, que está vacía. Si la 10 estuviera en la tabla, al entrar se habría quedado en esta, así que no hace falta mirar más.{morin §5.2, p. 117}',
        ],
      },
      {
        titulo: 'Vacía desde siempre',
        parrafos: [
          'Eso solo vale si la casilla no ha tenido nunca una clave. [Si se vacía la de la 17](caso:vaciar-sin-mas), quien busque [la 24](abierta/ajena) se parará en ella y creerá que no está, y si lo que quería era guardarla, la meterá otra vez y habrá dos.',
          'Por eso hay tablas con tres clases de casillas: con clave, vacías, y las que llevan [una marca](caso:dejar-una-lapida) porque tuvieron una. A la marca se le llama lápida.{morin §5.2, pp. 114-115}',
        ],
      },
      {
        titulo: 'Las vacías se gastan',
        parrafos: [
          'Una lápida se puede volver a ocupar, pero la casilla ya no vuelve a estar vacía. El programa del capítulo quita una clave y mete otra 262 144 veces, en una tabla a medias. Al final quedan 13 vacías en 65 536 casillas, y para saber que una clave no está se miran casi cinco mil.',
        ],
      },
      {
        titulo: 'Una vuelta sin final',
        parrafos: [
          '[Sin ninguna vacía](caso:llenar-la-abierta) se mirarían todas y se volvería a empezar, sin encontrar nada que diga que hay que parar. Las tablas crecen bastante antes.',
        ],
      },
      {
        titulo: 'Cómo se sabe que está vacía',
        parrafos: [
          'Algo lo tiene que decir. Puede ser un valor que ninguna clave use, y entonces esa clave no se puede guardar, o un byte aparte por cada casilla, que sirve también para las lápidas.',
        ],
      },
    ],
  },
};
