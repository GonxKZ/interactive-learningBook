/**
 * Lo que se lee de cada pieza, en el orden en que se recorren la memoria, los procesadores y lo que apunta el núcleo. Los
 * números son los de `cuenta`, compilado sin optimizar en un x86-64 con Linux 7.0 y glibc 2.43, y parado con dos sumas a
 * medias.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  intro: '03-libro-2023-ostep-26-threads-intro',
  api: '03-libro-2023-ostep-27-threads-api',
  clone: '03-especificacion-2025-man-man2_clone',
  senales: '03-especificacion-2025-man-man7_signal',
  turnos: '03-especificacion-2025-man-man7_sched',
  madvise: '03-especificacion-2025-man-man2_madvise',
  futex: 'linux-2026-man7-futex',
  gcc: '06-2026-gcc-instrumentation-options',
  c: '04-especificacion-2024-wg14-c23-n3220',
  errno: '16_pap_1997_harrison_schmidt_thread_specific_storage_pattern',
  tls: '03-especificacion-2013-drepper-tls',
  abi: 'system-v-2025-amd64-psabi',
  intel1: 'intel-2026-sdm-vol1',
  intel3: 'intel-2026-sdm-vol3a',
  radix: '03-paper-2013-clements-radixvm-2013',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  memoria: {
    apartados: [
      {
        parrafos: [
          'Esta es la memoria de `cuenta`, un programa en el que dos hilos, A y B, le suman uno a la misma variable diez millones de veces cada uno. `main` los ha creado y espera a que acaben para escribir el total. El dibujo lo pilla muy al principio, con 41 sumas hechas y dos a medias.',
          'Un hilo es cada uno de los que van ejecutando el programa a la vez. Para seguirlo hace falta saber por qué instrucción va, con qué números está trabajando y qué funciones tiene sin acabar, y aquí hay tres juegos de todo eso, el de A, el de B y el de `main`.',
          'Al fondo está lo que usan entre todos, que son las dos funciones del programa y el contador. Delante cada uno tiene su columna, que empieza en su pila y sigue hacia ti por [su procesador](procesador-1), si lo tiene, y por [su ficha](fichas). En el borde que te queda más cerca, lo que el núcleo apunta [una sola vez](comun) vuelve a ser de los tres.',
        ],
      },
      {
        titulo: 'La misma dirección, el mismo byte',
        parrafos: [
          'Una dirección es el número de un byte de la memoria. Dos programas distintos pueden usar la misma y llegar cada uno a un sitio, porque cada proceso tiene su propia memoria. Entre los hilos de un proceso no pasa eso, y la dirección del [contador](memoria/contador) lleva al mismo contador desde A, desde B y desde `main`.',
          'Así que para pasarle un dato a otro hilo basta con escribirlo, sin copiarlo ni pedirle nada al núcleo.{intro §26.1, p. 3} A cambio no hay nada que avise. [Cuando A y B suman a la vez](caso:una-suma-perdida), uno escribe encima de lo que acaba de poner el otro, y ninguno de los dos se entera.',
        ],
      },
      {
        titulo: 'Lo que pide uno lo puede soltar otro',
        parrafos: [
          'En el dibujo faltan la biblioteca de C y el montón, que es de donde saca `malloc` los trozos que da. También son de los tres. Si A pide sitio con `malloc` y deja la dirección donde B la vea, B puede usarlo y puede soltarlo con `free`. El peligro está en soltarlo antes de tiempo. Si A seguía leyendo, `malloc` puede darle ese sitio a cualquiera, y A leerá lo que haya puesto el nuevo.',
        ],
      },
      {
        titulo: 'Quedarse sin ella',
        parrafos: [
          'Un hilo puede dejar a los demás sin memoria. [Si B llama a `execve`](caso:b-llama-a-execve) para convertirse en otro programa, se suelta entera, con lo que A y `main` tuvieran a medias. Con `fork` pasa a haber dos. [El hijo recibe una copia de todo](caso:a-llama-a-fork), y lo que sume en su contador no lo ve su padre.',
          'De lo que hay al fondo, lo primero son [las instrucciones](memoria/instrucciones).',
        ],
      },
    ],
  },

  'memoria/instrucciones': {
    apartados: [
      {
        parrafos: [
          'A y B ejecutan la misma función, `suma`, y sus instrucciones están aquí una sola vez para los dos. No se estorban, porque leerlas no las cambia y nadie escribe en ellas mientras el programa corre. Las chapas de cobre dicen por qué línea va cada cual. A y B están los dos en la de sumar, y la que no lleva letra es la de `main`, que espera a que acabe A.',
          'El programa está compilado sin optimizar, y en cada vuelta del bucle hay tres instrucciones para sumarle uno al contador y una cuarta que apunta en `i` que hay una vuelta más. No se han dibujado las dos que miran si ya van diez millones.',
        ],
      },
      {
        titulo: 'La misma instrucción y dos `i` distintas',
        parrafos: [
          'Las cuatro las ejecutan los dos hilos. La primera y la tercera tocan [lo de todos](memoria/contador) y la cuarta, lo de cada uno, y la diferencia está en cómo lleva escrita cada una la dirección. La primera dice que el contador está 11 856 bytes más allá de donde ella acaba, y la tercera, que está a 11 847. Son 9 menos, los 3 que ocupa la segunda y los 6 de la propia tercera, así que señalan al mismo sitio, las ejecute quien las ejecute.',
          'La cuarta no lleva ningún sitio fijo. Dice que hay que ir a cuatro bytes por debajo de donde empieza esta llamada, y cada hilo tiene su llamada en su pila. A llega así a un 20, en [su pila](memoria/pila-a), y B a un 21, en [la suya](memoria/pila-b).',
        ],
      },
      {
        titulo: 'Por dónde empieza cada uno',
        parrafos: [
          'Al crear un hilo se le da la dirección de una función, y por ahí empieza.{api §27.1, p. 2} A estos dos les han dado la misma. Con dos distintas cada uno se ocupa de una cosa, como en [el programa en el que A espera una tecla y B suma](caso:uno-espera-al-teclado). `main` es también la función de un hilo, el primero, con la diferencia de que [cuando ella vuelve](caso:main-no-espera) se acaban todos.',
        ],
      },
      {
        titulo: 'Una función que se acuerda de algo',
        parrafos: [
          'Compartir una función solo da problemas si ella guarda algo fuera de la pila. `strtok` va partiendo un texto en palabras, y apunta por dónde iba en una variable que es una para todo el programa.{c §7.26.5.9, p. 383} A empieza con «uno dos tres» y recibe `uno`. Si entonces B se pone a partir «x y z», la siguiente palabra que le dan a A es una `y`. Para eso está `strtok_r`, a la que cada uno le dice dónde quiere que lo apunte.',
          'En `cuenta`, lo que está fuera de la pila es [el contador](memoria/contador).',
        ],
      },
    ],
  },

  'memoria/contador': {
    apartados: [
      {
        parrafos: [
          'Son cuatro bytes, y ahora valen 41. `contador` está declarada fuera de las funciones, y de las variables así hay una para todo el programa. Cualquier función la encuentra por su nombre, y cualquier hilo puede leerla y escribirla sin pedir permiso.',
        ],
      },
      {
        titulo: 'Tres pasos con un hueco en medio',
        parrafos: [
          'Para sumar uno, el procesador trae el valor a [un registro](procesador-1/eax), le suma uno allí y lo vuelve a guardar. A y B han dado ya el primer paso, y los dos tienen un 41. A guardará un 42 y B, [otro 42 encima](caso:una-suma-perdida), de modo que habrá 43 sumas hechas y aquí pondrá una menos. [Si B llega un poco más tarde](caso:una-detras-de-otra) se encuentra el 42 de A, y entonces sale bien. En el programa no hay nada que diga cuál de las dos cosas va a pasar.',
        ],
      },
      {
        titulo: 'Un fallo que no da ningún error',
        parrafos: [
          'Ninguna instrucción ha fallado y el núcleo no se ha enterado de nada. Un 42 es un valor tan bueno como otro, y mirándolo no se ve que falte una suma. Al final se nota porque se sabía cuánto tenía que dar. [En la ejecución del dibujo](caso:a-acaba) salió 11 690 645, y a veinte millones le faltan 8 309 355. Si se ejecuta otra vez faltarán otras.',
        ],
      },
      {
        titulo: 'Sumar sin hueco, o de uno en uno',
        parrafos: [
          'Una salida es hacer los tres pasos de una vez. x86 tiene instrucciones que traen, suman y guardan sin que nadie pueda meterse en medio, y se piden poniendo `lock` delante.{intel3 §11.1.2.2, p. 11-4} El compilador las usa si el contador se declara `_Atomic`. Con ese cambio `cuenta` da 20 000 000 todas las veces, y aquí gastó entre el doble y el triple de procesador, porque mientras uno suma el otro tiene que esperar.',
          'La otra es un cerrojo, que deja pasar a los hilos de uno en uno. Hace falta cuando son varias cosas las que no se pueden quedar a medias, como quitar dinero de una cuenta y ponerlo en otra.',
          'Cuántas ha hecho cada uno está apuntado en otro sitio. Las de A, en [su pila](memoria/pila-a).',
        ],
      },
    ],
  },

  'memoria/pila-a': {
    apartados: [
      {
        parrafos: [
          'A lleva veinte vueltas, y ese 20 lo tiene aquí, en su `i`. Una pila es el trozo de memoria donde un hilo guarda sus llamadas a medias. Hay una hoja por cada función que ha empezado y no ha terminado, con sus variables y con la dirección a la que hay que volver. En la de A se ve una, la de `suma`.',
        ],
      },
      {
        titulo: 'Adónde vuelve `suma`',
        parrafos: [
          'A `suma` la ha llamado una función de la biblioteca, que está debajo y no sale en el dibujo, y a esa vuelve cuando acaba. Lo único que queda por hacer entonces es [terminar el hilo](caso:a-acaba). `main` solo pidió un hilo que empezara en `suma`, y siguió por su lado en otra pila.',
        ],
      },
      {
        titulo: 'Con una pila para los dos',
        parrafos: [
          'De una pila solo se puede quitar lo de arriba. Dentro de un hilo eso no molesta, porque la última función en empezar es la primera en acabar. Entre dos hilos no hay ese orden, y cada uno llama a lo que necesita cuando lo necesita.{intro p. 2} Si A llama a una función, B llama a otra, que queda encima, y la de A acaba antes, al quitar la suya A se llevaría también la de B.',
        ],
      },
      {
        titulo: 'Los demás pueden escribir en ella',
        parrafos: [
          'Que esta pila sea de A es un acuerdo. Está en la misma memoria que todo lo demás, y no hay nada que la cierre. En cuanto [A deja la dirección de su `i` en una variable global](caso:a-le-da-su-i), B puede poner ahí un 0. A acabaría entonces con veinte vueltas de más, sin que en sus instrucciones hubiera ningún fallo.',
        ],
      },
      {
        titulo: 'De 2048 páginas, dos',
        parrafos: [
          'Esta pila mide 8 MiB, lo mismo que el proceso tiene como límite para la suya, y son 2048 páginas de 4096 bytes. A ha tocado dos. Las demás están apartadas para que nadie más las use, y no gastan memoria hasta que se escribe en ellas. [Si A las gastara todas](caso:a-se-pasa-del-final), se encontraría con [la página prohibida](memoria/guarda-a).',
        ],
      },
      {
        titulo: 'La misma pila para el siguiente',
        parrafos: [
          'Cuando A acabe y `main` lo haya recogido, la biblioteca se guardará la pila, y [el próximo hilo que se cree](caso:nace-otro-en-su-sitio) la recibirá. Una dirección que llevara a la `i` de A llevará desde ese momento a la `i` de otro. Por eso un hilo no debe devolver nunca la dirección de algo que esté en su pila.{api §27.2, pp. 4 y 5}',
          'En lo más alto de este trozo está [lo que es solo de A](memoria/propio-a).',
        ],
      },
    ],
  },

  'memoria/guarda-a': {
    apartados: [
      {
        parrafos: [
          'Son 4096 bytes que no se pueden leer ni escribir. La biblioteca los deja al final de cada pila, donde no debería llegar nadie, y si A llega, el procesador no hace lo que le pide esa instrucción y avisa al núcleo.',
        ],
      },
      {
        titulo: 'Cuántas llamadas caben antes de llegar',
        parrafos: [
          'Una función que se llama a sí misma gasta en cada llamada sitio para sus variables y para la vuelta. [La del dibujo](caso:a-se-pasa-del-final) gasta 1072 bytes, y 8 388 608 entre 1072 son 7825. Un poco antes, porque arriba había ya otras cosas, una llamada cae aquí y se cierra el programa entero.',
          'Parece mucho castigo para los otros dos, pero sin esta página A seguiría hacia abajo, donde está [la pila de B](memoria/pila-b), y el que acabaría mal sería B, un rato después y en una línea que no tiene nada de malo.',
        ],
      },
      {
        titulo: 'Se puede pasar por encima',
        parrafos: [
          'La página solo para a quien la toca. [Un vector de 65 536 bytes](caso:salta-por-encima) es dieciséis veces más grande que ella, y puede empezar en la pila de A y acabar en la de B sin que nadie haya escrito en medio. GCC tiene una opción, `-fstack-clash-protection`, con la que el sitio se reserva de página en página y cada una se toca en el acto,{gcc «-fstack-clash-protection»} así que la primera que se sale es esta y el programa se para. El GCC de estas pruebas la trae puesta. Quitándola, A escribió en la pila de B y no se quejó nadie.',
          'Tampoco sirve contra una dirección equivocada. [Con la de la `i` de A en la mano](caso:a-le-da-su-i), B llega a ella directamente.',
        ],
      },
      {
        titulo: 'No ocupa memoria',
        parrafos: [
          'Aquí no hay nada guardado. Es una marca en [las tablas](comun/tablas) que dice que no se puede pasar,{madvise «MADV_GUARD_INSTALL»} y lo que gasta son 4096 direcciones, de las que hay de sobra. Como sale tan barata, la biblioteca pone una en cada pila sin preguntar.',
        ],
      },
    ],
  },

  'memoria/propio-a': {
    apartados: [
      {
        parrafos: [
          'Aquí van las variables que se llaman igual para todos los hilos y que cada uno tiene aparte. En el dibujo salen dos, `errno` y `vivo`. Están en lo más alto de [la pila de A](memoria/pila-a), en un sitio que la biblioteca preparó antes de que A empezara.',
        ],
      },
      {
        titulo: 'El último error',
        parrafos: [
          'Cuando una llamada al sistema falla devuelve −1, y el motivo queda en `errno` hasta que el programa lo mire. Entre una cosa y otra se puede colar otro hilo. Un artículo de 1997 pone el ejemplo de dos que leen de la red. Al primero le contestan que todavía no hay nada que leer y, antes de que mire el motivo, al segundo le falla su lectura por otra causa, que queda escrita encima. El primero hace caso de un error que no era suyo.{errno §2.2, p. 2}',
          '[Con un solo `errno`](caso:un-errno-para-todos) pasa eso, y ponerle un cerrojo no lo arregla, porque se escribe dentro de la llamada y se lee fuera, un rato después. [Con uno para cada hilo](caso:dos-errores-a-la-vez), A y B pueden fallar a la vez y cada cual encuentra el suyo.',
        ],
      },
      {
        titulo: 'Una `mia` para cada uno',
        parrafos: [
          'Variables así las puedes pedir tú. `thread_local int mia = 5;` crea una `mia` por hilo, y todas empiezan en 5. Si `main` pone la suya a 7 y después crea a A, la de A vale 5, porque se prepara con el valor que está escrito en el programa y no con el que tenga quien crea el hilo.{c §6.2.4, párr. 4, p. 38}',
        ],
      },
      {
        titulo: 'La casilla que mira `main`',
        parrafos: [
          '`vivo` la usa la biblioteca, y el nombre se lo hemos puesto aquí. Vale 2 mientras A existe, y `main` duerme en [`pthread_join`](fichas/main) hasta que valga otra cosa. [Al acabar A](caso:a-acaba), el que escribe el 0 es el núcleo.{clone «CLONE_CHILD_CLEARTID»} A no podría hacerlo, porque para escribirlo tiene que seguir en marcha y con su pila en uso, y en cuanto `main` vea el 0 la dará por libre.',
          'Falta saber cómo llega A a su bloque y no al de otro, siendo el programa el mismo. Se lo dice [un registro](procesador-1/propio). El bloque de B está hecho igual, dentro de [su pila](memoria/pila-b).',
        ],
      },
    ],
  },

  'memoria/pila-b': {
    apartados: [
      {
        parrafos: [
          'La pila de B es igual que la de A y está justo debajo, en direcciones más bajas. De la `i` de uno a la del otro hay 8 392 704 bytes, los 8 388 608 de una pila y los 4096 de una página prohibida.',
          'En `cuenta.c` hay una sola línea que declara `i`. Cada llamada a `suma` se hace la suya, y como se la ha llamado dos veces hay dos, que ahora valen 20 y 21. B lleva una vuelta más que A, y eso no se puede saber mirando el contador.',
        ],
      },
      {
        titulo: 'Antes que el hilo, su sitio',
        parrafos: [
          '[Para crear a B](caso:como-nace-b), la biblioteca pide los 8 392 704 bytes de una vez, prohíbe la página de abajo, prepara arriba el bloque propio y solo entonces le pide al núcleo que cree el hilo. Le da la dirección donde empieza la pila, y el núcleo la pone en el registro [`rsp`](procesador-1/pila) de B sin saber que aquello es una pila.',
        ],
      },
      {
        titulo: 'Cuando ya no cabe otra',
        parrafos: [
          'Con un tope de 200 MiB de direcciones, que son 209 715 200, nacen 24 hilos y el 25 no. Sus pilas suman 201 424 896 bytes, y los 8 290 304 que faltan hasta el tope no llegan para otra. `pthread_create` devuelve entonces un 11, que quiere decir que ahora no hay sitio y puede que luego sí. El programa sigue como si nada, y si no ha mirado esa respuesta creerá que tiene un hilo más de los que tiene. Con pilas de 1 MiB, en el mismo tope nacen 196.',
          'La tercera pila, [la de `main`](memoria/pila-main), es más antigua que estas dos y se hizo de otra manera.',
        ],
      },
    ],
  },

  'memoria/pila-main': {
    apartados: [
      {
        parrafos: [
          'La de `main` la dejó hecha el núcleo al cargar el programa, porque un proceso nace con un hilo y ese hilo necesita una pila para su primera llamada. En el dibujo tiene dos hojas, la de `main` y, encima, la de `pthread_join`, donde está dormido. El cable de cobre que sale de ahí va a lo que está esperando, [la casilla `vivo`](memoria/propio-a) de A.',
        ],
      },
      {
        titulo: 'La única que crece',
        parrafos: [
          'A los otros dos les dieron sus 8 MiB enteros, y esta pila empezó con 136 KiB. Cuando a `main` se le acaban, el núcleo alarga el trozo por debajo sin que el programa se lo pida, y puede hacerlo porque ahí no hay nada, mientras que debajo de la de A está la de B. En una prueba con mil llamadas a medias, de unos 4 KiB cada una, llegó a los 4060 KiB. Al volver de todas seguía midiendo lo mismo, porque no encoge.',
        ],
      },
      {
        titulo: 'Un bloque propio en otra parte',
        parrafos: [
          '`main` tiene también su `errno`, pero no en lo alto de la pila, como los otros. Ese sitio lo ocupan los argumentos con los que se llamó al programa, que los deja ahí el núcleo. El bloque lo puso el cargador en un trozo aparte antes de que `main` empezara.{tls p. 6}',
        ],
      },
      {
        titulo: 'Una hoja que se pone mientras duerme',
        parrafos: [
          '[Si llega una señal](caso:llega-un-aviso) que atiende el programa, el núcleo despierta a `main` y pone encima de `join` una hoja para la función que la atiende. Cuando esa función vuelve, `main` se duerme otra vez en el mismo `join`, a esperar lo mismo que antes.',
        ],
      },
      {
        titulo: 'Volver o irse',
        parrafos: [
          'Con el `return` de `main` [se acaba el proceso](caso:main-no-espera), y las otras dos pilas se sueltan con lo que tuvieran dentro. Con [`pthread_exit`](caso:main-se-va) se acaba él solo, y los demás siguen hasta el final.',
          'Las tres pilas están quietas. Que en una se avance y en otra no depende de que haya [un procesador](procesador-1) trabajando en ella.',
        ],
      },
    ],
  },

  'procesador-1': {
    apartados: [
      {
        parrafos: [
          'El procesador no sabe lo que es un hilo. Tiene dentro unas pocas casillas con un número cada una, los registros, y hace lo que digan. Mientras en ellas estén los números de A, va por la línea de A, escribe en la pila de A y lee el `errno` de A.',
          'En el dibujo salen cuatro. [`rip`](procesador-1/siguiente) dice qué instrucción toca, [`eax`](procesador-1/eax) lleva el número con el que se está haciendo la cuenta, [`rsp`](procesador-1/pila) dice dónde acaba la pila y [`fs`](procesador-1/propio), dónde está el bloque propio.',
        ],
      },
      {
        titulo: 'Para poner a otro se cambian los números',
        parrafos: [
          '[Si hubiera un solo procesador](caso:con-un-solo-procesador), A y B se lo turnarían. Al que se le acaba el turno, el núcleo le copia los registros en [su ficha](fichas/a), y pone los del otro. En la memoria no se toca nada. Lo malo es que el corte puede caer con una suma sin guardar, y entonces pasa lo mismo que con dos procesadores. Un libro de sistemas operativos lo cuenta instrucción a instrucción, con un contador que empieza en 50, y después de dos sumas hay un 51.{intro §26.4, p. 10}',
        ],
      },
      {
        titulo: 'Un hilo no tiene procesador fijo',
        parrafos: [
          'A puede salir de aquí y volver por el otro sin notarlo, porque lo que lleva consigo son sus números, y en los dos sitios significan lo mismo. [C, el hilo que nace cuando A se acaba](caso:nace-otro-en-su-sitio), se pone en marcha en el procesador que tenía B.',
        ],
      },
      {
        titulo: 'Lo que hay aquí no lo ve nadie más',
        parrafos: [
          'B no puede leer los registros de A ni saber que tiene una suma a medias. De lo que hace A, los demás solo ven lo que escribe en la memoria, y no lo ven hasta que lo escribe.',
          'Mientras tanto, en el mismo instante, [otro procesador](procesador-2) trabaja para B.',
        ],
      },
    ],
  },

  'procesador-1/siguiente': {
    apartados: [
      {
        parrafos: [
          '`rip` guarda la dirección de la instrucción que le toca a A, la que le suma uno a `eax`. En el procesador de B hay ahora mismo el mismo número, porque los dos van por la misma línea de [`suma`](memoria/instrucciones). En cuanto uno avance dejarán de coincidir.',
        ],
      },
      {
        titulo: 'El corte cae donde cae',
        parrafos: [
          'Una línea de C puede ser más de una instrucción. `contador++` son tres, y el reloj que acaba los turnos no espera a que se hagan todas. [Aquí corta entre la segunda y la tercera](caso:con-un-solo-procesador), con la suma hecha y sin guardar. Este número va a la ficha con los demás, y por eso, cuando A vuelve, hace la que le faltaba y no repite las otras dos.',
        ],
      },
      {
        titulo: 'El núcleo lo puede cambiar',
        parrafos: [
          '[Cuando a A le dan una señal](caso:main-no-la-quiere), el núcleo guarda este número en la pila de A y pone en su lugar la dirección de `avisa`.{senales «Execution of signal handlers»} A se encuentra ejecutando una función que no ha llamado. Al volver de ella recupera el de antes y sigue por donde iba.',
        ],
      },
      {
        titulo: 'El primero de todos',
        parrafos: [
          'Un hilo recién creado no estaba en ningún sitio, y hay que decirle por dónde empezar. [El de B lo pone la biblioteca](caso:como-nace-b), y desde ese momento el núcleo trata a B como si se hubiera parado justo antes de su primera instrucción.',
        ],
      },
    ],
  },

  'procesador-1/pila': {
    apartados: [
      {
        parrafos: [
          '`rsp` dice dónde acaba la última hoja de [la pila de A](memoria/pila-a), y todas las llamadas y todas las vueltas de A se hacen a partir de ahí. El procesador no sabe cuántas pilas hay ni de quién son. Cambiar de pila es cambiar este número.',
        ],
      },
      {
        titulo: 'Restar siempre sale bien',
        parrafos: [
          'Para dar sitio a las variables de una función se resta lo que ocupan, y nadie mira si el resultado sigue dentro de la pila. [Con 65 536 bytes de una vez](caso:salta-por-encima), el número de A puede acabar señalando a la pila de B. Lo que puede fallar es la escritura que venga después, y solo si cae en [la página prohibida](memoria/guarda-a).',
        ],
      },
      {
        titulo: 'Se empieza por arriba',
        parrafos: [
          'Como las hojas se van poniendo hacia las direcciones bajas, [a B se le dio](caso:como-nace-b) la más alta que quedaba libre en su trozo. La de `main` la puso el núcleo al cargar el programa, y ahora que `main` duerme está apuntada en [su ficha](fichas/main/registros).',
        ],
      },
    ],
  },

  'procesador-1/propio': {
    apartados: [
      {
        parrafos: [
          '`fs` guarda la dirección del [bloque propio de A](memoria/propio-a), y el programa no la toca nunca. La elige la biblioteca al crear el hilo, se la da al núcleo en la misma petición y el núcleo la deja puesta aquí.{clone «CLONE_SETTLS»}',
        ],
      },
      {
        titulo: 'Una instrucción que vale para los tres',
        parrafos: [
          'El `errno` de este programa está 80 bytes por debajo de donde señala `fs`, y lo está para los tres hilos. El código que lo lee es uno, y dice a qué distancia está sin decir de quién es. [A lo ejecuta y llega al suyo](caso:dos-errores-a-la-vez), B lo ejecuta y llega al suyo. Que las variables propias vayan justo por debajo está acordado, para que el compilador pueda contar con ello.{tls p. 6}',
          'Si al pasar de un hilo a otro el núcleo cambiara los demás registros y se olvidara de este, el que entra haría bien todas las cuentas y leería los errores del que ha salido.',
        ],
      },
      {
        titulo: 'Lo que queda de los segmentos',
        parrafos: [
          '`fs` viene de cuando la memoria se partía en segmentos y había unos registros que decían dónde empezaba cada uno. En 64 bits casi todos se dan por puestos a cero, y quedan dos, `fs` y `gs`, que se siguen sumando a la dirección.{intel1 §3.4.2.1, p. 3-15} En el acuerdo para x86-64, a `fs` le tocó este trabajo.{abi §3.2.1, p. 27}',
        ],
      },
    ],
  },

  'procesador-1/eax': {
    apartados: [
      {
        parrafos: [
          'El 41 ha salido del [contador](memoria/contador) hace un momento. Con estas instrucciones la suma no se hace en la memoria. El número se trae a esta casilla, se cambia aquí y se devuelve.',
          'Desde que A lee hasta que guarda hay dos versiones del contador. Ahora dicen lo mismo, y en cuanto A sume, una dirá 42 y la otra seguirá en 41.',
        ],
      },
      {
        titulo: 'Una copia no se entera de nada',
        parrafos: [
          'Si otro cambia el contador mientras tanto, este número se queda como estaba. [Puede pasar un turno entero](caso:con-un-solo-procesador), en el que a B le da tiempo a hacer 350 000 sumas, y al volver A guarda su 42 igual que si no hubiera pasado nadie por allí.',
        ],
      },
      {
        titulo: 'También trae las respuestas',
        parrafos: [
          'Las llamadas al sistema dejan aquí lo que contestan. [A se duerme dentro de `read`](caso:uno-espera-al-teclado), y cuando despierta tiene un 1, los bytes que se han leído. Y si [una señal](caso:main-no-la-quiere) lo pilla con la suma a medias, el 41 se guarda en su pila y vuelve después, de modo que `avisa` puede usar esta casilla para lo suyo.',
        ],
      },
    ],
  },

  'procesador-2': {
    apartados: [
      {
        parrafos: [
          'B no espera a que A termine. Tiene este procesador para él, con otro juego de registros, y los dos avanzan a la vez. De los dos motivos para tener hilos este es el primero, repartir el trabajo entre varios procesadores para que acabe antes.{intro §26.1, p. 3}',
          'Sus números llevan a lo de B. `rip` está en la misma línea que el de A, y `rsp` y `fs` señalan a la columna de la izquierda, a [su pila](memoria/pila-b) y a su bloque.',
        ],
      },
      {
        titulo: 'Quitarlo no arregla el contador',
        parrafos: [
          'Con los dos hilos en un solo procesador no hay nunca dos sumando a la vez, y aun así [el reloj puede cortar a uno con la suma a medias](caso:con-un-solo-procesador). Lo ejecutamos 25 veces de esa manera. El mejor resultado fue 18 541 028 y el peor, 12 739 527, y eso que solo se cambia de turno entre 50 y 63 veces en cada ejecución. Se cruzan muy de tarde en tarde, pero cada cruce puede borrar el turno entero del otro.',
        ],
      },
      {
        titulo: 'Tres hilos y dos procesadores',
        parrafos: [
          'A la derecha queda un sitio vacío, y no hace falta nada en él, porque [`main`](fichas/main) está dormido. Cuando hay más hilos con algo que hacer que procesadores, el núcleo los va turnando, y para eso mira [las fichas](fichas).',
          'Antes de llegar a ellas está [lo que apunta una sola vez](comun).',
        ],
      },
    ],
  },

  'procesador-2/eax': {
    apartados: [
      {
        parrafos: [
          'Otro 41, sacado del mismo sitio que [el de A](procesador-1/eax). Cuando B lo leyó era la verdad, porque A no había guardado todavía.',
        ],
      },
      {
        titulo: 'El segundo borra al primero',
        parrafos: [
          'Los dos van a guardar un 42. No importa quién llegue antes, porque el otro escribirá lo mismo encima, y [de dos sumas quedará una](caso:una-suma-perdida). Para que quedaran las dos, B tendría que [leer después de que A guarde](caso:una-detras-de-otra).',
        ],
      },
      {
        titulo: 'Volver a mirar no basta',
        parrafos: [
          'B podría leer otra vez el contador antes de guardar, para asegurarse de que sigue en 41. Entre esa lectura y la escritura volvería a haber un hueco, más pequeño, y en diez millones de vueltas es fácil que alguna cayera dentro. Hace falta que mirar y guardar sean una sola cosa, y eso lo tiene que dar el procesador, con las instrucciones que llevan `lock`, que se cuentan en [el contador](memoria/contador).',
        ],
      },
    ],
  },

  comun: {
    apartados: [
      {
        parrafos: [
          'La memoria la usa el programa por su cuenta. Lo de esta bandeja lo lleva el núcleo, que lo apunta una vez para los tres, y por eso las tres fichas llegan hasta aquí con un cable de cobre. Aquí están [el número](comun/numero) del proceso, [las tablas](comun/tablas) con las que se traducen las direcciones, [los archivos abiertos](comun/descriptores), [las señales](comun/manejadores) y [la carpeta de trabajo](comun/carpeta).',
        ],
      },
      {
        titulo: 'Lo suelta el último',
        parrafos: [
          '[`main` se puede acabar](caso:main-se-va) y esto sigue aquí, porque A y B lo están usando. Con el último hilo se cierran los archivos y se suelta la memoria, y del proceso solo queda [una ficha](fichas/main) con lo que hay que contarle a su padre.',
        ],
      },
      {
        titulo: 'Se comparte tarjeta a tarjeta',
        parrafos: [
          'En Linux, un hilo y un proceso se crean con la misma llamada, `clone`, a la que se le da una lista de lo que hay que compartir. `CLONE_VM` es la memoria, `CLONE_FILES` los archivos, `CLONE_FS` la carpeta, `CLONE_SIGHAND` las señales y `CLONE_THREAD` el número. De lo que no se pide, el nuevo recibe una copia, y el número que le dan es otro. [Con `fork`](caso:a-llama-a-fork) no se pide nada, y el hijo tiene toda esta bandeja para él.',
          'No valen todas las mezclas. Para compartir las señales hay que compartir la memoria,{clone «CLONE_SIGHAND»} y tiene su lógica, porque lo que se apunta de cada señal es la dirección de una función, y en otra memoria puede haber ahí cualquier cosa.',
          'Lo que se comparte con `CLONE_VM` son [las tablas](comun/tablas).',
        ],
      },
    ],
  },

  'comun/tablas': {
    apartados: [
      {
        parrafos: [
          'Cada cuadro es un trozo de [la memoria](memoria), puesto en el mismo sitio que en ella. Las tablas dicen en qué parte de la memoria de la máquina está cada página del programa, y el procesador traduce con ellas todas las direcciones que usa. De cada procesador baja un cable hasta aquí, y como los dos usan las mismas, la misma dirección los lleva al mismo byte.',
        ],
      },
      {
        titulo: 'Cuándo hay que cambiarlas',
        parrafos: [
          'Si un procesador pasa de A a B no se tocan, porque son de los dos.{intro p. 1} [Si el que entra es de otro programa](caso:entra-otro-programa), antes de poner sus registros hay que decirle al procesador que use otras. El de al lado no se entera y sigue con las de `cuenta`.',
        ],
      },
      {
        titulo: 'Devolver una página obliga a avisar',
        parrafos: [
          'Para no venir aquí en cada acceso, el procesador se queda con las traducciones que acaba de usar, y con varios hilos eso tiene un peligro. Si A devuelve una página al sistema, B puede tener guardada todavía la traducción vieja y acabar escribiendo en un sitio que ya es de otro. El núcleo lo evita interrumpiendo a los demás procesadores que están con este programa, para que la olviden.{radix p. 3} Es un trabajo que un programa con un solo hilo no da.',
        ],
      },
      {
        titulo: 'Con unas para cada uno',
        parrafos: [
          'La dirección del [contador](memoria/contador) llevaría a tres sitios distintos, y ninguno vería las sumas de los otros. Es lo que ocurre [al llamar a `fork`](caso:a-llama-a-fork).',
          'Las demás tarjetas no dependen de la memoria. La de al lado es la de [los archivos abiertos](comun/descriptores).',
        ],
      },
    ],
  },

  'comun/descriptores': {
    apartados: [
      {
        parrafos: [
          'Un programa no nombra un archivo cada vez que lo usa. Al abrirlo, el núcleo lo apunta en la primera fila libre de esta tabla y le da el número de la fila, y con ese número se lee, se escribe y se cierra. Las tres primeras vienen ya puestas, y aquí llevan a la terminal.',
        ],
      },
      {
        titulo: 'Lo abre uno y lo usa otro',
        parrafos: [
          '[A abre `uno.txt`](caso:a-abre-un-archivo) y le dan el 3. Para escribir en él, B no necesita más que saber ese número. Así se reparte el trabajo un servidor, con un hilo que acepta a los clientes y otros que los atienden.{api §27.2, p. 5}',
        ],
      },
      {
        titulo: 'Cerrar es para todos',
        parrafos: [
          '[Si A cierra el 3](caso:a-cierra-el-3), a B le falla la siguiente escritura, y eso al menos se nota. Lo malo viene si A abre después otro archivo. El núcleo da siempre la primera fila libre, así que le vuelve a tocar el 3, y B escribe en él, sin ningún error, cosas que no eran para ese archivo.',
          'Si B está dentro de un `read` cuando A cierra, esa lectura acaba bien y la que falla es la siguiente. El núcleo no espera a que nadie termine ni pregunta si el 3 está en uso, de modo que los hilos se tienen que poner de acuerdo en quién cierra y cuándo.',
        ],
      },
      {
        titulo: 'También es una la posición',
        parrafos: [
          'De un archivo con `abcdefghij`, A lee cinco letras y se lleva `abcde`. Si B lee otras cinco por el mismo número no recibe las mismas. Le tocan `fghij`, porque lo que se apunta es hasta dónde se ha leído, y no quién. Para leer cada uno por su lado tienen que abrirlo los dos, y entonces hay dos filas con su posición cada una.',
          'Lo que es de cada uno, el núcleo lo lleva en [las fichas](fichas).',
        ],
      },
    ],
  },

  'comun/carpeta': {
    apartados: [
      {
        parrafos: [
          '`datos.txt` es una ruta a medias, porque no dice en qué carpeta. Cuando un programa abre un archivo así, el núcleo empieza a buscar en la que haya apuntada aquí, y aquí hay una para los tres.',
        ],
      },
      {
        titulo: 'Se mueve uno y se mueven todos',
        parrafos: [
          '[A llama a `chdir`](caso:a-cambia-de-carpeta) para hacer algo en otra carpeta, y B deja de encontrar un archivo que sigue donde estaba. Volver después a la de antes no lo arregla del todo, porque B ha podido buscar justo en medio. Unas veces fallará y otras no, según quién llegue antes, igual que [con el contador](memoria/contador).',
        ],
      },
      {
        titulo: 'Rutas que no dependen de nadie',
        parrafos: [
          'Con la ruta entera, `/tmp/datos.txt`, esta tarjeta no se mira. También se puede abrir la carpeta como si fuera un archivo y darle su [descriptor](comun/descriptores) a `openat`, que busca desde ella. Las dos maneras valen para cualquier hilo, esté donde esté el proceso.',
          'Con la carpeta van apuntadas la raíz desde la que se cuentan las rutas enteras y la `umask`, los permisos que se les quitan a los archivos nuevos. También son una para todos.{clone «CLONE_FS»}',
        ],
      },
    ],
  },

  'comun/manejadores': {
    apartados: [
      {
        parrafos: [
          'Una señal es un aviso con un número, y aquí está apuntado qué hace el programa cuando le llega cada una. De partida, con la 10 se acaba. Se puede cambiar por [una función del programa](caso:llega-un-aviso), y aunque la ponga un solo hilo vale para los tres.{clone «CLONE_SIGHAND»}',
        ],
      },
      {
        titulo: 'Va para el proceso y la atiende uno',
        parrafos: [
          'Cuando alguien manda la 10 al proceso 8, la función se ejecuta una vez, en un hilo. El manual dice que puede ser cualquiera de los que no la tengan bloqueada.{senales «Signal mask and pending signals»} En este Linux la mandamos trescientas veces y las trescientas le tocaron a `main`, pero como nadie lo promete no se puede contar con ello. [Si `main` la ha bloqueado](caso:main-no-la-quiere), la atiende otro. Las que no quiere cada uno están apuntadas en [su ficha](fichas).',
        ],
      },
      {
        titulo: 'Entra en mitad de cualquier cosa',
        parrafos: [
          'La función se mete entre dos instrucciones del hilo que la atiende. Si `avisa` sumara uno en [el contador](memoria/contador) y pillara a ese hilo con su propia suma a medias, se perdería una de las dos. Pasaría lo mismo en un programa con un solo hilo.',
        ],
      },
      {
        titulo: 'La que provoca un hilo es para él',
        parrafos: [
          '[Escribir en la página prohibida](caso:a-se-pasa-del-final) da la 11, y esa no se reparte. Le llega al que lo ha hecho.{senales «Signal mask and pending signals»} Pero lo que está apuntado aquí para la 11, si nadie lo cambia, es que se acabe el proceso, y eso les toca a todos.',
        ],
      },
    ],
  },

  'comun/numero': {
    apartados: [
      {
        parrafos: [
          'Desde fuera esto es un programa y tiene un número, el 8. Es lo que contesta `getpid` en cualquiera de los tres hilos,{clone «CLONE_THREAD»} lo que sale en `ps` y lo que se pone detrás de `kill` para mandarle [una señal](caso:llega-un-aviso).',
        ],
      },
      {
        titulo: 'De dónde sale el 8',
        parrafos: [
          'Cada hilo tiene otro número, en [su ficha](fichas), y todos salen de la misma lista. `main` es el 8, A el 9 y B el 10. El del proceso es el del hilo con el que empezó, así que en `main` coinciden, y en un programa con un solo hilo no se llega a ver que son dos cosas.',
        ],
      },
      {
        titulo: 'El 8 no se queda libre',
        parrafos: [
          '[Si B llama a `execve`](caso:b-llama-a-execve), los otros dos hilos desaparecen y B deja de ser el 10 y pasa a ser el 8. Hay quien conoce al proceso por ese número, empezando por su padre, y para ellos no ha cambiado nada. Y [si el que se va es `main`](caso:main-se-va), el 8 no se le puede dar a ningún otro programa mientras A y B sigan en marcha.',
        ],
      },
    ],
  },

  fichas: {
    apartados: [
      {
        parrafos: [
          'A la hora de repartir los procesadores, el núcleo mira estas fichas. Hay una por hilo, y en ella pone qué número tiene, si corre, espera turno o duerme y qué señales no quiere, con un sitio para guardar sus registros. Dos fichas del mismo proceso cuentan como si fueran de dos programas.',
        ],
      },
      {
        titulo: 'El que más hilos tiene, más se lleva',
        parrafos: [
          'Pusimos en el mismo procesador un programa con tres hilos dando vueltas y otro con uno. En unos tres segundos, el primero gastó 2069 milisegundos y el segundo, 691, así que el de tres se llevó el triple. Si los programas se lanzan desde terminales distintas, Linux reparte antes entre terminales, para que uno con muchos hilos no deje sin nada a los demás.{turnos «The autogroup feature»}',
        ],
      },
      {
        titulo: 'Uno espera y los otros siguen',
        parrafos: [
          'Que uno pueda esperar sin parar a los demás es el segundo motivo para tener hilos.{intro §26.1, p. 3} [A se duerme hasta que alguien pulse una tecla](caso:uno-espera-al-teclado), y se duerme su ficha. La de B sigue teniendo turno, y las sumas no se paran.',
        ],
      },
      {
        titulo: 'Lo que cuesta cada una',
        parrafos: [
          'En este Linux una ficha son 9920 bytes, y va con otros 16 384 de una pila que usa el núcleo cuando trabaja para ese hilo. Con cien hilos son 2 630 400 bytes, unos dos megas y medio, antes de que ninguno haya hecho nada.',
          'Ahora mismo [la de A](fichas/a) y [la de B](fichas/b) dicen que corren, y [la de `main`](fichas/main), que espera.',
        ],
      },
    ],
  },

  'fichas/a': {
    apartados: [
      {
        parrafos: [
          'En la ficha de A pone que corre, y el sitio de sus registros está vacío. Los números están en [el procesador](procesador-1), que es donde van cambiando, y una copia aquí se quedaría vieja a la primera instrucción.',
        ],
      },
      {
        titulo: 'Estar listo y estar dormido',
        parrafos: [
          '[Cuando a A se le acaba el turno](caso:con-un-solo-procesador), sus registros bajan aquí y el estado pasa a «listo». Lo único que le falta es un procesador. [`main`](fichas/main) está en «espera», y a él no se le da uno aunque sobren, porque no tendría nada que hacer con él.',
        ],
      },
      {
        titulo: 'La señal que ya tiene dueño',
        parrafos: [
          'Las señales que van para el proceso esperan en [lo común](comun/manejadores) hasta que el núcleo elige a uno, y entonces [pasan a su ficha](caso:main-no-la-quiere). [La que provoca el propio A](caso:a-se-pasa-del-final) viene aquí directamente.',
        ],
      },
      {
        titulo: 'Se tira en cuanto acaba',
        parrafos: [
          '[Al terminar A](caso:a-acaba), el núcleo no guarda su ficha para nadie. La de un proceso tiene que quedarse hasta que la lea su padre, y la de un hilo no, porque a un hilo no se le puede esperar con `wait`.{clone «CLONE_THREAD»} El que lo espera mira [la casilla](memoria/propio-a) que A tiene en su bloque.',
        ],
      },
    ],
  },

  'fichas/b': {
    apartados: [
      {
        parrafos: [
          'B es el hilo 10 y está corriendo en [el otro procesador](procesador-2). Para repartir los turnos, el núcleo lo trata igual que si fuera de otro programa, con su estado, su vez y sus señales bloqueadas.',
        ],
      },
      {
        titulo: 'Existir y no haber empezado',
        parrafos: [
          '[Al nacer](caso:como-nace-b), B pasa un rato en «listo». Tiene su pila, su bloque y sus registros, con la dirección de `suma` puesta, y no ha ejecutado nada todavía. Un hilo recién creado puede empezar en el acto o quedarse esperando,{intro §26.2, p. 3} y el programa no puede contar con ninguna de las dos cosas. [Cuando `main` no espera a nadie](caso:main-no-espera), B se acaba sin haber hecho ni una suma.',
        ],
      },
      {
        titulo: 'Una ficha que cambia de número',
        parrafos: [
          '[Si B llama a `execve`](caso:b-llama-a-execve), las otras dos se tiran y esta se queda con [el 8](comun/numero). Dentro ya no hay nada de `suma`. Los registros se ponen como los de cualquier programa que empieza.',
        ],
      },
    ],
  },

  'fichas/main': {
    apartados: [
      {
        parrafos: [
          '`main` ha creado a los otros dos y no tiene nada que hacer hasta que acaben. Se lo ha dicho al núcleo con `pthread_join`, y desde entonces no le dan turno. Preguntar una y otra vez si A ha terminado tendría ocupado un procesador para nada.',
        ],
      },
      {
        titulo: 'Cada `join` espera a uno',
        parrafos: [
          '[Cuando acaba A](caso:a-acaba), `main` se despierta, pasa a la línea siguiente y vuelve a dormirse, esta vez por B. Si B hubiera acabado antes, el segundo `join` volvería enseguida, porque ya encontraría un 0 en [su casilla](memoria/pila-b). El orden en que se los espera da igual, y el programa tarda lo que tarde el último.',
        ],
      },
      {
        titulo: 'Los hilos que nadie recoge',
        parrafos: [
          'Con el `join` se recoge también la pila del que ha acabado. Si nadie lo hace, la biblioteca no la da por libre, aunque el hilo lleve un rato muerto. Lo probamos con un tope de 200 MiB, donde caben 24 pilas, y con hilos que acababan en el acto. Sin esperar a ninguno, el 25 no nació. Esperando a cada uno antes de crear el siguiente nacieron los 2000 que pedimos. Para los que nadie va a esperar está `pthread_detach`, con el que la biblioteca recoge ella misma la pila en cuanto acaban.',
        ],
      },
      {
        titulo: 'La ficha que se queda hasta el final',
        parrafos: [
          '[Si `main` llama a `pthread_exit`](caso:main-se-va), su ficha no se puede tirar, porque lleva el número del proceso y es la que mira su padre. En ella acaba escrito cómo ha ido todo, un código si el programa ha terminado por su cuenta o [una señal](caso:a-se-pasa-del-final) si lo han cerrado.',
        ],
      },
      {
        titulo: 'Dormido y de guardia',
        parrafos: [
          'Mientras espera, a `main` le puede tocar [atender una señal](caso:llega-un-aviso). El núcleo lo despierta, él ejecuta la función y se vuelve a dormir, sin que A haya terminado.',
          'Lo que hace falta para que siga por donde iba está en la tarjeta de detrás, la de [sus registros](fichas/main/registros).',
        ],
      },
    ],
  },

  'fichas/main/registros': {
    apartados: [
      {
        parrafos: [
          'Al dormirse, `main` dejó el procesador y sus números vinieron aquí. `rip` dice que está en `join A`, `rsp` señala la última hoja de [su pila](memoria/pila-main) y `fs`, su bloque propio. En `eax` está el 202, que es el número de la llamada con la que se durmió, `futex`.',
        ],
      },
      {
        titulo: 'Duérmeme si todavía hay un 2',
        parrafos: [
          'Lo que `main` le pidió al núcleo fue que lo durmiera mientras en [la casilla de A](memoria/propio-a) hubiera un 2, y el núcleo la mira en el último momento.{futex «DESCRIPTION»} Si A hubiera acabado justo antes, encontraría un 0 y `main` no llegaría a dormirse. Sin esa comprobación, `main` esperaría un aviso que ya había pasado, y el programa no acabaría nunca.',
        ],
      },
      {
        titulo: 'Con esto basta para seguir',
        parrafos: [
          '[Cuando A acaba](caso:a-acaba), estos números van a un procesador, el que esté libre, con un 0 en `eax`, que es lo que contesta la llamada. No hay que traer nada más. La pila no se ha movido, y el contador está donde estaba, con lo que hayan sumado los otros dos.',
        ],
      },
    ],
  },
};
