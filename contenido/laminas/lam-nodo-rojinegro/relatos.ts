/**
 * Lo que se lee de cada pieza. Los tamaños salen de `arboles-equilibrados/por-dentro`, los ciclos de
 * `arboles-equilibrados/ciclos` y las formas del árbol, de `std::map` en libstdc++ 15. Lo demás se cuenta en el dibujo.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  norma: '07-spec-2026-wg21-cpp26-n5050',
  guibas: 'guibas-sedgewick-1978-rbtree',
  sedgewick: 'sedgewick-2008-llrb',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  nodo: {
    apartados: [
      {
        parrafos: [
          'Lo que `std::map` pide a `malloc` cada vez que entra una clave. Son 48 bytes, 32 para estar en el árbol y 16 para guardar [la clave y su valor](nodo/pareja). El que está abierto es el de la clave 6, y en cada puntero pone a qué clave lleva.',
        ],
      },
      {
        titulo: 'Por qué cada clave tiene su trozo',
        parrafos: [
          'En un vector, meter una clave en medio empuja a todas las de detrás, y quien tuviera la dirección de una se encuentra con otra. A `std::map` la norma no se lo permite, porque insertar no puede estropear ninguna referencia ni ningún iterador, y quitar, solo los de lo que se quita.{norma §23.2.7.1, párr. 175} Con un nodo por clave no hay que hacer nada especial. El árbol cambia de forma [escribiendo punteros](caso:meter-la-5), y ningún nodo se mueve de donde está.',
        ],
      },
      {
        titulo: 'Una línea de caché por clave',
        parrafos: [
          'De los 48 bytes, 16 son datos. `malloc` les añade los suyos y redondea, así que cada clave acaba gastando 64, lo que mide una línea de la caché. Y buscar una entre un millón es leer unos veinte nodos repartidos por la memoria, uno detrás de otro, porque la dirección de cada uno está escrita en el anterior. En el programa del capítulo son más de tres mil ciclos.',
        ],
      },
    ],
  },

  'nodo/color': {
    apartados: [
      {
        parrafos: [
          'Un 0 si el nodo es rojo y un 1 si es negro. Dice con quién va, porque una clave roja forma parte del mismo nodo ancho que su padre y una negra empieza otro. [Júntalas](caso:mismo-arbol) y sale [el árbol de abajo](ancho).',
          'Leo Guibas y Robert Sedgewick querían hacer nodos de dos y de tres claves usando solo nodos de una. Les bastaba con marcar los que van juntos, y la marca que eligieron fue el color.{guibas pp. 8 y 9}',
        ],
      },
      {
        titulo: 'Cuándo se mira',
        parrafos: [
          'Para [buscar](caso:buscar) no hace ninguna falta. Se mira cuando entra o sale una clave, porque de él depende que [quepa sin más](caso:meter-la-10), que haya que [girar](caso:meter-la-5) o que haya que [partir un nodo](caso:meter-la-6).',
        ],
      },
      {
        titulo: 'Ocho bytes para un bit',
        parrafos: [
          'Con un bit sería bastante, pero se guarda en 4 bytes, y los 4 siguientes van vacíos para que el puntero que hay detrás empiece en un múltiplo de 8.',
        ],
      },
      {
        titulo: 'Sin color se busca igual',
        parrafos: [
          'Aunque nadie guardara los colores, las claves seguirían en orden y se encontrarían de la misma manera. Lo que no se sabría es cuándo corregir el árbol, y con las claves entrando de menor a mayor acabaría siendo una lista.',
        ],
      },
    ],
  },

  'nodo/padre': {
    apartados: [
      {
        parrafos: ['La dirección del nodo del que cuelga. En el de la 6 lleva a la 8.'],
      },
      {
        titulo: 'Para qué hace falta subir',
        parrafos: [
          'Buscar es bajar siempre, y para eso no se usa. Se usa para [pasar a la clave siguiente](caso:la-siguiente). Un iterador solo guarda la dirección de un nodo, y como desde la 7 no hay más camino hasta la 8 que subir, sin este puntero tendría que llevar apuntados todos los nodos por los que ha bajado.',
        ],
      },
      {
        titulo: 'El de la raíz',
        parrafos: [
          '[La raíz](arbol/raiz) no cuelga de ninguna clave. Su puntero lleva a un nodo especial, sin clave, que está dentro del propio `std::map` y al que señala también `end()`. En él está apuntada la clave mayor, y por eso restarle uno a `end()` lleva a la última.',
        ],
      },
      {
        titulo: 'Lo que se paga por poder subir',
        parrafos: [
          'Guardar el padre son ocho bytes en cada nodo y una cosa más que escribir en [cada giro](caso:meter-la-5). También impide que dos árboles compartan una rama, porque aquí solo cabe un padre.',
        ],
      },
    ],
  },

  'nodo/izquierdo': {
    apartados: [
      {
        parrafos: [
          'La dirección de la rama en la que están todas las claves menores que esta. En la 6 lleva a la 5. Si no hay ninguna vale 0, y se dice que es un puntero nulo.',
        ],
      },
      {
        titulo: 'La regla habla de la rama entera',
        parrafos: [
          'A la izquierda de la 8 están la 6, la 5 y la 7, y las tres tienen que ser menores que 8, así que no basta con mirar al hijo. Pon una 10 a la derecha de la 6, donde está la 7. Es mayor que la 6 y parece bien puesta, pero [quien la busque](caso:buscar-una-que-no-esta) se irá en la 8 hacia la derecha y no la encontrará nunca.',
        ],
      },
      {
        titulo: 'La menor y la siguiente',
        parrafos: [
          'Bajando desde la raíz siempre por la izquierda se llega a la clave menor de todas. Casi igual se encuentra [la que va detrás de otra](caso:la-siguiente), dando un paso a [la derecha](nodo/derecho) y luego todos los que se pueda a la izquierda.',
        ],
      },
    ],
  },

  'nodo/derecho': {
    apartados: [
      {
        parrafos: [
          'La dirección de la rama de las claves mayores que esta, al revés que [el izquierdo](nodo/izquierdo). En la 6 lleva a la 7.',
        ],
      },
      {
        titulo: 'Un puntero nulo también dice algo',
        parrafos: [
          'Cuando vale 0, por ese lado ya no hay nada que mirar. A cada clave que falta le corresponde un hueco, y solo uno, de modo que si buscándola se llega a él, [no está en el árbol](caso:buscar-una-que-no-esta). Y ahí mismo es donde [se cuelga al meterla](caso:meter-la-10).',
        ],
      },
      {
        titulo: 'Más de la mitad están vacíos',
        parrafos: [
          'Nueve claves tienen dieciocho punteros a hijos. Ocho llevan a un nodo, porque todos menos la raíz cuelgan de alguien, y los otros diez son nulos. En un árbol binario pasa siempre, tenga las claves que tenga.',
        ],
      },
    ],
  },

  'nodo/pareja': {
    apartados: [
      {
        parrafos: [
          'La clave y su valor van uno al lado del otro, y son lo único que ha pedido guardar el programa. La clave se compara con la que se busca, y el valor es lo que se devuelve.',
        ],
      },
      {
        titulo: 'La clave no se puede cambiar',
        parrafos: [
          'Dentro de la pareja va declarada `const`,{norma §23.4.3.1} porque si alguien pudiera escribir un 50 donde pone 6, el nodo seguiría colgado a la izquierda de la 8 y no habría manera de encontrarlo. Para cambiarla hay que sacar el nodo del árbol, ponerle la clave nueva y volver a meterlo, mientras que el valor se puede cambiar cuando se quiera.',
        ],
      },
      {
        titulo: 'Lo que se lee de más',
        parrafos: [
          'A [una búsqueda](caso:buscar) le hacen falta, en cada nodo, la clave y uno de los dos hijos, que son 16 bytes, pero la memoria entrega líneas de 64, y con ellos vienen [el padre](nodo/padre), el color, el otro hijo y un valor que no interesa.',
          'Y a veces con una línea no basta. Un nodo empieza donde le toque, y si cae en el byte 32 de una línea, los hijos se quedan en ella y la clave está ya en la siguiente, así que hay que traer las dos. En un programa que no había pedido antes nada más a `malloc`, los mil nodos que he mirado empezaban ahí.',
        ],
      },
    ],
  },

  arbol: {
    apartados: [
      {
        parrafos: [
          'Las nueve claves, colgadas unas de otras. Hay cinco negras, la 1, la 3, la 4, la 6 y la 9, y cuatro rojas, la 2, la 5, la 7 y la 8. El alambre que sube desde una roja es más grueso, porque la une a una clave que en [el otro árbol](ancho) va en su mismo nodo.',
        ],
      },
      {
        titulo: 'Las dos reglas',
        parrafos: [
          'De [una roja](nodo/color) no cuelga nunca otra roja, y desde la raíz hasta un hueco se pasa siempre por el mismo número de negras, [vayas por donde vayas](caso:contar-negras). Aquí son dos.',
          'Con las dos juntas, ningún camino puede medir más del doble que otro, porque el más corto que puede haber son todo negras y el más largo va alternando una negra y una roja. Con un millón de claves salen 39 pisos como mucho.{sedgewick p. 3}',
        ],
      },
      {
        titulo: 'Cómo ha llegado a esta forma',
        parrafos: [
          'Las claves entraron en este orden, la 1, la 9, la 2, la 8, la 3, la 7, la 4, la 6 y la 5. Mira lo que pasó con las dos últimas. [La 6 no cabía](caso:meter-la-6) y hubo que partir un nodo, y [la 5 sí](caso:meter-la-5), pero girando.',
        ],
      },
      {
        titulo: 'Quitar una clave',
        parrafos: [
          'Lo que importa es el color del nodo que deja su sitio. Si [era rojo](caso:quitar-la-4), no hay nada que arreglar. Si era negro y le colgaba una roja, ella ocupa su sitio, se pinta de negro y tampoco falta nada. El caso difícil es el de [una negra a la que no le cuelga ninguna roja](caso:quitar-la-1), porque al irse, por ese lado se pasa por una negra menos.',
        ],
      },
    ],
  },

  'arbol/raiz': {
    apartados: [
      {
        parrafos: [
          'La 4 es negra, y como la 2 y la 8, que cuelgan de ella, son rojas, van las tres juntas y forman [el nodo de arriba](ancho/arriba) del otro árbol.',
        ],
      },
      {
        titulo: 'Por aquí pasa todo el mundo',
        parrafos: [
          'Cualquier búsqueda empieza por la 4 y [casi todas siguen](caso:buscar) por la 2 o por la 8. En un árbol grande, los nodos de los primeros pisos se leen tan a menudo que no llegan a salir de la caché, y los que cuestan son los de abajo.',
        ],
      },
      {
        titulo: 'La raíz no es siempre la misma',
        parrafos: [
          'Cuando el árbol tenía siete claves, arriba estaba la 2, y al entrar la octava [la 4 subió girando](caso:meter-la-6). Si ahora [se quita la 4](caso:quitar-la-4), la 5 ocupa su sitio y se pinta de su color.',
        ],
      },
      {
        titulo: 'Por qué es negra',
        parrafos: [
          'Después de cada inserción la raíz se pinta de negro, por si ha quedado roja. Si lo estaba, todos los caminos ganan una negra a la vez, de modo que la regla se sigue cumpliendo, y no hay otra manera de que tengan una más.',
        ],
      },
    ],
  },

  'arbol/suelta': {
    apartados: [
      {
        parrafos: [
          'La 1, y también la 3 y la 9. Son negras y no les cuelga ninguna roja, de modo que cada una es [un nodo ancho](ancho/hojas) de una sola clave, con sitio para dos más.',
        ],
      },
      {
        titulo: 'Lo que entra aquí, cabe',
        parrafos: [
          '[La 10](caso:meter-la-10) se cuelga de la 9, de roja, y ya está. Las dos reglas se siguen cumpliendo sin tocar nada, porque una roja no cambia las negras que hay en ningún camino y su padre no es rojo.',
        ],
      },
      {
        titulo: 'Lo que sale de aquí se nota',
        parrafos: [
          'Al [quitar la 1](caso:quitar-la-1), por ese lado se pasa por una negra menos. Es el caso difícil de los árboles rojinegros. Si el nodo ancho de al lado tuviera dos claves o tres, podría pasarle una, pero el de la 3 no tiene ninguna de sobra, y tiene que bajar la 2.',
        ],
      },
    ],
  },

  'arbol/llena': {
    apartados: [
      {
        parrafos: [
          'La 6, con la 5 a un lado y la 7 al otro. Una negra con sus dos rojas es [un nodo de tres claves](ancho/hojas), y no le cabe otra.',
        ],
      },
      {
        titulo: 'La de en medio va arriba',
        parrafos: [
          'Tres claves se pueden colgar de cinco maneras, y solo vale esta, porque en las otras cuatro las dos rojas van una detrás de otra y se rompe la primera regla. Le pasó [a la 5 al llegar](caso:meter-la-5). Estaban en fila la 7, la 6 y la 5, y con un giro quedó la 6 en medio.',
        ],
      },
      {
        titulo: 'La próxima lo parte',
        parrafos: [
          'Cuando llegó [la 6](caso:meter-la-6), en este sitio estaban la 3, la 4 y la 7, y ya no cabía. Las dos rojas se pintan de negro y la negra, de rojo, y con esos tres cambios de color hay dos nodos donde había uno, y la de en medio pasa a ir con las de arriba.',
        ],
      },
    ],
  },

  ancho: {
    apartados: [
      {
        parrafos: [
          'El árbol que hay escondido dentro del rojinegro. En cada nodo hay una, dos o tres claves, ordenadas, y de cada hueco cuelga un hijo, así que los hijos son dos, tres o cuatro. De ahí le viene el nombre, 2-3-4.{sedgewick p. 1}',
        ],
      },
      {
        titulo: 'Por qué no se guarda así',
        parrafos: [
          'Un 2-3-4 se puede programar tal cual, pero es fastidioso, porque hay nodos de tres tamaños y cuando a uno le entra una clave hay que cambiarlo por otro. El rojinegro consigue lo mismo con nodos todos iguales. Lo que aquí es estar en la misma bandeja, allí es [ser roja](nodo/color).',
        ],
      },
      {
        titulo: 'Cómo crece',
        parrafos: [
          'Las claves entran siempre por una hoja, y si [no caben](caso:meter-la-6), la hoja se parte y la de en medio sube. El árbol solo gana un piso cuando se parte el nodo de arriba, y lo ganan todas las hojas a la vez.',
        ],
      },
      {
        titulo: 'Aquí los giros no se ven',
        parrafos: [
          'Al [meter la 5](caso:meter-la-5) el rojinegro gira, y en este dibujo lo único que pasa es que hay una clave más en una bandeja. Girar es dibujar de otra manera el mismo nodo ancho. Pintar, en cambio, lo parte.',
        ],
      },
    ],
  },

  'ancho/arriba': {
    apartados: [
      {
        parrafos: [
          'Tiene la 2, la 4 y la 8, y con tres claves se reparte lo demás en cuatro partes: lo menor que 2, lo que hay entre 2 y 4, lo que hay entre 4 y 8 y lo mayor que 8. Cada una es una hoja.',
        ],
      },
      {
        titulo: 'Está lleno',
        parrafos: [
          'La 4 fue la última en llegar, cuando [se partió la hoja](caso:meter-la-6) en la que estaba. Si ahora se partiera otra, la clave que subiera no cabría y se partiría también este, y como su clave de en medio se quedaría sola encima de todas, el árbol pasaría a tener tres pisos.',
        ],
      },
      {
        titulo: 'Para saber por dónde bajar',
        parrafos: [
          'Una búsqueda compara con sus tres claves, y con eso sabe cuál de las cuatro partes le toca. En [el rojinegro](arbol/raiz) es lo mismo en dos pasos, [primero con la 4](caso:buscar) y después con la 2 o con la 8.',
        ],
      },
    ],
  },

  'ancho/hojas': {
    apartados: [
      {
        parrafos: [
          'Las cuatro están en el mismo piso. Tres tienen [una sola clave](arbol/suelta) y la otra [está llena](arbol/llena).',
        ],
      },
      {
        titulo: 'De aquí sale el equilibrio',
        parrafos: [
          'Nadie ha medido ninguna altura. Cuando a una hoja llena le llega otra clave, [se parte](caso:meter-la-6) en dos que se quedan en el piso en el que estaba, así que ninguna puede acabar más abajo que las demás. En el rojinegro se ve [contando las negras](caso:contar-negras), porque hay una por cada piso de este árbol.',
        ],
      },
      {
        titulo: 'Tres hojas para cuatro huecos',
        parrafos: [
          'Al [quitar la 1](caso:quitar-la-1), su hoja se queda sin nada. Con tres claves arriba hacen falta cuatro hojas y solo quedan tres, así que la 2 baja a juntarse con la 3 y vuelve a cuadrar, con dos claves arriba y tres hojas debajo.',
        ],
      },
    ],
  },
};
