/**
 * Lo que se lee de cada pieza. Los bytes son los que imprime `cinco-arquitecturas/formas`, y los tiempos y las cuentas,
 * los de `pecera`, `reloj`, `a-lo-ancho` y `tamanos`, del mismo capítulo. Lo demás se puede rehacer con lápiz.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  gpp: '15_lib_2014_nystrom_gpp_component',
  nikolov: '15_pap_2018_nikolov_oop_is_dead_long_live_dod_cppcon',
  norma: '07-spec-2023-wg21-cpp23-n4950',
  cuda: '17-2026-nvidia-cuda-programming-guide-13-5',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  objeto: {
    apartados: [
      {
        parrafos: [
          'Los 56 bytes de un objeto `Humo`. Cada partícula es uno como este, pedido aparte al montón, y el vector solo guarda dónde está cada una.',
        ],
      },
      {
        titulo: 'Por qué va suelto',
        parrafos: [
          'Un vector llega al elemento siguiente sumando siempre lo mismo, así que todos tienen que medir igual. Un humo mide 56 bytes y un trozo de metralla, 64. En el vector van punteros, que miden 8 todos, y cada objeto puede ser del tamaño que quiera.',
        ],
      },
      {
        titulo: 'Lo que ocupa de verdad',
        parrafos: [
          'El montón apunta cuánto mide cada trozo que entrega, y gasta en eso 8 bytes. El puntero del vector son otros 8. Este humo sale por 72 bytes, y de datos lleva 48.',
        ],
      },
      {
        titulo: 'Cómo se llega a moverlo',
        parrafos: [
          'Se lee su puntero en el vector. Con él se llega al objeto, donde está [la dirección de su tabla](objeto/tabla), y en la tabla está la de la función. Son tres lecturas antes de tocar un dato, y después [se usan 36 de los 56 bytes](caso:lo-que-se-lee).',
        ],
      },
      {
        titulo: 'Seguidos o desordenados',
        parrafos: [
          'Recién creados, el montón los va dando uno detrás de otro y recorrerlos es leer hacia delante. Cuando el programa lleva un rato creando y borrando, el siguiente puede estar en cualquier parte. Con 100 000 partículas, mover una pasa de 27,9 ns a 89,4, y los objetos son los mismos.',
        ],
      },
      {
        titulo: 'Lo que se gana',
        parrafos: [
          'El bucle no nombra ninguna clase. Se puede escribir otra en un archivo aparte, cargarla con el programa en marcha, y se moverá con las demás.',
        ],
      },
    ],
  },

  'objeto/tabla': {
    apartados: [
      {
        parrafos: [
          'Los primeros 8 bytes del [objeto](objeto): la dirección de una tabla que está en otra parte, con las funciones de `Humo`. La tabla es una sola, y todos los humos llevan la misma dirección.',
        ],
      },
      {
        titulo: 'Para qué hace falta',
        parrafos: [
          'Quien recorre las partículas solo sabe que son partículas. Escribe `p->actualizar(lado)`, la misma línea para todas, y al llegar aquí se entera de que esta se mueve como el humo.',
        ],
      },
      {
        titulo: 'Quién la escribe',
        parrafos: [
          'El constructor. En el programa no aparece en ningún sitio, y por eso es difícil que esté mal. [El número de la fila](fila/clase) lo escribe una persona, y [una persona se puede equivocar](caso:un-tres-en-la-tabla).',
          'También se puede estropear. Si alguien pone a cero el objeto entero con `memset`, borra también esta dirección, y la siguiente llamada busca la tabla en la dirección 0 y el programa se cae.',
        ],
      },
      {
        titulo: 'Solo vale en este programa',
        parrafos: [
          'Es una dirección de la memoria de aquí. Guardada en un archivo no sirve mañana, y copiada a una tarjeta gráfica señala a un sitio que allí no es nada. CUDA deja sin definir lo que pasa si se le manda un objeto con funciones virtuales.{cuda §5.3.10.5.4}',
        ],
      },
      {
        titulo: 'Lo que cuesta',
        parrafos: [
          'Ocho bytes por partícula y un salto que no se sabe adónde va hasta haber leído el objeto y la tabla. El procesador lo adivina y va adelantando trabajo. Si las clases vienen por turnos, acierta, y mover una cuesta 15 ns. Si vienen al azar falla muchas veces y cuesta 28,4.',
        ],
      },
    ],
  },

  'objeto/id': {
    apartados: [
      {
        parrafos: ['Un número de 4 bytes que dice qué partícula es. El movimiento no lo mira nunca.'],
      },
      {
        titulo: 'Para qué está',
        parrafos: [
          'Para comparar unos programas con otros. Cada uno guarda las partículas en un orden, así que apunta cada resultado en el puesto que dice este número, y de esa lista sale la huella. Sin él, dos programas que hacen lo mismo darían huellas distintas solo por el orden.',
        ],
      },
      {
        titulo: 'Por qué no basta con la dirección',
        parrafos: [
          'Mientras el programa corre, no hay dos objetos en el mismo sitio, y la dirección los distingue. En la ejecución siguiente será otra. No se puede apuntar en un papel ni guardar en un archivo, y este número sí.',
        ],
      },
      {
        titulo: 'Lo que llega a ser en el ECS',
        parrafos: [
          'Aquí es un dato más del [objeto](objeto). En el ECS no hay objeto, y [ese mismo número](ecs/entidad) es lo único que queda de la partícula. [Cuando una se apaga](caso:se-apaga-un-humo) se ve para qué sirve.',
        ],
      },
    ],
  },

  'objeto/movimiento': {
    apartados: [
      {
        parrafos: [
          'Siete números seguidos, 28 bytes. Dónde está (`x`, `y`), a qué velocidad va (`vx`, `vy`), cuánto la empujan sus vecinas (`fx`, `fy`) y el brillo.',
        ],
      },
      {
        titulo: 'Qué se hace con ellos',
        parrafos: [
          'A la velocidad se le suma lo que la empujan y se le quita la gravedad, todo dividido entre 128, que son los fotogramas que hay en un segundo. Después se frena, y con la velocidad nueva se cambia la posición. [Las cuentas, con números](caso:un-fotograma-del-ecs), se ven mejor en el ECS. En los cinco moldes son las mismas.',
          'El brillo está aquí porque lo cambian los choques. Al tocar una pared vuelve a 1, y si no la toca se queda en 127/128 de lo que era.',
        ],
      },
      {
        titulo: 'Con quién viajan',
        parrafos: [
          'La memoria llega a la caché en líneas de 64 bytes. Con estos 28 vienen casi siempre [el identificador](objeto/id), [el color](objeto/dibujo) y [el bulto](objeto/volumen), [que nadie ha pedido](caso:lo-que-se-lee).',
        ],
      },
      {
        titulo: 'Los mismos en otros sitios',
        parrafos: [
          'Son los de [la fila](fila/datos) y los de [los arrays](arrays/otros), con los mismos bits. Cambia lo que tienen al lado y cómo se sabe que son de un humo.',
        ],
      },
    ],
  },

  'objeto/dibujo': {
    apartados: [
      {
        parrafos: [
          'El color y la edad, dos números de 4 bytes. Los lee quien pinta la pecera. El bucle que mueve no los toca.',
        ],
      },
      {
        titulo: 'Por qué están aquí',
        parrafos: [
          'Una clase junta lo que es de la misma cosa, y el color es de esta partícula. Quien lee el programa lo encuentra donde lo buscaría.',
          'La caché no sabe de quién es cada cosa y se trae los bytes que están juntos. Estos 8 van con [los que sí se usan](objeto/movimiento), y [ocupan un sitio](caso:lo-que-se-lee) que no aprovecha nadie.',
        ],
      },
      {
        titulo: 'Cuánto estorban',
        parrafos: [
          'Con un millón de partículas son 8 MB que se pasean en cada fotograma. Si se llevan a un array aparte, el bucle que mueve deja de traerlos. Es lo que hace [el molde de los arrays](arrays) con todo lo que no necesita.',
        ],
      },
      {
        titulo: 'Si se quitaran',
        parrafos: ['La partícula se movería igual, y al pintarla no se sabría de qué color.'],
      },
    ],
  },

  'objeto/volumen': {
    apartados: [
      {
        parrafos: [
          'Dos `float` que solo tiene el humo. Son lo que hace falta para pintarlo, y van al final del [objeto](objeto).',
        ],
      },
      {
        titulo: 'Por qué al final',
        parrafos: [
          'El compilador coloca primero lo que tienen todas las partículas, siempre en los mismos bytes, y después lo de cada clase. Quien tiene un puntero a una partícula cualquiera encuentra la `x` en el byte 12, sea humo o sea chispa.',
        ],
      },
      {
        titulo: 'En las otras clases',
        parrafos: [
          'Una chispa tendría aquí un solo número, la estela, y 4 bytes de relleno para que el objeto mida un múltiplo de 8. Un trozo de metralla tiene cuatro, y llega a 64 bytes.',
          'Como cada uno va suelto, a nadie le importa cuánto mide el de al lado. En la fila sí, y [hay que reservar para el mayor](caso:una-fila-para-las-tres).',
        ],
      },
      {
        titulo: 'Quién los echaría de menos',
        parrafos: ['Quien pinta. [El movimiento](objeto/movimiento) no los nombra.'],
      },
    ],
  },

  fila: {
    apartados: [
      {
        parrafos: [
          'Los 60 bytes de un elemento del vector. La partícula siguiente empieza 60 bytes más allá, sea de la clase que sea.',
        ],
      },
      {
        titulo: 'Cómo pueden ir seguidas',
        parrafos: [
          'Midiendo todas lo mismo. Lo que cada clase tiene de suyo va en [un hueco que vale para cualquiera](fila/union), y [un número](fila/clase) dice de qué clase es. El vector se pide entonces de una vez. Para 6000 partículas es una petición de memoria, y con [los objetos](objeto) eran 6001.',
        ],
      },
      {
        titulo: 'Cómo se recorre',
        parrafos: [
          'Sumando 60. No hay que ir a buscar a nadie, y como la memoria se lee hacia delante el procesador la va trayendo antes de que se la pidan. El salto a la función sigue ahí, porque hasta leer el número no se sabe cuál es.',
        ],
      },
      {
        titulo: 'Lo que se paga',
        parrafos: [
          'De cada 60 bytes [se usan 29](caso:lo-que-se-lee). Con un millón de partículas se recorren 60 MB para leer 29.',
        ],
      },
      {
        titulo: 'Cuando hace falta otra clase',
        parrafos: [
          'Se escribe su función y se pone en la tabla. Si lo que tiene de suyo no cabe, se agranda la unión, y crecen todas las filas, también las de las chispas.',
        ],
      },
    ],
  },

  'fila/datos': {
    apartados: [
      {
        parrafos: [
          'Los 40 bytes que tienen todas: el identificador, los siete números del movimiento, el color y la edad. Son los mismos que lleva dentro [el objeto](objeto/movimiento).',
        ],
      },
      {
        titulo: 'Por qué van delante',
        parrafos: [
          'Así están en el mismo sitio en las tres clases. La `x` empieza siempre en el byte 4 de la [fila](fila), y quien solo quiere saber dónde está una partícula no tiene que preguntar qué es.',
        ],
      },
      {
        titulo: 'Lo que se lee y lo que no',
        parrafos: [
          'Al mover se usan los 28 de los siete números. [El identificador y el color se quedan abajo](caso:lo-que-se-lee), y llegan a la caché con ellos.',
        ],
      },
      {
        titulo: 'Lo que no hay',
        parrafos: [
          'Ninguna dirección. Lo que dice qué clase es [está detrás](fila/clase), y es un número pequeño. La fila se puede copiar byte a byte, guardar en un archivo y leer mañana, y sigue diciendo lo mismo. Con [el objeto](objeto/tabla) no se puede hacer.',
        ],
      },
    ],
  },

  'fila/clase': {
    apartados: [
      {
        parrafos: ['Un byte con un 1, que quiere decir humo. La chispa es el 0 y la metralla, el 2.'],
      },
      {
        titulo: 'Qué se hace con él',
        parrafos: [
          'Es un puesto en la tabla de funciones. `COMO[p.clase](p, lado)` lee la dirección que hay en ese puesto y salta a ella. La línea es la misma para las tres clases, y [cambia adónde va el hilo](caso:una-fila-para-las-tres).',
        ],
      },
      {
        titulo: 'Si el número está mal',
        parrafos: [
          '[Con un 3](caso:un-tres-en-la-tabla) se lee fuera de la tabla. Ahí puede haber cualquier cosa, y el programa salta adonde diga. El compilador no avisa, porque un 3 cabe en un byte como cualquier otro número.',
          'Con un 2 en un humo es peor de encontrar. El programa sigue, y ese humo cae y rebota como la metralla.',
        ],
      },
      {
        titulo: 'Los tres bytes de detrás',
        parrafos: [
          'El número está en el byte 40. Lo que va detrás son `float`, que empiezan en múltiplos de 4, así que [la unión](fila/union) no puede empezar hasta el 44. Entre medias quedan tres bytes sin nada.',
        ],
      },
      {
        titulo: 'La misma respuesta en otros moldes',
        parrafos: [
          'En el objeto son [8 bytes que escribe el constructor](objeto/tabla). En el variant es [otro byte](variant/indice), y lo escribe la biblioteca. En los arrays y en el ECS no se guarda, porque [se sabe por el sitio](caso:de-la-suelta-a-la-repartida).',
        ],
      },
    ],
  },

  'fila/union': {
    apartados: [
      {
        parrafos: [
          'Los 16 bytes para lo que cada clase tiene de suyo. Son de las tres, y en cada [fila](fila) solo está lo de una.',
        ],
      },
      {
        titulo: 'Tres cosas en el mismo sitio',
        parrafos: [
          'En una unión todo empieza en el mismo byte. En la fila de [una chispa](caso:una-fila-para-las-tres), en el 44 está su estela, y en la de un humo, [su volumen](fila/union/volumen). Los bytes son los mismos y significan una cosa u otra según [la clase](fila/clase).',
        ],
      },
      {
        titulo: 'Por qué son 16',
        parrafos: [
          'Porque un trozo de metralla necesita cuatro números. A la chispa le sobran 12 bytes, y al humo, [ocho](fila/union/sobra). En una pecera de 6000 partículas, con 2000 de cada clase, son 40 000 bytes que no usa nadie.',
        ],
      },
      {
        titulo: 'Si se lee lo que no es',
        parrafos: [
          'La unión no sabe qué tiene dentro. Quien lea la forma de la metralla en la fila de un humo se encontrará los dos números de su volumen y creerá que son una esquina del trozo. Nadie lo detecta. En el [variant](variant) se detecta.',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: [
          'Cada clase mediría lo que necesita y la partícula siguiente ya no estaría 60 bytes más allá. Habría que volver a [pedirlas sueltas](objeto).',
        ],
      },
    ],
  },

  'fila/union/volumen': {
    apartados: [
      {
        parrafos: [
          'Los dos `float` del humo, en la primera mitad de [la unión](fila/union). Los mismos que en [el objeto](objeto/volumen).',
        ],
      },
      {
        titulo: 'Dónde empieza',
        parrafos: [
          'En el byte 44, igual que la estela de una chispa y la forma de un trozo de metralla. [Pon las tres, una detrás de otra](caso:una-fila-para-las-tres), y verás crecer lo que hay desde el mismo punto.',
        ],
      },
      {
        titulo: 'Quién lo lee',
        parrafos: [
          'Quien pinta, y antes tiene que mirar [la clase](fila/clase). Si es un 1, esto es el volumen de un humo. Si es un 2, son los dos primeros números de una forma.',
        ],
      },
      {
        titulo: 'Si cambia la clase y esto no',
        parrafos: [
          'Un programa que convierta el humo en metralla escribiendo solo el 2 dejará aquí los números del volumen. La forma que se pinta saldrá de ellos y de lo que haya en [los ocho bytes que sobraban](fila/union/sobra).',
        ],
      },
    ],
  },

  'fila/union/sobra': {
    apartados: [
      {
        parrafos: ['Ocho bytes que en un humo no usa nadie. En un trozo de metralla se usan.'],
      },
      {
        titulo: 'Por qué no se quitan',
        parrafos: [
          'Las filas dejarían de medir lo mismo. Para encontrar la siguiente habría que guardar en alguna parte dónde empieza cada una, y eso es otra vez [seguir punteros](objeto).',
        ],
      },
      {
        titulo: 'Cuántos son',
        parrafos: [
          'Con [una fila de cada clase](caso:una-fila-para-las-tres) sobran 12 bytes en la chispa, 8 en el humo y ninguno en la metralla. Son 20 de cada 180, la novena parte.',
          'Sale a cuenta mientras las clases se parezcan. Con una de 2000 bytes entre ellas, casi toda la memoria de las demás sería esto.',
        ],
      },
      {
        titulo: 'Qué hay escrito en ellos',
        parrafos: [
          'Lo que hubiera. La fila se crea con `{}`, y eso solo asegura que quede a cero el primer miembro de [la unión](fila/union), que es la estela. Quien lea aquí puede encontrar restos de otra cosa.',
        ],
      },
    ],
  },

  variant: {
    apartados: [
      {
        parrafos: [
          'Los 60 bytes de un `std::variant` que guarda una chispa, un humo o un trozo de metralla. El compilador sabe cuáles son las tres, porque están escritas en el tipo.',
        ],
      },
      {
        titulo: 'Qué cambia respecto a la fila',
        parrafos: [
          'Por dentro es casi [la misma](fila): [un valor](variant/humo), [lo que falta hasta el mayor](variant/sobra) y [un número](variant/indice). Cambia quién los cuida. La biblioteca escribe el número a la vez que el valor, y si se pide lo que no hay se nota: `std::get<0>` de un variant con un humo lanza una excepción.{norma §22.6.5, párr. 4}',
        ],
      },
      {
        titulo: 'Cómo se mueve',
        parrafos: [
          'Con `std::visit`. GCC compara el número y, detrás de cada comparación, deja escritas las cuentas de esa clase, sin saltar a ninguna función. Son 44 instrucciones por partícula, y con la tabla de funciones, 64.',
        ],
      },
      {
        titulo: 'Por qué 60 bytes',
        parrafos: [
          'La alternativa mayor mide 56, el número ocupa 1 y el relleno, 3. [Da igual cuál esté dentro](caso:una-fila-para-las-tres). En el programa que mide los tamaños se mete en la lista un jefe de 2000 bytes, y cada chispa pasa de 40 a 2004.',
        ],
      },
      {
        titulo: 'Lo que pide a cambio',
        parrafos: [
          'Tener la lista completa al compilar. Una clase más obliga a cambiar el tipo y a volver a compilar todo lo que lo use. A [los objetos](objeto) no les hace falta.',
        ],
      },
    ],
  },

  'variant/humo': {
    apartados: [
      {
        parrafos: [
          'Un humo completo, de tipo `Una<HUMO, 2>`, desde el primer byte del [variant](variant). Son 48 bytes, los datos y el volumen. No tiene tabla de funciones ni sabe que está metido en otra cosa.',
        ],
      },
      {
        titulo: 'Cómo se llega a él',
        parrafos: [
          '`std::visit` mira [el número](variant/indice) y le pasa este humo a la lambda, sin copiarlo. Como la lambda está escrita con `auto&`, el compilador hace una versión para cada una de las tres clases.',
        ],
      },
      {
        titulo: 'Cuando se guarda otra cosa',
        parrafos: [
          'El sitio es el mismo. [Con un trozo de metralla](caso:una-fila-para-las-tres) se llena hasta el byte 56, y con una chispa se quedaría en el 44. El humo que había deja de existir.',
        ],
      },
      {
        titulo: 'Cuando no queda nada',
        parrafos: [
          'Puede pasar que al construir el valor nuevo salte una excepción. El viejo ya no está, y el variant se queda sin ninguno de los tres. Entonces su número es `variant_npos`{norma §22.6.3.6, párr. 3}, y `std::visit` lanza otra excepción si se lo encuentra.{norma §22.6.7, párr. 7}',
          'Aquí no ocurre. Una partícula son números, y copiar números no falla.',
        ],
      },
    ],
  },

  'variant/sobra': {
    apartados: [
      {
        parrafos: [
          'Los ocho bytes que van desde donde acaba [el humo](variant/humo), en el 48, hasta donde acabaría la alternativa más larga, en el 56.',
        ],
      },
      {
        titulo: 'Por qué se reservan',
        parrafos: [
          'Un variant puede cambiar de alternativa sin mudarse a otro sitio. Para eso tiene que caber la mayor desde el principio, [aunque luego no llegue nunca](caso:una-fila-para-las-tres).',
        ],
      },
      {
        titulo: 'Por qué el número no va aquí',
        parrafos: [
          'Con un humo cabría. Con un trozo de metralla no, porque llena los 56 bytes, y [el número](variant/indice) tiene que estar siempre en el mismo sitio: hay que leerlo antes de saber qué hay. Por eso va detrás de la mayor.',
        ],
      },
      {
        titulo: 'Cuándo se convierte en un problema',
        parrafos: [
          'Cuando una alternativa es mucho más grande que las otras. Con un jefe de 2000 bytes en la lista, a una chispa de estas, que mide 44, le sobrarían 1956. Se arregla guardando al jefe aparte y poniendo en la lista un puntero.',
        ],
      },
    ],
  },

  'variant/indice': {
    apartados: [
      {
        parrafos: [
          'Un byte que dice cuál de las tres hay, en el orden en que están escritas en el tipo. La 0 es la chispa; la 1, el humo; la 2, la metralla.',
        ],
      },
      {
        titulo: 'Quién lo escribe',
        parrafos: [
          'La biblioteca, a la vez que [el valor](variant/humo). Quien programa lo puede leer con `index()` y no tiene cómo cambiarlo. [Un 3 aquí](caso:un-tres-en-la-tabla) no se puede escribir, y en [la fila](fila/clase) sí.',
        ],
      },
      {
        titulo: 'Qué hace `std::visit` con él',
        parrafos: [
          'GCC, con tres alternativas, lo compara con uno y con dos, y detrás de cada comparación están las cuentas de esa clase. La norma no dice cómo se tiene que hacer, y otro compilador puede usar una tabla.',
          'Una comparación también es un salto, y el procesador también lo adivina. Con 10 000 partículas de clases al azar se aprende la fila y tarda 8,9 ns en cada una. Con 100 000 ya no puede, y son 18,8.',
        ],
      },
      {
        titulo: 'Por qué está al final',
        parrafos: [
          'La biblioteca de GCC lo pone detrás de [la alternativa mayor](variant/sobra). Los tres bytes de relleno que lleva después son para que el variant siguiente empiece en un múltiplo de 4.',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: ['Habría 56 bytes y nadie sabría de qué son.'],
      },
    ],
  },

  arrays: {
    apartados: [
      {
        parrafos: [
          'El mismo humo, repartido. [Su `x`](arrays/x/este) está en el array de las `x`, su `y` en el de las `y`, y así con los once campos que tiene la partícula completa. No hay ningún sitio de la memoria que sea este humo.',
        ],
      },
      {
        titulo: 'Por qué no se guarda la clase',
        parrafos: [
          'Estos arrays son los del humo. Las chispas tienen los suyos, y la metralla también. Se preguntó una vez, al crearlo, y [el bucle ya no pregunta nada](caso:de-la-suelta-a-la-repartida).',
          'Nikolov hizo lo mismo con las animaciones de una página web: un vector para cada propiedad, y las paradas en otra lista, para no tener que preguntar una a una si están en marcha.{nikolov pp. 29-31}',
        ],
      },
      {
        titulo: 'Lo que se gana al leer',
        parrafos: [
          '[Se traen 28 bytes y se usan los 28](caso:lo-que-se-lee). El programa del capítulo cuenta 0,44 líneas de caché por partícula, menos que ninguna otra forma.',
        ],
      },
      {
        titulo: 'Lo que se pierde',
        parrafos: [
          'Mirar una partícula entera es ir a once sitios. Y al añadir una clase hay que tocar el programa en cinco. Si se olvida uno, el compilador solo avisa cuando faltan los arrays. Con los otros cuatro compila, y las partículas salen mal.',
        ],
      },
    ],
  },

  'arrays/x': {
    apartados: [
      {
        parrafos: ['Una línea de caché: 64 bytes con la `x` de 16 humos seguidos.'],
      },
      {
        titulo: 'Por qué se cuenta de 64 en 64',
        parrafos: [
          'Porque la memoria no da menos. Al pedir [la `x` de un humo](arrays/x/este) llega la línea entera, y lo que viene de más son las de los quince siguientes, que el bucle va a leer enseguida.',
        ],
      },
      {
        titulo: 'Comparada con la fila',
        parrafos: [
          'Para mover 16 humos guardados en [filas](fila) hay que traer 16 × 60 = 960 bytes, que son 15 líneas. Aquí hay que traer siete, [una de cada array](arrays/otros), y [se usan enteras](caso:lo-que-se-lee).',
        ],
      },
      {
        titulo: 'Cuatro a la vez',
        parrafos: [
          'Con los números seguidos y del mismo tipo, una sola instrucción puede sumar cuatro. El compilador no lo hace siempre. Con el rebote escrito con `if`, Clang va de uno en uno y gasta 28,5 instrucciones por partícula. Escrito sin ellos, va de cuatro en cuatro y gasta 17,5.',
        ],
      },
    ],
  },

  'arrays/x/este': {
    apartados: [
      {
        parrafos: [
          'Los cuatro bytes de la `x` de nuestro humo. Está en el puesto 5, contando desde cero, y por eso empieza en el byte 20 de [la línea](arrays/x).',
        ],
      },
      {
        titulo: 'Dónde está lo demás',
        parrafos: [
          'En el mismo puesto de los otros arrays. `y[5]` es su altura y `vx[5]`, lo deprisa que va de lado. Ese 5 es todo lo que se sabe de él, y con eso se encuentran [los otros seis números](arrays/otros).',
        ],
      },
      {
        titulo: 'Dónde pone que es humo',
        parrafos: [
          'En ninguna parte. [Está entre los humos](caso:de-la-suelta-a-la-repartida), y con eso basta.',
        ],
      },
      {
        titulo: 'Cuando se apaga',
        parrafos: [
          'El último humo ocupa el puesto 5, y hay que moverlo en todos los arrays. En el ECS se ve [cómo se hace](caso:se-apaga-un-humo). Si se olvida uno, el humo se queda con la posición de otro. Ningún array se sale de su sitio y el programa sigue como si nada.',
        ],
      },
    ],
  },

  'arrays/otros': {
    apartados: [
      {
        parrafos: [
          'Los otros seis números del movimiento, cada uno en su array: `y`, las dos velocidades, los dos empujones y el brillo.',
        ],
      },
      {
        titulo: 'Siete lecturas que avanzan juntas',
        parrafos: [
          'Para mover [un humo](arrays/x/este) hacen falta los siete, así que el bucle lee de siete sitios a la vez. En todos va hacia delante y [en todos lo usa todo](caso:lo-que-se-lee).',
        ],
      },
      {
        titulo: 'Los que no se ven',
        parrafos: [
          'El identificador, el color, la edad y el volumen tienen también su array. El bucle no los nombra y se quedan en la memoria. En [el objeto](objeto/dibujo) venían aunque nadie los quisiera.',
        ],
      },
      {
        titulo: 'Un bucle para cada clase',
        parrafos: [
          'La función es una plantilla y recibe la regla de la clase entre los ángulos: `mueve_todas<HUMO>`. Al compilar ya se sabe que el humo se frena, y esa pregunta no se repite en cada vuelta.',
        ],
      },
      {
        titulo: 'Si uno se queda corto',
        parrafos: [
          'Quien cree un humo tiene que añadir su número a los siete. Si se olvida del brillo, ese array mide uno menos, y desde ahí el puesto de un humo ya no es el mismo en todos. Compila sin avisos.',
        ],
      },
    ],
  },

  ecs: {
    apartados: [
      {
        parrafos: [
          'Una fila de la tabla del humo, repartida en ocho columnas. Cada columna guarda una cosa: la posición, la velocidad, el empuje, el brillo, el peso, el rebote, el freno y el número de la entidad.',
        ],
      },
      {
        titulo: 'Qué es un humo aquí',
        parrafos: [
          'Nada que esté escrito en el programa. Hay una tabla cuyas filas pesan −0,5 y tienen [freno](ecs/freno), y a lo que se mueve así lo llamamos humo.',
        ],
      },
      {
        titulo: 'Quién lo mueve',
        parrafos: [
          'Los sistemas. Cada uno pide unas columnas y recorre todas las tablas que las tengan. [En un fotograma pasan cuatro](caso:un-fotograma-del-ecs), que son caer, frenar, avanzar y rebotar.',
        ],
      },
      {
        titulo: 'Lo que cuesta repartirlo',
        parrafos: [
          '[La velocidad](ecs/velocidad) la escribe un sistema y la leen los siguientes. Con 2000 partículas por tabla, cuando la necesita el segundo ya no está en la caché y hay que traerla otra vez. Salen 0,94 líneas por partícula, y con [un array por campo](arrays), 0,44.',
          'Nystrom avisa de otro precio. Crear una cosa hecha de trozos es más complicado, y que un trozo se entere de lo que hace otro, también.{gpp «Keep in Mind»}',
        ],
      },
      {
        titulo: 'Lo que se gana',
        parrafos: [
          'Una partícula nueva es otra combinación. Las brasas del capítulo caen despacio y se frenan, y para tenerlas basta una línea, donde se crea su tabla.',
        ],
      },
    ],
  },

  'ecs/posicion': {
    apartados: [
      {
        parrafos: [
          'La `x` y la `y` de cada humo, juntas. Son 8 bytes, y en una línea de caché caben las de ocho humos.',
        ],
      },
      {
        titulo: 'Por qué juntas',
        parrafos: [
          'Quien necesita una necesita la otra, tanto para mover como para pintar. Con [un array para cada una](arrays/x) se lee de dos sitios, y así, de uno. A cambio, para sumar cuatro `x` de golpe hay que separarlas antes de las `y`.',
        ],
      },
      {
        titulo: 'Quién la cambia',
        parrafos: [
          'Dos sistemas. [Avanzar](caso:un-fotograma-del-ecs) le suma [la velocidad](ecs/velocidad) dividida entre 128, y rebotar la vuelve a meter en la pecera si se ha salido. Quien pinta solo la lee.',
        ],
      },
      {
        titulo: 'Si se sale por la pared',
        parrafos: [
          'Con una `x` de −0,3, rebotar la deja en 0,3, como si la pared fuera un espejo, y le da la vuelta a la velocidad. Al humo le quita además la mitad.',
        ],
      },
    ],
  },

  'ecs/velocidad': {
    apartados: [
      {
        parrafos: ['Dos `float` por humo: lo que avanza en un segundo hacia un lado y hacia arriba.'],
      },
      {
        titulo: 'Por aquí se hablan los sistemas',
        parrafos: [
          'Caer la cambia y la deja escrita. Frenar la lee, la multiplica y la vuelve a escribir. Avanzar la lee otra vez para mover [la posición](ecs/posicion). Ninguno llama a otro. [Cada uno encuentra lo que dejó el anterior](caso:un-fotograma-del-ecs).',
        ],
      },
      {
        titulo: 'El orden importa',
        parrafos: [
          'Partiendo de 1, caer y luego frenar dan 0,99606. Frenar y luego caer dan 0,99609. En la pantalla no se distinguen, y la huella ya es otra. Por eso el orden de los sistemas está escrito en el programa y no se deja a quien llegue antes.',
        ],
      },
      {
        titulo: 'Lo que cuesta en la caché',
        parrafos: [
          'La usan tres sistemas en tres bucles distintos, y en [un array por campo](arrays/otros) se usa entera en uno solo. En [lo que se lee para mover](caso:lo-que-se-lee) cuenta una vez, pero de la memoria viene varias.',
        ],
      },
    ],
  },

  'ecs/freno': {
    apartados: [
      {
        parrafos: [
          'Un `float` por humo, y en todos el mismo: 127/128. En cada fotograma, frenar multiplica [la velocidad](ecs/velocidad) por él.',
        ],
      },
      {
        titulo: 'Cuánto frena',
        parrafos: [
          'En un fotograma, casi nada: [de 1,0039 a 0,9961](caso:un-fotograma-del-ecs). En un segundo son 128 multiplicaciones, y 0,9921875 elevado a 128 da 0,366. Si no hubiera nada más, un humo perdería en un segundo casi dos tercios de su velocidad.',
        ],
      },
      {
        titulo: 'Por qué es una columna',
        parrafos: [
          'Que exista es lo que dice que estas partículas se frenan. En la tabla de las chispas está vacía, y el bucle da cero vueltas sin haber preguntado a ninguna.',
          'En las otras formas era una constante del programa y no ocupaba nada. Aquí son 4 bytes por humo para repetir el mismo número. A cambio, cada uno puede tener el suyo.',
        ],
      },
      {
        titulo: 'Si a una chispa se le pone uno',
        parrafos: [
          'Pasa a otra tabla, con su peso de chispa y además un freno, y desde el fotograma siguiente se frena. Nadie ha escrito una clase para eso.',
        ],
      },
    ],
  },

  'ecs/entidad': {
    apartados: [
      {
        parrafos: [
          'El número de la partícula, 4 bytes. En [los objetos](objeto/id) era un dato entre otros. Aquí es la entidad: no hay nada más que la nombre.',
        ],
      },
      {
        titulo: 'Por qué no basta con la fila',
        parrafos: [
          'Porque las filas cambian de dueño. [Cuando se apaga la 7](caso:se-apaga-un-humo), la 12 se muda a su sitio. Quien tuviera apuntado «el humo de la primera fila» se encontraría con otro. Quien tenga apuntado el 12 lo puede seguir buscando.',
        ],
      },
      {
        titulo: 'Cómo se la encuentra',
        parrafos: [
          'Con el número no se sabe la fila. Hace falta otra lista, que diga en qué tabla y en qué fila está cada entidad, y hay que corregirla en cada mudanza. Este programa no la lleva, porque nadie busca a una partícula suelta.',
        ],
      },
      {
        titulo: 'Quién la lee',
        parrafos: ['Ningún sistema. Al mover, es la única columna [que se queda abajo](caso:lo-que-se-lee).'],
      },
    ],
  },
};
