/**
 * Lo que se lee de cada pieza, en el orden en que se explica. El programa es el del capítulo: `contador` tiene una `n` que
 * vale 3 y da una función que le suma 1. Lo que se cuenta que pasa en cada caso se ha provocado con GCC 15.2, Java 21,
 * CPython 3.14 y Rust 1.98.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  lua: '06-2005-ierusalimschy-implementation-of-lua-5-0',
  historia: '05-2007-ierusalimschy-et-al-hopl3-evolution-of-lua',
  nystrom: '06-2021-nystrom-crafting-interpreters-25-closures',
  gcc: '06-2026-gcc-using-gnu-compiler-collection',
  malloc: '04-especificacion-2025-man3-malloc',
  hilos: '03-libro-2023-ostep-27-threads-api',
  goetz: '09-2013-goetz-translation-of-lambda-expressions',
  jls: '09-2026-jls27',
  python: '08-guide-2026-python-datamodel',
  nombres: '09-2026-python-executionmodel',
  rust: '10-2026-the-rust-programming-language-print',
  referencia: '10-2026-the-rust-reference-print',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  codigo: {
    apartados: [
      {
        parrafos: [
          'Leer `n`, sumarle 1 y devolverla son unas pocas instrucciones, y están escritas una sola vez. Aunque el programa llame a `contador` mil veces y salgan mil funciones, las mil ejecutan estas mismas, y lo único que tiene cada una distinto es su `n`.',
          'Una función que recuerda algo son, por tanto, dos cosas, el código y las variables de fuera que ese código usa. Las dos juntas se llaman clausura, en inglés *closure*, y a esas variables, que ni son parámetros ni se declaran dentro, se las llama libres.',
        ],
      },
      {
        titulo: 'Cómo encuentra cada una su n',
        parrafos: [
          'Las instrucciones no pueden llevar escrito dónde está, porque hay una `n` por función y cada una vive en un sitio distinto. Lo que dicen es que la busquen en lo que trae la función, así que en cada llamada alguien tiene que contarles de qué función se trata.',
          'En C va como un argumento más, que es [el contexto](en-c/contexto), y en Java se pasan [los campos del objeto](en-java/copia) de la misma manera. En [CPython](en-cpython) y en [Lua](en-lua) es la máquina virtual quien sabe qué función está ejecutando, y mira dentro de ella. Y en [Rust](en-rust) el compilador añade un parámetro que no se ve en el programa, con la propia clausura.',
        ],
      },
      {
        titulo: 'Los hilos que suben al atril',
        parrafos: [
          'Salen de quien guarda la dirección del código, aunque en Java, en CPython y en Lua se llega dando algún paso más que aquí no se dibuja. De Rust no sale ninguno. El compilador lo sabe por el tipo de la clausura, y no hace falta llevarlo escrito en ninguna parte.',
        ],
      },
      {
        titulo: 'Sin nada que recordar',
        parrafos: [
          '[Cambia la función por una que dé siempre 7](caso:sin-capturar), y el código sigue haciendo falta pero ya no hay nada que guardar con él. Cada lenguaje se lo ahorra hasta donde puede. C lleva el mismo hueco con una dirección nula, Java hace un solo objeto y lo usa siempre, y en Rust la clausura pasa a medir 0 bytes.',
        ],
      },
    ],
  },

  marco: {
    apartados: [
      {
        parrafos: [
          'La hoja de papel de abajo es el marco de llamada de `contador`, el trozo de pila que ocupa mientras está en marcha y donde tiene sus variables. En cuanto vuelve, ese trozo queda libre para la llamada siguiente. El problema es que lo que devuelve es una función que va a necesitar la `n` más tarde, quizá dentro de una hora.',
          '[Haz que vuelva](caso:vuelve) y ve mirando los lenguajes de uno en uno. La hoja se va en los cinco, y en cada uno ha tenido que pasar algo distinto para que el 3 no se fuera con ella.',
        ],
      },
      {
        titulo: 'Por qué no se deja donde está',
        parrafos: [
          'Porque quitarlo es casi gratis y conservarlo no. Un registro del procesador dice hasta dónde llega la pila, y para quitar un marco basta con cambiar ese número. No se borra nada, y por eso una dirección vieja todavía puede dar el valor bueno durante un rato, hasta que [otra llamada escribe encima](caso:c-en-la-pila).',
          'Si hubiera que conservar uno en medio, todas las llamadas que vinieran después tendrían que saltárselo. Otra salida es poner los marcos en el montón, como hacen las versiones sencillas de Scheme{historia §6.6, p. 14}, pero entonces cada llamada tiene que pedir memoria, también las de las funciones que no dejan nada pendiente, que son casi todas.',
        ],
      },
      {
        titulo: 'Dos lenguajes que lo prohibieron',
        parrafos: [
          'Pascal deja escribir una función dentro de otra, pero no guardarla para después, y C ni siquiera deja escribirla.{lua §5, p. 9} Con cualquiera de las dos prohibiciones no hay función que dure más que las variables que usa, y con la pila basta.',
          'Los otros cuatro querían las dos cosas. Java [copia el valor](en-java/copia), CPython lo tiene [fuera de la pila](en-cpython/celda) desde el principio y Lua [lo saca](en-lua/enlace) en el último momento. Rust comprueba que [no haga falta](en-rust/prestado) o [se lo lleva](en-rust/llevado). En la hoja de C no hay ninguna `n`, y es porque ahí lo arregla quien programa, que la ha pedido aparte.',
        ],
      },
    ],
  },

  'en-c': {
    apartados: [
      {
        parrafos: [
          'C no tiene funciones que recuerden, pero deja montarlas a mano con una estructura de dos campos. En el primero va [la dirección del código](en-c/puntero), y en el segundo, [la de lo que recuerda](en-c/contexto). Son 8 bytes cada una, 16 en total, y para usarla se escribe `f.codigo(f.contexto)`, que salta a las instrucciones y les da la otra dirección para que sepan qué `n` es la suya.',
        ],
      },
      {
        titulo: 'El compilador no sabe que van juntas',
        parrafos: [
          'Para él son dos campos como otros cualesquiera, así que nadie comprueba que el contexto sea el que espera ese código. [Pon ahí la dirección de un texto](caso:c-otro-contexto) y verás que compila, se ejecuta y estropea la primera letra. Los cuatro bytes de `hola`, leídos como un entero, son el 1 634 496 360, y `suma` les suma 1.',
        ],
      },
      {
        titulo: 'Las bibliotecas piden las dos mitades',
        parrafos: [
          'Una función de C que recibe otra suele pedir también un `void *`, y se lo da tal cual cuando la llama. `pthread_create`, la que arranca un hilo, recibe los dos por separado.{hilos p. 2} A `qsort`, en cambio, solo se le da la función que compara, y en uno de los ejercicios del capítulo se ve lo que complica.',
        ],
      },
      {
        titulo: 'Todas las copias llevan a la misma n',
        parrafos: [
          'Al ser una estructura corriente, se puede guardar en una lista, pasar a otra función o tenerla repetida en tres sitios, y gracias a eso una función que lee puede ver lo que ha sumado otra. Lo malo es que nadie lleva la cuenta de cuántas copias hay, y hará falta saberlo el día que haya que liberar la `n`.',
        ],
      },
    ],
  },

  'en-c/puntero': {
    apartados: [
      {
        parrafos: [
          'Ocupa 8 bytes, tenga la función tres líneas o tres mil, porque lo único que guarda es dónde empieza. Al declararlo se dice qué recibe y qué devuelve, y con eso el compilador sabe preparar la llamada sin saber a quién va a llamar. Así, una función que ordena o que recorre una lista se escribe una vez y sirve con cualquier otra que se le dé.',
          'A cambio, el compilador no puede copiar esas instrucciones en el sitio de la llamada para ahorrarse el salto, porque hasta que el programa no está en marcha no se sabe cuáles serán.',
        ],
      },
      {
        titulo: 'La n no cabe, y GCC probó a meterla',
        parrafos: [
          'En esos 8 bytes no queda sitio para nada más, y por eso existe [el contexto](en-c/contexto). GCC buscó otra salida. Admite por su cuenta que se escriba una función dentro de otra y que la de dentro use las variables de la de fuera, y aun así su dirección sigue ocupando 8 bytes. Lo consigue escribiendo en la pila, mientras el programa corre, unas pocas instrucciones que preparan la `n` y saltan al código de verdad, y lo que da como dirección es la de ese trocito, que se llama *trampoline*.{gcc «-Wtrampolines», p. 145}',
          'Para eso la pila tiene que dejar que se ejecute lo que hay en ella, que es justo lo que busca quien quiere colar instrucciones suyas en un programa. Además, el trocito está en el marco de la función de fuera y se va con él. El manual avisa de que, si después se la llama, se desata el infierno.{gcc §6.12.4, p. 797}',
        ],
      },
    ],
  },

  'en-c/contexto': {
    apartados: [
      {
        parrafos: [
          'Un `void *` quiere decir «la dirección de algo, y no digo de qué». Aquí hay detrás un entero de 4 bytes que `contador` ha pedido con `malloc`, y eso solo lo sabe `suma`, que tiene que decirlo antes de usarlo. Los 4 bytes acaban costando 32, que es lo menos que aparta `malloc`. Si la función usa [dos variables](caso:dos-variables), lo que crece es ese bloque, y ella sigue llevando una sola dirección.',
        ],
      },
      {
        titulo: 'Con una variable de la pila funciona una vez',
        parrafos: [
          'Suponte que `contador` se ahorra el `malloc` y [da la dirección de una variable suya](caso:c-en-la-pila). La primera llamada da 4, que es lo que tenía que dar, y con esa prueba cualquiera lo daría por bueno. Lo estropea la siguiente función que ocupe ese trozo de pila, y entonces sale un 71.',
          'Eso es compilando sin optimizar. Con `-O2`, el mismo programa da un número cualquiera desde la primera llamada, porque el compilador ha visto que a esa `n` ya no podía llegar nadie y ni siquiera ha escrito el 3. Al arrancar hilos es fácil caer en esto, y un libro de sistemas lo tiene entre sus consejos: si a un hilo le das la dirección de algo que está en la pila, seguramente te estás equivocando.{hilos p. 10}',
        ],
      },
      {
        titulo: 'Quién llama a free, y cuándo',
        parrafos: [
          'Si [se tira la función sin llamar](caso:c-sin-liberar) a `free`, con ella se va la única dirección del bloque, y ya no hay manera de liberarlo. Son 32 bytes, que parecen pocos, pero un programa que tire mil de estas cada segundo pierde más de 100 MiB en una hora.',
          'Liberarlo demasiado pronto es peor. [Si queda otra copia de la función](caso:c-dos-copias), su dirección lleva a un bloque que `malloc` puede haberle dado ya a cualquiera, y la copia lee lo que haya, le suma 1 y lo deja estropeado. Y si cada copia llama a `free` por su cuenta, la segunda libera algo que ya no era suyo, y desde ahí puede pasar cualquier cosa.{malloc «free()»}',
          'Se suele añadir a la estructura un tercer campo con la dirección de la función que limpia. Con él se sabe cómo se libera, pero sigue sin saberse a quién le toca. En los otros cuatro lenguajes ese trabajo es del recolector o del compilador.',
        ],
      },
    ],
  },

  'en-java': {
    apartados: [
      {
        parrafos: [
          'Lo que da `() -> n + 1` es un objeto, y se le llama por el único método de su interfaz, que aquí es `getAsInt`. Dentro tiene [un campo por cada variable capturada](en-java/copia), y el código está en otra parte. Al compilar, `javac` lo saca a un método privado de la clase, `lambda$contador$0`, que recibe la `n` como un parámetro más.{goetz «Desugaring example -- lambdas capturing immutable values»}',
          'Cuando alguien llama a `getAsInt`, lo que hace es leer su campo y pasárselo a ese método. Es la llamada de [C](en-c), con su contexto y todo, solo que aquí la escribe la máquina virtual y las dos mitades no se pueden cruzar.',
        ],
      },
      {
        titulo: 'En el archivo no viene la clase del objeto',
        parrafos: [
          'En el sitio de la lambda hay una instrucción, `invokedynamic`, y la primera vez que se ejecuta la máquina virtual pregunta a la biblioteca de Java cómo se hace uno de esos objetos. Con la respuesta se queda, y las veces siguientes lo hace sin preguntar.{goetz «The Lambda Metafactory»}',
        ],
      },
      {
        titulo: 'Uno cada vez, o uno para siempre',
        parrafos: [
          'Con un `int` dentro mide 16 bytes, 12 de cabecera y 4 del campo. [Con dos](caso:dos-variables) harían falta 20, pero los tamaños van de 8 en 8 y son 24. Como lo de dentro puede ser distinto cada vez, sale un objeto nuevo siempre que el programa pasa por la lambda. En cambio, [si no captura nada](caso:sin-capturar), todos serían iguales, así que se hace uno y se usa siempre.',
          'La especificación no promete ni lo uno ni lo otro, y deja que cada máquina virtual haga lo que le convenga. Por eso comparar dos lambdas con `==` no dice nada.{jls §15.27.4, p. 738}',
        ],
      },
      {
        titulo: 'La captura que no se ve',
        parrafos: [
          'Cuando dentro de la lambda escribes el nombre de un campo de tu clase, ese campo no se copia. Se captura `this`, y con él, el objeto entero, así que una lambda que solo quiere el título de una ventana puede tener ocupada la ventana con todas sus imágenes. Se arregla copiando antes el título a una variable local y usando esa.',
        ],
      },
    ],
  },

  'en-java/copia': {
    apartados: [
      {
        parrafos: [
          '[Al crear la lambda](caso:java-la-copia), el 3 se copia en el objeto, y desde ese momento nada lo une a la `n` de `contador`, que puede irse con su marco cuando quiera. Es una manera barata de recordar. No hay que pedir nada aparte, y leer la variable es leer un campo.',
        ],
      },
      {
        titulo: 'A cambio, la variable no puede cambiar',
        parrafos: [
          'Con una copia hay dos enes, aunque en el programa se llamen igual. Si después de crear la lambda se pudiera escribir `n = 4`, fuera habría un 4 y dentro seguiría el 3, y quien leyera el código no tendría manera de adivinarlo. Java no lo compila. La variable tiene que ser `final`, o no cambiar nunca aunque no lo ponga, y entonces da lo mismo tener la variable que su copia.{jls §15.27.2, p. 734}',
          'La especificación da además otra razón. Una lambda se le puede pasar a otro hilo, y si pudiera llevarse variables que cambian, seguramente habría problemas entre el hilo que las cambia y el que las lee.',
        ],
      },
      {
        titulo: 'Un array para poder cambiarla',
        parrafos: [
          'Cuando de verdad hace falta un contador, se captura algo que no cambia y que lleva dentro algo que sí. [Con un array de un elemento](caso:java-un-array), lo que se copia es su dirección, que es siempre la misma, y el 3 de dentro puede pasar a 4 y verlo todo el que llegue al array. Eso mismo, sin tener que escribirlo, es [la celda de CPython](en-cpython/celda).',
        ],
      },
      {
        titulo: 'Lua también empezó copiando',
        parrafos: [
          'En Lua 3.1, de 1998, la función se llevaba una copia, y para que nadie la confundiera con la variable había que escribirla `%n`. Quien necesitaba cambiarla usaba una tabla, como aquí el array. Uno de los autores escribió después, en el borrador de un libro, que aquello ya era una manera de usar las variables de fuera, y en 2001 John Ramsdell le contestó en la lista de correo que eso un lenguaje lo hace o no lo hace. Con aquel mensaje se pusieron a buscar [otra manera de hacerlo](en-lua/enlace).{historia §6.6, p. 15}',
        ],
      },
    ],
  },

  'en-cpython': {
    apartados: [
      {
        parrafos: [
          'Un `def` que está dentro de una función es una instrucción más, y cada vez que se ejecuta crea un objeto. Ese objeto tiene la dirección del código y la de [una tupla](en-cpython/tupla), que es por donde se llega a las variables de fuera, y el campo que la guarda se llama `__closure__`. Aquí `contador` ha creado dos, `suma` y `lee`. De `lee` no sale ningún hilo hacia el atril porque su código es otro, el que devuelve la `n` sin sumarle nada.',
        ],
      },
      {
        titulo: 'Ninguna de las dos tiene el 4',
        parrafos: [
          '[Llama a `suma` y luego a `lee`](caso:python-comparten), y `lee` da 4 aunque no haya hecho ninguna cuenta. El número está en [la celda](en-cpython/celda), y las dos saben llegar a ella. Si cada una tuviera su copia, como en Java, `lee` seguiría diciendo 3.',
        ],
      },
      {
        titulo: 'Otra llamada, otra variable',
        parrafos: [
          '[Llama otra vez a `contador`](caso:python-otra-llamada). La `suma` nueva usa el mismo código que la primera, pero su celda es otra. Cada llamada crea sus propias variables, y así dos contadores no se mezclan nunca.',
        ],
      },
      {
        titulo: 'Se decide leyendo el texto',
        parrafos: [
          'Antes de ejecutar nada, Python recorre la función y mira a qué nombres se les da valor. Si dentro se usa `n` y no se le da ninguno, la `n` es de fuera.{nombres §4.2.1} Para poder cambiarla hay que escribir `nonlocal n`, y a quien se le olvida le sale un error, porque Python cree que es otra variable que se llama igual y que todavía no vale nada.',
          '[Si no usa ninguna de fuera](caso:sin-capturar), en `__closure__` pone `None`, y la `n` de `contador` se queda en su marco como cualquier otra.',
        ],
      },
      {
        titulo: '264 bytes para recordar un número',
        parrafos: [
          'Son 168 de la función, 56 de la tupla y 40 de la celda. En Java eran 16, y [en Rust](en-rust) son 4. Una función de Python ocupa tanto porque lleva encima su nombre, su documentación, sus valores por defecto y otras cosas que el programa puede consultar mientras corre.',
        ],
      },
    ],
  },

  'en-cpython/tupla': {
    apartados: [
      {
        parrafos: [
          '`suma` y `lee` tienen cada una su tupla, y las dos llevan a la misma [celda](en-cpython/celda). Hay una casilla por cada variable de fuera que use la función, así que [con dos variables](caso:dos-variables) hay dos, y la tupla pasa de 56 bytes a 64. Si `contador` tuviera veinte y la función usara una, habría una.',
        ],
      },
      {
        titulo: 'Se llega por el número',
        parrafos: [
          'En las casillas no pone de quién son. Los nombres están en el código, en `co_freevars`, y van en el mismo orden que ellas.{python «function.__closure__»} Al empezar una llamada, las casillas se copian en el marco, y desde ahí la instrucción que lee la `n` va a la suya contando, sin buscar ningún nombre. Una variable global, en cambio, se busca por su nombre en el diccionario del módulo.',
        ],
      },
      {
        titulo: 'La función de en medio lleva también las ajenas',
        parrafos: [
          'Si hay tres funciones, una dentro de otra, la segunda lleva las celdas que usa la tercera aunque ella no las toque, porque tiene que dárselas al crearla. Se ve en uno de los ejercicios del capítulo.',
        ],
      },
      {
        titulo: 'Se puede mirar dentro, y hasta escribir',
        parrafos: [
          '`suma.__closure__[0].cell_contents` da el 3, y si escribes ahí un 50, `lee` da 50.{python «function.__closure__»} Lo que no se puede es cambiar la tupla por otra. Python contesta `readonly attribute`, y la función se queda hasta el final con las celdas con las que nació.',
        ],
      },
    ],
  },

  'en-cpython/celda': {
    apartados: [
      {
        parrafos: [
          'Es un objeto con un solo hueco, y en ese hueco está la `n`. Ni siquiera `contador` la tiene en su marco. La ficha de cobre de su hoja es una dirección, y para usar su propia variable tiene que pasar por la celda como los demás. Al haber una sola, [lo que cambia uno lo ven todos](caso:python-comparten).',
        ],
      },
      {
        titulo: 'La primera instrucción la saca de la pila',
        parrafos: [
          'Se llama `MAKE_CELL`, y se ejecuta antes que nada de lo que hay escrito en `contador`. Como Python ha leído el texto entero, ya sabe que otra función va a querer la `n`, y la pone fuera desde el principio. Por eso [cuando `contador` vuelve](caso:vuelve) no hay que mudar nada, aunque a cambio él también da el rodeo cada vez que la usa.',
        ],
      },
      {
        titulo: 'Puede estar vacía',
        parrafos: [
          '[Crea `lee` antes de darle valor a `n`](caso:python-vacia). La función ya tiene su celda, pero dentro no hay nada, y llamarla da un `NameError`. En cuanto se ejecuta `n = 3` funciona, sin haberla vuelto a crear. Lo que guarda la función es la variable, y lo que vale se mira en cada llamada. De ahí viene que, si creas tres funciones en un bucle para que cada una diga su número, las tres digan el último.',
        ],
      },
      {
        titulo: 'Cuándo se libera',
        parrafos: [
          'CPython cuenta cuántos llegan a cada objeto. [Se tira `suma`](caso:python-se-sueltan) y la celda sigue, porque la usa `lee`. Se tira también `lee`, la cuenta llega a cero y la celda se libera en ese momento con lo que tenga dentro, que lo mismo es un número que una lista de un millón.',
          'Con una función que se llama a sí misma esa cuenta no llega nunca a cero, porque su celda la lleva a ella y ella lleva su celda. Aunque no la use nadie más, se queda ahí hasta que pase el recolector que busca esos círculos.',
        ],
      },
    ],
  },

  'en-lua': {
    apartados: [
      {
        parrafos: [
          'Lua también necesita que `suma` y `lee` usen la misma `n`, pero no puede hacer lo de CPython, porque su compilador lee el programa una sola vez y va escribiendo las instrucciones según lee.{historia §6.6, pp. 14 y 15} Cuando llega a `local n = 3` no sabe si más abajo habrá una función que la use, así que la pone en la pila, como todas. Y cuando encuentra la función ya es tarde para cambiar de idea, con todas las instrucciones que hay escritas buscando la `n` en su ranura.',
          'La solución es que se adapte quien llega después. Cada función lleva una lista de [enlaces](en-lua/enlace), uno por cada variable de fuera, y es el enlace quien sabe dónde está su variable en cada momento.{lua §5, p. 8}',
        ],
      },
      {
        titulo: 'Quien no captura no paga',
        parrafos: [
          'Una función que no crea otras usa sus variables en la pila y no se entera de nada de esto, y [una que no usa nada de fuera](caso:sin-capturar) no lleva enlaces. Era una de las condiciones de los autores de Lua{historia §6.6, p. 15}, y a la mayoría de las variables no las captura nadie.',
        ],
      },
      {
        titulo: 'Un enlace por variable, y no por función',
        parrafos: [
          'Con [dos variables](caso:dos-variables) hay dos enlaces, pero con dos funciones que usan la misma tiene que haber uno solo. Prueba a [que cada una se haga el suyo](caso:lua-dos-enlaces). Mientras `contador` está en marcha no se nota, porque los dos miran a la misma ranura, pero al volver cada enlace se lleva su copia del 3, y desde entonces `lee` no ve lo que hace `suma`. Por eso, antes de hacer uno, la máquina virtual mira si ya hay otro para esa ranura.{lua §5, p. 10}',
        ],
      },
      {
        titulo: 'Otras dos máquinas con la misma técnica',
        parrafos: [
          'Robert Nystrom la copió para clox, la de su libro, porque gasta poca memoria, se escribe en poco código y sirve con un compilador que lee el programa una vez.{nystrom §25} La que montaste tú, la que ejecuta L, también la usa.',
        ],
      },
    ],
  },

  'en-lua/enlace': {
    apartados: [
      {
        parrafos: [
          'Tiene dos huecos. En uno hay siempre una dirección, y el otro está vacío al principio. Para leer la `n`, `suma` va al enlace, coge la dirección que haya y lee en ella.',
          'Mientras `contador` está en marcha, esa dirección es la de su ranura, y se dice que el enlace está abierto. [Al volver](caso:lua-se-muda), el valor se copia en el hueco vacío, la dirección pasa a ser la de ese hueco y el enlace está cerrado.{lua §5, p. 9} Las instrucciones de `suma` son las mismas antes y después. Ella solo va adonde le dice el enlace.',
        ],
      },
      {
        titulo: 'Se cierra en el último momento',
        parrafos: [
          'El código de `contador` busca la `n` en la pila, y si se mudara antes de tiempo habría dos, la que cambia él y la que ve `suma`.{nystrom §25.4.2} En un bucle que declara dentro su variable, el último momento llega en cada vuelta. Se cierra un enlace por vuelta y cada función se queda con el suyo, así que en Lua aquellas tres del bucle dirían cada una su número.',
        ],
      },
      {
        titulo: 'La lista de los abiertos',
        parrafos: [
          'La máquina virtual los tiene apuntados en el orden de sus ranuras. Al volver una función cierra los que miran a su trozo de pila, y en cuanto encuentra uno que mira más abajo puede parar.{nystrom §25.4.3 y §25.4.4}',
          'Esa lista salió de un malentendido. Los autores de Lua apuntaban las funciones que tenían algo abierto, y Edgar Toering, un miembro muy activo de su comunidad, entendió mal la explicación. Lo que él había entendido era mejor, porque suele haber menos variables capturadas que funciones que las usan.{historia §6.6, p. 15}',
        ],
      },
      {
        titulo: 'Un paso más por cada uso',
        parrafos: [
          'Lo da `suma`, que llega a la variable con un rodeo. `contador` va directamente a su ranura y no paga nada.{lua §5, p. 9} Una vez cerrado, el enlace es lo mismo que [una celda](en-cpython/celda), y el recolector lo libera cuando ya no lo usa ninguna función. Se distinguen en cuándo nacen. CPython hace la celda al entrar en `contador`, aunque luego no llegue a crear ninguna función, y Lua hace el enlace cuando la crea.',
        ],
      },
    ],
  },

  'en-rust': {
    apartados: [
      {
        parrafos: [
          'Dos clausuras escritas igual, letra por letra, son de tipos distintos. Por cada una que escribes, el compilador hace una estructura con un tipo propio, que no tiene nombre y cuyos campos son lo que ha capturado.{referencia «Closure types»} Con ver el tipo ya sabe qué instrucciones le tocan, así que la clausura no lleva la dirección del código. Muchas veces ni siquiera hay salto, y las instrucciones quedan copiadas en el sitio de la llamada.',
        ],
      },
      {
        titulo: 'Mide lo que midan sus campos',
        parrafos: [
          '[Sin capturar nada](caso:sin-capturar), 0 bytes. Con un entero de 4 que se ha llevado, 4, y [con dos](caso:dos-variables), 8. También son 8 con una sola dirección, y 24 con un `Vec`.',
        ],
      },
      {
        titulo: 'El compilador elige cómo captura',
        parrafos: [
          'Mira lo que haces dentro con cada variable y coge lo mínimo. Si solo la lees, [la toma prestada](en-rust/prestado), y si la cambias, la toma prestada para cambiarla. Solo se la queda si la gastas, por ejemplo al liberarla o al dársela a otro.{rust cap. 13, «Capturing References or Moving Ownership»} Con `move` delante [se la queda siempre](en-rust/llevado).',
        ],
      },
      {
        titulo: 'Varias en la misma lista',
        parrafos: [
          'Como cada una es de un tipo, dos no caben en el mismo `Vec`. Hay que poner cada una detrás de una dirección, con `Box<dyn Fn() -> u32>`, que mide 16 bytes porque lleva dos, la de lo capturado y otra para saber dónde está el código. Es la estructura de [C](en-c), aunque esta vez las dos mitades las junta el compilador.',
        ],
      },
    ],
  },

  'en-rust/prestado': {
    apartados: [
      {
        parrafos: [
          'Son 8 bytes con la dirección de una `n` que es de `contador`. Se parece mucho al [contexto de C cuando está en la pila](caso:c-en-la-pila), con la diferencia de que aquí el compilador ha comprobado que la variable va a seguir ahí mientras se use la clausura. [Intenta devolverla](caso:rust-no-sale) y no compila, porque duraría más que la función de la que es la `n`. El propio mensaje propone escribir `move`. El programa que en C daba 71, en Rust no llega a existir.',
        ],
      },
      {
        titulo: 'Prestada, y por eso intocable',
        parrafos: [
          'Mientras quede alguna llamada a la clausura por delante, nadie puede [escribir en `n`](caso:rust-prestada). Java se lo prohíbe a la variable para siempre, y Rust solo durante ese rato. Detrás de la última llamada, `n = 10` vale, y el programa imprime 4 y 10.',
          'Si es la clausura la que la cambia, desde fuera tampoco se puede leer hasta que se acabe de usar, así que no puede haber en marcha una `suma` y una `lee` con la misma `n` prestada. Para compartir de esa manera hay tipos hechos aposta, como `RefCell`, que hace la misma comprobación mientras el programa corre.',
        ],
      },
    ],
  },

  'en-rust/llevado': {
    apartados: [
      {
        parrafos: [
          'Con `move` delante, la clausura se queda con el valor y deja de depender de que `contador` siga en marcha, así que se puede devolver, guardar en una lista o mandar a otro hilo. Qué le pasa a la variable de fuera depende de su tipo.',
        ],
      },
      {
        titulo: 'Un entero se copia, y hay dos',
        parrafos: [
          '[La clausura cuenta en la suya](caso:rust-un-entero), y la de fuera sigue en 3. Compila sin avisar de nada, y es una sorpresa para quien esperaba que, después de llamarla dos veces, la `n` de fuera valiera 5.',
        ],
      },
      {
        titulo: 'Un vector cambia de dueño',
        parrafos: [
          'Los 24 bytes que dicen dónde están los elementos de un `Vec` [pasan a la clausura](caso:rust-un-vector), y los elementos no se mueven del montón. La `v` de fuera ya no se puede usar, y quien lo intente leerá `borrow of moved value`.',
          'Por tener dos números no pasa nada, ya que no hay nada que liberar. Con dos `Vec` que llevaran a los mismos elementos, los liberarían los dos, y sería el doble `free` de [C](en-c/contexto).',
        ],
      },
      {
        titulo: 'Se libera sin que te acuerdes',
        parrafos: [
          'El compilador sabe dónde se acaba la clausura, y pone ahí la llamada que libera lo que lleva dentro. No hace falta un recolector para eso.',
        ],
      },
      {
        titulo: 'Lo que pide un hilo',
        parrafos: [
          'Un hilo nuevo puede durar más que la función que lo arranca, y si llevara una dirección de su pila le pasaría lo del 71. Por eso el compilador exige que la clausura no lleve ninguna, y casi siempre se ve escrito `thread::spawn(move || …)`.{rust cap. 13, «Capturing References or Moving Ownership»} Con `thread::scope` sí puede llevarla, porque la función no sigue hasta que todos sus hilos han acabado.',
        ],
      },
    ],
  },
};
