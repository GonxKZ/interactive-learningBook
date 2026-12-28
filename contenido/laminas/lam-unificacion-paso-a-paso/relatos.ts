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
          'Los tres nombres que van delante de las flechas `=>`. Son todo lo que recibe la función, y en ningún sitio pone de qué tipo es cada uno.',
          'A lo que no se sabe se le pone una letra, como en un problema de matemáticas. A [f](parametros/f) le toca `t1`, a [g](parametros/g) `t2` y a [x](parametros/x) `t3`. El resto del programa irá diciendo qué hay que poner en ellas, y se puede seguir [de principio a fin](caso:del-programa-al-tipo).{milner §4.1, p. 366}',
        ],
      },
      {
        titulo: 'Una letra para cada nombre, y siempre la misma',
        parrafos: [
          'Dentro de la función, un parámetro tiene un solo tipo, aunque salga en diez sitios.{milner §2, p. 353} Si cada vez pudiera tener uno distinto, valdría `fn f => (f 1, f true)`. El día que alguien le diera la función que suma 1, se pondría a sumarle 1 a `true`.',
        ],
      },
      {
        titulo: 'Se reciben de uno en uno',
        parrafos: [
          "En ML una función recibe un solo dato. Esta recibe `f` y devuelve otra función, que recibe `g` y devuelve otra, que espera a `x`. Por eso se le puede dar solo `f` y guardar lo que salga. Con la que suma 1 queda una función de tipo `('a -> int) -> 'a -> int`, a la que todavía le faltan `g` y `x`.",
        ],
      },
      {
        titulo: 'Si no hubiera ninguno',
        parrafos: [
          'Tampoco habría letras. En `3 + 4` cada trozo dice ya lo que es, y no queda nada por averiguar.',
        ],
      },
    ],
  },

  'parametros/f': {
    apartados: [
      {
        parrafos: [
          'El primer dato, y la función que se llama la última, con lo que haya dado [g](parametros/g). Aquí todavía es un nombre suelto. Que es una función se descubre en [la llamada de fuera](llamadas/fuera), porque ahí se la usa como tal.',
          "Podría no haber sido nada en particular. En `fn f => fn g => fn x => g` nadie usa `f`, y su tipo se queda en una letra sola, `'a`.",
        ],
      },
      {
        titulo: 'Qué se le puede dar',
        parrafos: [
          'Una función que acepte lo que dé `g`. [La que hace una pareja](caso:usarla), `fn n => (n, n)`, acepta lo que sea, así que vale detrás de cualquiera. [La que suma 1](caso:al-reves-no-encajan) solo acepta enteros, y obliga a `g` a darlos.',
        ],
      },
      {
        titulo: 'Dónde acaba `t1`',
        parrafos: [
          "No llega al final. [Su igualdad](igualdades/otra) dice que es `t4 -> t5`, y en el tipo se escribe eso en su lugar. Es el trozo [`('a -> 'b)`](tipo/f).",
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: [
          "Quedaría `fn g => fn x => g x`, que es llamar a `g` y nada más. Su tipo es `('a -> 'b) -> 'a -> 'b`.",
        ],
      },
    ],
  },

  'parametros/g': {
    apartados: [
      {
        parrafos: [
          'El segundo dato, y la función que se llama la primera, con [x](parametros/x). Está en medio de los otros dos: acepta lo que es `x` y tiene que dar lo que pide [f](parametros/f).',
        ],
      },
      {
        titulo: 'Se escribe detrás y se llama delante',
        parrafos: [
          "Es la confusión de siempre con la composición. Viene de las matemáticas, donde en «el seno del logaritmo de x» lo que se calcula primero es lo que se dice después. Si el cuerpo fuera `g (f x)`, la primera sería `f`, y el tipo lo contaría: `('a -> 'b) -> ('b -> 'c) -> 'a -> 'c`.",
        ],
      },
      {
        titulo: 'Qué puede pasar al elegirla',
        parrafos: [
          'Que dé lo que `f` espera, y [todo encaje](caso:usarla).',
          'Que dé otra cosa. Las mismas dos funciones que en un orden van bien, [en el otro no](caso:al-reves-no-encajan), y se sabe antes de ejecutar nada.',
          'Que sea [la misma que `f`](caso:la-misma-dos-veces). Entonces tiene que devolver algo del tipo de lo que recibe, porque lo que da vuelve a entrar en ella.',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: ['`x` iría derecho a `f`. No habría nada que componer.'],
      },
    ],
  },

  'parametros/x': {
    apartados: [
      {
        parrafos: [
          'El dato. El programa no lo mira, no lo suma ni lo compara con nada. Lo único que hace con él es [dárselo a `g`](llamadas/dentro).',
          'Por eso su letra, `t3`, baja sola hasta [el final](tipo/x). Es el hilo que va del programa al tipo sin pasar por ninguna igualdad, porque nadie ha tenido que averiguar nada de ella.',
        ],
      },
      {
        titulo: 'Cuanto más se usa, menos cosas puede ser',
        parrafos: [
          'Basta con pedirle algo. Si a lo que sale se le suma `x`, [tiene que ser un entero](caso:sumar-al-resultado), y la función ya no sirve para una pareja ni para un booleano.',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: [
          "Se podría poner el dato a mano, como en `fn f => fn g => f (g 3)`. También tiene tipo, `('a -> 'b) -> (int -> 'a) -> 'b`, y se ve lo que se ha perdido: `g` ya solo puede recibir enteros.",
        ],
      },
    ],
  },

  llamadas: {
    apartados: [
      {
        parrafos: [
          'Los dos sitios en los que una función recibe algo. Toda la información sale de aquí. Lo que se usa como función tiene que ser una función, y tiene que aceptar lo que se le da.{milner §4.1, p. 366}',
        ],
      },
      {
        titulo: 'Qué deja cada una',
        parrafos: [
          'Una letra nueva para lo que sale, y [una igualdad](igualdades). Con tres parámetros y dos llamadas hacen falta cinco letras y dos igualdades. Si hubiera cien llamadas, serían cien.',
          'Se empieza por [la de dentro](llamadas/dentro), porque [la de fuera](llamadas/fuera) necesita saber de qué tipo es lo que le llega.',
        ],
      },
      {
        titulo: 'Una suma son dos llamadas',
        parrafos: [
          'En `x + 1`, el `+` es una función como las demás. Recibe primero `x` y luego el 1, y deja dos igualdades en las que pone `int`. Por ahí es por donde entran los enteros [cuando se suma algo](caso:sumar-al-resultado) a lo que sale.',
        ],
      },
      {
        titulo: 'Si no hubiera ninguna',
        parrafos: [
          "Nadie diría nada de las letras. Es lo que pasa en `fn x => x`, y por eso su tipo, `'a -> 'a`, vale para cualquier cosa.",
        ],
      },
    ],
  },

  'llamadas/dentro': {
    apartados: [
      {
        parrafos: [
          'Le da [x](parametros/x) a [g](parametros/g). En C se escribiría `g(x)`.',
          'De lo que devuelve `g` no se sabe nada, y hay que poder hablar de ello, así que se le pone una letra, `t4`. Fíjate en que no es el tipo de `g`, que es `t2`, ni el de `x`, que es `t3`. Es el de lo que sale.',
        ],
      },
      {
        titulo: 'Qué provoca',
        parrafos: [
          'Deja dicho que `g` recibe un `t3` y da un `t4`, que es [la primera igualdad](igualdades/una). Y le pasa ese `t4` a [la llamada de fuera](llamadas/fuera). La letra va a salir en otros cuatro sitios, y [siguiéndola](caso:seguir-a-t4) se ve cómo quedan atadas las dos funciones.',
        ],
      },
      {
        titulo: 'Qué da cuando se ejecuta',
        parrafos: [
          'Con un 4 y la que suma 1, [un 5](caso:usarla). Con un 4 y la que hace la pareja, [`(4, 4)`](caso:al-reves-no-encajan).',
        ],
      },
      {
        titulo: 'La llamada que no se puede hacer',
        parrafos: [
          'Si aquí pusiera `x x`, la función y el dato serían lo mismo, y la igualdad sería `t3 = t3 -> t4`. Al cambiar `t3` por lo que vale vuelve a salir `t3`, y así sin fin. ML rechaza los programas en los que algo se aplica a sí mismo.{milner §2, p. 356}',
        ],
      },
    ],
  },

  'llamadas/fuera': {
    apartados: [
      {
        parrafos: [
          'Le da a [f](parametros/f) lo que ha salido de [la de dentro](llamadas/dentro). Es el cuerpo entero de la función, así que lo que salga de aquí, `t5`, es [lo que devuelve el programa](tipo/sale).',
        ],
      },
      {
        titulo: 'Para qué son los paréntesis',
        parrafos: [
          "En ML las llamadas se agrupan empezando por la izquierda. Sin paréntesis, `f g x` le da a `f` la función `g`, y a lo que salga, `x`. También tiene tipo, `('a -> 'b -> 'c) -> 'a -> 'b -> 'c`, pero es otro programa.",
        ],
      },
      {
        titulo: 'Qué provoca',
        parrafos: [
          'Deja dicho que `f` recibe un `t4` y da un `t5`, [la segunda igualdad](igualdades/otra). De ese `t5` no habla nadie más, porque el programa lo devuelve como ha salido. Si [le sumara 1](caso:sumar-al-resultado), ya no sería una letra.',
        ],
      },
      {
        titulo: 'Cuando a `f` le llega algo que no puede usar',
        parrafos: [
          'Con [las dos funciones cambiadas de sitio](caso:al-reves-no-encajan) le llega una pareja, y tiene que sumarle 1. Un lenguaje que no mira los tipos se entera aquí, con el programa ya en marcha. ML no llega a ponerlo en marcha.',
        ],
      },
    ],
  },

  igualdades: {
    apartados: [
      {
        parrafos: [
          'Lo que tiene que ser verdad para que las dos [llamadas](llamadas) estén bien. Cada una ha dejado la suya: [una habla de `g`](igualdades/una) y [la otra, de `f`](igualdades/otra).',
          'Resolverlas es encontrar qué hay que poner en las letras para que los dos lados queden iguales. A eso se le llama unificar, y el método es de J. A. Robinson.{milner §4.1, p. 365}',
        ],
      },
      {
        titulo: 'Cuál de todas las soluciones',
        parrafos: [
          'Hay muchas. Si `t3`, `t4` y `t5` son `int`, las dos se cumplen, y si son `bool`, también. El método de Robinson da la que menos compromete, y cualquier otra sale de ella rellenando alguna letra.{milner §4.1, p. 365}',
        ],
      },
      {
        titulo: 'Cómo se comparan los dos lados',
        parrafos: [
          'Si uno es una letra, pasa a ser lo que haya en el otro. Es lo que ocurre en las dos de aquí.',
          'Si los dos son funciones, se comparan lo que reciben y lo que dan, cada cosa por su lado. Hace falta al [darle dos veces la misma función](caso:la-misma-dos-veces).',
          'Si uno es `int` y el otro una pareja, [no hay nada que poner](caso:al-reves-no-encajan) en ninguna letra, y el programa está mal.',
        ],
      },
      {
        titulo: 'El orden no importa',
        parrafos: [
          'Aquí se apuntan las dos y se resuelven después. Milner resuelve cada una en cuanto aparece, y llega al mismo tipo.{milner §4.1, p. 366}',
        ],
      },
      {
        titulo: 'Si no se miraran',
        parrafos: [
          'Milner cuenta cómo era en Lisp. Le pides el resto de la lista a algo que no es una lista, nadie se queja, y más tarde te encuentras sumando cosas que no tienen nada que ver. Lo caro es encontrar dónde empezó.{milner §1, p. 348}',
        ],
      },
    ],
  },

  'igualdades/una': {
    apartados: [
      {
        parrafos: [
          'Sale de [`g x`](llamadas/dentro). Se lee «`t2` es una función que recibe un `t3` y da un `t4`».',
        ],
      },
      {
        titulo: 'Qué se hace con ella',
        parrafos: [
          'A la izquierda hay una letra sola, así que basta con apuntar lo que es. Desde [ese momento](caso:del-programa-al-tipo), donde ponía `t2` se lee `t3 -> t4`, y el programa entero pasa de `t1 -> t2 -> t3 -> t5` a `t1 -> (t3 -> t4) -> t3 -> t5`.',
          'Antes de apuntarla se mira una cosa, que `t2` no esté también en el lado derecho. Si estuviera, al cambiarla volvería a salir, y no se acabaría nunca.',
        ],
      },
      {
        titulo: 'A dónde va a parar',
        parrafos: [
          "Al trozo del tipo que habla de `g`, [`('c -> 'a)`](tipo/g). El `t4` lo comparte con [la otra igualdad](igualdades/otra).",
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: [
          'Nadie habría dicho que `g` es una función. Se le podría dar al programa un 7 en su sitio, y habría que llamar al 7.',
        ],
      },
    ],
  },

  'igualdades/otra': {
    apartados: [
      {
        parrafos: [
          'Sale de [`f (g x)`](llamadas/fuera). Se lee «`t1` es una función que recibe un `t4` y da un `t5`».',
        ],
      },
      {
        titulo: 'La letra que las ata',
        parrafos: [
          'En [la primera](igualdades/una), `t4` es lo que da `g`. Aquí es lo que recibe `f`. Nadie ha escrito en ninguna parte que las dos funciones tengan que encajar. Sale de que es [la misma letra](caso:seguir-a-t4).',
        ],
      },
      {
        titulo: 'Qué se hace con ella',
        parrafos: [
          'Lo mismo que con la otra. Al poner `t4 -> t5` donde estaba `t1`, el programa es `(t4 -> t5) -> (t3 -> t4) -> t3 -> t5`. Ya no quedan igualdades y quedan tres letras, que pasan [al tipo](tipo).',
        ],
      },
      {
        titulo: 'Cuando dice más',
        parrafos: [
          'Si al resultado se le suma 1, a la derecha pone [`t4 -> int`](caso:sumar-al-resultado), y `f` ya no puede devolver cualquier cosa.',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: ['`f` podría estar esperando una pareja mientras `g` le da un entero.'],
      },
    ],
  },

  tipo: {
    apartados: [
      {
        parrafos: [
          "El tipo del programa entero, `('a -> 'b) -> ('c -> 'a) -> 'c -> 'b`. Tiene cuatro trozos, uno por cada dato y el último por lo que sale: [f](tipo/f), [g](tipo/g), [x](tipo/x) y [el resultado](tipo/sale).",
        ],
      },
      {
        titulo: 'Qué quiere decir que queden letras',
        parrafos: [
          "De `t3`, `t4` y `t5` no ha dicho nada nadie, así que pueden ser cualquier cosa. Se escriben con apóstrofo, `'c`, `'a` y `'b`, y [se rellenan al usar la función](caso:usarla). Si se le ha puesto nombre con un `let`, cada uso se lleva una copia y puede rellenarla con otros tipos.",
        ],
      },
      {
        titulo: 'Leído al revés sale el programa',
        parrafos: [
          "Solo hay una manera de conseguir un `'b`, que es llamar a `f`. Para llamarla hace falta un `'a`, que solo lo da `g`. Y `g` pide un `'c`, que solo es `x`. Lo que sale es `f (g x)`, sin haber leído el código.",
        ],
      },
      {
        titulo: 'Qué cuesta llevarlo',
        parrafos: [
          'Al ejecutar, nada. Todo esto se hace al compilar, y los datos no llevan apuntado de qué tipo son.{milner §1, p. 349}',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: [
          'Para saber qué darle a la función habría que leerla por dentro. Y quien se equivocara no se enteraría hasta [llegar a esa línea](caso:al-reves-no-encajan) con el programa en marcha.',
        ],
      },
    ],
  },

  'tipo/f': {
    apartados: [
      {
        parrafos: [
          "Lo que tiene que ser el primer dato, una función de `'a` en `'b`. Era `t1`, y en su sitio se ha puesto lo que decía [su igualdad](igualdades/otra), `t4 -> t5`, con los nombres nuevos.",
        ],
      },
      {
        titulo: 'Por qué lleva paréntesis',
        parrafos: [
          "Las flechas se agrupan por la derecha. `'a -> 'b -> 'c` recibe dos datos, uno detrás de otro. `('a -> 'b) -> 'c` recibe uno, y es una función. Si quitas estos, el programa estaría pidiendo un `'a` y un `'b` sueltos.",
        ],
      },
      {
        titulo: 'Qué pasa al rellenarlo',
        parrafos: [
          "Con [la que hace la pareja](caso:usarla), `'b` pasa a ser `'a * 'a`. Todavía no se sabe de qué será la pareja, y ya se sabe que es una pareja. Un tipo se puede ir sabiendo por partes.",
          "Con [la que suma 1](caso:al-reves-no-encajan), las dos letras son `int`. Como la `'a` está también en [el trozo de `g`](tipo/g), `g` queda obligada a dar un entero antes de saber cuál es.",
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: ['No se sabría que el primer dato tiene que ser una función, ni cuál le vale.'],
      },
    ],
  },

  'tipo/g': {
    apartados: [
      {
        parrafos: [
          "Lo que tiene que ser el segundo, una función de `'c` en `'a`. Esa `'a` es la que recibe [f](tipo/f). El hilo que las une es [el `t4` de antes](caso:seguir-a-t4).",
        ],
      },
      {
        titulo: 'Qué comprueba y qué no',
        parrafos: [
          'Comprueba que lo que sale de una sea del tipo que entra en la otra. No comprueba que tenga sentido. Si `g` da metros y `f` espera kilos, y para el programa los dos son `int`, pasa.',
        ],
      },
      {
        titulo: 'Cuando no coinciden',
        parrafos: [
          "Con [la que hace la pareja en este sitio](caso:al-reves-no-encajan) y la que suma 1 en el otro, `'a` tendría que ser a la vez una pareja y un `int`. El programa se rechaza entero, aunque las dos funciones estén bien cada una por su lado.",
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: [
          'Se podrían componer dos funciones que no encajan. Al ejecutarlo con un 4, lo que se ve es otra cosa y en otro sitio: «se ha sumado (4, 4), que no es un entero».',
        ],
      },
    ],
  },

  'tipo/x': {
    apartados: [
      {
        parrafos: [
          'El tercer dato. Era `t3` y sigue siendo una letra, porque el programa solo hace una cosa con él, [dárselo a `g`](parametros/x).',
        ],
      },
      {
        titulo: 'Lo que promete esa letra',
        parrafos: [
          "Que la función no mira lo que le han dado. No podría sumarlo ni compararlo, porque no sabe qué es. Quien va a usarla se entera de eso leyendo dos caracteres, `'c`, y no necesita ver el código.",
        ],
      },
      {
        titulo: 'En qué se convierte',
        parrafos: [
          'En lo que pida `g`. Con [la que suma 1](caso:usarla) es un `int`, y el dato puede ser un 4. Si [las dos funciones son la misma](caso:la-misma-dos-veces), acaba siendo la misma letra que el resultado. Y si el programa [lo suma](caso:sumar-al-resultado), es `int` ya desde la definición y no hay quien lo cambie.',
        ],
      },
      {
        titulo: 'Si no pudiera ser una letra',
        parrafos: [
          'Habría que escribir la función una vez para los enteros, otra para los booleanos, otra para las parejas de enteros, y así con cada tipo que se le ocurra a alguien. Todas serían iguales por dentro.',
        ],
      },
    ],
  },

  'tipo/sale': {
    apartados: [
      {
        parrafos: [
          'Lo que devuelve, que es lo mismo que dé [f](tipo/f). Era `t5`. El programa no lo toca, así que no ha dicho nada de ello.',
        ],
      },
      {
        titulo: 'Puede no parecerse a lo que entra',
        parrafos: [
          'Aquí [entra un 4 y sale una pareja](caso:usarla). Por eso tiene una letra propia. Las dos son la misma solo cuando [`f` y `g` son la misma función](caso:la-misma-dos-veces).',
        ],
      },
      {
        titulo: 'Cuándo deja de ser una letra',
        parrafos: [
          'En cuanto se hace algo con él. Con [un `+ 1` detrás](caso:sumar-al-resultado) es `int`, y `f` ya no puede devolver otra cosa.',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: [
          'Se sabría qué darle a la función y no qué hacer con lo que devuelve. Y quien la llama es otro trozo de programa, que también tiene que comprobarse. Lo que sale de aquí es lo que entra en la llamada siguiente.',
        ],
      },
    ],
  },
};
