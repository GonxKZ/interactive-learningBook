/**
 * Lo que se lee de cada pieza. A quién se llama en cada situación, y qué contesta el compilador cuando no puede, está
 * grabado en `ejemplos/especializar-y-sobrecargar/embudo`, con GCC y con Clang.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  norma: '07-spec-2023-wg21-cpp23-n4950',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  llamada: {
    apartados: [
      {
        parrafos: [
          'Es la línea `enviar(carta)`, escrita en `main`, donde `carta` es una `correo::Carta` de tres páginas. En el programa hay cuatro funciones que se llaman `enviar`, y de ellas se va a ejecutar una.',
          'Escogerla es cosa del compilador, que en el dibujo va de atrás adelante en tres pasadas: [reúne las que se llaman así](candidatas), [aparta las que no pueden](viables) con lo que se les da y, de las demás, [se queda con la mejor](mejor).{norma §12.2.1, párr. 2} [Con la carta](caso:una-carta) quedan cuatro, luego dos y luego una.',
        ],
      },
      {
        titulo: 'Con un solo nombre no hay que recordar cuatro',
        parrafos: [
          'Para quien escribe el programa, las cuatro hacen lo mismo, que es enviar algo. Si cada una necesitara un nombre distinto habría que saberse cuál va con cada tipo, `enviar_carta`, `enviar_texto` y `enviar_numero`, y dentro de una plantilla no se podría escribir ninguno, porque allí el tipo todavía no se sabe. Llamándose igual, de escoger se encarga el compilador. A tener varias funciones con el mismo nombre se le llama sobrecargarlo.',
        ],
      },
      {
        titulo: 'Solo cuentan cuántos argumentos hay y de qué tipo son',
        parrafos: [
          'Que la carta tenga tres páginas o trescientas no cambia nada, y tampoco lo que se vaya a hacer después con lo que devuelva la función.',
          'En cambio, con [un 7](caso:con-un-siete), con [un texto entre comillas](caso:con-un-texto) o con [la carta y un 3](caso:con-copias), la línea se escribe casi igual y se llama a otra.',
        ],
      },
      {
        titulo: 'Al ejecutar no cuesta nada',
        parrafos: [
          'La elección se hace al compilar, y en el ejecutable queda una llamada a la función elegida, la misma que si las cuatro se llamaran distinto y se hubiera escrito el nombre de esa. Quien lo paga es el compilador, que tiene que mirarlas todas en cada llamada.',
        ],
      },
    ],
  },

  candidatas: {
    apartados: [
      {
        parrafos: [
          'Las funciones que se llaman `enviar` y que se encuentran desde [la llamada](llamada). Se reúnen por el nombre y nadie pregunta todavía si les sirve una carta, así que también está en la lista la de textos.{norma §12.2.2.2.2, párr. 3}',
        ],
      },
      {
        titulo: 'Se buscan en dos sitios',
        parrafos: [
          'Una búsqueda mira alrededor de la línea, que está en el espacio global, y encuentra [la de números](candidatas/numero) y [la de textos](candidatas/texto). La otra va a donde se declaró el tipo de la carta, que es `correo`, y trae [las dos que hay allí](candidatas/carta). El capítulo «Nombres que dependen» las sigue sitio por sitio.',
        ],
      },
      {
        titulo: 'Lo que no está en la lista no puede ganar',
        parrafos: [
          'Con [`::enviar(carta)`](caso:la-de-fuera) solo se mira en el espacio global. La función hecha para cartas existe y encaja del todo, pero se llama a la de números, que envía un 3, y el compilador no dice nada porque a la otra no la ha visto.',
        ],
      },
      {
        titulo: 'Las plantillas entran ya rellenas',
        parrafos: [
          'Una plantilla no es una función y no se puede poner en la lista tal cual, así que primero se averigua qué tiene que ser `T`. [Si sale](caso:una-plantilla-que-empata), entra una función como las demás, con `Carta` en el sitio de la `T`. [Si no sale](caso:una-plantilla-que-no-entra), no entra nada y nadie avisa.{norma §13.10.4, párr. 1}',
        ],
      },
    ],
  },

  'candidatas/numero': {
    apartados: [
      {
        parrafos: [
          'Pide un `int`, y una carta no es un número. Aun así entra en la lista, porque en esta pasada solo cuenta el nombre, y está en el espacio global, igual que [la llamada](llamada), donde se la encuentra enseguida. Si puede recibir una carta se verá [en la pasada siguiente](viables/numero).',
        ],
      },
      {
        titulo: 'Una función demasiado dispuesta',
        parrafos: [
          'Las que piden un número o un `bool` se quedan con llamadas que no eran para ellas, porque muchas cosas se convierten en un número. [Una para `bool`](caso:con-un-bool) puesta en este sitio se lleva los textos, y el porqué está en [cómo le llegan](viables/numero).',
        ],
      },
      {
        titulo: 'Para ver los desempates',
        parrafos: [
          'Con la carta no hacen falta. Si aquí se pone [una plantilla para punteros](caso:dos-plantillas) o [una que solo admita enteros](caso:la-que-exige-mas), se llega a ellos, y se ve para qué sirve [cada uno](empate).',
        ],
      },
    ],
  },

  'candidatas/texto': {
    apartados: [
      {
        parrafos: [
          'Está al lado de [la de números](candidatas/numero) y la encuentra la misma búsqueda. Pide un `std::string const&`, que es un texto ajeno que promete no cambiar, y gracias a eso no hay que copiarlo y se le puede dar también uno recién hecho, como pasa [con `"hola"`](caso:con-un-texto).',
        ],
      },
      {
        titulo: 'Cuatro sustitutas y cuatro finales',
        parrafos: [
          'Con la carta no pinta nada, así que es un buen sitio para probar. [Una plantilla con `T const&`](caso:una-plantilla-que-empata) empata con la de cartas y pierde, pero [con `T&`](caso:una-plantilla-que-gana), sin el `const`, gana. [Una para vectores](caso:una-plantilla-que-no-entra) ni siquiera entra en la lista, y [una con puntos suspensivos](caso:con-puntos-suspensivos) entra y queda la última. Ninguna de las cuatro habla de cartas, y en las piezas de delante se ve por qué cada una acaba en un sitio distinto.',
        ],
      },
    ],
  },

  'candidatas/carta': {
    apartados: [
      {
        parrafos: [
          'Está en `correo`, y eso que la llamada no nombra `correo` por ninguna parte. Se la encuentra por el tipo de la carta, porque `Carta` se declaró allí y lo que se da para enviar dice en qué otro sitio hay que mirar. [Un 7](caso:con-un-siete) no dice nada, y entonces ni esta ni [su vecina](candidatas/copias) entran en la lista.',
        ],
      },
      {
        titulo: 'Junto al tipo se la encuentra desde cualquier parte',
        parrafos: [
          'Quien hace `Carta` sabe cómo se envía una, así que deja la función a su lado, en el mismo espacio de nombres. Después, a quien escriba `enviar(carta)` en otro archivo y en otro espacio de nombres le llega la buena sin tener que decir de dónde es.',
        ],
      },
      {
        titulo: 'Borrarla no la quita de aquí',
        parrafos: [
          'Con [`= delete` detrás](caso:la-mejor-borrada) la función está prohibida, pero sigue teniendo nombre y sigue en la lista. Que esté prohibida [se mira al final](despues).',
        ],
      },
    ],
  },

  'candidatas/copias': {
    apartados: [
      {
        parrafos: [
          'Pide dos cosas, la carta y cuántas copias se quieren, y [la llamada](llamada) solo da una. Entra igual, porque está en `correo` como [la anterior](candidatas/carta) y lo de contar argumentos viene [después](viables/copias).',
        ],
      },
      {
        titulo: 'La sencilla y la que pide un dato más',
        parrafos: [
          'Es muy corriente tener las dos. Con [la carta y un 3](caso:con-copias) nadie duda de cuál se quiere, porque a cada una le toca un número distinto de argumentos.',
        ],
      },
      {
        titulo: 'Un valor por defecto que estorba',
        parrafos: [
          'Con [`int copias = 1`](caso:un-valor-por-defecto) se la puede llamar dando solo la carta. Parece una comodidad que no molesta a nadie, pero deja sin compilar todas las llamadas que solo daban la carta, porque ahora las dos funciones sirven para ellas y no hay manera de escoger.',
        ],
      },
    ],
  },

  viables: {
    apartados: [
      {
        parrafos: [
          'De [la lista](candidatas) se apartan las que no pueden recibir lo que se les da, y a las que quedan se las llama funciones viables. Delante de cada candidata está el resultado: si puede, una ficha en alto sobre [unas placas](placas), y si no, la ficha tirada en la mesa con el motivo.',
        ],
      },
      {
        titulo: 'Los argumentos tienen que cuadrar',
        parrafos: [
          'Hace falta uno para cada parámetro. Puede faltar alguno si la función trae un valor por defecto para él, y pueden sobrar si acaba en puntos suspensivos.{norma §12.2.3, párr. 2} [A la de las copias](viables/copias) le falta uno.',
        ],
      },
      {
        titulo: 'Si lleva una condición, se tiene que cumplir',
        parrafos: [
          'Un método de una plantilla de clase puede pedir, por ejemplo, que la `T` de su clase sea un entero, y cuando no lo es se le aparta aquí.{norma §12.2.3, párr. 3} En una función que sale de una plantilla se nota antes, porque si no la cumple [no llega ni a la lista](caso:la-que-no-cumple).',
        ],
      },
      {
        titulo: 'Hace falta un camino para cada uno',
        parrafos: [
          'De lo que se da hay que poder llegar a lo que pide la función, sea porque ya es eso o porque hay una conversión que se hace sola.{norma §12.2.3, párr. 4} De una carta [a un número](viables/numero) se puede ir, y [a un texto](viables/texto) no.',
        ],
      },
      {
        titulo: 'El error las enseña todas',
        parrafos: [
          '[Con tres argumentos](caso:nadie-puede) no puede ninguna, y GCC contesta `no matching function for call`. Debajo escribe esta misma fila en forma de lista, cada candidata con lo que le ha faltado. Para `enviar(int)` dice `candidate expects 1 argument, 3 provided`, o sea, que espera uno y le han dado tres.',
        ],
      },
    ],
  },

  'viables/numero': {
    apartados: [
      {
        parrafos: [
          '[La función](candidatas/numero) pide un `int` y le dan una carta. Puede recibirla porque la clase `Carta` tiene un método especial, `operator int`, que dice qué número sale de una carta, y quien la escribió decidió que fueran sus páginas. De esta sale un 3.',
          'A eso se le llama conversión definida por el usuario, y aquí «usuario» es cualquiera que haya escrito una clase, también quien hizo la biblioteca. Es de las que quedan abajo, con [dos placas](placas).',
        ],
      },
      {
        titulo: 'Una, y no más',
        parrafos: [
          'Para llevar un argumento hasta su parámetro se admite una sola conversión escrita por alguien, que puede llevar una del lenguaje delante y otra detrás.{norma §11.4.8.1, párr. 4, y §12.2.4.2.3, párr. 1} A una función que pide un `double` se le puede dar la carta, que pasa a `int` y de ahí a `double`. A una que pida un `Folio`, una clase que se hace a partir de un `int`, no se le puede dar, porque harían falta dos, de carta a número y de número a folio. Sin ese límite, el compilador podría encadenar clases que nadie ha pensado juntas y llegar desde cualquier cosa a cualquier otra.',
        ],
      },
      {
        titulo: 'Que no se haga sola',
        parrafos: [
          'Con `explicit` delante de `operator int`, la conversión solo se hace cuando alguien la escribe, `int(carta)`. En `enviar(carta)` no se nota, porque ya ganaba la de `correo`, pero [`::enviar(carta)`](caso:con-explicit), que enviaba un 3 sin decir nada, pasa a ser un error que se ve al compilar. Es lo que conviene poner casi siempre.',
        ],
      },
      {
        titulo: 'Un 7, una letra y un `long` llegan de tres maneras',
        parrafos: [
          '[Un 7](caso:con-un-siete) le llega tal cual, mientras que [una letra](caso:una-letra) necesita una promoción y [un `long`](caso:un-long), una conversión de las corrientes.',
        ],
      },
      {
        titulo: 'Una función para `bool` se queda con los textos',
        parrafos: [
          'Si en lugar de un `int` pidiera un `bool`, [le llegaría `"hola"`](caso:con-un-bool). El texto se convierte en un puntero a su primera letra, y todo puntero se puede convertir en un `bool`, que vale verdadero si apunta a algo. Como esas dos conversiones son del lenguaje, pesan menos que hacer un `std::string`, y la función pensada para textos se queda sin ellos. Se arregla escribiendo una más que pida `char const*`.',
        ],
      },
    ],
  },

  'viables/texto': {
    apartados: [
      {
        parrafos: [
          'Aquí no hay camino. Un `std::string` se puede hacer a partir de otro o de un texto entre comillas, pero en ninguna parte dice que se pueda hacer a partir de una carta, y tampoco la carta dice que se convierta en un texto. La ficha se queda en la mesa y [esta función](candidatas/texto) deja de contar.',
        ],
      },
      {
        titulo: 'Ni siquiera `"hola"` es un `std::string`',
        parrafos: [
          'Un texto escrito [entre comillas](caso:con-un-texto) es un array de `char`, y en este hay cinco, las cuatro letras y el cero del final. Para dárselo a la función hay que fabricar un `std::string`. La biblioteca trae escrita esa conversión, que cuenta como [las que escribe alguien](viables/numero).',
          'Mientras sea la única da igual que quede tan abajo. En cuanto hay otra que puede recibir las letras con una conversión del lenguaje, [pierde](caso:con-un-bool).',
        ],
      },
      {
        titulo: 'Las plantillas se amoldan',
        parrafos: [
          'Si en lugar de la de textos hay una plantilla que acepta cualquier cosa, no tiene que convertir nada, porque su `T` pasa a ser lo que le den. [Con una postal](caso:una-postal), `T` es `Postal`. Por eso las plantillas suelen quedar arriba del todo, y se llevan más llamadas de las que se quería.',
        ],
      },
    ],
  },

  'viables/carta': {
    apartados: [
      {
        parrafos: [
          'Se le da una carta y pide una carta. [La función](candidatas/carta) recibe una referencia, que es otro nombre para la misma variable, así que no se copia ni se fabrica nada. Es una coincidencia exacta, [lo más alto](placas) que se puede estar.',
        ],
      },
      {
        titulo: 'El `const` cuenta muy poco',
        parrafos: [
          'La variable se podía cambiar, y la función promete no hacerlo. Añadir ese `const` sigue siendo una coincidencia, y solo se nota si al lado hay [otra que la recibe sin él](caso:una-plantilla-que-gana), porque entonces se prefiere la otra.{norma §12.2.4.3, párr. 3.2.6} En el dibujo es media placa menos.',
        ],
      },
      {
        titulo: 'Una clase que hereda ya no coincide del todo',
        parrafos: [
          'Una [`Postal`](caso:una-postal) hereda de `Carta`, así que a esta función se le puede dar. Lo que recibe es la parte de carta que lleva la postal dentro, y tratarla así cuenta como una conversión.{norma §12.2.4.2.5, párr. 1} Son dos placas menos, y con eso basta para que se la lleve cualquier plantilla que haya cerca. Quien escribe la función para la clase base suele contar con que valga también para las derivadas, y vale mientras no haya otra que acierte del todo.',
        ],
      },
    ],
  },

  'viables/copias': {
    apartados: [
      {
        parrafos: [
          '[La función](candidatas/copias) no puede saber cuántas copias se quieren, porque solo le han dado la carta. Se queda en la mesa, y da igual que con la carta coincidiera del todo.',
        ],
      },
      {
        titulo: 'Con los dos datos gana ella',
        parrafos: [
          'Con [`enviar(carta, 3)`](caso:con-copias) cambian los papeles, porque a esta le llegan las dos cosas tal cual y a las otras tres les sobra una. Se ven dos montones, uno por argumento, y es que [se comparan por separado](mejor).',
        ],
      },
      {
        titulo: 'Con un 2.5 se pierde media copia',
        parrafos: [
          'También [podría recibirlo](caso:cada-una-gana-en-uno), porque de `double` a `int` hay una conversión del lenguaje, pero se pedirían 2 copias.',
        ],
      },
    ],
  },

  placas: {
    apartados: [
      {
        parrafos: [
          'Para saber quién gana hay que comparar [cómo le llega](viables) a cada una lo que se le da, y aquí se ve por la altura. Cuanto menos hay que hacerle al argumento, más placas lleva debajo.',
        ],
      },
      {
        titulo: 'De arriba abajo hay cinco alturas',
        parrafos: [
          'Con cinco placas no hay que hacer nada, o casi nada, como con [la carta](viables/carta) en la función que pide una carta. Con cuatro hay una promoción, que lleva los enteros más pequeños que un `int` a `int` y un `float` a `double`, y así llega [una letra](caso:una-letra), que ocupa un byte.{norma §7.3.7 y §7.3.8} De un `int` a un `long` también cabe todo, y sin embargo eso ya es una conversión.',
          'Las conversiones que trae el lenguaje llevan tres, y con esa van la de 2.5 a un `int` y la de [una postal](caso:una-postal) a su clase base.{norma §12.2.4.2.2, tabla 19} Si la conversión [la ha escrito alguien](viables/numero), se queda en dos. Y una sola es para los [puntos suspensivos](caso:con-puntos-suspensivos), porque la función acepta lo que sea y no sabe ni de qué tipo es.{norma §12.2.4.3, párr. 2}',
        ],
      },
      {
        titulo: 'Cuanto más abajo, más se puede perder',
        parrafos: [
          'Arriba no se puede estropear nada, y al bajar se sabe cada vez menos de lo que va a pasar. Una promoción no pierde, pero una conversión puede perder, como el 2.5 que acaba en 2, y lo que haga una escrita por alguien depende de quien la escribiera. De lo que entra por unos puntos suspensivos se ha perdido hasta el tipo.',
        ],
      },
      {
        titulo: 'No hay nada entre una altura y otra',
        parrafos: [
          '[Un `long`](caso:un-long) se puede convertir en un `int` o en un `double`. Parece que el `double` sería mejor, porque llega a números mucho mayores, pero para el compilador son dos conversiones de la misma altura y no elige. Tampoco está tan claro. Un `double` guarda 53 cifras binarias y un `long` puede tener 63, así que el 9 007 199 254 740 993, que es 2⁵³ + 1, acabaría en 9 007 199 254 740 992, aunque el `int` se queda corto mucho antes, a partir del 2 147 483 647.',
        ],
      },
      {
        titulo: 'Las placas son del dibujo',
        parrafos: [
          'La norma no pone números. Solo dice cuál va por delante de cuál, y por eso no se pueden sumar, como se ve con [dos argumentos](caso:cada-una-gana-en-uno).',
        ],
      },
    ],
  },

  mejor: {
    apartados: [
      {
        parrafos: [
          'Entre [las que pueden](viables) gana la que en ningún argumento queda más baja que otra y en alguno queda más alta.{norma §12.2.4.1, párr. 2} [Con la carta](caso:una-carta) se ve enseguida, porque hay un solo argumento y dos funciones, una con dos placas y otra con cinco.',
        ],
      },
      {
        titulo: 'No se suman puntos',
        parrafos: [
          'Con [la carta y un 2.5](caso:cada-una-gana-en-uno), la de números tiene un montón de dos y otro de cinco, y la de las copias, uno de cinco y otro de tres. Sumando ganaría la segunda, por 8 a 7. Pero se mira argumento a argumento, y como cada una pierde en uno, ninguna es mejor y la llamada es ambigua.',
          'GCC 15 deja pasar esta en concreto con un aviso, y se queda con la de las copias porque su peor conversión es menos mala que la peor de la otra. Con `-pedantic-errors` la rechaza, igual que Clang.',
        ],
      },
      {
        titulo: 'La elegida no es peor en ningún argumento',
        parrafos: [
          'Si el compilador eligiera una que convierte peor uno de los argumentos, habría que saberse la cuenta para adivinar a cuál llama. Con esta regla, cuando elige, la elegida es la que mejor recibe cada cosa, y en los casos dudosos no compila y te deja la decisión a ti.',
        ],
      },
      {
        titulo: 'Un torneo la encuentra en dos pasadas',
        parrafos: [
          'Se comparan las dos primeras, la que gana se compara con la tercera, y así hasta el final. Después se hace otra pasada para comprobar que la que ha quedado es mejor que todas, porque con algunas no se ha cruzado.{norma §12.2.4.1, nota 113} Con diez funciones son 9 comparaciones y otras 9 como mucho, cuando de todas con todas serían 45.',
        ],
      },
      {
        titulo: 'El orden en que están escritas no cuenta',
        parrafos: [
          'Tampoco cuenta lo que devuelve cada una, y la cercanía ha contado ya al [reunirlas](candidatas), porque una `enviar` escrita en un espacio de nombres de dentro habría tapado las de fuera.{norma §6.5.3, párr. 2} Si [los argumentos no la deciden](caso:un-valor-por-defecto), quedan [tres preguntas](empate), y después de ellas, un error.',
        ],
      },
    ],
  },

  empate: {
    apartados: [
      {
        parrafos: [
          'A veces todas las que quedan reciben los argumentos igual de bien. Para esos casos hay unas preguntas que se hacen por orden, y se para en la primera que distinga: si alguna es [una función corriente](empate/corriente), si una plantilla es [más particular](empate/particular) que la otra y si una [exige más](empate/exigente).{norma §12.2.4.1, párrs. 2.4 a 2.6}',
        ],
      },
      {
        titulo: 'Las tres prefieren lo mismo',
        parrafos: [
          'Se quedan con la que vale para menos cosas. Una función corriente vale para los tipos que tiene escritos, una plantilla para punteros vale para todos los punteros, y una con una condición, para lo que la cumpla. Quien se ha molestado en escribir la estrecha teniendo la ancha al lado quería que se usara.',
        ],
      },
      {
        titulo: 'Que la corriente gana no siempre es verdad',
        parrafos: [
          'Es fácil quedarse con que una función corriente le gana a una plantilla. Eso es la primera de estas preguntas, y a ella solo se llega cuando los argumentos no han decidido. Con [una postal](caso:una-postal) hay una función corriente que puede recibirla, y aun así gana la plantilla, porque la recibe mejor.',
        ],
      },
      {
        titulo: 'Si ninguna decide, no compila',
        parrafos: [
          'Es lo que pasa con [dos corrientes que reciben lo mismo](caso:un-valor-por-defecto) y con [un `long`](caso:un-long) entre un `int` y un `double`. GCC dice que la llamada `is ambiguous` y enseña las que ha estado considerando. Se sale escribiendo el argumento con el tipo exacto o añadiendo la función que falta.',
        ],
      },
    ],
  },

  'empate/corriente': {
    apartados: [
      {
        parrafos: [
          'Si una es una función corriente y la otra ha salido de una plantilla, gana la corriente.{norma §12.2.4.1, párr. 2.4} Con [una plantilla que pide `T const&`](caso:una-plantilla-que-empata), al enviar la carta `T` es `Carta` y queda `enviar(Carta const&)`, que es lo mismo que pide la de `correo`. En los argumentos no hay nada que las distinga, pero una de las dos la escribió alguien pensando en cartas.',
        ],
      },
      {
        titulo: 'Una excepción para un solo tipo',
        parrafos: [
          'Se escribe una plantilla que vale para casi todo y, al lado, una función para el tipo que necesita otra cosa. Las llamadas con ese tipo se van solas a la suya.',
        ],
      },
      {
        titulo: 'Tiene que acertar del todo',
        parrafos: [
          'En cuanto hay que tocar un poco el argumento ya no hay empate. Si [la plantilla pide `T&`](caso:una-plantilla-que-gana), la corriente queda media placa por debajo y pierde sin que se haya llegado a hacer esta pregunta. Para que la plantilla no se lleve lo que no es suyo hay que ponerle una condición, y así [no entra en la lista](caso:la-que-no-cumple) cuando no se cumple.',
        ],
      },
    ],
  },

  'empate/particular': {
    apartados: [
      {
        parrafos: [
          'Si [las dos salen de una plantilla](caso:dos-plantillas), se comparan las plantillas y gana la más particular.{norma §12.2.4.1, párr. 2.5} Al dar la dirección de la carta, `enviar(T*)` puede con `T` igual a `Carta`, y `enviar(T)` puede con `T` igual a `Carta*`. Rellenas, las dos piden un `Carta*`, así que para distinguirlas hay que mirar lo que piden sin rellenar.',
        ],
      },
      {
        titulo: 'A cada una se le da lo que pide la otra',
        parrafos: [
          'La de `T*` pide un puntero, y a la de `T` un puntero le vale, porque acepta cualquier cosa. Al revés no, porque cualquier cosa puede no ser un puntero. La que no puede con lo de la otra es la más particular.{norma §13.7.7.3, párrs. 2 y 3}',
        ],
      },
      {
        titulo: 'A veces no se puede decir',
        parrafos: [
          'Entre `f(T)` y `f(T&)` no hay ninguna más particular, porque para comparar se quita la referencia y quedan iguales.{norma §13.10.3.5, párr. 5} Tampoco la hay [entre dos con el mismo parámetro](caso:la-que-exige-mas), y entonces queda [una pregunta](empate/exigente).',
        ],
      },
    ],
  },

  'empate/exigente': {
    apartados: [
      {
        parrafos: [
          'Dos plantillas piden [exactamente el mismo parámetro](caso:la-que-exige-mas), `enviar(T)`, y una añade que `T` tiene que ser un entero. Con un 7 las dos valen, y gana la que pone la condición.{norma §12.2.4.1, párr. 2.5, y §13.7.7.3, párr. 2}',
        ],
      },
      {
        titulo: 'La condición trabaja dos veces',
        parrafos: [
          'Antes de elegir deja fuera lo que no la cumple. [Con un 2.5](caso:la-que-no-cumple), la que pide un entero no entra en la lista y se llama a la otra. Después, cuando las dos valen, la condición es lo que decide, y gracias a eso se puede escribir una para todo y otra para los enteros sin que se estorben.',
        ],
      },
      {
        titulo: 'Exige más la condición que lleva dentro a la otra',
        parrafos: [
          '«Entero» exige más que no pedir nada, y «entero y con signo» exige más que «entero», pero entre «entero» y «que ocupe cuatro bytes» no hay más ni menos, y la llamada sería ambigua. Cómo lo averigua el compilador se cuenta en el capítulo «Qué restricción es más específica».',
        ],
      },
    ],
  },

  despues: {
    apartados: [
      {
        parrafos: [
          'Ya hay [una elegida](mejor), y hasta ahora nadie ha mirado si se puede usar. Puede que sea un método privado, o que tenga escrito `= delete`, que es la manera de prohibir una función.{norma §12.2.1, párr. 3} En este programa [se puede](caso:una-carta), y la línea `enviar(carta)` queda convertida en una llamada a `correo::enviar(Carta const&)`.',
        ],
      },
      {
        titulo: 'Una que gana y está prohibida',
        parrafos: [
          'Con [la de cartas borrada](caso:la-mejor-borrada) el programa no compila, aunque la de números habría servido, porque desde aquí ya no se vuelve atrás.',
        ],
      },
      {
        titulo: 'Quitarla antes haría que se llamara a otra',
        parrafos: [
          'Sin la de cartas en la lista, `enviar(carta)` iría a la de números y enviaría un 3, que es justo lo que quien la borró no quería. Como sigue en la lista, atrapa la llamada y la convierte en un error. Con un método privado pasa igual, y hacerlo público o privado nunca cambia a cuál se llama, solo si se puede.',
        ],
      },
      {
        titulo: 'El cuerpo tampoco se había mirado',
        parrafos: [
          'Si la elegida sale de una plantilla, ahora se rellena su cuerpo con el tipo. Puede que ahí dentro haya algo que no se pueda hacer con una carta, y entonces el error es ese, aunque otra de la lista lo hubiera hecho bien.',
        ],
      },
    ],
  },
};
