/**
 * Lo que se lee de cada pieza. Todas cuentan el mismo color, con un fondo de 200, una tinta de 100 y una opacidad de 128.
 * Los tamaños y las instrucciones son los que imprime el programa del capítulo, compilado con GCC 15 en x86-64.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  gamma: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop',
  norvig: '16_pap_1996_norvig_design_patterns_in_dynamic_programming',
  abi: '06-2026-itanium-cxx-abi',
  norma: '07-spec-2023-wg21-cpp23-n4950',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  fila: {
    apartados: [
      {
        parrafos: [
          'Dieciséis colores de una fila de un dibujo, los mismos delante de cada camino. Un color es un número de 0 a 255. Encima se pinta otra fila, la tinta, y de cada dos números tiene que salir uno.',
          'Hay muchas maneras de mezclarlos, porque se puede tapar lo de abajo, oscurecerlo o aclararlo. El bucle que recorre la fila es siempre el mismo. Da una vuelta por color, y en cada una pregunta qué tiene que hacer. [A quién se lo pregunta](caso:cada-vez-mas-cerca) es en lo que se distinguen los cinco caminos.',
        ],
      },
      {
        titulo: 'Lo que cuesta preguntar',
        parrafos: [
          'Cada tabla de un camino es una instrucción de las que se ejecutan por color. [Con las mismas instrucciones](caso:la-misma-fila) no llegan todas igual de lejos. La [plantilla](plantilla) acaba los dieciséis colores con 21, y con esas 21 [la forma virtual](virtual) ha hecho uno.',
        ],
      },
      {
        titulo: 'En una foto entera',
        parrafos: [
          'Una foto de 4000 por 3000 tiene doce millones de puntos y cada uno son tres colores. Son 36 millones de vueltas. A 19 instrucciones cada una salen 684 millones, y a 1,3, 47.',
        ],
      },
      {
        titulo: 'Si solo hubiera una mezcla',
        parrafos: [
          'Sobraría todo lo demás. Se escribiría [la cuenta](codigo) dentro del bucle y no habría a quién preguntar. Muchos programas se quedan ahí y hacen bien.',
        ],
      },
    ],
  },

  virtual: {
    apartados: [
      {
        parrafos: [
          'La mezcla es un objeto, y la fila solo sabe que se le puede pedir `con(fondo, tinta)`. Cuál es no lo sabe ni le hace falta. [Si se sigue la llamada](caso:dos-lecturas), se va de una cosa a la siguiente hasta llegar a [la cuenta](codigo).',
        ],
      },
      {
        titulo: 'Qué problema resolvía',
        parrafos: [
          'En el artículo de 1993 que lo presenta, el ejemplo es un editor de textos que sabe partir las líneas de varias formas. Si se escriben todas dentro del editor hay que abrirlo con cada una nueva, y el programa se llena de preguntas sobre cuál toca. Con un objeto para cada manera se cambia el objeto.{gamma pp. 17 y 18}',
        ],
      },
      {
        titulo: 'Poner otra',
        parrafos: [
          '[Se cambia un puntero](caso:poner-otra) y ya está. La fila estaba compilada y se queda como estaba, aunque la mezcla nueva la haya escrito otra persona un año después.',
        ],
      },
      {
        titulo: 'En qué se van las 19',
        parrafos: [
          'Diez son del bucle y nueve de la función que mezcla. En las del bucle están las dos lecturas y el salto. Pero lo que más pesa es algo que no se hace. El compilador no ve la cuenta desde aquí, y mezcla los colores de uno en uno.',
          'Se arregla pidiendo más cada vez. [Con la fila entera](caso:por-filas) el bucle lo lleva la mezcla dentro, y las lecturas se hacen una vez por fila. Con filas de mil son 1,4 instrucciones por color.',
        ],
      },
    ],
  },

  'virtual/puntero': {
    apartados: [
      {
        parrafos: [
          '8 bytes con la dirección [del objeto](virtual/objeto). Es lo que guarda la capa del dibujo y lo que recibe la fila.',
        ],
      },
      {
        titulo: 'Por qué no va aquí la mezcla entera',
        parrafos: [
          'Porque no todas miden lo mismo. La opacidad son 16 bytes y la que multiplica, 8. Mañana alguien puede hacer una de 300. El hueco de la capa se decide al compilar, cuando todavía no se sabe cuál va a llevar, y una dirección mide siempre 8.',
        ],
      },
      {
        titulo: 'Cambiar de mezcla es cambiar esto',
        parrafos: [
          '[Se escribe otra dirección](caso:poner-otra), y en la vuelta siguiente la fila ya va a otro sitio. Al objeto de antes hay que destruirlo. Lo hace solo un `std::unique_ptr`, que es lo que usa el programa. Con un puntero corriente es fácil que se olvide, y sus 16 bytes se quedan pedidos sin que los use nadie.',
        ],
      },
      {
        titulo: 'Si es 0',
        parrafos: [
          '[Nadie ha puesto ninguna](caso:sin-mezcla), y el bucle no lo comprueba. Va a leer los 8 bytes de la dirección 0, donde no hay memoria de este programa. El procesador avisa al sistema, el sistema para el programa y en la pantalla sale «violación de segmento». Basta con mirarlo una vez, antes de empezar la fila.',
        ],
      },
    ],
  },

  'virtual/objeto': {
    apartados: [
      {
        parrafos: [
          'La mezcla de verdad. Son 16 bytes, la mitad para decir [de qué clase es](virtual/objeto/tabla) y la otra mitad para [su dato](virtual/objeto/dato). La fila viene aquí [dos veces por color](caso:dos-lecturas), una a preguntar la clase y otra a por el dato.',
        ],
      },
      {
        titulo: 'Por qué está aparte',
        parrafos: [
          'Lo crea una función, por ejemplo la del menú, y tiene que seguir ahí cuando esa función acabe. Por eso se le pide sitio a la memoria que dura hasta que se devuelve. En el dibujo es la plancha verde. Cuesta una petición, y es una sola aunque la fila tenga un millón de colores.',
        ],
      },
      {
        titulo: 'Uno para varias capas',
        parrafos: [
          'Mezclar no lo cambia. Se le dan dos colores, devuelve uno y se queda como estaba. Así que varias capas pueden señalar al mismo. En el artículo del 93 lo recomiendan. Que una estrategia no se acuerde de nada entre una llamada y la siguiente, y así se la puede usar muchas veces y en muchos sitios.{gamma p. 18}',
        ],
      },
      {
        titulo: 'Si se destruye antes de tiempo',
        parrafos: [
          'El puntero de la capa sigue señalando ahí. La fila lee 8 bytes que ya son de otra cosa y salta adonde digan. Unas veces el programa se para y otras hace lo que no es, y el fallo aparece lejos de donde está.',
        ],
      },
    ],
  },

  'virtual/objeto/tabla': {
    apartados: [
      {
        parrafos: [
          'Los 8 primeros bytes del objeto. Los escribe el constructor y dicen dónde está [la tabla de su clase](virtual/tabla).{abi §2.5.2}',
        ],
      },
      {
        titulo: 'Para qué hacen falta',
        parrafos: [
          'La fila tiene la dirección de una mezcla y no sabe de cuál. Leyendo esto se entera. En la memoria, es lo único que distingue a un objeto de `Opacidad` de un número suelto.',
        ],
      },
      {
        titulo: 'Una vez por color',
        parrafos: [
          'El objeto es el mismo de principio a fin de la fila, y aun así [se lee en cada vuelta](caso:dos-lecturas). El compilador no puede ahorrárselo. La función a la que se llama está en otro archivo, y desde la fila no se sabe si ha cambiado algo. Lo lee otra vez por si acaso.',
        ],
      },
      {
        titulo: 'Lo que ocupa',
        parrafos: [
          'Son 8 bytes en cada objeto, lleve los datos que lleve. En las capas de un dibujo no se notan. Si se hiciera un objeto para cada uno de los doce millones de puntos de una foto, serían 96 MB con la misma dirección repetida.',
        ],
      },
    ],
  },

  'virtual/objeto/dato': {
    apartados: [
      {
        parrafos: [
          'La opacidad, un número de 0 a 255. Con 0 la tinta no se ve y con 255 tapa del todo. Este es 128, casi la mitad justa. En la memoria son los bytes `80 00 00 00`.',
        ],
      },
      {
        titulo: 'Quién la lee',
        parrafos: [
          'La fila no, que ni siquiera sabe que existe. La lee [la función que mezcla](codigo), [cuando ya se ha llegado a ella](caso:dos-lecturas), porque lo que se le pasa es la dirección del objeto. Por eso cada clase puede llevar lo que le haga falta, un número, tres o una imagen.',
        ],
      },
      {
        titulo: 'Los cuatro de al lado',
        parrafos: [
          'No se usan. El objeto empieza por una dirección, y las direcciones se guardan en múltiplos de 8. Si se ponen varios objetos seguidos, para que todos empiecen en uno tienen que medir también un múltiplo de 8. Con 8 y 4 son 12, y se rellena hasta 16.',
        ],
      },
      {
        titulo: 'Si alguien pone 300',
        parrafos: [
          'Nada lo impide. Con un fondo negro, que es 0, y una tinta blanca, que es 255, la cuenta da 300. Al guardarlo en un byte se le quitan 256 y quedan 44. Donde tenía que salir blanco sale casi negro. El sitio para comprobarlo es el constructor, que se ejecuta una vez por capa y no una por color.',
        ],
      },
    ],
  },

  'virtual/tabla': {
    apartados: [
      {
        parrafos: [
          'Una lista con las direcciones de las funciones de `Opacidad`, una por cada cosa que se le puede pedir a una mezcla. La escribe el compilador, y hay una por clase.',
          'Aquí se ven tres casillas. Las dos primeras son del destructor, que está dos veces. Una versión solo destruye el objeto y la otra, además, devuelve su memoria.{abi §2.5.2} La tercera es [la de `con`](virtual/tabla/con).',
        ],
      },
      {
        titulo: 'Mil objetos y una tabla',
        parrafos: [
          'Todos los objetos de la clase señalan a la misma. Si cada uno llevara dentro las tres direcciones, en vez de 8 bytes gastaría 24. Con cincuenta funciones, 400.',
        ],
      },
      {
        titulo: 'Otra clase, otra tabla',
        parrafos: [
          '[La que multiplica](caso:poner-otra) tiene la suya, con las mismas casillas en el mismo orden y otras direcciones escritas. Eso es heredar de `Mezcla`, visto desde la memoria.',
        ],
      },
      {
        titulo: 'No se puede escribir en ella',
        parrafos: [
          'Está en una zona de solo lectura. Un error que escribiera donde no debe podría estropear un objeto, y entonces falla uno. Si pudiera estropear la tabla, fallarían todos los de la clase a la vez.',
        ],
      },
    ],
  },

  'virtual/tabla/con': {
    apartados: [
      {
        parrafos: [
          '8 bytes con la dirección de `Opacidad::con`. El procesador los lee y salta ahí en la misma instrucción, el `call` del bucle. [Es la última parada](caso:dos-lecturas) antes de la cuenta.',
        ],
      },
      {
        titulo: 'Cómo sabe la fila cuál es la suya',
        parrafos: [
          'Por el sitio que ocupa. Las casillas van en el orden en que las funciones están escritas en la clase.{abi §2.5.2} El destructor va delante y gasta dos, así que `con` es la tercera y empieza 16 bytes más allá del principio. En cualquier clase que herede de `Mezcla` está en el mismo sitio, y en la fila solo hay que escribir ese 16.',
        ],
      },
      {
        titulo: 'Si se cambia el orden',
        parrafos: [
          'Alguien añade a `Mezcla` otra función virtual delante de `con`. Compila otra vez sus mezclas y no se acuerda del archivo de la fila. La fila sigue yendo a los 16 bytes, y ahí ahora hay otra función. No avisa nadie. Por eso las bibliotecas que ya tiene instaladas la gente añaden las funciones virtuales al final.',
        ],
      },
      {
        titulo: 'El salto no es lo caro',
        parrafos: [
          'El procesador adivina adónde va a ir antes de haber leído la casilla, y acierta casi siempre, porque es el mismo sitio en toda la fila. Lo que se pierde es que, con un salto en medio, el compilador no puede juntar dieciséis colores en [la misma cuenta](codigo).',
        ],
      },
    ],
  },

  puntero: {
    apartados: [
      {
        parrafos: [
          '8 bytes con la dirección de una función. Es lo mismo que hay en [la casilla de la tabla](virtual/tabla/con), sin la tabla y sin el objeto.',
        ],
      },
      {
        titulo: 'Lo que se ahorra',
        parrafos: [
          'La petición de memoria y las lecturas. De 19 instrucciones por color se baja a 17, y es menos de lo que se espera. El salto sigue ahí, y desde el bucle tampoco se ve [la cuenta](codigo).',
        ],
      },
      {
        titulo: 'Lo que no puede llevar',
        parrafos: [
          'Datos. Para multiplicar no hacen falta. La opacidad sí necesita su 128, y aquí no hay dónde ponerlo. En C se resuelve con otro parámetro, un puntero a lo que sea, que la fila entrega en cada llamada sin mirar qué es. Entonces ya son dos cosas que guardar juntas, y se empieza a parecer a [un objeto](virtual/objeto).',
        ],
      },
      {
        titulo: 'Se cambia y se rompe igual de fácil',
        parrafos: [
          'Para [poner otra mezcla](caso:poner-otra) se escribe otra dirección. Vale cualquier función que reciba dos colores y devuelva uno. Con un 0 [se salta a la dirección 0](caso:sin-mezcla) y el programa se para. Si la dirección es de otra cosa, se ejecuta lo que haya.',
        ],
      },
    ],
  },

  function: {
    apartados: [
      {
        parrafos: [
          '32 bytes en los que cabe cualquier cosa a la que se le puedan dar dos colores y devuelva uno. Puede ser una función, un objeto o una lambda, que es una función sin nombre escrita en el sitio donde hace falta.',
        ],
      },
      {
        titulo: 'Lo mejor de los dos',
        parrafos: [
          'Lleva datos, como [el objeto](virtual), y se cambia sin escribir una clase ni heredar de nadie, como [el puntero](puntero). Peter Norvig enseñaba en 1996 que en los lenguajes donde una función se puede guardar en una variable este patrón no se ve. Queda en una variable que guarda una función.{norvig p. 16}',
        ],
      },
      {
        titulo: 'Cómo es por dentro',
        parrafos: [
          '[Un hueco](function/bufer) de 16 bytes para lo guardado y dos direcciones de funciones, una [para copiarlo y destruirlo](function/gestor) y otra [para llamarlo](function/invocador). [Cada llamada](caso:por-dentro-de-function) pasa por las tres.',
        ],
      },
      {
        titulo: 'Lo que cuesta',
        parrafos: [
          'Es la que más instrucciones gasta, 23 por color. Mira en cada vuelta si está vacío, y antes de saltar deja los dos colores en la memoria, porque a la otra función le llegan sus direcciones y no los números.',
        ],
      },
      {
        titulo: 'Si está vacío',
        parrafos: [
          '[Lanza una excepción](caso:sin-mezcla) que se llama `std::bad_function_call`.{norma §22.10.17.3.5, párr. 2} Para algo servía mirarlo en cada vuelta. El objeto y el puntero no miran nada, y se paran.',
        ],
      },
    ],
  },

  'function/bufer': {
    apartados: [
      {
        parrafos: [
          '16 bytes para guardar lo que sea, si cabe. La lambda de la opacidad se ha traído un número de 4 bytes y sobran 12. [Una que no se trae nada](caso:poner-otra) lo deja vacío.',
        ],
      },
      {
        titulo: 'Para qué está',
        parrafos: [
          'Para no pedir memoria. Sin el hueco, hasta la lambda más pequeña costaría una petición, y hay programas que crean miles. La norma recomienda no pedirla para las cosas pequeñas y no dice cuánto es pequeño.{norma §22.10.17.3.2, párr. 15} En la biblioteca de GCC son 16 bytes.',
        ],
      },
      {
        titulo: 'Cuándo no vale',
        parrafos: [
          'Cuando lo guardado [pasa de 16 bytes](caso:no-cabe), y también cuando no se puede copiar byte a byte. Un `std::shared_ptr` mide 16 justos y no va aquí, porque al copiarlo hay que sumar uno a su cuenta. En esos casos se queda en el hueco una dirección, y lo demás está [fuera](function/fuera).',
        ],
      },
      {
        titulo: 'No se nota desde fuera',
        parrafos: [
          'Los 32 bytes son los mismos y se llama igual. Añadir un dato más a la lambda puede pasarla de 16 a 24, y desde ese día cada una cuesta una petición de memoria sin que cambie nada más en el programa.',
        ],
      },
    ],
  },

  'function/gestor': {
    apartados: [
      {
        parrafos: [
          '8 bytes con la dirección de una función que sabe qué hay en [el hueco](function/bufer). Cuando hay que copiarlo, moverlo o destruirlo, se le pide a ella.',
        ],
      },
      {
        titulo: 'Por qué hace falta alguien que lo sepa',
        parrafos: [
          'El `std::function` mide lo mismo lleve lo que lleve, y mirándolo no se puede saber qué es. El compilador sí lo sabe en el momento de guardarlo. Escribe entonces una función a medida, apunta aquí su dirección y se olvida.',
        ],
      },
      {
        titulo: 'Qué hace con cada cosa',
        parrafos: [
          'Copiar la opacidad son 4 bytes. [Copiar la curva](caso:no-cabe) es pedir otros 256 y llenarlos. Si en vez de copiar se mueve, la curva se queda donde está y solo cambia de dueño.',
          'Hay una manera muy corriente de copiar sin querer. Una función que recibe el `std::function` tal cual, sin `&`, se queda con una copia en cada llamada. La fila lo recibe con `const` y `&`, y no copia nada.',
        ],
      },
      {
        titulo: 'El 0',
        parrafos: [
          'Quiere decir que no hay nada guardado. [Se mira antes de cada llamada](caso:por-dentro-de-function), así que en una fila de un millón se mira un millón de veces, y siempre sale lo mismo.',
        ],
      },
    ],
  },

  'function/invocador': {
    apartados: [
      {
        parrafos: [
          '8 bytes con la dirección de la función que hace la llamada. Se parece a [la casilla de `con`](virtual/tabla/con), en una tabla que solo tuviera una casilla y fuera dentro del propio objeto.',
        ],
      },
      {
        titulo: 'Por qué no señala a la mezcla directamente',
        parrafos: [
          'Porque cada cosa se llama a su manera. A una función se le dan los dos colores. A una lambda hay que decirle también dónde están sus datos. Quien lo sabe es esta función pequeña, que se escribió para lo que hay guardado. [Va al hueco](caso:por-dentro-de-function), coge lo que haga falta y hace [la cuenta](codigo).',
        ],
      },
      {
        titulo: 'Un viaje menos que el objeto',
        parrafos: [
          'En [la forma virtual](virtual) hay que ir al objeto para saber dónde está la tabla, y a la tabla para saber adónde saltar. Aquí la dirección está a mano. Aun así se tarda más, por lo que se hace antes de saltar.',
        ],
      },
      {
        titulo: 'Si dentro hay un puntero a función',
        parrafos: [
          'Se salta dos veces. Una a esta función pequeña y otra, desde ella, a la dirección que hay en [el hueco](function/bufer). Envolver algo en un `std::function` no lo hace más rápido nunca.',
        ],
      },
    ],
  },

  'function/fuera': {
    apartados: [
      {
        parrafos: [
          'Una curva de tonos. Es una tabla de 256 bytes, con una casilla para cada tinta posible, y en cada casilla pone qué color sale. [Con una tinta de 100](caso:no-cabe) se mira la casilla 100, donde pone 39. Cada piso del bloque son 32 bytes, lo que mide el `std::function` entero.',
        ],
      },
      {
        titulo: 'Por qué no hacer el hueco mayor',
        parrafos: [
          'Porque lo pagarían todos. El `std::function` pasaría de 32 bytes a 272, también cuando dentro solo hay un número de 4.',
        ],
      },
      {
        titulo: 'Cuánto se nota',
        parrafos: [
          'Es una petición al crearlo, otra cada vez que se copia y una lectura más en cada llamada. Con uno por dibujo da igual. Si se crea uno por fila, en la foto de 3000 filas son 3000 peticiones para guardar siempre lo mismo.',
        ],
      },
      {
        titulo: 'Quién la devuelve',
        parrafos: [
          '[El gestor](function/gestor), cuando el `std::function` se destruye o se le guarda otra cosa.',
        ],
      },
      {
        titulo: 'Cómo no pedirla',
        parrafos: [
          'La curva se guarda en otro sitio y la lambda se lleva su dirección, que son 8 bytes y [caben](function/bufer). A cambio hay que cuidar de que la curva dure más que la lambda.',
        ],
      },
    ],
  },

  plantilla: {
    apartados: [
      {
        parrafos: [
          'La fila se escribe con un sitio en blanco para la mezcla, `template <class F>`, y el compilador hace una copia de la fila por cada mezcla con la que se use. En esa copia [la cuenta](codigo) está escrita dentro del bucle. Por eso apenas hay camino.',
        ],
      },
      {
        titulo: 'De 17 a 1,3',
        parrafos: [
          'Al no llamar a nadie, las 17 instrucciones [del puntero](puntero) se quedan en 9. Y como el compilador ve la cuenta, usa instrucciones que trabajan con dieciséis colores a la vez, y las 9 se quedan en 1,3. [Las cinco a la vez](caso:la-misma-fila), esta acaba antes de que la virtual empiece el segundo color.',
        ],
      },
      {
        titulo: 'Lo que no se puede',
        parrafos: [
          '[Cambiarla con el programa en marcha](caso:poner-otra). Cuál es se decidió al compilar. Un editor con doce mezclas necesita doce copias del bucle y algo que escoja entre ellas, que suele ser [un `switch`](enum).',
        ],
      },
      {
        titulo: 'Sin mezcla',
        parrafos: [
          '[No compila](caso:sin-mezcla). Las otras cuatro se dan cuenta con el programa funcionando, si se la dan. Esta lo dice cuando todavía lo está leyendo quien lo escribe.',
        ],
      },
    ],
  },

  'plantilla/dato': {
    apartados: [
      {
        parrafos: [
          'Los 4 bytes que se ha traído la lambda, la opacidad. Qué función hay que ejecutar no se guarda en ninguna parte. Cada lambda es de un tipo distinto, y al compilador le basta con el tipo. Multiplicar no necesita ningún número, y [al ponerla](caso:poner-otra) estos 4 bytes desaparecen.',
        ],
      },
      {
        titulo: 'Se lee una vez',
        parrafos: [
          'Antes de empezar la fila se pone en un registro, que es memoria del propio procesador, y ya no se vuelve a buscar. En [la forma virtual](virtual/objeto/dato) se lee en cada color, porque desde allí nadie puede asegurar que siga siendo 128.',
        ],
      },
      {
        titulo: 'Un objeto visto del revés',
        parrafos: [
          'Norvig lo explica así. Un objeto son unos datos con lo que se puede hacer con ellos. Una lambda es algo que se puede hacer, con sus datos, y sin el gasto de escribir una clase.{norvig p. 14}',
        ],
      },
      {
        titulo: 'Copiar o señalar',
        parrafos: [
          'La lambda puede traerse una copia del número, `[c = 128]`, o señalar a la variable donde está, `[&c]`. En el segundo caso, si la variable desaparece antes que la lambda, se lee lo que haya quedado en su sitio. Con la copia no puede pasar.',
        ],
      },
    ],
  },

  enum: {
    apartados: [
      {
        parrafos: [
          'Un byte que dice cuál de las mezclas conocidas es. Aquí 0 multiplica, 1 suma y 2 resta. Dentro de la fila hay un `switch` que lo mira y hace la cuenta que toca.',
        ],
      },
      {
        titulo: 'Tres bucles en lugar de uno',
        parrafos: [
          'Tal como está escrito, se pregunta en cada color. Con `-O3`, GCC ve que el byte no cambia mientras dura la fila y le da la vuelta. Escribe un bucle para cada mezcla, pregunta una vez y entra en el suyo. En cada bucle la cuenta está a la vista, y va tan deprisa como [la plantilla](plantilla).',
        ],
      },
      {
        titulo: 'Cambiar es fácil, y añadir, según qué',
        parrafos: [
          '[Para cambiar](caso:poner-otra) se escribe otro número. Para añadir una mezcla hay que abrir este `switch` y todos los que haya por el programa con la misma lista. Con [los objetos](virtual) es al revés. Una mezcla nueva no obliga a tocar nada, y pedirles a todas algo nuevo, como un nombre para el menú, obliga a tocarlas todas.',
        ],
      },
      {
        titulo: 'Se puede guardar en un archivo',
        parrafos: [
          'Un 1 significa lo mismo mañana y en otro ordenador. Una dirección no, porque cada vez que arranca el programa las cosas pueden estar en otro sitio.',
        ],
      },
      {
        titulo: 'Un número que no es de nadie',
        parrafos: [
          '[El archivo trae un 7](caso:sin-mezcla). En este `enum` caben los 256 valores del byte, tengan nombre o no.{norma §9.7.1, párr. 8} El `switch` no tiene nada para el 7, y la fila acaba sin haber cambiado ningún color. El programa no se para ni dice nada, y es la peor de las cinco para darse cuenta. Se arregla con un `default` que proteste.',
        ],
      },
    ],
  },

  codigo: {
    apartados: [
      {
        parrafos: [
          'Lo que había que hacer desde el principio. Con un fondo de 200 y una tinta de 100, multiplicar da 78. Son 20 000 entre 255, y se tiran los decimales. Sumar da 255, que es el tope.',
          'Con una opacidad de 128 son 200 × 127 más 100 × 128, que juntos hacen 38 200. Entre 255 salen 149. Si la opacidad fuera 0 quedaría el fondo, y con 255, la tinta.',
        ],
      },
      {
        titulo: 'Es la misma en los cinco sitios',
        parrafos: [
          'Lo que cambia es cuánto hay que andar para llegar. En [la forma virtual](virtual) hay diez instrucciones de camino para una cuenta de nueve.',
        ],
      },
      {
        titulo: 'De una en una o de dieciséis en dieciséis',
        parrafos: [
          'Un color es un byte, y hay registros de 16 bytes. En los dos caminos de la derecha el compilador tiene la cuenta dentro del bucle y [la hace con dieciséis colores a la vez](caso:la-misma-fila), que son los dientes del peine. En los otros tres la cuenta es una función que recibe un color y devuelve otro, y no se le pueden dar dieciséis.',
        ],
      },
      {
        titulo: 'Cuándo da igual el camino',
        parrafos: [
          'Cuando la cuenta es larga. Un desenfoque que lee 25 colores para sacar uno gasta cien instrucciones o más en cada vuelta, y diez de camino apenas se notan. Aquí se notan porque mezclar cuesta muy poco.',
        ],
      },
    ],
  },
};
