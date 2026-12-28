/**
 * Lo que se lee de cada trozo del programa y de su tipo. Los tipos y los errores que se citan son los que dan
 * `ejemplos/inferencia/w` y el motor de `ins-algoritmo-w`, y una prueba los vuelve a calcular.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  milner: '05-1978-milner-theory-of-type-polymorphism',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  parametros: {
    apartados: [
      {
        parrafos: [
          'Los tres nombres que van delante de las flechas `=>` son todo lo que recibe la función. En C o en Java habría que escribir al lado de cada uno de qué tipo es. En ML no lo pone en ningún sitio, y aun así el compilador va a saberlo antes de ejecutar nada.',
          'Empieza como se empieza un problema de matemáticas, poniéndole una letra a lo que no se sabe. A [`f`](parametros/f) le toca `t1`, a [`g`](parametros/g) `t2` y a [`x`](parametros/x) `t3`, y será el resto del programa el que vaya diciendo qué hay que poner en cada una. Se puede seguir [de principio a fin](caso:del-programa-al-tipo).{milner §4.1, p. 366}',
        ],
      },
      {
        titulo: 'Una letra para cada nombre, y siempre la misma',
        parrafos: [
          'Aunque un parámetro salga en diez sitios dentro de la función, en los diez es del mismo tipo.{milner §2, p. 353} Si pudiera ser de uno distinto cada vez habría que dar por buena `fn f => (f 1, f true)`, y el día que alguien le pasara la función que suma 1 se pondría a sumarle 1 a `true`.',
        ],
      },
      {
        titulo: 'Se reciben de uno en uno',
        parrafos: [
          "En ML una función recibe un solo dato. Esta recibe `f` y lo que devuelve es otra función, que recibe `g` y devuelve una tercera, que se queda esperando a `x`. Parece un rodeo, pero gracias a eso se le puede dar solo `f` y guardar lo que salga para más tarde. Con la que suma 1 lo que se guarda es una función de tipo `('a -> int) -> 'a -> int`, a la que todavía le faltan `g` y `x`.",
        ],
      },
      {
        titulo: 'Un programa sin letras',
        parrafos: [
          'En `3 + 4` no hay ningún parámetro y cada trozo dice ya lo que es, así que no queda nada por averiguar. Las letras aparecen en cuanto hay un nombre al que le va a dar valor otro, más tarde y en otra línea.',
        ],
      },
    ],
  },

  'parametros/f': {
    apartados: [
      {
        parrafos: [
          "Que `f` es una función no se sabe todavía. Se descubre en [la llamada de fuera](llamadas/fuera), porque allí el programa la usa como se usan las funciones, con un dato detrás. Si nadie la usara, como en `fn f => fn g => fn x => g`, no habría de dónde sacarlo y su tipo se quedaría en una letra suelta, `'a`.",
          'Se escribe la primera y se llama la última, con lo que haya dado [`g`](parametros/g).',
        ],
      },
      {
        titulo: 'La que hace parejas y la que suma 1',
        parrafos: [
          'En el sitio de `f` vale cualquier función que acepte lo que dé `g`. [La que hace una pareja](caso:usarla), `fn n => (n, n)`, acepta lo que sea y por eso puede ir detrás de todas, mientras que [la que suma 1](caso:al-reves-no-encajan) solo acepta enteros y obliga a `g` a darlos.',
        ],
      },
      {
        titulo: '`t1` no llega al final',
        parrafos: [
          "Esa letra se queda por el camino, porque [su igualdad](igualdades/otra) dice que es `t4 -> t5` y al escribir el tipo se pone eso en su lugar. De ahí sale el primer trozo, [`('a -> 'b)`](tipo/f).",
        ],
      },
      {
        titulo: 'Ya no se compone nada',
        parrafos: [
          "Sin `f` el programa sería `fn g => fn x => g x`, que llama a `g` y devuelve lo que salga. Su tipo es `('a -> 'b) -> 'a -> 'b`, y de componer dos funciones ya no queda nada.",
        ],
      },
    ],
  },

  'parametros/g': {
    apartados: [
      {
        parrafos: [
          "Se escribe detrás de `f` y se llama delante, y ese cambio de orden es la confusión de siempre con la composición. Viene de las matemáticas, donde en «el seno del logaritmo de x» lo que se calcula primero es lo que se dice después. Si el cuerpo fuera `g (f x)` la primera sería `f`, y el tipo lo contaría, porque pasaría a ser `('a -> 'b) -> ('b -> 'c) -> 'a -> 'c`.",
          'Está en medio de los otros dos. Tiene que aceptar lo que sea [`x`](parametros/x) y tiene que dar lo que pida [`f`](parametros/f).',
        ],
      },
      {
        titulo: 'Bien elegida, mal elegida y repetida',
        parrafos: [
          'Si da lo que `f` espera, [todo encaja](caso:usarla). Para que no encaje basta con [cambiar de sitio las mismas dos funciones](caso:al-reves-no-encajan), que en un orden van bien y en el otro no, y de eso se entera el compilador antes de ejecutar nada.',
          'También puede ser [la misma que `f`](caso:la-misma-dos-veces). Nadie lo impide, aunque entonces lo que da vuelve a entrar en ella, y tiene que ser del mismo tipo que lo que recibe.',
        ],
      },
      {
        titulo: 'Hacen falta dos para componer',
        parrafos: [
          'Sin `g` el dato iría derecho a `f`, que es llamar a una función como se ha hecho siempre. La dificultad empieza cuando lo que da una le tiene que servir a la otra.',
        ],
      },
    ],
  },

  'parametros/x': {
    apartados: [
      {
        parrafos: [
          'El programa no mira este dato, ni lo suma, ni lo compara con nada. Lo único que hace con él es [dárselo a `g`](llamadas/dentro), y por eso su letra, `t3`, llega [al final](tipo/x) tal como salió. Está escrita en la primera igualdad, pero ninguna de las dos dice qué es. En el dibujo es el hilo que va derecho del programa al tipo.',
        ],
      },
      {
        titulo: 'Cuanto más se usa, menos cosas puede ser',
        parrafos: [
          'Basta con pedirle algo para comprometerlo. Si a lo que sale se le suma `x`, [tiene que ser un entero](caso:sumar-al-resultado), y la misma función que antes servía para parejas y para booleanos ya solo sirve para números.',
        ],
      },
      {
        titulo: 'Un 3 escrito a mano',
        parrafos: [
          "También se puede escribir `fn f => fn g => f (g 3)`, sin `x`, y tiene tipo, `('a -> 'b) -> (int -> 'a) -> 'b`. Al ponerlo al lado del otro se ve lo que se ha perdido, porque donde había una letra pone `int` y la `g` que se elija tiene que aceptar enteros.",
        ],
      },
    ],
  },

  llamadas: {
    apartados: [
      {
        parrafos: [
          'De los tres nombres no se sabía nada, y todo lo que se va a averiguar sale de estos dos sitios. En cada uno hay algo escrito delante de otra cosa, y eso obliga a que lo de delante sea una función y a que acepte lo que lleva detrás.{milner §4.1, p. 366}',
        ],
      },
      {
        titulo: 'Cinco letras y dos igualdades',
        parrafos: [
          'Cada llamada necesita una letra nueva, para poder hablar de lo que sale de ella, y deja [una igualdad](igualdades). Con tres parámetros y dos llamadas son cinco letras y dos igualdades, y la cuenta sigue así por grande que sea el programa. Cien llamadas dejarían cien.',
          'Se empieza por [la de dentro](llamadas/dentro), porque para decir qué recibe [la de fuera](llamadas/fuera) hay que saber antes de qué tipo es lo que le llega.',
        ],
      },
      {
        titulo: 'El `+` también es una llamada',
        parrafos: [
          'En `x + 1` la función es la suma, y aquí recibe los datos de uno en uno, como las demás. Primero `x` y después el 1, así que son dos llamadas y dejan dos igualdades. En las dos pone ya `int`, y por ahí entran los enteros en el tipo [cuando se suma algo](caso:sumar-al-resultado) a lo que sale. En el ML de verdad el `+` recibe los dos números a la vez, en una pareja, y el tipo acaba siendo el mismo.',
        ],
      },
      {
        titulo: 'Donde no se llama a nadie',
        parrafos: [
          "En `fn x => x` no hay ninguna llamada, así que de `x` no dice nada nadie. Su tipo es `'a -> 'a` y vale para cualquier cosa, que es lo que se espera de una función que devuelve lo que le dan.",
        ],
      },
    ],
  },

  'llamadas/dentro': {
    apartados: [
      {
        parrafos: [
          'Le da [`x`](parametros/x) a [`g`](parametros/g). En C se escribiría `g(x)`, y el compilador miraría en la declaración de `g` qué es lo que devuelve. Aquí no hay ninguna declaración que mirar, así que a lo que salga se le pone otra letra, `t4`.',
          'Es fácil confundirla con las que ya había. `t2` es la función, `t3` es lo que entra y `t4`, lo que sale.',
        ],
      },
      {
        titulo: 'La misma letra en cinco sitios',
        parrafos: [
          'De aquí sale dicho que `g` recibe un `t3` y da un `t4`, que es [la primera igualdad](igualdades/una). El `t4` pasa además a [la llamada de fuera](llamadas/fuera) y de ella a otras partes. [Siguiéndolo](caso:seguir-a-t4) se ve cómo quedan atadas las dos funciones sin que nadie lo haya escrito.',
        ],
      },
      {
        titulo: 'Con un 4 de verdad',
        parrafos: [
          'Si `g` es la que suma 1, sale [un 5](caso:usarla). Si es la que hace la pareja sale [`(4, 4)`](caso:al-reves-no-encajan), y la que lo recibe es `f`, que tendrá que saber qué hacer con una pareja.',
        ],
      },
      {
        titulo: 'Algo que se aplica a sí mismo',
        parrafos: [
          'Si aquí pusiera `x x`, la función y el dato serían lo mismo y la igualdad diría `t3 = t3 -> t4`. Al cambiar `t3` por lo que vale vuelve a salir `t3`, y así sin fin, de modo que ML rechaza los programas que hacen eso.{milner §2, p. 356}',
        ],
      },
    ],
  },

  'llamadas/fuera': {
    apartados: [
      {
        parrafos: [
          'A [`f`](parametros/f) le llega lo que ha salido de [la de dentro](llamadas/dentro). Como esta llamada es el cuerpo entero de la función, lo que salga de aquí, `t5`, es también [lo que devuelve el programa](tipo/sale).',
        ],
      },
      {
        titulo: 'Sin los paréntesis es otro programa',
        parrafos: [
          "En ML las llamadas se agrupan empezando por la izquierda, así que `f g x` le da a `f` la función `g` y a lo que salga, `x`. No es ningún error y tiene su tipo, `('a -> 'b -> 'c) -> 'a -> 'b -> 'c`. En él es `f` la que recibe dos datos, uno detrás de otro, y ya no se compone nada.",
        ],
      },
      {
        titulo: '`t5` se queda como ha salido',
        parrafos: [
          'Aquí queda dicho que `f` recibe un `t4` y da un `t5`, que es [la segunda igualdad](igualdades/otra). De ese `t5` no vuelve a hablar nadie, porque el programa lo devuelve sin tocarlo. Con [un `+ 1` detrás](caso:sumar-al-resultado) tendría que ser un número y ya no habría letra.',
        ],
      },
      {
        titulo: 'Donde se nota que no encajaban',
        parrafos: [
          'Con [las dos funciones cambiadas de sitio](caso:al-reves-no-encajan), a `f` le llega una pareja y tiene que sumarle 1. Un lenguaje que no mira los tipos se entera en este punto, con el programa ya en marcha, mientras que ML no llega a ponerlo en marcha.',
        ],
      },
    ],
  },

  igualdades: {
    apartados: [
      {
        parrafos: [
          'Las dos tienen que ser verdad para que las [llamadas](llamadas) estén bien. [Una habla de `g`](igualdades/una) y [la otra, de `f`](igualdades/otra), y resolverlas es encontrar qué hay que poner en las letras para que los dos lados queden iguales. A eso se le llama unificar, y el método es de J. A. Robinson.{milner §4.1, p. 365}',
        ],
      },
      {
        titulo: 'De todas las soluciones, la que menos compromete',
        parrafos: [
          'Si `t3`, `t4` y `t5` son `int`, las dos igualdades se cumplen, y si son `bool` también. Pero quedarse con una de esas sería decir de la función algo que nadie ha pedido. El método de Robinson da la que deja libre todo lo que puede, y cualquier otra sale de ella rellenando alguna letra.{milner §4.1, p. 365}',
        ],
      },
      {
        titulo: 'Comparar los dos lados',
        parrafos: [
          'Cuando uno es una letra, pasa a ser lo que haya en el otro, y es lo que ocurre en las dos de aquí. Cuando los dos son funciones se comparan por partes, lo que reciben con lo que reciben y lo que dan con lo que dan, y eso hace falta al [darle dos veces la misma función](caso:la-misma-dos-veces). Y si uno es `int` y el otro una pareja [no hay nada que poner](caso:al-reves-no-encajan) en ninguna letra, así que el programa está mal.',
        ],
      },
      {
        titulo: 'Da igual el orden',
        parrafos: [
          'Aquí se apuntan las dos y se resuelven después, para poder mirarlas. Milner resuelve cada una en cuanto aparece y llega al mismo tipo.{milner §4.1, p. 366}',
        ],
      },
      {
        titulo: 'Sin nadie que mire los tipos',
        parrafos: [
          'En Lisp le pides el resto de la lista a algo que no es una lista, nadie se queja, y más tarde te encuentras sumando cosas que no tienen nada que ver. Lo caro, cuenta Milner, es encontrar dónde empezó.{milner §1, p. 348}',
        ],
      },
    ],
  },

  'igualdades/una': {
    apartados: [
      {
        parrafos: [
          'Se lee «`t2` es una función que recibe un `t3` y da un `t4`», y es lo que ha dejado dicho [`g x`](llamadas/dentro) puesto como una ecuación.',
        ],
      },
      {
        titulo: 'Cambiar `t2` en todas partes',
        parrafos: [
          'A la izquierda hay una letra sola, así que no hay nada que pensar y basta con apuntar lo que es. Desde [ese momento](caso:del-programa-al-tipo), donde ponía `t2` se lee `t3 -> t4`, y el programa entero pasa de `t1 -> t2 -> t3 -> t5` a `t1 -> (t3 -> t4) -> t3 -> t5`.',
          'Antes de apuntarla se mira que `t2` no esté también en el lado derecho, porque al cambiarla volvería a salir y no se acabaría nunca.',
        ],
      },
      {
        titulo: 'Acaba siendo el trozo de `g`',
        parrafos: [
          "Con los nombres nuevos, el lado derecho es [`('c -> 'a)`](tipo/g). El `t4` lo comparte con [la otra igualdad](igualdades/otra), y por eso en el tipo hay dos `'a`.",
        ],
      },
      {
        titulo: 'Un 7 en lugar de una función',
        parrafos: [
          'Sin esta igualdad nadie habría dicho que `g` es una función. Se le podría dar al programa un 7 en su sitio, y al ejecutarlo habría que llamar al 7.',
        ],
      },
    ],
  },

  'igualdades/otra': {
    apartados: [
      {
        parrafos: [
          'Sale de [`f (g x)`](llamadas/fuera), y dice que `t1` es una función que recibe un `t4` y da un `t5`. Lo interesante es el `t4`, que está también en [la primera](igualdades/una). Allí es lo que da `g` y aquí es lo que recibe `f`.',
          'Nadie ha escrito en ninguna parte que las dos funciones tengan que encajar, y ya es obligatorio, porque [la letra es la misma](caso:seguir-a-t4).',
        ],
      },
      {
        titulo: 'Las tres letras que sobreviven',
        parrafos: [
          'Esta se resuelve igual que la otra, y al poner `t4 -> t5` donde estaba `t1` el programa es `(t4 -> t5) -> (t3 -> t4) -> t3 -> t5`. Ya no quedan igualdades y quedan tres letras de las que nadie ha dicho nada, que son las que pasan [al tipo](tipo).',
        ],
      },
      {
        titulo: 'Un `int` donde había una letra',
        parrafos: [
          'Si al resultado se le suma 1, a la derecha pone [`t4 -> int`](caso:sumar-al-resultado), y la `f` que se elija ya no puede devolver cualquier cosa.',
        ],
      },
      {
        titulo: 'Un entero donde se esperaba una pareja',
        parrafos: [
          'Sin esta igualdad cada función iría por su lado. `f` podría estar esperando una pareja mientras `g` le da un entero, y el compilador no tendría nada que objetar.',
        ],
      },
    ],
  },

  tipo: {
    apartados: [
      {
        parrafos: [
          "Cuando ya no queda nada por averiguar se escribe el resultado, `('a -> 'b) -> ('c -> 'a) -> 'c -> 'b`. Tiene un trozo por cada dato y uno más por lo que sale, que son [`f`](tipo/f), [`g`](tipo/g), [`x`](tipo/x) y [el resultado](tipo/sale).",
        ],
      },
      {
        titulo: 'Las letras que quedan',
        parrafos: [
          "De `t3`, `t4` y `t5` no ha dicho nada nadie, así que pueden ser cualquier cosa. En ML se escriben con apóstrofo, `'c`, `'a` y `'b`, y [se rellenan al usar la función](caso:usarla). Si se le ha puesto nombre con un `let`, cada uso se lleva una copia de las letras, y por eso la misma función sirve en una línea para enteros y en la siguiente para parejas.",
        ],
      },
      {
        titulo: 'Leído al revés sale el programa',
        parrafos: [
          "Suponiendo que la función acabe, solo hay una manera de conseguir un `'b`, que es llamar a `f`. Para llamarla hace falta un `'a`, que solo lo da `g`, y `g` pide un `'c`, que solo es `x`. Lo que sale es `f (g x)`, sin haber leído el código.",
        ],
      },
      {
        titulo: 'Al ejecutar no cuesta nada',
        parrafos: [
          'Todo esto lo hace el compilador, y cuando el programa corre los datos no llevan apuntado de qué tipo son.{milner §1, p. 349}',
        ],
      },
      {
        titulo: 'Usarla sin haberla leído',
        parrafos: [
          'Quien solo quiere llamar a la función mira su tipo y ya sabe qué tiene que darle. Si no lo hubiera tendría que leerla por dentro, y si se equivocara no se enteraría hasta [llegar a esa línea](caso:al-reves-no-encajan) con el programa en marcha.',
        ],
      },
    ],
  },

  'tipo/f': {
    apartados: [
      {
        parrafos: [
          "El primer dato tiene que ser una función de `'a` en `'b`. Aquí ponía `t1`, y en su sitio se ha copiado lo que decía [su igualdad](igualdades/otra), `t4 -> t5`, con los nombres nuevos.",
        ],
      },
      {
        titulo: 'Los paréntesis cambian lo que se pide',
        parrafos: [
          "Las flechas se agrupan por la derecha. `'a -> 'b -> 'c` recibe dos datos, uno detrás de otro, y `('a -> 'b) -> 'c` recibe uno solo, que es una función. Si quitas estos, el programa estaría pidiendo un `'a` y un `'b` sueltos.",
        ],
      },
      {
        titulo: 'Un tipo se puede saber a medias',
        parrafos: [
          "Con [la que hace la pareja](caso:usarla), `'b` pasa a ser `'a * 'a`. De qué será la pareja no se sabe todavía, y ya se sabe que es una pareja.",
          "Con [la que suma 1](caso:al-reves-no-encajan) las dos letras quedan en `int` de golpe. Y como la `'a` está también en [el trozo de `g`](tipo/g), `g` tiene que dar un entero aunque nadie haya dicho aún qué función va a ser.",
        ],
      },
      {
        titulo: 'Lo que este trozo no cuenta',
        parrafos: [
          'Aquí pone que `f` es una función, qué recibe y qué da. Para qué la va a usar el programa no lo pone, y quien tenga que darle una no necesita saberlo.',
        ],
      },
    ],
  },

  'tipo/g': {
    apartados: [
      {
        parrafos: [
          "El segundo dato es una función de `'c` en `'a`, y esa `'a` es la que recibe [`f`](tipo/f). El hilo que las une es [el `t4` de antes](caso:seguir-a-t4) con otro nombre.",
        ],
      },
      {
        titulo: 'Metros y kilos',
        parrafos: [
          'Se comprueba que el tipo que sale de una sea el que entra en la otra, y eso no quiere decir que la cuenta tenga sentido. Si `g` da metros, `f` espera kilos y para el programa los dos son `int`, pasa sin una queja.',
        ],
      },
      {
        titulo: 'Dos funciones buenas que no se pueden juntar',
        parrafos: [
          "Con [la que hace la pareja en este sitio](caso:al-reves-no-encajan) y la que suma 1 en el otro, `'a` tendría que ser a la vez una pareja y un `int`. El programa se rechaza entero, aunque cada una esté bien por su lado.",
          'Si nadie lo mirara, al ejecutarlo con un 4 el mensaje sería «se ha sumado (4, 4), que no es un entero». Habla de una suma que está bien escrita y sale en otra línea, y de que las dos funciones van cambiadas no dice nada.',
        ],
      },
    ],
  },

  'tipo/x': {
    apartados: [
      {
        parrafos: [
          'Era `t3` y sigue siendo una letra, porque el programa solo hace una cosa con este dato, [dárselo a `g`](parametros/x).',
        ],
      },
      {
        titulo: 'Lo que promete esa letra',
        parrafos: [
          "Una letra aquí quiere decir que la función no mira lo que le han dado. No podría sumarlo ni compararlo, porque no sabe qué es, y quien va a usarla se entera de eso leyendo dos caracteres, `'c`, sin ver el código.",
        ],
      },
      {
        titulo: 'Acaba siendo lo que pida `g`',
        parrafos: [
          'Con [la que suma 1](caso:usarla) es un `int`, y el dato puede ser un 4. Si [las dos funciones son la misma](caso:la-misma-dos-veces), termina siendo la misma letra que el resultado. Y si el programa [lo suma](caso:sumar-al-resultado) es `int` ya desde la definición, y no hay quien lo cambie.',
        ],
      },
      {
        titulo: 'Una función para cada tipo',
        parrafos: [
          'Si aquí no pudiera ir una letra habría que escribir la función muchas veces, una para los enteros, otra para los booleanos, otra para las parejas de enteros, y así con cada tipo que se le ocurra a alguien, todas iguales por dentro.',
        ],
      },
    ],
  },

  'tipo/sale': {
    apartados: [
      {
        parrafos: [
          'La función devuelve lo que haya dado [`f`](tipo/f), tal como ha salido. El programa no lo toca, y por eso `t5` llega hasta aquí sin que nadie haya dicho nada de ella.',
        ],
      },
      {
        titulo: 'Entra un 4 y sale una pareja',
        parrafos: [
          'Que lo que sale no se parezca a lo que entra es [de lo más normal](caso:usarla), y por eso tiene una letra propia. Hay un caso en el que las dos están obligadas a ser la misma, y es cuando [`f` y `g` son la misma función](caso:la-misma-dos-veces), porque lo que da la primera vez es lo que recibe la segunda.',
        ],
      },
      {
        titulo: 'Un `+ 1` lo decide',
        parrafos: [
          'En cuanto se hace algo con el resultado deja de ser una letra. Con [un `+ 1` detrás](caso:sumar-al-resultado) es `int`, y ya no sirve una `f` que devuelva otra cosa.',
        ],
      },
      {
        titulo: 'Lo que recibe quien la llama',
        parrafos: [
          'El que llama es otro trozo de programa, que también hay que comprobar. Este tipo le dice qué le van a devolver, y con eso empieza la misma cuenta en la llamada siguiente. Si faltara, se sabría qué darle a la función y no qué hacer con lo que sale.',
        ],
      },
    ],
  },
};
