/**
 * Lo que se lee de cada pieza de la estantería, en el orden en que se explica. La cuenta es la del capítulo: ocho
 * velocidades, 3, −1, 4, −1, 5, −9, 2 y −6, y la suma de los cuadrados de las positivas, que es 9 + 16 + 25 + 4 = 54.
 * Partida en dos mitades, 25 y 29. Lo que se calcula con ellas se puede rehacer con lápiz y papel.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  vanroy: '09-2009-van-roy-programming-paradigms-for-dummies',
  backus: '05-1978-backus-liberated-from-von-neumann-style',
  hoare: 'hoare-1978-csp',
  hughes: '09-1989-hughes-why-functional-programming-matters',
  hudak: '05-2007-hudak-et-al-hopl3-history-of-haskell',
  armstrong: '09-2003-armstrong-making-reliable-distributed-systems-erlang-thesis',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  'sin-nombre': {
    apartados: [
      {
        parrafos: [
          'Esta es la balda de arriba. Cada columna es un estilo de programar, sus libros son los conceptos que tiene a mano quien programa así, y del canto cuelga el nombre del estilo con los lenguajes que Van Roy pone de ejemplo.',
          'En estos siete estilos nada cambia a la vista de otra parte del programa, y se dice que no tienen estado con nombre. Tener estado es, para Van Roy, guardar una sucesión de valores a lo largo del tiempo.{vanroy §2.1, p. 14} Al ir sumando los cuadrados de las velocidades, la suma vale 9, luego 25, luego 50 y al final 54, y esos cuatro valores, uno detrás de otro, son un estado.',
        ],
      },
      {
        titulo: 'Dónde va la suma si nada puede cambiar',
        parrafos: [
          'En los argumentos. Cada llamada le pasa a la siguiente lo que lleva sumado, de manera que la cuenta llega al final sin que nadie haya borrado un valor para poner otro. Puedes [quitarle a C sus variables](caso:sin-variables) y ver que sigue saliendo 54.',
        ],
      },
      {
        titulo: 'Lo que se ha comprobado sigue valiendo',
        parrafos: [
          'Si una función da 54 con esas ocho velocidades, dará 54 siempre, la llame quien la llame y haya pasado lo que haya pasado antes.{vanroy §4.4, p. 27} El día que el programa dé mal una cuenta bastará con mirar qué velocidades recibió, porque ninguna otra cosa ha podido influir.',
        ],
      },
      {
        titulo: 'Un recado que pasa por todas las manos',
        parrafos: [
          'Te piden contar cuántas veces se llama a una función. La cuenta tiene que entrar por sus argumentos y salir con su resultado, así que hay que cambiar a todos los que la llaman, también a quien no había pedido nada.{vanroy §4.4, p. 28} Para no tener que hacerlo existe [la balda de abajo](con-nombre).',
          'Estos programas gastan memoria como cualquiera, porque la suma ocupa un sitio en cada llamada y desaparece con ella. Lo que no tiene es un nombre con el que otra parte del programa pueda ir a mirarla.',
        ],
      },
    ],
  },

  registros: {
    apartados: [
      {
        parrafos: [
          'Es el libro que está debajo de todos, [en las catorce columnas](caso:quien-lo-tiene). Un registro son varios datos juntos a los que se llega por su nombre{vanroy §4.1, p. 23}, como una partícula con su `x` y su `velocidad`, y en C se escribe con `struct`.',
          'Con una variable suelta para cada dato, mil partículas serían dos mil variables, y para darle una partícula a una función habría que pasarle sus datos de uno en uno y sin equivocarse de orden. Con el registro se le da una sola cosa.',
        ],
      },
      {
        titulo: 'Cómo se encuentra un dato por su nombre',
        parrafos: [
          'En C los datos van seguidos en la memoria, y el compilador sabe a qué distancia del principio está cada uno. Si la partícula empieza en la dirección 1000 y cada número ocupa 4 bytes, `x` está en la 1000 y `velocidad` en la 1004, y pedir `p.velocidad` es sumar 4 y leer.',
        ],
      },
      {
        titulo: 'Registros que llevan a otros',
        parrafos: [
          'Uno de los datos puede ser otro registro, o el sitio donde está otro, y así se hacen las listas, los árboles y las tablas.{vanroy §4.1, p. 23} La lista `[3, -1, 4]` son tres registros. Cada uno guarda un número y dónde está el siguiente, menos el último, que dice que no hay más.',
          'Un registro guarda, y nada más. Con él se puede escribir cómo es una cosa, pero ninguna cuenta se hace sola. En [la primera columna](datos) no hay otro libro, y se nota.',
        ],
      },
    ],
  },

  datos: {
    apartados: [
      {
        parrafos: [
          'En la columna más baja se describe algo con [registros](registros) dentro de registros, y ahí acaba lo que se puede hacer. Un archivo XML es de este estilo{vanroy fig. 2, p. 13}, y también el archivo en el que un programa guarda tus preferencias.',
          '[Las ocho velocidades están escritas](caso:hasta-los-objetos), y con eso basta para que la suma tenga que ser 54, pero nadie la va a hacer, porque en ningún sitio pone que haya que sumar.',
        ],
      },
      {
        titulo: 'Quién usa una cosa que no hace nada',
        parrafos: [
          'Otro programa. El mismo archivo lo puede abrir el tuyo, el mío y uno que se escriba dentro de diez años en otro lenguaje, y por eso se guarda así lo que tiene que durar o que viajar.',
          'Quien lo lee tiene que saber además qué significa cada nombre. Si `velocidad` va en metros por segundo o en kilómetros por hora, el archivo no lo dice, a no ser que alguien se haya acordado de escribirlo.',
        ],
      },
      {
        titulo: 'La línea que la separa de las demás',
        parrafos: [
          'En la figura de Van Roy hay una línea dibujada justo detrás de esta casilla. A este lado solo hay datos, mientras que al otro cualquiera de los estilos puede hacer toda cuenta que se pueda hacer con un ordenador, si se le da memoria bastante.{vanroy fig. 2, p. 13} Para cruzarla hace falta un solo libro, el de [los procedimientos](procedimientos).',
        ],
      },
    ],
  },

  procedimientos: {
    apartados: [
      {
        parrafos: [
          'Escribes `cuadrado(3)`, se ejecuta un trozo de programa que está en otra parte, y en el sitio de la llamada queda un 9. A ese trozo con nombre muchos lenguajes lo llaman función.',
          'Quien no los tiene copia la misma cuenta en cada sitio donde le hace falta, y el día que resulta que estaba mal hay que arreglarla en todos sin dejarse ninguno.',
        ],
      },
      {
        titulo: 'Qué ocurre en una llamada',
        parrafos: [
          'Se aparta un trozo de memoria para los datos de esa llamada, que se llama marco de llamada, y se apunta a qué línea hay que volver. Si dentro se llama a otro procedimiento, su marco se pone encima, y al terminar se quita y se sigue por donde se iba. Por eso forman una pila.',
          'Un procedimiento también puede llamarse a sí mismo. Para sumar los cuadrados, mira la primera velocidad y llama a otro igual que él con las siete que quedan, que hace lo mismo con seis, y así hasta el noveno, que recibe una lista vacía y contesta 0. A la vuelta se van sumando 4, 25, 16 y 9, y [sale 54](caso:hasta-los-objetos).',
        ],
      },
      {
        titulo: 'Un millón de llamadas a medias',
        parrafos: [
          'Ese procedimiento deja un marco esperando por cada velocidad. Con un millón de velocidades, aunque un marco ocupe solo 32 bytes, son 32 millones de bytes, y como en Linux la pila de un programa se queda en 8 MiB si nadie dice otra cosa, se acaba el sitio y el programa se muere.',
          'Se arregla dándole la vuelta. Si cada llamada pasa a la siguiente lo que lleva sumado, al llegar a la última ya está todo hecho y a la vuelta no queda nada que sumar, con lo que un compilador que lo vea puede usar el mismo marco para todas.',
        ],
      },
      {
        titulo: 'Lo que queda fuera de su alcance',
        parrafos: [
          '`cuadrado` da un resultado y no toca nada más. Que un procedimiento pueda además cambiar algo que está fuera de él depende de otro libro, el de [las variables](variables), que en esta balda no lo tiene nadie.',
        ],
      },
    ],
  },

  'primer-orden': {
    apartados: [
      {
        parrafos: [
          'Con [registros](registros) y [procedimientos](procedimientos) ya se puede hacer cualquier cuenta. Da 54 [saliendo de los datos](caso:hasta-los-objetos), y da 54 si se llega desde C [quitándole las variables](caso:sin-variables). Lo que no hay es manera de tratar un procedimiento como un dato, porque se llaman unos a otros por su nombre y no se pueden guardar en una variable, ni meter en una lista, ni pasárselos a otro.',
        ],
      },
      {
        titulo: 'Tres recorridos iguales',
        parrafos: [
          'Te piden la suma de los cuadrados, después la de los cubos y después cuántas velocidades pasan de 2. Son tres procedimientos, y los tres recorren la lista igual. Si está vacía contestan 0, y si no, hacen algo con la primera y se llaman a sí mismos con las demás.',
          'Lo único distinto es ese algo. Lo suyo sería escribir el recorrido una vez y decirle desde fuera qué hay que hacer con cada velocidad, pero para eso habría que pasarle un procedimiento, y el recorrido acaba copiado tres veces.',
          'Cuando en un lenguaje tienes que repetir lo mismo por todo el programa para algo que se dice en una frase, lo más probable es que le falte un concepto. Es la señal que usa Van Roy para saber cuándo conviene añadir uno.{vanroy §2.3, pp. 16 y 17} El que falta aquí es el de [las clausuras](clausuras).',
        ],
      },
      {
        titulo: 'De dónde viene lo de primer orden',
        parrafos: [
          'Así se llama a un procedimiento que solo recibe datos, y el que recibe otro procedimiento, o devuelve uno, es de orden superior. En la figura de Van Roy, esta casilla no lleva ningún lenguaje al lado.{vanroy fig. 2, p. 13}',
        ],
      },
    ],
  },

  clausuras: {
    apartados: [
      {
        parrafos: [
          'Una función que se puede guardar en una variable y que se acuerda de lo que veía donde se creó, porque lleva dos cosas juntas, el código y las variables de fuera que ese código usa.{vanroy §4.2, p. 24} De las catorce columnas está en diez, y puedes mirar [en cuántas está cada concepto](caso:quien-lo-tiene).',
          'Mira `mayor_que(n)`, que devuelve una función que recibe `v` y dice si es mayor que `n`. Llamas a `mayor_que(3)` y a lo que te da lo llamas `rapida`. La llamada ha terminado y su `n` debería haberse ido con su marco, y sin embargo `rapida(4)` contesta que sí y `rapida(2)` que no. Al salir se ha llevado el 3.',
          'Si después llamas a `mayor_que(0)`, tienes otra función con el mismo código y con un 0 dentro, y lo que le pase a una no lo nota la otra.',
        ],
      },
      {
        titulo: 'El recorrido, escrito una sola vez',
        parrafos: [
          'Ya puede haber una función que recorra la lista y reciba otra que diga qué hay que hacer con cada elemento. Van Roy llama a las clausuras paquetes de trabajo, porque se preparan en un sitio, se pasan a otro y se ejecutan allí cuando convenga, y con eso te puedes hacer hasta tu propio `if` y tu propio bucle.{vanroy §4.2, p. 24}',
          'Lo siguiente es una función que devuelve funciones. La primera hace lo que en Java hace una clase, y la que devuelve hace de objeto.{vanroy §4.2, p. 24} Para que ese objeto recuerde falta que pueda cambiar lo que se ha llevado. Por eso [hay dos caminos hasta los objetos](caso:dos-caminos), y en los dos se acaba con clausuras y [variables](variables).',
        ],
      },
      {
        titulo: 'Los que no las tienen',
        parrafos: [
          'Pascal y C.{vanroy §4.2, p. 24} En C se puede pasar la dirección de una función, que es el código sin nada más. Con `cuadrado` basta, porque no usa nada de fuera, pero con `rapida` habría que pasar el 3 aparte y no olvidarse de hacerlo en ninguna llamada.',
        ],
      },
    ],
  },

  funcional: {
    apartados: [
      {
        parrafos: [
          'Con [las clausuras](clausuras) encima, una función es un valor como el 3 o como una lista, que se guarda, se mete en un registro, se pasa y se devuelve. Scheme y ML están aquí.{vanroy fig. 2, p. 13}',
          'La cuenta de siempre se hace en tres pasos. `filter` recibe las ocho velocidades y `va_a_la_derecha`, y entrega 3, 4, 5 y 2. `map` recibe esas cuatro y `cuadrado`, y entrega 9, 16, 25 y 4. `sum` da 54. Como ninguno sabe qué hay antes ni qué viene detrás, se puede cambiar `cuadrado` por `cubo` sin tocar lo demás.',
        ],
      },
      {
        titulo: 'Lo que se queda por el camino',
        parrafos: [
          'Si cada paso hace su lista entera, entre el principio y el final ha habido dos listas de cuatro números que ya no le sirven a nadie, y con un millón de velocidades, la mitad hacia la derecha, serían dos de medio millón.',
          'También se hace trabajo que luego no se usa. Si solo querías el primer cuadrado que pase de 10, [se han hecho los ocho](caso:solo-lo-que-se-pide). [La casilla de al lado](perezosa) se ahorra las dos cosas.',
        ],
      },
      {
        titulo: 'El cruce de caminos',
        parrafos: [
          'De ninguna otra casilla salen tantas flechas, cinco en esta lámina y siete en la figura de Van Roy.{vanroy fig. 2, p. 13} Tres se quedan en esta balda. Calculando solo lo que se pide sale [la perezosa](perezosa), con hilos y variables de un solo uso, [el flujo de datos](flujo), y con igualdades que tienen incógnitas, [la lógica](logica-sin-busqueda). Las otras dos bajan. Con variables que cambian se llega a [los objetos](objetos), y con un canal, a [los eventos](eventos).',
          'Que un lenguaje esté en una casilla quiere decir que lo hicieron para poder programar así sin que lo demás estorbe, y puede llegar a otras.{vanroy §2.1, p. 14} Scheme y ML también tienen variables que cambian, y en cuanto usas una estás en la balda de abajo.',
        ],
      },
    ],
  },

  perezosa: {
    apartados: [
      {
        parrafos: [
          'Las funciones son las mismas, pero cada cosa se calcula lo más tarde posible. Escribes `cuadrado(3)` y no se multiplica nada. Se apunta que falta esa cuenta, y se hace la primera vez que alguien necesita el resultado. Haskell funciona así.{vanroy fig. 2, p. 13}',
        ],
      },
      {
        titulo: 'Ocho cuadrados o tres',
        parrafos: [
          'Busca otra vez el primer cuadrado que pase de 10. Sin pereza se elevan al cuadrado las ocho velocidades y luego se mira la lista. [Con pereza](caso:solo-lo-que-se-pide), quien busca pide el primero, que es 9 y no vale, pide el segundo, que es 1, pide el tercero, que es 16, y ahí para. Se han hecho tres multiplicaciones y las otras cinco no las va a hacer nadie.',
          'La cuenta apuntada es un objeto pequeño con el código y los datos que necesita, o sea, una [clausura](clausuras) sin argumentos. Cuando por fin se calcula, el resultado se guarda en su sitio, por si alguien lo vuelve a pedir.',
        ],
      },
      {
        titulo: 'Listas que no se acaban',
        parrafos: [
          'Puedes decir «todos los números pares» y pedir los cinco primeros. Quien los produce no sabe cuándo hay bastantes, y quien los usa no sabe cómo se hacen. Hughes lo llama un pegamento nuevo, porque une dos programas que de otra manera habría que escribir mezclados.{hughes §4, p. 9}',
        ],
      },
      {
        titulo: 'Con qué se lleva mal',
        parrafos: [
          'Con todo lo que hace algo más que calcular. Si la cuenta que se ha dejado para luego escribe en la pantalla, no se sabe cuándo va a escribir, ni siquiera si lo hará, y Hughes concluye que la pereza y los efectos no pueden vivir juntos.{hughes §4, p. 9}',
          'Apuntar tampoco es gratis. Un programa que va dejando cuentas para luego puede llenar la memoria con las que nadie ha pedido todavía.',
        ],
      },
    ],
  },

  hilos: {
    apartados: [
      {
        parrafos: [
          'Hasta aquí, todos los programas iban en fila, una línea detrás de otra. Con hilos hay varias filas, y cada una avanza a su paso.',
          'Se puede hacer algo parecido sin ellos, pero entonces eres tú quien tiene que llevar varias pilas, decidir a quién le toca y encontrar la manera de dejar a uno a medias para seguir con otro. Es uno de los ejemplos que pone Van Roy de programas que se complican porque al lenguaje le falta un concepto.{vanroy §2.3, p. 17}',
        ],
      },
      {
        titulo: 'Quién va antes',
        parrafos: [
          'Dentro de un hilo el orden es el de siempre, y entre dos no está escrito en ninguna parte. Lo pone sobre la marcha el planificador, que es la parte del sistema que va repartiendo el procesador.{vanroy §6, p. 33}',
          'Dos hilos de cuatro pasos cada uno se pueden cruzar de 70 maneras. Si tienen diez pasos son 184 756, y no hay quien las pruebe todas. Que eso sea un problema depende de lo que compartan, porque con variables que solo reciben valor una vez [sale siempre lo mismo](caso:hilos-que-esperan), y con una que cambian los dos, [uno puede pisar al otro](caso:hilos-que-se-pisan).',
        ],
      },
      {
        titulo: 'Un procesador puede llevar muchos',
        parrafos: [
          'Tener varios hilos es una manera de escribir el programa. Que dos líneas se ejecuten en el mismo instante es otra cosa, y depende de que la máquina tenga más de un procesador. Con uno solo, el sistema deja avanzar un rato a cada hilo, y el programa sigue teniendo los mismos.{vanroy §4.3, p. 25}',
          'Este libro está en cuatro columnas, una arriba y tres abajo. Lo que cambia de una a otra es por dónde se hablan los hilos, y eso lo dicen los libros que tienen al lado.',
        ],
      },
    ],
  },

  flujo: {
    apartados: [
      {
        parrafos: [
          'Aquí los [hilos](hilos) se pasan los resultados con variables de un solo uso, que nacen sin valor, lo reciben de un hilo y ya no cambian nunca. Darles después otro distinto es un error.',
        ],
      },
      {
        titulo: 'Leer algo que todavía no está',
        parrafos: [
          'Se parte la suma en dos. Un hilo hace `a` con las cuatro primeras velocidades, otro hace `b` con las otras cuatro, y un tercero quiere `a + b`. [Si `b` no ha llegado](caso:hilos-que-esperan), el tercero se queda parado en esa línea, y cuando `b` vale 29 sigue y le sale 25 + 29 = 54.',
          'Da igual cuál de los dos acabe antes, porque todos los órdenes dan el mismo resultado, que es el que habría dado un solo hilo.{vanroy §6.2, p. 37} Por eso esta columna está en la balda de arriba aunque lleve hilos.',
        ],
      },
      {
        titulo: 'La tubería de la terminal',
        parrafos: [
          'Cuando escribes `ls | sort`, los dos programas están en marcha a la vez, y `sort` espera a que `ls` le vaya escribiendo. Van Roy pone de ejemplo esas tuberías y MapReduce, que reparte una cuenta entre muchas máquinas.{vanroy fig. 2, p. 13}',
        ],
      },
      {
        titulo: 'Lo que puede ir mal',
        parrafos: [
          'Si `a` espera a `b` y `b` espera a `a`, los dos hilos se quedan parados para siempre, sin un error y sin un resultado equivocado que haga sospechar.',
          'Y hay un programa que aquí no se puede escribir, el que atiende al primer cliente que llame, sea cual sea. Eso es dejar que el resultado dependa del orden de llegada, y para hacerlo hay que bajar a la otra balda y coger [un canal](canal) o [variables compartidas](compartido).',
        ],
      },
    ],
  },

  unificacion: {
    apartados: [
      {
        parrafos: [
          'En C, `x = 5` es una orden, la de calcular lo de la derecha y guardarlo en lo de la izquierda. Con unificación, el `=` dice que dos cosas son iguales, y es el sistema quien averigua cuánto tienen que valer las incógnitas para que sea verdad.',
          'En `punto(X, 2) = punto(1, Y)` las dos cosas se llaman `punto` y tienen dos partes, que se comparan de una en una. Para que coincida la primera, `X` tiene que ser 1, y para que coincida la segunda, `Y` tiene que ser 2. En una sola línea se ha aprendido algo de la izquierda y algo de la derecha.',
        ],
      },
      {
        titulo: 'Cuándo no hay manera',
        parrafos: [
          'En `punto(X, X) = punto(1, 2)`, la `X` tendría que ser 1 y 2 a la vez, así que la igualdad falla, y con `punto(1, 2) = caja(1, 2)` falla antes, porque los nombres ya son distintos. El programa no se rompe por eso. Recibe una respuesta como otra cualquiera, la de que por ese camino no hay solución.',
        ],
      },
      {
        titulo: 'Una variable que no tiene nada',
        parrafos: [
          'Una variable de C siempre tiene algo dentro, aunque sea lo que dejó otro, pero una incógnita puede estar sin saber. Si escribes `X = Y` y no se sabe nada de ninguna de las dos, se quedan atadas, y el día que una valga 5 la otra también.',
          'Con esto, una función que junta listas se convierte en algo que [se puede preguntar al revés](caso:hasta-prolog). Este libro solo está en las dos columnas de la lógica.',
        ],
      },
    ],
  },

  'logica-sin-busqueda': {
    apartados: [
      {
        parrafos: [
          'Los programas de esta columna están hechos de relaciones. `junta(X, Y, Z)` dice que `Z` es la lista `X` seguida de la lista `Y`, y no dice cuál de las tres hay que calcular.',
          'Una función que junta listas recibe `[1]` y `[2]` y da `[1, 2]`, y ahí termina lo que sabe hacer. A la relación se le puede preguntar [qué hay que poner detrás de `[1]` para que salga `[1, 2]`](caso:hasta-prolog), que se escribe `junta([1], Y, [1, 2])`. Como las dos listas empiezan por 1, se le quita a las dos y queda `junta([], Y, [2])`. Y como una lista vacía seguida de `Y` es la propia `Y`, sale `Y = [2]` sin que nadie haya escrito una función para restar listas.',
        ],
      },
      {
        titulo: 'Hasta dónde llega',
        parrafos: [
          'Mientras en cada paso haya una sola manera de seguir, contesta. Van Roy la llama lógica determinista por eso, y en su figura no lleva ningún lenguaje al lado.{vanroy fig. 2, p. 13}',
          'Pregunta ahora `junta(X, Y, [1, 2])`, sin decir ninguna de las dos primeras. La `X` puede ser la lista vacía, puede ser `[1]` y puede ser `[1, 2]`, y hay que elegir una sin saber si es la buena. Eso ya pide [el libro de al lado](logica).',
        ],
      },
    ],
  },

  logica: {
    apartados: [
      {
        parrafos: [
          'Encima se ha puesto la búsqueda. Cuando hay varias maneras de seguir, el sistema prueba una, y si no lleva a nada vuelve al sitio donde eligió y prueba la siguiente. Prolog está aquí, y SQL también.{vanroy fig. 2, p. 13}',
          '¿Qué dos listas, juntas, dan `[1, 2]`? [La primera respuesta](caso:hasta-prolog) es la vacía y `[1, 2]`. Le pides otra, vuelve atrás y te da `[1]` y `[2]`. La tercera es `[1, 2]` y la vacía, y ya no hay más. Una lista de diez elementos se puede partir de once maneras, porque el corte puede caer antes del primero, detrás del último o entre dos.',
        ],
      },
      {
        titulo: 'Lo que cuesta probar',
        parrafos: [
          'Las elecciones se multiplican. Con veinte preguntas de sí o no hay más de un millón de combinaciones, 1 048 576, y si la buena es la última habrá que pasar por todas, aunque leyendo el programa no se note, porque solo dice qué se busca.',
          'En Prolog cuenta además el orden en que has escrito las reglas, porque las prueba de arriba abajo. Una pregunta que contestaba en el acto puede no acabar nunca con las mismas reglas puestas en otro orden. Una base de datos lo hace de otra manera, y antes de empezar mira qué índices hay y se busca un camino corto.',
        ],
      },
      {
        titulo: 'Preguntar dos veces',
        parrafos: [
          'Con esta columna se acaba la balda. En las siete, hacer dos veces la misma pregunta da dos veces la misma respuesta, y en las siete de [abajo](con-nombre) hay que averiguar además qué ha pasado entre una y otra.',
        ],
      },
    ],
  },

  'con-nombre': {
    apartados: [
      {
        parrafos: [
          'En la balda de abajo hay algo que recuerda y que tiene nombre, y cualquier parte del programa que sepa ese nombre puede ir a mirarlo o a cambiarlo. En cinco columnas es [una variable](variables), y en las otras dos, [un canal](canal).',
          '¿Cuántas veces se ha llamado a `cuadrado`? Arriba había que cambiar a todos los que la llaman. Aquí se pone un contador junto a la función, ella le suma 1 cada vez y otra función dice cuánto lleva, y como a `cuadrado` se la sigue llamando igual, quien no preguntó no se entera.{vanroy §4.4, pp. 28 y 29}',
        ],
      },
      {
        titulo: 'Lo bueno y lo malo de recordar',
        parrafos: [
          'Una pieza que recuerda se va adaptando a lo que le pasa, pero si lo que recuerda está mal, o no lo sabe nadie, empieza a comportarse de forma rara. Van Roy lo llama una bendición y una maldición.{vanroy §4.4, p. 27}',
          'En el capítulo, dos funciones dejan su suma en la misma variable. La primera la deja en 54, y la segunda, que tenía que dar 119, suma encima y sale 173. Las dos están bien escritas, y para encontrar el fallo hay que saber en qué orden se las llamó.',
        ],
      },
      {
        titulo: 'Una variable que cambia y no cuenta',
        parrafos: [
          'Es la que nadie puede ver desde fuera. `sum` lleva dentro un bucle con su suma parcial, que cambia en cada vuelta, pero quien la llama le da una lista y recibe un número, y no tiene forma de verla a medias. Para él es una función de la balda de arriba.',
          'De ahí sale el consejo de Van Roy, que es juntar en una parte pequeña del programa todo lo que recuerda y escribir el resto sin memoria.{vanroy §4.4, p. 29}',
        ],
      },
    ],
  },

  variables: {
    apartados: [
      {
        parrafos: [
          'Un sitio con nombre y con un valor dentro, que se puede leer y se puede cambiar por otro, y entonces el que había se pierde. En Oz, el lenguaje de los ejemplos de Van Roy, se llama celda.{vanroy §4.4, p. 28}',
          'En una ecuación, `x` es el nombre de un valor y vale lo mismo en toda la página, pero en C es el nombre de un sitio. Por eso `x = x + 1` no tiene solución en una pizarra y en un programa se escribe a diario.',
        ],
      },
      {
        titulo: 'Lo que hace `suma = suma + 9`',
        parrafos: [
          'Tres cosas, que son leer lo que hay, sumarle 9 y escribir el resultado encima. A lo largo del bucle, `suma` vale 0, 9, 9, 25, 25, 50, 50, 54 y 54, y para saber cuánto vale en una línea hay que saber cuántas vueltas se han dado.',
          'Si solo la usa un hilo, las tres cosas van siempre seguidas. Con dos, el otro puede meterse entre que se lee y se escribe, y [se pierde lo que uno había sumado](caso:hilos-que-se-pisan).',
        ],
      },
      {
        titulo: 'Un orden que hay que respetar',
        parrafos: [
          'Una cuenta en la que nada cambia se puede repartir entre varios procesadores sin darle muchas vueltas. Cada variable, en cambio, obliga a que sus valores salgan en su orden, y lo que dependa de ella tiene que esperar.{vanroy §6.2, p. 39}',
          'Este libro está en cinco columnas, todas en esta balda. Si [se lo quitas a C](caso:sin-variables), las llamadas tienen que irse pasando lo que llevan sumado.',
        ],
      },
    ],
  },

  imperativa: {
    apartados: [
      {
        parrafos: [
          'Registros, procedimientos y [variables que cambian](variables) es lo que tienen Pascal y C.{vanroy fig. 2, p. 13} El programa es una lista de órdenes, y cada una deja las variables un poco distintas de como las encontró. La cuenta es un bucle en el que `i` va de 0 a 7 y la suma [pasa por 9, 25, 50 y 54](caso:hasta-los-objetos).',
        ],
      },
      {
        titulo: 'Por qué se parece tanto a la máquina',
        parrafos: [
          'Un procesador tiene una memoria con sitios numerados, instrucciones que leen y escriben en ellos, y saltos. Backus fue comparando pieza por pieza, y vio que las variables imitan los sitios de la memoria, los `if` y los bucles imitan los saltos, y el `=` imita los viajes a por un dato y a dejarlo.{backus p. 615}',
          'Gracias a eso el compilador lo tiene fácil, porque cada línea son unas pocas instrucciones y el bucle no pide memoria mientras cuenta. A Backus no le gustaba el precio, que es acabar pensando en el viaje de cada dato.{backus p. 616}',
        ],
      },
      {
        titulo: 'Un orden que has puesto sin querer',
        parrafos: [
          'Dos órdenes seguidas, como `a = 1` y `b = 2`, se pueden escribir al revés y no cambia nada, pero has tenido que poner una delante, y quien lo lea no sabrá si importaba. A veces lo que cuesta entender de un programa es eso, un orden que está ahí porque algo había que poner. En [la columna de su izquierda](guardas) se puede dejar sin decir.',
          'En la de su derecha están [los objetos](objetos), y para llegar a ellos hay que poner encima las clausuras.',
        ],
      },
    ],
  },

  guardas: {
    apartados: [
      {
        parrafos: [
          'Este libro deja escribir una elección sin decir cuál. Se ponen varias órdenes, cada una con su condición delante, que se llama guarda, y de las que se cumplen se hace una, la que sea. Viene de un lenguaje de Edsger Dijkstra.{vanroy §2.1, p. 15}',
          'Con el mayor de dos números se ve bien. En C se escribe `if (x >= y) m = x; else m = y;`, y con 4 y 4 [se va siempre por la primera](caso:da-igual-cual), de modo que quien lo lea puede creer que ese `>=` está ahí por algo. Con guardas se escribe «si `x >= y`, `m = x`» y «si `y >= x`, `m = y`». Con 4 y 4 valen las dos, se hace cualquiera, y `m` es 4.{hoare §2.4, p. 670} Ha quedado escrito que en un empate da lo mismo.',
        ],
      },
      {
        titulo: 'La elección que sí se nota',
        parrafos: [
          'Si cada orden apunta además de quién era el mayor, [con 4 y 4 podrá salir `x` y podrá salir `y`](caso:da-igual-cual). Las dos respuestas son buenas, y lo que venga detrás tiene que servir para cualquiera de ellas.',
        ],
      },
      {
        titulo: 'Cuando no se cumple ninguna',
        parrafos: [
          'La orden falla.{hoare §2.4, p. 669} Como no hay un `else` que se quede con lo que sobra, si te has dejado un caso te enteras la primera vez que ocurre.',
          'Y si se cumplen varias, el sistema puede quedarse siempre con la primera, o con la que le salga más barata. Que puedas recibir cualquiera no significa que las vaya a sortear.',
        ],
      },
    ],
  },

  'no-determinismo': {
    apartados: [
      {
        parrafos: [
          'Hay un dado encima de las columnas en las que el mismo programa, con los mismos datos, puede dar hoy un resultado y mañana otro. Son la de [las guardas](guardas) y tres con [hilos](hilos).',
          'Ocurre cuando se puede seguir de varias maneras, el programa no dice cuál y la elección se nota en el resultado, y Van Roy lo llama no determinismo observable.{vanroy §2.1, p. 14}',
        ],
      },
      {
        titulo: 'Quién tira el dado',
        parrafos: [
          'En las guardas se deja la elección abierta a propósito. Con hilos la hace el planificador, y sale de cosas que no están en tu programa, como lo ocupado que esté el ordenador en ese momento.',
          'También elige con [el flujo de datos](flujo), y aun así esa columna no lleva dado, porque allí [todos los cruces acaban en 54](caso:hilos-que-esperan) y desde fuera no se puede saber cuál ha tocado.',
        ],
      },
      {
        titulo: 'Un error que no se deja ver',
        parrafos: [
          'Un programa que falla una vez de cada diez mil puede pasar todas las pruebas, y cuando falla y lo repites para verlo, funciona. [El de los dos hilos que se pisan](caso:hilos-que-se-pisan) es de esos.',
        ],
      },
      {
        titulo: 'A veces hace falta',
        parrafos: [
          'Un servidor con dos clientes no puede saber cuál le hablará antes, y tiene que valer para los dos órdenes. Van Roy pide que este poder se use cuando sea necesario y solo entonces.{vanroy §2.1, pp. 14 y 15}',
        ],
      },
    ],
  },

  objetos: {
    apartados: [
      {
        parrafos: [
          'Un poco de estado, junto a las únicas funciones que lo conocen. El medidor del capítulo guarda `suma` y tiene `mira`, que le suma el cuadrado de una velocidad más, y quien lo usa puede llamar a `mira` pero no tocar `suma`.',
          'En C, la suma o vive dentro de la función y se pierde al terminar, o vive fuera, a la vista de otras. Aquí [la clausura](clausuras) se lleva su [variable](variables) consigo. El bucle ha acabado, la suma sigue ahí, y cuando llega otra partícula [pasa de 54 a 58](caso:hasta-los-objetos).',
        ],
      },
      {
        titulo: 'Una casilla con dos nombres',
        parrafos: [
          'Se llega [por dos caminos](caso:dos-caminos). Saliendo de C se ponen las clausuras, y saliendo de Scheme, las variables, y como los libros que quedan son los mismos, para Van Roy el estilo también. En su figura, la casilla lleva escrito «con objetos» y «funcional con estado».{vanroy fig. 2, p. 13}',
        ],
      },
      {
        titulo: 'No hay ningún libro de clases',
        parrafos: [
          'Una clase es una función que fabrica objetos, y con clausuras ya la tenías.{vanroy §4.2, p. 24} En el capítulo has visto dos objetos de JavaScript y nadie había escrito una clase. La herencia tampoco hace falta para llegar aquí.',
        ],
      },
      {
        titulo: 'La segunda cuenta empieza en 54',
        parrafos: [
          'Es lo que ocurre si usas el mismo medidor dos veces, porque recuerda. Por lo menos ahora sabes dónde buscar, ya que las únicas líneas que cambian `suma` están dentro de él.',
          'Mientras el programa vaya en una sola fila, aquí no hay sorpresas. Pon un hilo más y [las hay](compartido).',
        ],
      },
    ],
  },

  compartido: {
    apartados: [
      {
        parrafos: [
          'El medidor de antes, con dos [hilos](hilos) que lo usan a la vez. Es la manera más corriente de hacer varias cosas al mismo tiempo, y la que traen Java y C#.{vanroy §4.3, p. 26}',
          'Un hilo trae 25 y el otro 29. Cada uno lee el total, le suma lo suyo y lo escribe. [Si los dos leen antes de que escriba ninguno](caso:hilos-que-se-pisan), los dos ven un 0, con lo que el primero escribe 25, el segundo escribe 29 encima, y los 25 se han perdido.',
        ],
      },
      {
        titulo: 'Cuántas veces sale mal',
        parrafos: [
          'Leer y escribir, en dos hilos, son cuatro pasos que se pueden cruzar de seis maneras. En dos de ellas sale 54, en dos sale 29 y en dos, 25. Al ejecutarlo no se reparten así, porque entre leer y escribir pasa tan poco tiempo que casi siempre va todo seguido, y el error puede tardar meses en aparecer.',
        ],
      },
      {
        titulo: 'Esperar a la puerta',
        parrafos: [
          'Lo habitual es que, mientras uno lee y escribe, el otro espere. Quien quiere tocar el total pide antes un cerrojo y lo suelta al acabar. Java los trae dentro de los objetos y los llama monitores.',
          'Hay que acertar en todas partes, porque con una sola línea que cambie el total sin pedir el cerrojo vuelve el error. Y si un hilo tiene un cerrojo y pide el que tiene otro, que a su vez espera el suyo, ninguno sigue. Van Roy opina que los monitores son lo más difícil de usar de todo lo que hay para esto.{vanroy §4.3, p. 26}',
        ],
      },
      {
        titulo: 'Por qué se sigue usando',
        parrafos: [
          'Un hilo deja un millón de velocidades en la memoria y otro las lee donde están, sin copiar ninguna. Con [mensajes](mensajes) habría que mandárselas.',
          'También se puede arreglar sin que nadie espere a la puerta, [dejando que se crucen y mirando al final](transacciones) si ha pasado algo.',
        ],
      },
    ],
  },

  transacciones: {
    apartados: [
      {
        parrafos: [
          'Cada hilo trabaja como si estuviera solo, y va apuntando aparte lo que lee y lo que quiere escribir. Al acabar se comprueba si lo que leyó sigue igual. Si es así se escribe todo de golpe, y si no, se tira lo apuntado y se empieza de nuevo.',
          'Son los mismos dos hilos de antes. [El primero leyó 0, el total sigue a 0, y escribe 25](caso:el-segundo-repite). El segundo también había leído 0, pero ahora hay 25, así que lo tira, vuelve a leer, suma 25 + 29 y escribe 54. No se ha perdido nada y nadie ha pedido un cerrojo.',
        ],
      },
      {
        titulo: 'Dos pequeñas hacen una grande',
        parrafos: [
          'Se pueden juntar, y lo que sale sigue siendo todo o nada. Con cerrojos cuesta mucho hacer un programa grande y correcto pegando trozos pequeños que ya lo eran, porque al juntarlos importa qué cerrojos pide cada uno y en qué orden.{hudak §7.4, p. 26}',
        ],
      },
      {
        titulo: 'El trabajo que se tira',
        parrafos: [
          'Hay que apuntar cada lectura y cada escritura de lo que puede cambiar{hudak §7.4, p. 27}, y a veces, para nada. Con cien hilos que quieren sumar a la vez en el mismo total, en cada ronda solo entra uno y los demás repiten, así que en el peor de los casos son 100 + 99 + 98 y así hasta 1, que hacen 5050 intentos para cien sumas.',
          'Tampoco cabe dentro lo que no se puede deshacer. Si un hilo ha escrito una línea en la pantalla y le toca repetir, la línea ya ha salido.',
        ],
      },
      {
        titulo: 'Por qué lleva dado',
        parrafos: [
          'El resultado es el de haber ido de uno en uno, pero no se sabe quién fue el primero. Con dos sumas no se nota. Si uno doblara el total y el otro le quitara 1, sí.',
          'Las bases de datos trabajan así con sus tablas{vanroy §4.3, p. 26}, y el ejemplo que pone Van Roy es el SQL que se escribe dentro de otro programa.{vanroy fig. 2, p. 13}',
        ],
      },
    ],
  },

  canal: {
    apartados: [
      {
        parrafos: [
          'Otra forma de recordar es un buzón con nombre. Quien sepa el nombre deja mensajes y sigue con lo que estaba haciendo, y uno solo los va sacando.',
          'Hace falta cuando lo que llega viene de sitios que no se conocen entre sí. El teclado, la red y el reloj dejan cada uno su aviso, y el canal los pone en una fila. Con [funciones](funcional) solas tendrías que ir preguntando a los tres por turnos, casi siempre para nada.',
        ],
      },
      {
        titulo: 'Recuerda sin tener variables',
        parrafos: [
          'Lo que ha llegado y nadie ha sacado todavía es un estado, y tiene un nombre que conocen varios. Por eso sus dos columnas están en esta balda, aunque en ninguna esté el libro de [las variables](variables).',
        ],
      },
      {
        titulo: 'Si entra más de lo que sale',
        parrafos: [
          'Llegan 100 mensajes por segundo y se atienden 80, así que cada segundo se quedan 20 dentro, y en una hora son 72 000. Quien los manda no nota nada hasta que se acaba la memoria.',
          'Hay canales que lo evitan haciendo esperar a quien escribe. En CSP, un modelo de Tony Hoare, el que envía se queda parado hasta que el otro coge el mensaje. En Erlang no espera nunca.{vanroy §4.3, p. 26}',
        ],
      },
      {
        titulo: 'Quién hay al otro lado',
        parrafos: [
          'Con un solo hilo que los va atendiendo sale [un bucle de eventos](eventos), y si hay muchos hilos y cada uno tiene su canal, [has llegado a Erlang](caso:hasta-erlang).',
        ],
      },
    ],
  },

  eventos: {
    apartados: [
      {
        parrafos: [
          'Un solo hilo atiende el [canal](canal). Saca un aviso, hace lo que toque, termina y saca el siguiente. Así funciona el JavaScript de una página web, y casi todo lo que tiene ventanas y botones.',
          'Mientras atiende un aviso no se cuela nadie, de manera que puede leer un total, sumarle algo y escribirlo sin que haya cambiado entre medias. Los cerrojos sobran.',
        ],
      },
      {
        titulo: 'Sale 5 o 4, y no hay dado',
        parrafos: [
          'Una velocidad vale 3 y [llegan dos avisos](caso:hasta-erlang), uno que la dobla y otro que le quita 1. Si llega antes el de doblar, 3 × 2 − 1 = 5, y si llega antes el otro, (3 − 1) × 2 = 4.',
          'El programa no ha elegido nada. Con los mismos avisos en el mismo orden hará siempre lo mismo, y el orden viene de fuera. Por eso Van Roy lo dibuja sin el borde grueso, que es lo que aquí es [un dado](no-determinismo).{vanroy fig. 2, p. 13}',
        ],
      },
      {
        titulo: 'Uno que tarda para a todos',
        parrafos: [
          'Si atender un aviso lleva 200 milisegundos, en ese rato no se atiende ningún otro, y en una pantalla que se dibuja 60 veces por segundo son 12 dibujos que no salen. Se ve el tirón. Lo que tarda se parte en trozos, o se encarga a otro y se le dice que avise al terminar.',
        ],
      },
    ],
  },

  mensajes: {
    apartados: [
      {
        parrafos: [
          'Muchos programas como el de [su izquierda](eventos), cada uno con su hilo, su canal y sus datos. Ninguno puede mirar los de otro, y lo único que puede hacer es mandarle un mensaje. Es el estilo de Erlang.{vanroy fig. 2, p. 13}',
          'La suma se reparte entre tres. Dos hacen media cuenta cada uno y [mandan 25 y 29 al tercero](caso:hasta-erlang), que es el único que tiene el total. Como va sacando los mensajes de uno en uno, nunca hay dos sumando a la vez, y salen 54 lleguen como lleguen.',
        ],
      },
      {
        titulo: 'En qué orden llegan',
        parrafos: [
          'Los de un mismo remitente, en el orden en que los mandó.{armstrong §2.4.5, p. 25} Si vienen de dos distintos, no se sabe. Con dos sumas da igual, pero con un «dobla» y un «quita 1» ya no, y aquí quien ha decidido el orden está dentro del programa. Por eso esta columna lleva [dado](no-determinismo) y la de al lado no.',
          'Tampoco se sabe si han llegado. El otro puede haberse caído, y la única manera de enterarse es que conteste.{armstrong §2.4.3, p. 23}',
        ],
      },
      {
        titulo: 'Lo que cuesta no compartir',
        parrafos: [
          'Todo lo que se manda se copia.{armstrong §2.4.3, p. 23} Un millón de velocidades de 4 bytes son 4 millones de bytes en cada envío, cuando con [memoria compartida](compartido) el otro las leería donde están.',
          'A cambio, el fallo de uno no estropea los datos de los demás, porque no los puede tocar. Armstrong pide programarlos como si cada uno estuviera en una máquina distinta.{armstrong §2.4.3, pp. 22 y 23}',
        ],
      },
      {
        titulo: 'Se parece a un objeto',
        parrafos: [
          'Guarda algo y solo contesta a lo que entiende. La diferencia está en quien pregunta, porque a [un objeto](objetos) lo llamas y no sigues hasta que vuelve, y a uno de estos le escribes y sigues con lo tuyo.',
          'En la figura de Van Roy hay una casilla más debajo de esta. Se llega poniéndole a cada hilo una variable que solo ve él, y entonces se llama a cada uno objeto activo.{vanroy fig. 2, p. 13}',
        ],
      },
    ],
  },
};
