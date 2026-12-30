/**
 * Lo que se lee de cada camino. Lo que da el programa en cada uno, y lo que pasa cuando algo no sale como se esperaba, se
 * ha hecho de verdad en `ejemplos/lenguaje-e-implementacion`, sobre todo en `cinco-caminos`, y una prueba lo compara.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  nystrom: '06-2021-nystrom-crafting-interpreters-02-map-of-the-territory',
  deutsch: '05-1984-deutsch-schiffman-efficient-smalltalk80',
  paleczny: '05-2001-paleczny-vick-click-hotspot-server-compiler',
  bolz: '05-2012-bolz-meta-tracing-jit-rpython-thesis',
  holzle: '05-1992-holzle-chambers-ungar-dynamic-deoptimization',
  aycock: '05-2003-aycock-brief-history-of-jit',
  python: '08-guide-2026-python-datamodel',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  programa: {
    apartados: [
      {
        parrafos: [
          'Va del 0 al 11, se salta los números que acaban en cero y suma los demás. Con lápiz son 1, 2, 3 y así hasta el 9, que hacen 45, y luego el 11. Salen 56.',
          'El procesador no sabe leer nada de eso. Para él es una fila de letras guardadas en un archivo, y entre el archivo y el 56 tiene que haber algo que sí sepa leerlo. En la lámina hay cinco maneras de ponerlo, y [las cinco dan lo mismo](caso:los-cinco-dan-lo-mismo).',
        ],
      },
      {
        titulo: 'El texto dice qué, pero no dice cómo',
        parrafos: [
          'Que `suma` devuelva la suma de sus dos números lo manda el lenguaje. Si para eso hay que traducir antes el programa entero, o una parte, o nada, el lenguaje no lo dice, y cada uno de los programas que lo ejecutan lo resuelve a su manera. Por eso, cuando alguien cuenta que C es compilado y Python interpretado, está hablando de los programas que suele usar. De C también hay intérpretes, y de Python, compiladores.',
        ],
      },
      {
        titulo: 'Quién se entera si cambia una letra',
        parrafos: [
          'El que [recorre el árbol](arbol) la verá la próxima vez que arranque, porque lee el texto cada vez. La [máquina virtual](maquina) mira si lo que tenía guardado [sigue valiendo](caso:arrancarlo-otra-vez). El [ejecutable](antes/ejecutable) seguirá haciendo lo de antes hasta que alguien vuelva a compilar, y es un despiste que le pasa a todo el que empieza con C.',
        ],
      },
    ],
  },

  arbol: {
    apartados: [
      {
        parrafos: [
          'De los cinco es el que tiene menos piezas. Se lee el texto, se hace con él [un árbol](arbol/nodos) en la memoria y [un programa](arbol/interprete) lo va recorriendo y haciendo lo que dice cada trozo. No se traduce nada.',
        ],
      },
      {
        titulo: 'Lo primero que se escribe',
        parrafos: [
          'Casi todo el que inventa un lenguaje pequeño, o lo hace para una clase, empieza así. En los grandes se ve poco, porque es lento, aunque Ruby trabajó de esta manera hasta la versión 1.9.{nystrom §2.2.2}',
        ],
      },
      {
        titulo: 'En qué se va el tiempo',
        parrafos: [
          'Para [sumar 3 y 4](caso:tres-mas-cuatro-en-el-arbol) hay que hacer tres visitas, una a la suma y una a cada número, y en todas hay que averiguar qué clase de nodo es, ir a buscarlo a la memoria y volver. El procesador habría hecho esa suma con una instrucción.',
          'Además, lo que se averigua en una vuelta del bucle no se apunta en ningún sitio. [Las diez llamadas](caso:diez-llamadas-y-un-arbol) son treinta visitas a los mismos tres nodos, y en la última se vuelve a preguntar si el de arriba es una suma.',
        ],
      },
      {
        titulo: 'Con un programa corto sale ganando',
        parrafos: [
          'Los otros caminos gastan un rato en traducir antes de hacer nada, y si el programa acaba en un momento ese rato no se recupera. Aquí se empieza a trabajar nada más leer.',
        ],
      },
    ],
  },

  'arbol/nodos': {
    apartados: [
      {
        parrafos: [
          'En `a + b` hay cinco letras, contando los espacios, y ninguna dice qué va con qué. En el árbol ya está decidido. Arriba va la suma, y de ella cuelgan las dos cosas que hay que sumar.',
          'Con `a + b * c` colgarían de la suma la `a` y, por el otro lado, la multiplicación entera con sus dos números. Tampoco harían falta paréntesis, porque en un árbol se ve quién va dentro de quién.',
        ],
      },
      {
        titulo: 'Se lee una vez y se recorre muchas',
        parrafos: [
          'Sacar el árbol del texto cuesta trabajo, y se hace solo al arrancar. Después el bucle [llama diez veces a `suma`](caso:diez-llamadas-y-un-arbol) y pasa siempre por estos tres nodos, sin volver a mirar las letras. Sin él habría que leer `a + b` en cada llamada, y en un bucle de un millón de vueltas sería leerlo un millón de veces.',
        ],
      },
      {
        titulo: 'Desaparece al cerrar',
        parrafos: [
          'El árbol está en la memoria y en el disco no queda nada de él, así que [al volver a abrir el programa](caso:cerrar-y-volver-a-abrir) hay que leer el texto entero otra vez. Con cien líneas no se nota. Con las bibliotecas de un programa grande hay que esperar antes de empezar, y la [máquina virtual](maquina) se ahorra esa espera [guardando lo que traduce](caso:arrancarlo-otra-vez).',
        ],
      },
      {
        titulo: 'Los demás también hacen uno',
        parrafos: [
          'Un compilador empieza igual, leyendo el texto y poniéndolo en forma de árbol. Lo que tiene de particular este camino es que se queda ahí, mientras que en las otras mesas el árbol es una parada, y en cuanto se ha traducido se tira. Por eso allí no está dibujado.',
        ],
      },
    ],
  },

  'arbol/interprete': {
    apartados: [
      {
        parrafos: [
          'Es una función que recibe un nodo y da un número. Si el nodo es una letra, mira cuánto vale, y si es una suma, se llama a sí misma dos veces, una para cada lado, y suma lo que le devuelven. En Python son cinco líneas.',
        ],
      },
      {
        titulo: 'Tres visitas para dar un 7',
        parrafos: [
          '[Empieza por arriba](caso:tres-mas-cuatro-en-el-arbol), y con la suma no puede hacer nada todavía porque le faltan los dos números. Baja a la `a` y vuelve con un 3, baja a la `b` y vuelve con un 4. Entonces suma.',
        ],
      },
      {
        titulo: 'A quién ejecuta el procesador',
        parrafos: [
          'A `suma`, no. Ejecuta las instrucciones del intérprete, que alguien compiló hace tiempo, y para ellas [el árbol](arbol/nodos) es un dato más, como lo es una foto para el programa que la enseña. El mismo intérprete vale para todos los programas que se escriban en ese lenguaje.',
        ],
      },
      {
        titulo: 'Si el árbol es muy hondo',
        parrafos: [
          'Cada vez que baja un nivel deja una llamada a medias, y todas las que están a medias ocupan sitio en la pila. Con cien sumas, una dentro de otra, el de Python da su resultado. Con diez mil se le acaba la pila y se para, aunque el programa que le han dado esté bien.',
        ],
      },
    ],
  },

  maquina: {
    apartados: [
      {
        parrafos: [
          'Con [el árbol](arbol) se pierde mucho tiempo yendo de nodo en nodo. Traducir a código máquina lo arregla, pero obliga a escribir un traductor para cada procesador que haya. La tercera salida es inventarse un procesador, [traducir para ese](maquina/compilador) y escribir [un programa que haga de él](maquina/bucle).',
          'Así funcionan casi todas las implementaciones de Java, de Python y de JavaScript.{nystrom §2.1.8}',
        ],
      },
      {
        titulo: 'También son tres pasos, y más cortos',
        parrafos: [
          'Para [sumar 3 y 4](caso:tres-mas-cuatro-en-la-maquina) hacen falta tres instrucciones, tantas como visitas en el árbol. Cada una cuesta menos, porque la siguiente está justo detrás y no hay que bajar a ningún sitio ni volver, y porque todo lo que se podía averiguar leyendo el texto se averiguó antes de empezar.',
        ],
      },
      {
        titulo: 'No es la de los servidores',
        parrafos: [
          'Con el mismo nombre se llama al programa que imita un ordenador entero, con su disco y su sistema, y que sirve para abrir Windows dentro de Linux.{nystrom §2.1.7} Esta imita un procesador nada más, y uno que no existe.',
        ],
      },
      {
        titulo: 'Lo que sigue costando',
        parrafos: [
          'Cada instrucción inventada son varias de verdad, y se pagan cada vez que se ejecuta.{nystrom §2.1.7} Las mesas que hay a los dos lados quieren ahorrarse eso. [Una](funciones) traduce las funciones que más se usan y [la otra](trazas), las vueltas de los bucles, y las dos parten de este mismo bytecode.',
        ],
      },
    ],
  },

  'maquina/compilador': {
    apartados: [
      {
        parrafos: [
          '[La máquina](maquina/bucle) solo entiende [bytecode](maquina/bytecode), y este se lo escribe a partir del texto justo antes de empezar. Como hay alguien esperando, va deprisa y no busca las mejores instrucciones, que es algo que [el de C](antes/compilador) sí se puede permitir.',
        ],
      },
      {
        titulo: 'La carpeta que aparece sola',
        parrafos: [
          'Quien usa Python se la encuentra sin haberla pedido. Al hacer `import` de un archivo sale al lado una que se llama `__pycache__`, y dentro está lo que ha escrito él, guardado para [no repetirlo la próxima vez](caso:arrancarlo-otra-vez).',
        ],
      },
      {
        titulo: 'Cuándo lo vuelve a hacer',
        parrafos: [
          'Si el texto cambia, lo guardado ya no vale y hay que traducir otra vez. Se ha probado pidiendo cuatro veces el mismo módulo y tocándolo entre la segunda y la tercera. Lo tradujo en la primera y en la tercera, y en las otras dos usó lo que tenía.',
        ],
      },
      {
        titulo: 'Hasta dónde llega leyendo',
        parrafos: [
          'En JavaScript no pone si `a` y `b` son números, así que no lo sabe, y escribe una suma que valga para lo que llegue. En Java los tipos están en el texto, y su traductor elige entre una instrucción que suma enteros y otra que suma decimales.',
        ],
      },
    ],
  },

  'maquina/bytecode': {
    apartados: [
      {
        parrafos: [
          'Son las instrucciones del procesador inventado, y el nombre viene de que para decir cuál es cada una suele bastar un byte.{nystrom §2.1.6}',
          'Estas tres las ha escrito V8, la máquina que llevan Node y Chrome, al leer `suma`. `Ldar a1` toma el segundo número, `Add a0` le suma el primero y `Return` entrega lo que lleva.',
        ],
      },
      {
        titulo: 'El 0, el 2 y el 5',
        parrafos: [
          'El número de delante dice en qué byte empieza cada instrucción. La primera ocupa dos, uno para la instrucción y otro para decir con qué número, así que la segunda empieza en el 2. Esa ocupa tres, porque detrás lleva también en qué hueco hay que apuntar [lo que llegue](funciones/visto), y la última está en el 5 y ocupa uno. En total son seis.',
        ],
      },
      {
        titulo: 'Se prepara una vez para todos',
        parrafos: [
          '[En un ARM sirve el mismo que en un x86](caso:llevarlo-a-un-arm), siempre que allí haya una máquina que lo entienda. Quien reparte un ejecutable tiene que hacer uno para cada procesador.',
        ],
      },
      {
        titulo: 'Suele ocupar menos',
        parrafos: [
          'En el Smalltalk que hicieron Deutsch y Schiffman en 1984, el código máquina ocupaba unas cinco veces lo que el bytecode del que salía.{deutsch p. 298} Con `suma` ocurre lo contrario si se compara con el C, que son [cuatro bytes](antes/ejecutable), porque allí se sabe que llegan dos enteros y con una instrucción ya están sumados.',
        ],
      },
      {
        titulo: '`a + b` y `b + a`',
        parrafos: [
          'Si alguien cambia el orden en el texto [salen otras instrucciones](caso:arrancarlo-otra-vez), y no se puede dejar como estaba. Con 3 y 4 daría igual, pero `+` también junta textos, y «sol» + «dado» no es lo mismo que «dado» + «sol».',
        ],
      },
    ],
  },

  'maquina/bucle': {
    apartados: [
      {
        parrafos: [
          'Por dentro es un programa corriente que da vueltas. En cada una [toma una instrucción, la hace y pasa a la siguiente](caso:tres-mas-cuatro-en-la-maquina), hasta que una le dice que ha terminado.',
        ],
      },
      {
        titulo: 'Dónde va guardando la cuenta',
        parrafos: [
          'La de V8 lleva en un solo sitio lo que tiene a medias. Después de `Ldar a1` hay un 4, después de `Add a0` hay un 7, y eso es lo que entrega `Return`.',
        ],
      },
      {
        titulo: 'Sin circuitos que ayuden',
        parrafos: [
          'Un procesador tiene circuitos que traen la instrucción siguiente, ven cuál es y saltan a lo que toque. Solo sirven para sus propias instrucciones, así que con las inventadas hay que hacerlo todo por programa, y repetirlo con cada una.{deutsch p. 298} Cuando lo que toca es una suma, casi todo el tiempo se va en averiguar que es una suma.',
        ],
      },
      {
        titulo: 'Una suma que vale para todo',
        parrafos: [
          '`Add` mira qué le ha llegado. Si son enteros los suma, si son textos los junta, y si [el resultado no cabe en un entero](caso:una-suma-que-no-cabe) lo hace con decimales. Va despacio, pero no hay nada con lo que no pueda, y por eso [las funciones compiladas](funciones/vuelta) y [las vueltas grabadas](trazas/guarda) vuelven aquí cuando llega algo que no esperaban.',
        ],
      },
      {
        titulo: 'Una para cada ordenador',
        parrafos: [
          'Llevar el lenguaje a otro procesador es volver a compilar este programa y nada más. Si está escrito en C, basta con que allí haya un compilador de C.{nystrom §2.1.7}',
        ],
      },
    ],
  },

  antes: {
    apartados: [
      {
        parrafos: [
          'Quien hace el programa lo traduce entero en su ordenador, con todo el tiempo que quiera, y reparte [lo que ha salido](antes/ejecutable). Es lo normal en C, en Rust y en Go. Al que lo recibe no le queda nada por traducir, y al abrirlo ya está funcionando.',
        ],
      },
      {
        titulo: 'Un bucle que ya no está',
        parrafos: [
          'En el ejecutable de este programa no hay ningún bucle ni se llama a `suma`. Lo que hay es una instrucción que pone un 56 y una llamada que lo escribe. [La cuenta la hizo el compilador](caso:los-cinco-dan-lo-mismo), porque vio que el resultado iba a ser siempre el mismo.',
        ],
      },
      {
        titulo: 'Compilar sin haber visto nada',
        parrafos: [
          'No se sabe con qué datos se va a usar el programa ni en qué procesador exacto, y si se elige una instrucción que solo tienen los modelos nuevos, en los viejos no funcionará. Lo de los datos importa poco en C, porque los tipos están en el texto. En JavaScript importa mucho, y es la razón de que se compile [con el programa en marcha](funciones).',
        ],
      },
      {
        titulo: 'Uno para cada clase de ordenador',
        parrafos: [
          'Si el programa tiene que ir [a otro procesador](caso:llevarlo-a-un-arm) hay que volver al texto y compilar otra vez. Quien lo vende prepara varios, y quien lo compra tiene que acertar con el suyo.',
        ],
      },
    ],
  },

  'antes/compilador': {
    apartados: [
      {
        parrafos: [
          'Lee el texto, busca buenas instrucciones y escribe [el ejecutable](antes/ejecutable). Lo hace [una vez](caso:un-programa-en-c) y el programa se usará muchas, así que nadie le mete prisa, y con un proyecto grande puede tardar minutos.',
        ],
      },
      {
        titulo: 'Los tipos le dan medio trabajo hecho',
        parrafos: [
          'En C hay que escribir que `a` y `b` son enteros, y con eso sumarlos es una instrucción. Si no lo pusiera tendría que prever enteros, decimales y textos, y casi todo lo que escribiera serían preguntas. Es lo que le ocurre a quien quiere compilar JavaScript sin haberlo visto correr.',
        ],
      },
      {
        titulo: 'Cuando acaba se puede borrar',
        parrafos: [
          'El ejecutable funciona sin él. Vuelve a hacer falta el día que alguien corrige una línea, o cuando hay que [llevar el programa a otro procesador](caso:llevarlo-a-un-arm).',
        ],
      },
    ],
  },

  'antes/ejecutable': {
    apartados: [
      {
        parrafos: [
          'En estos cuatro bytes está `suma` entera. Los tres primeros, `8d 04 37`, suman los dos números, y el último, `c3`, vuelve a quien la llamó. Los lee el procesador, sin ningún programa en medio.',
        ],
      },
      {
        titulo: 'Para un procesador y para un sistema',
        parrafos: [
          'En otro procesador esos números no quieren decir lo mismo. [Para un ARM](caso:llevarlo-a-un-arm) la misma función son ocho bytes, `20 00 00 0b` para sumar y `c0 03 5f d6` para volver, porque allí todas las instrucciones miden cuatro. Se ha probado a abrir un ejecutable de ARM en un x86, y el sistema se niega a arrancarlo. Tampoco basta con que el procesador sea el mismo, porque uno hecho para Linux no se abre en Windows.',
        ],
      },
      {
        titulo: 'Lo que va dentro sin haberlo escrito',
        parrafos: [
          'Un ejecutable de C [lleva muy poco de más](caso:un-programa-en-c), unas rutinas que preparan los argumentos antes de `main` y que al final terminan de escribir lo que se haya quedado a medias. En Go va dentro [todo lo que acompaña al programa](runtime), con su recolector.{nystrom §2.1.8}',
        ],
      },
      {
        titulo: 'El texto no viaja con él',
        parrafos: [
          'Quien lo recibe tiene las instrucciones y no tiene el programa. Los comentarios y los nombres de las variables no le hacen falta al procesador, así que no están, y a partir de los bytes no se pueden recuperar.',
        ],
      },
    ],
  },

  funciones: {
    apartados: [
      {
        parrafos: [
          'Se empieza como en [la máquina virtual](maquina), interpretando, y mientras tanto se lleva [la cuenta](funciones/contador) de qué funciones se usan más. A [la quinta llamada](caso:una-funcion-que-se-usa-mucho), que es la marca que hemos puesto aquí, `suma` se traduce a código máquina sin parar el programa, y desde entonces quien la llame va [al código nuevo](funciones/codigo). Así trabajan las máquinas de Java y de JavaScript.',
        ],
      },
      {
        titulo: 'Compilar después de haber mirado',
        parrafos: [
          'Quien [compila antes](antes) no sabe qué va a llegar. Aquí se sabe que a esta suma [solo le han llegado enteros](funciones/visto), y se escribe código para enteros y para nada más. Si un día [llega otra cosa](caso:llega-un-texto), el trabajo [se devuelve](funciones/vuelta) a la máquina, que sabe hacerlo todo.',
        ],
      },
      {
        titulo: 'Cuándo sale a cuenta',
        parrafos: [
          'Node deja apagar el compilador, así que se puede comparar. Sin él, un bucle de cincuenta millones de vueltas gasta nueve veces lo que gasta compilando. Con uno de mil gasta más el que compila, porque el programa acaba antes de que dé tiempo a recuperar lo que ha costado.',
        ],
      },
      {
        titulo: 'Cinco llamadas son muy pocas',
        parrafos: [
          'En la lámina bastan para que la historia quepa en el dibujo. En V8 y en la máquina de Java la marca está mucho más arriba, y hay más de un compilador, uno que acaba enseguida y otro que se toma más tiempo con lo que más se usa.',
        ],
      },
    ],
  },

  'funciones/contador': {
    apartados: [
      {
        parrafos: [
          'Cada función tiene el suyo, y [sube uno cada vez que alguien la llama](caso:una-funcion-que-se-usa-mucho). Al llegar a la marca, la función se compila.',
        ],
      },
      {
        titulo: 'Por qué no compilarlas todas',
        parrafos: [
          'Compilar una función cuesta tanto como ejecutarla muchas veces, y [hay muchas que se usan una sola vez](caso:se-usa-una-vez). Un programa pasa casi todo el tiempo en una parte pequeña de su código, y eso ya se había medido en 1971.{aycock p. 99} Con unos contadores se encuentra esa parte, y lo demás se deja como está.',
        ],
      },
      {
        titulo: 'Una llamada y un millón de vueltas',
        parrafos: [
          'Hay funciones a las que se llama una vez y se quedan horas dando vueltas a un bucle. Su contador se quedaría en 1, y no se compilarían nunca. HotSpot, la máquina de Java, cuenta también las vueltas de los bucles, y cuando entre llamadas y vueltas se pasa del límite compila la función. El cambio se hace con el bucle en marcha, entrando en el código nuevo por el principio de una vuelta y con las variables como estaban.{paleczny §2}',
        ],
      },
      {
        titulo: 'Dónde poner la marca',
        parrafos: [
          'Con la marca muy abajo se compilan funciones que no se van a volver a usar, y encima se hace con pocas pistas de [qué datos llegan](funciones/visto). Con la marca muy arriba, lo que se usa mucho pasa demasiado tiempo en el intérprete.',
        ],
      },
    ],
  },

  'funciones/visto': {
    apartados: [
      {
        parrafos: [
          'Cada suma del programa tiene un hueco al lado, y [cuando la máquina la hace](caso:una-funcion-que-se-usa-mucho) apunta en él de qué clase eran los datos. Los números no los guarda, porque al que va a compilar no le sirven de nada. Lo que le sirve es saber que han sido enteros, y con eso escribe [un código](funciones/codigo) que solo vale para ellos.',
        ],
      },
      {
        titulo: 'Se ensancha y no vuelve atrás',
        parrafos: [
          'Después de 1 + 2 pone «enteros». Con [una suma que no cabe](caso:una-suma-que-no-cabe) pasa a «números», y con [un texto](caso:llega-un-texto), a «de todo», y ahí se queda aunque después vengan un millón de enteros. V8 llama a esos tres escalones `SignedSmall`, `Number` y `Any`.',
        ],
      },
      {
        titulo: 'Casi siempre llega lo mismo que la última vez',
        parrafos: [
          'Lo midieron Deutsch y Schiffman en su Smalltalk. En un mismo punto del programa, 95 de cada cien veces llegaba un objeto de la misma clase que el anterior.{deutsch p. 300} Ellos lo aprovechaban para no buscar dos veces el mismo método, y los que vinieron después se dieron cuenta de que ese apunte le decía al compilador justo lo que no podía saber.',
        ],
      },
      {
        titulo: 'Un consejo para quien escribe',
        parrafos: [
          'Conviene que a una misma función le lleguen siempre datos de la misma clase. Basta una llamada con un texto para que las demás, aunque todas sean de enteros, [dejen de sumarse con una instrucción](caso:llega-un-texto).',
        ],
      },
    ],
  },

  'funciones/codigo': {
    apartados: [
      {
        parrafos: [
          'Es `suma` en código máquina, hecha solo para lo que se ha visto hasta ahora. [Antes de sumar](caso:una-funcion-que-se-usa-mucho) pregunta si los dos son enteros, y después, si el resultado cabe.',
        ],
      },
      {
        titulo: 'Para una sola suma',
        parrafos: [
          'V8 traduce `suma` con dieciséis instrucciones, sin contar la entrada y la salida de la función. Una es la que suma, y las demás miran si `a` y `b` son enteros, los sacan de donde van guardados, comprueban el resultado y lo guardan otra vez. [En C](antes/ejecutable) basta con la que suma, porque allí no hay nada que preguntar.',
        ],
      },
      {
        titulo: 'Cuando una pregunta dice que no',
        parrafos: [
          'Con [dos textos](caso:llega-un-texto) falla la primera. Con 2147483647 y 1, que son enteros los dos, [falla la segunda](caso:una-suma-que-no-cabe), porque el primero ya es el más grande que cabe en 32 bits. En los dos casos se sale por [la vuelta](funciones/vuelta).',
        ],
      },
      {
        titulo: 'El que ya no supone nada',
        parrafos: [
          'Si después de un texto la función se sigue usando mucho, se compila otra vez y sale un código distinto. Toma los dos datos y llama a una suma general, que es la que mira qué ha llegado. No tiene preguntas que puedan fallar, y va más despacio.',
        ],
      },
      {
        titulo: 'Dónde está guardado',
        parrafos: [
          'Este código solo está en la memoria, y se pierde al cerrar el programa. En el Smalltalk de 1984 se podía tirar también si faltaba sitio, porque esperaban que volver a traducir una función saliera más barato que traerla del disco, aunque no llegaron a medirlo.{deutsch pp. 298 y 301}',
        ],
      },
    ],
  },

  'funciones/vuelta': {
    apartados: [
      {
        parrafos: [
          'El código compilado no sabe sumar textos, y tampoco hace falta que sepa. [Cuando una de sus preguntas dice que no](caso:llega-un-texto), deja el trabajo por donde iba y lo sigue [la máquina](maquina/bucle).',
        ],
      },
      {
        titulo: 'Por qué instrucción se sigue',
        parrafos: [
          'La máquina retoma `suma` por la instrucción 2, que es la del `Add`, y con `a` y `b` donde espera encontrarlos. Lo dejó apuntado quien compiló, una vez por cada pregunta que puso. Sin esos apuntes habría que empezar la función desde el principio, y lo que ya hubiera hecho se haría dos veces.',
        ],
      },
      {
        titulo: 'Una suma que se tira',
        parrafos: [
          'En [2147483647 + 1](caso:una-suma-que-no-cabe) la cuenta ya está hecha cuando se descubre que no cabe. Se tira, y la máquina la repite con decimales, de modo que el resultado malo no lo ha visto nadie.',
        ],
      },
      {
        titulo: 'El programa no se entera',
        parrafos: [
          'Lo que se pierde es tiempo. Se ha pagado una compilación que ya no sirve, se paga la vuelta y a lo mejor hay que compilar otra vez. Si pasa una vez no se nota, pero en una función a la que le llega cada vez una cosa distinta puede costar más que no haberla compilado.',
        ],
      },
      {
        titulo: 'La inventaron para depurar',
        parrafos: [
          'Los que hacían Self, un lenguaje de los años ochenta, querían poder parar un programa y ver sus variables como si nunca se hubiera optimizado. En 1992 contaron cómo lo hacían, cambiando en ese momento el código optimizado por el que no lo está.{holzle §3.2, pp. 4 y 5} Después se vio que servía para algo más, porque un compilador que puede volver atrás se atreve a suponer cosas que no ha demostrado.',
        ],
      },
    ],
  },

  trazas: {
    apartados: [
      {
        parrafos: [
          'Esta mesa también compila con el programa en marcha, y en vez de [funciones](funciones) compila vueltas de bucle. Cuenta con que los programas pasan casi todo el tiempo en bucles y con que una vuelta suele parecerse a la siguiente.{bolz p. 15}',
        ],
      },
      {
        titulo: 'Grabar una y repetirla',
        parrafos: [
          'Cuando un bucle ha dado bastantes, la máquina hace la siguiente como siempre y [va apuntando cada operación](caso:un-bucle-grabado). De esos apuntes, que son [la traza](trazas/traza), sale [el código](trazas/codigo) que hará las demás.',
        ],
      },
      {
        titulo: 'Las doce vueltas de este bucle',
        parrafos: [
          'Las tres primeras las da la máquina, y la cuarta, en la que `i` vale 3, también, pero esa la graba. De la del 4 a la del 9 van por el código. [La del 10](caso:la-vuelta-del-diez) se sale a la mitad y la acaba la máquina, y la del 11 entra otra vez, suma y al llegar abajo [ve que no quedan más](caso:el-final-del-bucle).',
        ],
      },
      {
        titulo: 'Un bucle con muchos caminos',
        parrafos: [
          'Con diez `if` seguidos, una vuelta puede ir por 1024 sitios distintos, que es multiplicar por dos diez veces. No se pueden grabar todos, y casi nunca hace falta, porque los que de verdad se usan son unos pocos.{bolz p. 17}',
        ],
      },
      {
        titulo: 'Quién lo hace así',
        parrafos: [
          'Graban trazas PyPy, que es otra implementación de Python, y LuaJIT. Mozilla también lo hizo durante un tiempo con JavaScript.{bolz pp. 14 y 15}',
        ],
      },
    ],
  },

  'trazas/traza': {
    apartados: [
      {
        parrafos: [
          'Lo que hizo la máquina [en la vuelta del 3](caso:un-bucle-grabado), operación a operación. Calculó el resto, vio que no era cero, sumó, pasó `i` a 4, miró si quedaban más y vio que sí.',
        ],
      },
      {
        titulo: 'Dónde se ha metido `suma`',
        parrafos: [
          'En el programa hay una llamada y aquí pone `s + i`. La máquina entró en la función, sumó y volvió, y lo que apuntó fue la suma.{bolz p. 16} Un compilador de [funciones](funciones) tiene que decidir cuándo le conviene copiar una dentro de otra, y en una traza sale copiada sin que nadie lo decida.',
        ],
      },
      {
        titulo: 'Seis operaciones en fila',
        parrafos: [
          'No hay saltos ni dos caminos que se junten más abajo, y gracias a eso es mucho más fácil buscarle instrucciones mejores.{bolz p. 18}',
        ],
      },
      {
        titulo: 'El lado que no se grabó',
        parrafos: [
          'En ningún sitio pone qué hacer [con un 10](caso:la-vuelta-del-diez). En la del 3 no pasó, y donde se podía haber ido por allí solo ha quedado [una guarda](trazas/guarda), que es una pregunta puesta ahí para ver si se sigue por el mismo lado.',
        ],
      },
      {
        titulo: 'Grabar la que no era',
        parrafos: [
          'Qué vuelta toca es cuestión de suerte. Si hubiera sido la del 10, en la traza no habría ninguna suma, y fallaría en nueve de cada diez.',
        ],
      },
    ],
  },

  'trazas/codigo': {
    apartados: [
      {
        parrafos: [
          'Es [la traza](trazas/traza) en código máquina, con el final unido al principio. Al acabar una vuelta empieza la siguiente sin pasar por [la máquina](maquina/bucle).',
        ],
      },
      {
        titulo: 'Seis seguidas',
        parrafos: [
          '[De la del 4 a la del 9](caso:un-bucle-grabado) no se sale. `s` entra valiendo 6, que es 1 + 2 + 3, y acaba en 45.',
        ],
      },
      {
        titulo: 'No sabe pararse',
        parrafos: [
          'No hay ningún sitio en el que ponga que ha terminado. De aquí se sale porque falla [una guarda](trazas/guarda), y la del final del bucle es una más.{bolz p. 16}',
        ],
      },
      {
        titulo: 'Con mil vueltas en vez de doce',
        parrafos: [
          'Si `n` vale mil, este código da enteras 896. De otras cien se sale, que son las 99 que acaban en cero y la última, y cada vez hay que [volver a la máquina](caso:la-vuelta-del-diez), acabar allí y entrar de nuevo. Las cuatro que faltan son las del principio, tres que se dieron antes de grabar y la grabada.',
        ],
      },
      {
        titulo: 'Aquí no compensaría',
        parrafos: [
          'Grabar y compilar cuesta mucho más que dar doce vueltas. En PyPy se espera a que el bucle haya dado muchas, igual que en V8 [con las funciones](funciones/contador).',
        ],
      },
    ],
  },

  'trazas/guarda': {
    apartados: [
      {
        parrafos: [
          'En la vuelta grabada el resto no era cero, y en la que viene podría serlo. En cada sitio en el que se podía haber ido por otro lado hay que comprobar que se va por el mismo.{bolz p. 16} En esta vuelta son dos, si el resto no es cero y si quedan números.',
        ],
      },
      {
        titulo: 'La primera falla con el 10',
        parrafos: [
          '[El resto de 10 entre 10 es cero](caso:la-vuelta-del-diez). Lo que queda de vuelta lo hace la máquina, sin repetir lo que ya estaba hecho, y la del 11 vuelve a entrar en el código.',
        ],
      },
      {
        titulo: 'La segunda falla una vez',
        parrafos: [
          'La del final dice que no [cuando `i` llega a 12](caso:el-final-del-bucle), y de ahí ya no se vuelve.',
        ],
      },
      {
        titulo: 'Si falla a menudo se graba lo que sigue',
        parrafos: [
          'Con mil números, la primera fallaría en 99. A la tercera [se graba lo que viene detrás](caso:una-guarda-que-falla-mucho), que es pasar al siguiente y mirar si quedan más, y se engancha a ella.{bolz p. 16} Desde entonces el 40, el 50 y los demás pasan de una traza a la otra, y en las mil vueltas solo se vuelve a la máquina cuatro veces.',
        ],
      },
      {
        titulo: 'Quitar una de las dos',
        parrafos: [
          'Sin la primera, el 10 se sumaría como los demás y saldrían 66 en vez de 56. Sin la segunda, el bucle no acabaría nunca.',
        ],
      },
      {
        titulo: 'Parientes de las de al lado',
        parrafos: [
          '[El código de las funciones](funciones/codigo) también lleva preguntas. Las de allí son sobre qué ha llegado y estas, sobre por dónde se va, aunque en los de verdad se mezclan, porque de qué clase sea un objeto decide a qué función se llama.',
        ],
      },
    ],
  },

  runtime: {
    apartados: [
      {
        parrafos: [
          'Un programa en marcha casi nunca está solo. Alguien tiene que buscar la memoria que ha dejado de usar, traer del disco el código que falta y saber a quién avisar cuando algo falla. A todo eso junto se le llama *runtime*, porque trabaja mientras el programa corre.{nystrom §2.1.8}',
        ],
      },
      {
        titulo: 'Un saludo y diecinueve hilos',
        parrafos: [
          'Un hilo es un trabajo que el sistema lleva a la vez que otros. Un programa que escribe un saludo, y nada más, tiene uno en C y en Python, siete en Node y diecinueve en Java. Entre los de Java están los dos compiladores y el recolector, que se han puesto en marcha por si hacían falta.',
        ],
      },
      {
        titulo: 'Dentro de la máquina o del ejecutable',
        parrafos: [
          'En los lenguajes que llevan [máquina virtual](maquina) está en ella. En Go, que se compila antes, va una copia en cada ejecutable.{nystrom §2.1.8} [En C](caso:un-programa-en-c) es tan poco que mucha gente no sabe que está.',
        ],
      },
      {
        titulo: 'Lo que se da por hecho al escribir',
        parrafos: [
          'En el texto del programa no aparece nada de esto. Quien crea un objeto en Java cuenta con que alguien recogerá su sitio, y quien escribe un `try`, con que le avisarán. Son promesas del lenguaje, y hace falta un programa que las cumpla.',
        ],
      },
      {
        titulo: 'Dos clases de código a la vez',
        parrafos: [
          'Donde se compila [sobre la marcha](funciones) hay funciones interpretadas y funciones compiladas al mismo tiempo, y cada clase guarda sus datos en un sitio distinto. El [recolector](runtime/recolector) y las [excepciones](runtime/excepciones) tienen que entenderse con las dos.',
        ],
      },
    ],
  },

  'runtime/recolector': {
    apartados: [
      {
        parrafos: [
          'En C, quien pide memoria tiene que devolverla. En Java, en Python y en JavaScript no la devuelve nadie, así que hace falta alguien que vaya buscando lo que sobra.',
        ],
      },
      {
        titulo: 'Cómo sabe que sobra',
        parrafos: [
          'Lo que el programa hará después no lo puede adivinar, pero puede mirar hasta dónde llega. [Empieza por las variables que hay a mano](caso:pasa-el-recolector), pasa de cada objeto a los que ese conoce y va marcando todos los que encuentra. Al que se queda sin marcar no hay manera de llegar, así que nadie lo echará de menos. Para encontrar las variables tiene que saber dónde las deja [la máquina](maquina/bucle) y dónde [el código compilado](funciones/codigo), que no es el mismo sitio.',
          'Se ha probado en Node con cuatro objetos de los que se guardaban dos. Antes de pasar estaban los cuatro en la memoria, y después quedaban `uno` y `tres`.',
        ],
      },
      {
        titulo: 'La memoria también se llena',
        parrafos: [
          'Basta con ir metiendo cosas en una lista que no se vacía nunca. A todas se puede llegar, de modo que él las respeta, y el programa se queda sin sitio aunque no vuelva a mirarlas.',
        ],
      },
      {
        titulo: 'No se sabe cuándo pasa',
        parrafos: [
          'En el Python corriente casi todos los objetos desaparecen en cuanto nadie los usa, pero su documentación pide que no se cuente con ello, porque otras implementaciones lo hacen de otra forma.{python §3.1} Un programa que no cierra sus archivos y espera a que se los cierren al recogerlos puede ir bien en una y mal en otra.',
        ],
      },
    ],
  },

  'runtime/cargador': {
    apartados: [
      {
        parrafos: [
          'Trae del disco el [bytecode](maquina/bytecode) de un trozo de programa la primera vez que hace falta. En Java el trozo es una clase y en Python, un módulo.',
        ],
      },
      {
        titulo: 'Nada llega hasta que se usa',
        parrafos: [
          'El programa de Java con el que se ha probado tiene dos clases. Arranca con una, escribe «empieza» y solo entonces, [al llegar a la llamada](caso:cargar-al-usar), se carga `Suma`. En la segunda llamada ya está en la memoria.',
        ],
      },
      {
        titulo: 'Un archivo que falta se nota tarde',
        parrafos: [
          'Si se borra `Suma.class`, [el programa arranca igual](caso:si-falta-el-archivo), escribe su primera línea y se para después con un error. En uno grande, la clase que falta puede ser una que se usa una vez al mes.',
        ],
      },
      {
        titulo: 'Por qué no traerlo todo',
        parrafos: [
          'Un programa grande lleva muchas bibliotecas y cada vez usa una parte. Trayendo solo esa se arranca antes, a cambio de que la primera llamada a cada cosa sea más lenta que las siguientes.',
        ],
      },
      {
        titulo: 'En C se hace al principio',
        parrafos: [
          '[Lo que necesita el programa](caso:un-programa-en-c) está dentro del ejecutable o en unas bibliotecas que el sistema trae al arrancarlo. Cargar algo a mitad de camino también se puede, y hay que pedirlo a propósito.',
        ],
      },
    ],
  },

  'runtime/excepciones': {
    apartados: [
      {
        parrafos: [
          'A `suma` le han dado dos números y el resultado no cabe. No puede devolver algo falso y tampoco sabe qué querría hacer el programa, así que lanza un error, y aquí se busca a alguien que se ocupe.',
        ],
      },
      {
        titulo: 'De una en una y hacia atrás',
        parrafos: [
          '`main` ha llamado a `bucle` y `bucle`, a `suma`, y [las tres están a medias](caso:un-error-que-sube). Se mira en la última, y si allí nadie espera el error se da por terminada y se mira en la que la llamó. Así hasta encontrar a alguien, y si no queda nadie el programa acaba.',
        ],
      },
      {
        titulo: 'Una tabla que casi nunca se lee',
        parrafos: [
          'En el `.class` de ese programa hay un renglón que dice que, si entre las instrucciones 30 y 41 sale un error de esa clase, hay que seguir en la 44. Está aparte del código, y mientras nada falla no lo mira nadie, así que entrar en un `try` no cuesta ni una instrucción.',
        ],
      },
      {
        titulo: 'Subir de una función a otra',
        parrafos: [
          'De las que están a medias, una puede ir por [código compilado](funciones/codigo) y la de debajo, por [la máquina](maquina/bucle). Para dejar una y seguir en la otra hay que saber dónde puso cada cual sus cosas.',
        ],
      },
      {
        titulo: 'En C no hay nada de esto',
        parrafos: [
          'La función que falla devuelve un número que quiere decir que ha fallado, y quien la llamó tiene que acordarse de mirarlo. Si no lo mira, el programa sigue adelante con lo que haya.',
        ],
      },
    ],
  },
};
