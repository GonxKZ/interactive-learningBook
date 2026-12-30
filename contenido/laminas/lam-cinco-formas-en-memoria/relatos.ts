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
          'Los 56 bytes de un objeto de la clase `Humo`. Cada partícula se pide por separado al montón, que es la parte de la memoria que se va repartiendo con el programa en marcha. El programa las tiene todas en un vector, y lo que hay en él es dónde ha caído cada una.',
        ],
      },
      {
        titulo: 'Un vector solo admite cosas del mismo tamaño',
        parrafos: [
          'Para ir de un elemento al siguiente suma siempre lo mismo, y con un humo de 56 bytes al lado de un trozo de metralla de 64 esa suma no valdría. Por eso lo que se guarda en él son punteros. Miden 8 bytes todos, y detrás de cada uno puede haber un objeto del tamaño que haga falta.',
        ],
      },
      {
        titulo: 'De los 72 bytes que gasta, 48 son datos',
        parrafos: [
          'El montón tiene que acordarse de cuánto mide cada trozo que entrega, y lo apunta en los 8 bytes de delante. Con esos, los 56 del objeto y los 8 del puntero que hay en el vector, este humo sale por 72. Y de los 56 hay que quitar los primeros 8, que son [una dirección](objeto/tabla) y no dicen nada de la partícula.',
        ],
      },
      {
        titulo: 'Tres lecturas antes de empezar a trabajar',
        parrafos: [
          'La primera es la del puntero que hay en el vector, que lleva al objeto. En el objeto se lee [dónde está su tabla](objeto/tabla), y en la tabla, dónde está la función que mueve los humos. Cuando por fin se llega a los datos, [se usan 36 de los 56 bytes](caso:lo-que-se-lee).',
        ],
      },
      {
        titulo: 'Tarda el triple si están desordenados',
        parrafos: [
          'Recién creados, los objetos suelen quedar uno detrás de otro, y recorrerlos es leer la memoria hacia delante, que es lo que el procesador sabe adelantar. Pero un programa que lleva un rato creando y borrando partículas acaba con la siguiente en cualquier parte, y a cada una hay que ir a buscarla. En la prueba del capítulo, con 100 000 partículas, mover cada una pasa de 27,9 ns a 89,4 solo por barajar los punteros.',
        ],
      },
      {
        titulo: 'El bucle no sabe qué clases hay',
        parrafos: [
          'Llama a `actualizar` y no nombra ninguna. Gracias a eso se puede escribir otra clase de partícula en un archivo aparte y cargarla con el programa en marcha, y se moverá con las demás sin que nadie haya tocado el bucle. A [un variant](variant) no se le puede añadir nada sin volver a compilar.',
        ],
      },
    ],
  },

  'objeto/tabla': {
    apartados: [
      {
        parrafos: [
          'Cada [objeto](objeto) empieza por una dirección de 8 bytes que nadie ha escrito en el programa. Lleva a la tabla de las funciones de `Humo`, que es una sola y está en otra parte, así que en todos los humos pone lo mismo.',
        ],
      },
      {
        titulo: 'La misma línea para todas las clases',
        parrafos: [
          'Quien recorre las partículas solo sabe que son partículas, y escribe `p->actualizar(lado)` sin preguntar más. Al ejecutar esa línea se lee aquí dónde está la tabla, se saca de ella la dirección de la función y se salta allí. Con una chispa se habría llegado a otra tabla, y por ella a otra función.',
        ],
      },
      {
        titulo: 'La escribe el constructor, y casi nunca está mal',
        parrafos: [
          'Como se pone sola al crear el objeto, a nadie se le puede olvidar. En la fila hace ese mismo trabajo [un número](fila/clase), pero lo escribe una persona, [que se puede equivocar](caso:un-tres-en-la-tabla).',
          'Romperla sí se puede. Si alguien limpia el objeto entero con `memset` para poner sus datos a cero, borra también esta dirección, y en la siguiente llamada el programa irá a buscar la tabla a la dirección 0 y se caerá.',
        ],
      },
      {
        titulo: 'Fuera de este programa no lleva a ningún sitio',
        parrafos: [
          'Es una dirección de la memoria de aquí, así que no sirve de nada guardarla en un archivo para leerla mañana ni copiarla a una tarjeta gráfica, que tiene otra memoria y otras funciones. La guía de CUDA deja sin definir lo que pasa si a una función de la GPU se le manda un objeto con funciones virtuales.{cuda §5.3.10.5.4}',
        ],
      },
      {
        titulo: 'Hay que adivinar adónde va el salto',
        parrafos: [
          'El destino no se sabe hasta haber leído el objeto y la tabla, y para no quedarse parado mientras tanto el procesador apuesta por uno y va adelantando trabajo. Si las clases vienen por turnos, acierta, y mover una partícula cuesta 15 ns. Si vienen al azar se equivoca muchas veces, tiene que tirar lo que había adelantado, y el tiempo sube a 28,4.',
        ],
      },
    ],
  },

  'objeto/id': {
    apartados: [
      {
        parrafos: [
          'El bucle que mueve las partículas no lo mira nunca. Es un número de 4 bytes que dice cuál es esta, y está aquí para poder comparar unos programas con otros.',
        ],
      },
      {
        titulo: 'Cada programa las guarda en su orden',
        parrafos: [
          'En la lista de los objetos van las tres clases mezcladas, y en los arrays, cada clase por su lado. Para que se puedan comparar, cada programa apunta el resultado de una partícula en el puesto que dice su número, y de esa lista, que ya está en el mismo orden en todos, sale la huella. Sin él, dos programas que mueven igual darían huellas distintas solo por haber guardado las cosas de otra manera.',
        ],
      },
      {
        titulo: 'Una dirección no se puede apuntar en un papel',
        parrafos: [
          'Mientras el programa está en marcha no hay dos objetos en el mismo sitio, y para distinguirlos bastaría con su dirección. Pero la próxima vez estarán en otra, así que en un archivo no serviría de nada, y este número sí.',
        ],
      },
      {
        titulo: 'En el ECS es lo que queda de la partícula',
        parrafos: [
          'Allí no hay ningún [objeto](objeto) del que ser un dato más. Los números de un humo están repartidos por la tabla, y [este](ecs/entidad) es el único que dice de quién son. Hace falta de verdad [cuando uno se apaga y otro ocupa su fila](caso:se-apaga-un-humo).',
        ],
      },
    ],
  },

  'objeto/movimiento': {
    apartados: [
      {
        parrafos: [
          'Aquí está todo lo que hace falta para mover un humo. Son siete `float` seguidos, 28 bytes: dónde está (`x`, `y`), a qué velocidad va (`vx`, `vy`), cuánto lo empujan sus vecinas (`fx`, `fy`) y cuánto brilla.',
        ],
      },
      {
        titulo: 'Las cuentas de un fotograma',
        parrafos: [
          'Un segundo tiene aquí 128 fotogramas, y en cada uno se hace la parte que le toca. A la velocidad se le suma lo que empujan las vecinas y se le quita la gravedad, las dos cosas divididas entre 128. Luego se frena, y con la velocidad que ha quedado se cambia la posición. En las cinco formas son las mismas cuentas, pero donde mejor se ven, y [con números](caso:un-fotograma-del-ecs), es en el ECS, que las hace por separado.',
        ],
      },
      {
        titulo: 'El brillo está aquí por los choques',
        parrafos: [
          'Parece cosa de quien pinta, pero quien sabe si la partícula ha dado contra una pared es quien la mueve. Al tocarla vuelve a 1, y mientras no toque ninguna se queda en cada fotograma en 127/128 de lo que era, así que se va apagando.',
        ],
      },
      {
        titulo: 'Lo que llega con ellos sin haberlo pedido',
        parrafos: [
          'La memoria viene a la caché en líneas de 64 bytes, y este objeto mide 56. Con estos 28 vienen casi siempre [el identificador](objeto/id), [el color](objeto/dibujo) y [el bulto](objeto/volumen), [que el movimiento no usa](caso:lo-que-se-lee).',
        ],
      },
      {
        titulo: 'Los mismos bits en las otras formas',
        parrafos: [
          'Estos siete números están también en [la fila](fila/datos) y en [los arrays](arrays/otros), y no cambia ni uno de sus bits. Lo que cambia es qué tienen al lado y cómo se sabe que son de un humo.',
        ],
      },
    ],
  },

  'objeto/dibujo': {
    apartados: [
      {
        parrafos: [
          'El color y la edad, dos números de 4 bytes. Los lee quien pinta la pecera, y el bucle que mueve las partículas pasa por encima de ellos sin tocarlos.',
        ],
      },
      {
        titulo: 'Bien puestos para quien lee el programa',
        parrafos: [
          'Una clase junta lo que es de la misma cosa, y el color es de esta partícula, así que cualquiera lo buscaría aquí. La caché no entiende de eso. Se trae los bytes que están juntos, sean de lo que sean, y estos 8 van pegados a [los que sí se usan](objeto/movimiento).',
        ],
      },
      {
        titulo: 'Ocho megas de paseo en cada fotograma',
        parrafos: [
          'Es lo que suman con un millón de partículas, y [nadie los aprovecha](caso:lo-que-se-lee) al mover. Si el color y la edad se llevan a un array aparte, el bucle deja de traerlos, y eso es lo que hacen [los arrays](arrays) con todo lo que no necesita.',
          'Quitarlos del todo no se puede. La partícula se movería igual, pero al llegar el momento de pintarla no se sabría de qué color es.',
        ],
      },
    ],
  },

  'objeto/volumen': {
    apartados: [
      {
        parrafos: [
          'Dos `float` que solo tiene el humo y que dicen cuánto abulta. Los usa quien pinta, y van al final del [objeto](objeto), detrás de lo que comparten todas las partículas.',
        ],
      },
      {
        titulo: 'La x está en el byte 12 en las tres clases',
        parrafos: [
          'El compilador coloca primero lo que se hereda, siempre en los mismos bytes, y después lo que añade cada clase. Así, quien tiene un puntero a una partícula cualquiera encuentra la `x` sin preguntar si es de un humo o de una chispa. Con lo propio delante, la de un trozo de metralla empezaría 8 bytes más allá que la de un humo, porque tiene dos números más.',
        ],
      },
      {
        titulo: 'Cada clase acaba donde le hace falta',
        parrafos: [
          'Una chispa tendría aquí un solo número, la estela, y 4 bytes de relleno, porque un objeto que empieza por una dirección tiene que medir un múltiplo de 8. Un trozo de metralla tiene cuatro números y llega a los 64 bytes.',
          'Como van sueltos, a ninguno le importa cuánto mide el de al lado. En la fila sí importa, y [hay que reservar para el mayor](caso:una-fila-para-las-tres).',
        ],
      },
    ],
  },

  fila: {
    apartados: [
      {
        parrafos: [
          'Un elemento del vector, de 60 bytes. El siguiente empieza 60 más allá, sea de la clase que sea.',
        ],
      },
      {
        titulo: 'Un solo trozo de memoria para 6000 partículas',
        parrafos: [
          'Para que puedan ir seguidas, todas miden lo mismo. Lo que cada clase tiene de suyo va en [un hueco donde cabe lo de cualquiera](fila/union), y [un número](fila/clase) dice de cuál es. El vector se pide entonces de una vez, mientras que con [los objetos](objeto) había que ir al montón 6001 veces.',
        ],
      },
      {
        titulo: 'Recorrerlas es sumar 60',
        parrafos: [
          'No hay que ir a buscar a ninguna, y como la memoria se lee hacia delante, el procesador la va trayendo antes de que se la pidan. Lo que no se ha ahorrado es el salto, porque hasta que no se lee el número no se sabe a qué función hay que ir.',
        ],
      },
      {
        titulo: 'Se traen 60 bytes para usar 29',
        parrafos: [
          '[Los siete números del movimiento y el byte de la clase](caso:lo-que-se-lee) son lo único que mira el bucle, y todo lo demás viene con ellos. Con un millón de partículas se recorren 60 MB para leer 29.',
        ],
      },
      {
        titulo: 'Si la clase nueva no cabe, crecen todas',
        parrafos: [
          'Añadir una es escribir su función y ponerla en la tabla, y el bucle ni se entera. Pero si lo que tiene de suyo pasa de 16 bytes hay que agrandar el hueco, y entonces crecen todas las filas, también las de las chispas, [a las que ya les sobraba sitio](caso:una-fila-para-las-tres).',
        ],
      },
    ],
  },

  'fila/datos': {
    apartados: [
      {
        parrafos: [
          'En cualquier fila, sea de la clase que sea, estos 40 bytes significan lo mismo. Son el identificador, los siete números del movimiento, el color y la edad, los mismos que lleva dentro [el objeto](objeto/movimiento).',
        ],
      },
      {
        titulo: 'Van delante para no tener que preguntar la clase',
        parrafos: [
          'La `x` empieza en el byte 4 de la [fila](fila) tanto si es de humo como si es de metralla, porque lo que cambia de una clase a otra está detrás. A quien solo quiere saber dónde está una partícula le basta con eso.',
        ],
      },
      {
        titulo: 'De los 40, el movimiento usa 28',
        parrafos: [
          'Los otros doce, que son [el identificador, el color y la edad](caso:lo-que-se-lee), llegan a la caché con ellos, porque van pegados.',
        ],
      },
      {
        titulo: 'La fila se puede guardar tal cual en un archivo',
        parrafos: [
          'En ella no hay ninguna dirección. Lo que dice qué clase es [está detrás](fila/clase), y es un número pequeño, así que se puede copiar byte a byte, guardar y leer mañana, y seguirá diciendo lo mismo. A [un objeto](objeto/tabla) no se le puede hacer eso, porque sus primeros 8 bytes solo valen mientras dura el programa.',
        ],
      },
    ],
  },

  'fila/clase': {
    apartados: [
      {
        parrafos: [
          'Un byte con un 1, que quiere decir humo. La chispa es el 0 y la metralla, el 2, en el mismo orden en que están sus funciones en la tabla.',
        ],
      },
      {
        titulo: 'Un puesto en una lista de funciones',
        parrafos: [
          'La línea `COMO[p.clase](p, lado)` va a ese puesto de la tabla, lee la dirección que hay en él y salta allí. Está escrita una sola vez para las tres clases, y lo que cambia de una a otra es [adónde va el hilo](caso:una-fila-para-las-tres).',
        ],
      },
      {
        titulo: 'Con un 3 se salta a cualquier parte',
        parrafos: [
          'La tabla tiene tres puestos, y [el 3 cae detrás del último](caso:un-tres-en-la-tabla). El programa lee lo que haya allí, lo toma por la dirección de una función y salta a ella. El compilador no avisa, porque en un byte cabe un 3 igual de bien que un 1.',
        ],
      },
      {
        titulo: 'Con un 2, el humo cae como la metralla',
        parrafos: [
          'Este fallo cuesta más de encontrar, porque el 2 sí está en la tabla y el programa sigue como si nada. Un humo que está a 2 del suelo y sube a 1 por segundo llega en un segundo a 2,81. Con [el número de la metralla](caso:un-tres-en-la-tabla), en ese mismo segundo ha bajado a 0,98 y va cayendo a 3 por segundo.',
        ],
      },
      {
        titulo: 'Tres bytes vacíos para llegar al 44',
        parrafos: [
          'Detrás va [la unión](fila/union), que está hecha de `float`, y un `float` tiene que empezar en un múltiplo de 4. El número ocupa el byte 40, así que del 41 al 43 no hay nada.',
        ],
      },
      {
        titulo: 'Las otras formas lo dicen de otra manera',
        parrafos: [
          'En un objeto son [8 bytes que escribe el constructor](objeto/tabla), y en un variant, [otro byte](variant/indice) que escribe la biblioteca. En los arrays y en el ECS no se guarda, porque [lo dice el sitio donde está cada cosa](caso:de-la-suelta-a-la-repartida).',
        ],
      },
    ],
  },

  'fila/union': {
    apartados: [
      {
        parrafos: [
          'Dieciséis bytes que valen para lo que tenga de suyo cualquiera de las tres clases. En cada [fila](fila) solo está lo de una.',
        ],
      },
      {
        titulo: 'Tres cosas que empiezan en el mismo byte',
        parrafos: [
          'En un `struct`, cada dato va detrás del anterior, y en una unión empiezan todos en el mismo sitio. En el byte 44 está la estela si la fila es de [una chispa](caso:una-fila-para-las-tres), y si es de un humo, el primer número de [su volumen](fila/union/volumen). Los bytes son los mismos, y para saber qué quieren decir hay que mirar [la clase](fila/clase).',
        ],
      },
      {
        titulo: 'Los 16 bytes los pide la metralla',
        parrafos: [
          'Su forma son cuatro números y los llena. A la chispa, que solo tiene uno, le sobran 12, y al humo, [ocho](fila/union/sobra). En una pecera de 6000 partículas, con 2000 de cada clase, hacen 40 000 bytes que no usa nadie.',
        ],
      },
      {
        titulo: 'No avisa si se lee lo que no es',
        parrafos: [
          'Una unión no sabe qué tiene dentro. Quien busque la forma de un trozo de metralla en la fila de un humo se encontrará los dos números de su volumen, los tomará por una esquina del trozo y seguirá adelante sin que nada se queje. En [un variant](variant) habría saltado una excepción.',
        ],
      },
      {
        titulo: 'Sin ella, cada fila mediría lo suyo',
        parrafos: [
          'La de una chispa serían 48 bytes, la de un humo 52 y la de un trozo de metralla 60, y ya no se sabría dónde empieza la siguiente. Habría que volver a [pedirlas sueltas](objeto).',
        ],
      },
    ],
  },

  'fila/union/volumen': {
    apartados: [
      {
        parrafos: [
          'Los dos `float` del humo, en la primera mitad de [la unión](fila/union). Son los que en [el objeto](objeto/volumen) iban al final.',
        ],
      },
      {
        titulo: 'Donde empieza este empiezan los otros dos',
        parrafos: [
          'La estela de una chispa, el volumen de un humo y la forma de un trozo de metralla salen todos del byte 44 y llegan más o menos lejos. [Pon las tres, una detrás de otra](caso:una-fila-para-las-tres), y verás crecer lo que hay sin que se mueva el principio.',
        ],
      },
      {
        titulo: 'Los bytes no dicen qué son',
        parrafos: [
          'Quien pinta tiene que ir antes al [número de la clase](fila/clase). Si es un 1, aquí está el volumen de un humo, y si es un 2, los dos primeros números de una forma.',
        ],
      },
      {
        titulo: 'Un humo con la forma de otra cosa',
        parrafos: [
          'Si alguien [cambia el 1 por un 2](caso:un-tres-en-la-tabla) y no toca nada más, los dos números del volumen siguen aquí. Un humo de volumen 3 y 4 se pintaría como un trozo cuya forma empieza por 3 y 4, y los dos que faltan saldrían de lo que hubiera en [los ocho bytes de detrás](fila/union/sobra).',
        ],
      },
    ],
  },

  'fila/union/sobra': {
    apartados: [
      {
        parrafos: [
          'En la fila de un trozo de metralla estos ocho bytes están llenos. En la de un humo no los usa nadie, y aun así hay que dejarlos.',
        ],
      },
      {
        titulo: 'Quitarlos saldría por otros ocho',
        parrafos: [
          'Si cada fila midiera lo que necesita, ya no bastaría con sumar 60 para llegar a la siguiente, y habría que apuntar en alguna parte dónde empieza cada una. Un puntero mide ocho bytes, así que se ahorrarían estos, se gastarían aquellos y encima habría que [ir a buscar cada partícula](objeto).',
        ],
      },
      {
        titulo: 'La novena parte de la pecera',
        parrafos: [
          'Con [una fila de cada clase](caso:una-fila-para-las-tres) sobran 12 bytes en la chispa, 8 en el humo y ninguno en la metralla, que son 20 de cada 180. Compensa porque las tres se parecen. Con una clase de 2000 bytes entre ellas, casi toda la memoria de las demás estaría vacía.',
        ],
      },
      {
        titulo: 'Puede haber restos de otra cosa',
        parrafos: [
          'La fila se crea con `{}`, y eso solo asegura que quede a cero el primer miembro de [la unión](fila/union), que es la estela. De estos ocho bytes no promete nada, así que quien los lea se puede encontrar con lo que hubiera antes en ese trozo de memoria.',
        ],
      },
    ],
  },

  variant: {
    apartados: [
      {
        parrafos: [
          'Un `std::variant` de 60 bytes en el que puede haber una chispa, un humo o un trozo de metralla. El compilador sabe que no hay más posibilidades, porque las tres están escritas en el tipo.',
        ],
      },
      {
        titulo: 'El número lo cuida la biblioteca',
        parrafos: [
          'Por dentro se parece mucho a [la fila](fila), con [un valor](variant/humo), [lo que falta hasta el mayor](variant/sobra) y [un número](variant/indice) que dice cuál hay. Pero aquí el número y el valor se escriben a la vez y no pueden decir cosas distintas. Y si se pide lo que no hay, se nota: `std::get<0>` busca una chispa, y en un variant con un humo lanza una excepción.{norma §22.6.5, párr. 4}',
        ],
      },
      {
        titulo: 'Las cuentas están dentro del bucle',
        parrafos: [
          'Para mover la partícula se usa `std::visit`, que mira cuál de las tres hay y llama a lo que le toca. GCC lo compila comparando el número y dejando escritas, detrás de cada comparación, las cuentas de esa clase, de manera que no hay que saltar a ninguna función. Son 44 instrucciones por partícula, y con la tabla de funciones eran 64.',
        ],
      },
      {
        titulo: 'Un jefe de 2000 bytes hincha a todas las chispas',
        parrafos: [
          'El tamaño lo pone la alternativa mayor. Son 56 bytes, uno para el número y tres de relleno, y [da igual cuál esté dentro](caso:una-fila-para-las-tres). Si se metiera en la lista a un jefe de 2000 bytes, cada chispa pasaría de 60 a 2004 aunque no hubiera ningún jefe en la pecera.',
        ],
      },
      {
        titulo: 'Otra clase obliga a compilar de nuevo',
        parrafos: [
          'La lista tiene que estar completa cuando se compila. Para añadir una clase hay que cambiar el tipo y volver a compilar todo lo que lo use, cuando a [los objetos](objeto) se les puede poner una más con el programa en marcha.',
        ],
      },
    ],
  },

  'variant/humo': {
    apartados: [
      {
        parrafos: [
          'Desde el primer byte del [variant](variant) hay un humo entero, de tipo `Una<HUMO, 2>`, con sus 40 bytes de datos y los 8 del volumen. No lleva tabla de funciones ni sabe que está metido en otra cosa.',
        ],
      },
      {
        titulo: 'Una versión de la lambda para cada clase',
        parrafos: [
          '`std::visit` mira [el número](variant/indice) y le pasa este humo a la lambda, sin copiarlo. Como en ella pone `auto&`, que vale para cualquier tipo, el compilador hace tres versiones, y en la del humo ya está decidido que hay que frenarlo.',
        ],
      },
      {
        titulo: 'Al guardar otra cosa, este deja de existir',
        parrafos: [
          'El sitio es el mismo para las tres. [Con un trozo de metralla](caso:una-fila-para-las-tres) se llena hasta el byte 56, y con una chispa se quedaría en el 44. Antes de construir lo nuevo se destruye lo que había, y por eso un variant nunca tiene dos.',
        ],
      },
      {
        titulo: 'A veces se queda sin ninguno',
        parrafos: [
          'Puede pasar que el valor viejo ya no esté y que, al construir el nuevo, salte una excepción. Entonces el número pasa a ser `variant_npos`,{norma §22.6.3.6, párr. 3} y si `std::visit` se lo encuentra, lanza otra.{norma §22.6.7, párr. 7} En esta pecera no ocurre, porque una partícula está hecha de números y copiar números no puede fallar.',
        ],
      },
    ],
  },

  'variant/sobra': {
    apartados: [
      {
        parrafos: [
          '[El humo](variant/humo) acaba en el byte 48 y un trozo de metralla llegaría hasta el 56. Estos ocho bytes son la diferencia.',
        ],
      },
      {
        titulo: 'El sitio se guarda por si llega la mayor',
        parrafos: [
          'Un variant puede cambiar de alternativa sin mudarse a otra parte, y para eso la más grande tiene que caber desde el principio, [aunque luego no llegue nunca](caso:una-fila-para-las-tres).',
        ],
      },
      {
        titulo: 'El número no puede aprovechar el hueco',
        parrafos: [
          'Con un humo cabría de sobra, pero un trozo de metralla llena los 56 bytes. Y [el número](variant/indice) tiene que estar siempre en el mismo sitio, porque hay que leerlo antes de saber qué hay, así que va detrás de la mayor.',
        ],
      },
      {
        titulo: 'Guardar al jefe aparte lo arregla',
        parrafos: [
          'Con un jefe de 2000 bytes en la lista, a una chispa de estas, que mide 44, le sobrarían 1956. Si en la lista se pone un puntero al jefe en vez del jefe, el variant se queda en 64, solo cuatro más que ahora, y esos cuatro son porque un puntero tiene que empezar en un múltiplo de 8. A cambio, para mover al jefe hay que seguirlo.',
        ],
      },
    ],
  },

  'variant/indice': {
    apartados: [
      {
        parrafos: [
          'Un byte que dice cuál de las tres hay, contando desde cero y en el orden en que están escritas en el tipo. Es un 1 porque el humo es la segunda, y sin él habría 56 bytes que nadie sabría de qué son.',
        ],
      },
      {
        titulo: 'Se puede leer, pero no escribir',
        parrafos: [
          'Lo pone la biblioteca a la vez que [el valor](variant/humo). Quien programa puede mirarlo con `index()` y no tiene ninguna manera de cambiarlo sin guardar otra cosa, así que [el 3 que en la fila hacía saltar a cualquier parte](caso:un-tres-en-la-tabla) aquí no lo puede escribir nadie.',
        ],
      },
      {
        titulo: 'Con tres alternativas bastan dos comparaciones',
        parrafos: [
          'GCC lo compara con uno y con dos, y detrás de cada comparación deja las cuentas de esa clase. La norma no dice cómo se tiene que hacer `std::visit`, así que otro compilador puede usar una tabla de funciones como la de [la fila](fila/clase).',
        ],
      },
      {
        titulo: 'El procesador se aprende la fila si es corta',
        parrafos: [
          'Una comparación también es un salto, y también hay que adivinarlo. Con 10 000 partículas de clases al azar, el procesador ha pasado tantas veces por la misma fila que ya sabe lo que viene, y tarda 8,9 ns en cada una. Con 100 000 no le da para tanto y son 18,8.',
        ],
      },
      {
        titulo: 'Al final, detrás de la mayor',
        parrafos: [
          'Es donde lo pone la biblioteca de GCC, pasada [la alternativa más larga](variant/sobra). Le siguen tres bytes vacíos para que el variant de al lado empiece en un múltiplo de 4.',
        ],
      },
    ],
  },

  arrays: {
    apartados: [
      {
        parrafos: [
          'No hay ningún sitio de la memoria que sea este humo. [Su `x`](arrays/x/este) está en el array de las `x`, su `y` en el de las `y`, y así con los once campos que tiene la partícula completa.',
        ],
      },
      {
        titulo: 'La clase se mira una vez, al crearlo',
        parrafos: [
          'Estos arrays son los del humo, y las chispas y la metralla tienen los suyos. Cuando nace una partícula se decide en cuáles va, y desde entonces [el bucle no pregunta nada](caso:de-la-suelta-a-la-repartida).',
          'Nikolov hizo lo mismo con las animaciones de una página web. Puso un vector para cada propiedad y guardó las paradas en otra lista, y así no tenía que ir preguntando una a una si estaban en marcha.{nikolov pp. 29-31}',
        ],
      },
      {
        titulo: 'No llega ni un byte de más',
        parrafos: [
          'Para mover un humo [se traen 28 bytes y se usan los 28](caso:lo-que-se-lee), porque al lado de cada número está el del humo siguiente. El programa del capítulo cuenta 0,44 líneas de caché por partícula, menos de la mitad que con cualquier otra forma.',
        ],
      },
      {
        titulo: 'Borrar uno es borrarlo de once sitios',
        parrafos: [
          'También hay que ir a los once para crearlo o para mirarlo entero. Nada obliga a acordarse de todos, y [el array que se olvida](caso:olvidar-un-array) deja de ir a la par con los demás sin que el programa se entere.',
        ],
      },
      {
        titulo: 'Cinco sitios que tocar para añadir una clase',
        parrafos: [
          'Para tener brasas hace falta que alguien declare sus arrays, los llene, los mueva, los lea y les ponga los empujones. El compilador solo protesta si falta lo primero. Con cualquiera de los otros cuatro compila, y las partículas salen mal. Si lo que falta es moverlas, se quedan flotando.',
        ],
      },
    ],
  },

  'arrays/x': {
    apartados: [
      {
        parrafos: [
          'Un trozo de 64 bytes del array de las `x`, con las de 16 humos seguidos. Es lo que mide una línea de caché.',
        ],
      },
      {
        titulo: 'La memoria no da menos de una línea',
        parrafos: [
          'Al pedir [la `x` de un humo](arrays/x/este) llegan también las de los otros quince. Como el bucle las va a leer enseguida, esta vez nada de lo que viene de más se desperdicia.',
        ],
      },
      {
        titulo: 'Siete líneas donde la fila necesita quince',
        parrafos: [
          'Mover 16 humos guardados en [filas](fila) es traer 16 × 60 = 960 bytes, que son 15 líneas. Aquí basta con siete, [una de cada array](arrays/otros), y [se usan enteras](caso:lo-que-se-lee).',
        ],
      },
      {
        titulo: 'Cuatro humos con una sola instrucción',
        parrafos: [
          'Los números están seguidos y son del mismo tipo, así que se pueden sumar cuatro de un golpe, aunque el compilador no siempre se atreve. Con el rebote escrito con `if`, Clang va de uno en uno y gasta 28,5 instrucciones por partícula. Escrito sin ellos va de cuatro en cuatro y gasta 17,5, y con 100 000 partículas el tiempo de cada una baja de 8,18 ns a 3,62.',
        ],
      },
    ],
  },

  'arrays/x/este': {
    apartados: [
      {
        parrafos: [
          'Cuatro bytes, y en ninguno pone de quién son. Es la `x` de nuestro humo porque está en el puesto 5, contando desde cero, y por eso empieza en el byte 20 de [la línea](arrays/x).',
        ],
      },
      {
        titulo: 'El mismo puesto en todos los arrays',
        parrafos: [
          'En `y[5]` está su altura, y en `vx[5]`, lo deprisa que va de lado. Con ese 5 se encuentran [los otros seis números](arrays/otros), y no hay nada más que los una.',
        ],
      },
      {
        titulo: 'Es humo por el sitio donde está',
        parrafos: [
          'No lo pone en ninguna parte. Las chispas tienen sus arrays y la metralla, los suyos, así que [con estar en este ya basta](caso:de-la-suelta-a-la-repartida).',
        ],
      },
      {
        titulo: 'Cuando se apaga, el último ocupa su puesto',
        parrafos: [
          'El bucle va del primero al último y no mira si falta alguno, de modo que no se puede dejar un hueco. El último humo se muda al puesto 5, y hay que mudarlo en todos los arrays, como se ve [en las columnas del ECS](caso:se-apaga-un-humo).',
          '[Si se olvida uno](caso:olvidar-un-array), el que llega se queda ahí con el número del que se ha ido. Ningún puesto se sale de su array, así que el programa sigue como si nada.',
        ],
      },
    ],
  },

  'arrays/otros': {
    apartados: [
      {
        parrafos: [
          'Con la `x` sola no se puede mover [un humo](arrays/x/este). Hacen falta también la `y`, las dos velocidades, los dos empujones y el brillo, y cada cosa está en su array.',
        ],
      },
      {
        titulo: 'Siete lecturas que avanzan juntas',
        parrafos: [
          'El bucle lleva un solo número de puesto y con él lee de los siete arrays a la vez. En todos va hacia delante, y [en todos usa todo lo que le llega](caso:lo-que-se-lee).',
        ],
      },
      {
        titulo: 'Lo que no se nombra se queda en la memoria',
        parrafos: [
          'El identificador, el color, la edad y el volumen tienen también su array, aunque no esté dibujado. Como el bucle no los menciona, no viene ninguno, mientras que en [el objeto](objeto/dibujo) llegaban sin que nadie los quisiera.',
        ],
      },
      {
        titulo: 'Un bucle hecho a medida de cada clase',
        parrafos: [
          'La función es una plantilla, y la regla de la clase va entre los ángulos: `mueve_todas<HUMO>`. Cuando el compilador hace la del humo ya sabe que hay que frenar, así que esa pregunta no se repite en cada vuelta.',
        ],
      },
      {
        titulo: 'Un array olvidado descoloca a los que nazcan después',
        parrafos: [
          'Hay siete humos, se apaga el 5 y alguien se olvida de mudar [la altura del último](caso:olvidar-un-array), que se queda con la del 5. El array de las alturas tiene ahora un número más que los otros, y por eso el humo siguiente se pintará a la altura del 6, y el que venga detrás, a la del 7.',
          'Al crear pasa lo mismo del revés. Si se olvida el brillo de uno, ese array mide uno menos, y el puesto de los que nazcan después ya no es el mismo en todos. En los dos casos compila sin un solo aviso.',
        ],
      },
    ],
  },

  ecs: {
    apartados: [
      {
        parrafos: [
          'Aquí un humo es una fila repartida en ocho columnas. En una está su posición, en otra su velocidad, y en las demás, el empuje, el brillo, el peso, el rebote, el freno y el número de la entidad.',
        ],
      },
      {
        titulo: 'La palabra «humo» no sale en el programa',
        parrafos: [
          'Hay una tabla cuyas filas pesan −0,5 y tienen [freno](ecs/freno). Lo que está en ella sube y se va parando, y a eso lo llamamos humo nosotros.',
        ],
      },
      {
        titulo: 'Cuatro sistemas hacen el trabajo de una función',
        parrafos: [
          'Cada uno pide unas columnas y recorre todas las tablas que las tengan, sin saber qué partículas hay en ellas. [En un fotograma pasan cuatro](caso:un-fotograma-del-ecs), caer, frenar, avanzar y rebotar, y entre todos hacen las mismas cuentas que [en las otras formas](objeto/movimiento) se hacían de una vez.',
        ],
      },
      {
        titulo: 'La misma columna se trae más de una vez',
        parrafos: [
          '[La velocidad](ecs/velocidad) la escribe un sistema y la leen los siguientes. Con 2000 partículas por tabla, cuando le toca al segundo ya no está en la caché y hay que volver a la memoria a por ella, así que salen 0,94 líneas por partícula, y con [un array por campo](arrays), 0,44.',
          'Nystrom avisa de otro precio. Crear una cosa hecha de trozos es más complicado, y que un trozo se entere de lo que hace otro, también.{gpp «Keep in Mind»}',
        ],
      },
      {
        titulo: 'Para tener brasas basta una línea',
        parrafos: [
          'Es la que crea su tabla. Las brasas del capítulo caen despacio y se frenan, y eso es otra combinación de las mismas columnas, así que los cuatro sistemas ya saben moverlas.',
        ],
      },
    ],
  },

  'ecs/posicion': {
    apartados: [
      {
        parrafos: [
          'La `x` y la `y` de cada humo van juntas y ocupan 8 bytes, así que en una línea de caché caben las de ocho humos.',
        ],
      },
      {
        titulo: 'Quien quiere una quiere la otra',
        parrafos: [
          'Las dos hacen falta tanto para mover como para pintar. Con [un array para cada una](arrays/x) se lee de dos sitios, y de esta manera, de uno solo.',
        ],
      },
      {
        titulo: 'A quien avanza no le estorba que estén mezcladas',
        parrafos: [
          'A la `x` y a la `y` se les hace lo mismo, sumarles [su velocidad](ecs/velocidad) dividida entre 128, y por eso se pueden coger cuatro números seguidos, los de dos humos, y sumarlos de un golpe. En otros sistemas sí hay que separarlas antes. Al caer, el peso solo tira de la `y`, y al rebotar hay que juntar lo que les haya pasado a las dos para saber si vuelve el brillo.',
        ],
      },
      {
        titulo: 'La pared hace de espejo',
        parrafos: [
          'Después de [avanzar](caso:un-fotograma-del-ecs), un humo se puede haber salido de la pecera. Si su `x` ha llegado a −0,3, rebotar la deja en 0,3 y le da la vuelta a la velocidad, y al humo, además, le quita la mitad.',
        ],
      },
    ],
  },

  'ecs/velocidad': {
    apartados: [
      {
        parrafos: [
          'Lo que avanza cada humo en un segundo, hacia un lado y hacia arriba. Son dos `float`, y por ellos pasan los cuatro sistemas, aunque el de rebotar solo los toca cuando hay un choque.',
        ],
      },
      {
        titulo: 'Por aquí se hablan los sistemas',
        parrafos: [
          'Ninguno llama a otro. Caer la cambia y la deja escrita, frenar la lee, la multiplica y la vuelve a escribir, y avanzar la lee otra vez para mover [la posición](ecs/posicion). [Cada uno se encuentra lo que dejó el anterior](caso:un-fotograma-del-ecs), sin necesidad de saber quién ha sido.',
        ],
      },
      {
        titulo: 'Frenar antes de caer da otra huella',
        parrafos: [
          'Un humo que sube a 1 por segundo se queda en 0,99606 si primero cae y luego se frena, y en 0,99609 si es al revés. En la pantalla no se distinguen, pero los bits ya no son los mismos. Por eso el orden de los sistemas está escrito en el programa y no se deja a quien llegue antes.',
        ],
      },
      {
        titulo: 'Se cuenta una vez y se trae varias',
        parrafos: [
          'En [un array por campo](arrays/otros), la velocidad se usa en un solo bucle y ya no vuelve a hacer falta. Aquí la recorren varios, y si la tabla es larga, cuando llega el segundo ya se ha ido de la caché. [Entre lo que hay que leer para mover un humo](caso:lo-que-se-lee) sale una vez, pero de la memoria viene más.',
        ],
      },
    ],
  },

  'ecs/freno': {
    apartados: [
      {
        parrafos: [
          'Un `float` por humo, y en todos el mismo: 127/128. El sistema de frenar multiplica por él [la velocidad](ecs/velocidad) en cada fotograma.',
        ],
      },
      {
        titulo: 'En un segundo se lleva casi dos tercios',
        parrafos: [
          'De un fotograma a otro apenas se nota, porque la velocidad [pasa de 1,0039 a 0,9961](caso:un-fotograma-del-ecs). Pero en un segundo hay 128, y 0,9921875 multiplicado 128 veces por sí mismo da 0,366. Un humo al que no le pasara nada más se quedaría con poco más de un tercio de la velocidad que llevaba.',
        ],
      },
      {
        titulo: 'Se frenan porque la columna existe',
        parrafos: [
          'En la tabla de las chispas está vacía, así que el bucle da cero vueltas y no ha tenido que preguntarle a ninguna. En las otras formas el freno era una constante del programa y no ocupaba nada. Aquí son 4 bytes por humo para repetir el mismo número, y a cambio cada uno puede tener el suyo.',
        ],
      },
      {
        titulo: 'Una chispa a la que le ponen freno',
        parrafos: [
          'Se muda a otra tabla, donde están las que pesan lo que una chispa y además tienen esta columna, y desde el fotograma siguiente se frena como un humo. Nadie ha tenido que escribir una clase para ella.',
        ],
      },
    ],
  },

  'ecs/entidad': {
    apartados: [
      {
        parrafos: [
          'El número de la partícula, de 4 bytes. En [los objetos](objeto/id) era un dato entre otros, y aquí es lo único que la nombra, porque no hay ningún objeto al que señalar.',
        ],
      },
      {
        titulo: 'La fila cambia de dueño y el número no',
        parrafos: [
          '[Cuando se apaga la 7](caso:se-apaga-un-humo), la 12 se muda a su sitio. Quien tuviera apuntado «el humo de la primera fila» se encontraría con otro, mientras que quien tuviera apuntado el 12 lo puede seguir buscando.',
        ],
      },
      {
        titulo: 'Esta columna también se muda',
        parrafos: [
          'Es fácil olvidarla, porque [ningún sistema la lee](caso:lo-que-se-lee) y las partículas se moverían igual. Pero la primera fila tendría los datos de la 12 y pondría que es la 7, que ya se ha apagado.',
        ],
      },
      {
        titulo: 'Para encontrarla hace falta otra lista',
        parrafos: [
          'El número no dice en qué fila está. Si alguien tiene que buscar a una partícula en concreto hay que llevar aparte la tabla y la fila de cada una, y corregirlo en cada mudanza. Este programa se lo ahorra, porque a sus partículas solo se las recorre.',
        ],
      },
    ],
  },
};
