/**
 * Lo que se lee de cada pieza. Lo que recibe quien llama en cada situación, o en qué línea sale el error, está grabado con
 * GCC y con Clang en `ejemplos/conceptos`: en `entrada`, en `corregir` y en `total`.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  norma: '07-spec-2023-wg21-cpp23-n4950',
  buenos: '08-paper-2017-stroustrup-p0557r1-good-concepts',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  llamada: {
    apartados: [
      {
        parrafos: [
          '`total(compras)` pide la suma de un vector en el que hay una compra de 5 euros y otra de 20. Debería dar 25 y da un error, porque a una `Compra` nadie le ha puesto un `+`. Con [tres números](caso:preguntar-por-int), la misma línea vale 37.',
        ],
      },
      {
        titulo: 'Lo que hay dentro del vector decide cómo acaba',
        parrafos: [
          'A `total` se le da siempre un `std::vector`, y lo que cambia es de qué. [Unos textos](caso:dos-nombres) los pega uno detrás de otro, y con [unos punteros](caso:dos-punteros) no hay nada que hacer, porque dos direcciones no se suman. [Unos enteros pequeños](caso:un-short) sí que se podrían sumar, y es [el concepto](concepto) el que no los deja pasar.',
        ],
      },
      {
        titulo: 'Es la única línea que puede corregir quien llama',
        parrafos: [
          'Quien llama no tiene por qué haber escrito `total`, ni saber cómo suma por dentro. Si [el mensaje](error) señala esta línea, puede llamar con otra cosa o ponerle a su tipo lo que le falta, que aquí es un `+`. Si señala una de dentro, ni siquiera está claro de quién es el fallo, y por eso la plantilla lleva un control a la entrada.',
        ],
      },
    ],
  },

  deduce: {
    apartados: [
      {
        parrafos: [
          '`total` pide un `std::vector<T>` y se le ha dado un `std::vector<Compra>`. Las dos cosas son la misma si `T` es `Compra`, y de esa comparación sale la ficha que recorre la carretera.{norma §13.10.3.2, párr. 1}',
        ],
      },
      {
        titulo: 'La ficha lleva un nombre y nada más',
        parrafos: [
          'Para averiguar el tipo basta con comparar cómo se escriben los dos vectores. Todavía no se ha mirado si una `Compra` tiene un `+`, ni cuánto ocupa, ni si se puede copiar. De lo primero se encarga [la condición](plantilla/condicion), que va justo después, antes de poner el tipo en lo que la función recibe y en lo que devuelve.{norma §13.10.3.1, párr. 5}',
        ],
      },
      {
        titulo: 'Dar el tipo a mano no se salta el control',
        parrafos: [
          'También se puede escribir `total<Compra>(compras)`, y entonces no hay nada que averiguar, pero la pregunta se hace igual y la respuesta es la misma.',
        ],
      },
    ],
  },

  plantilla: {
    apartados: [
      {
        parrafos: [
          '`total` está escrita una vez para cualquier `T`, y el compilador no hace una de verdad hasta que alguien la llama. En su primera línea dice a quién deja entrar y en la segunda, qué recibe y qué devuelve. Al final está [el cuerpo](plantilla/cuerpo), donde se suma.',
        ],
      },
      {
        titulo: 'Lo que pide se lee en la primera línea',
        parrafos: [
          'Antes de C++20, esa línea decía `typename T`, que es tanto como decir que vale cualquier tipo, aunque dentro hubiera una suma y no fuera verdad. Para saber con qué se podía llamar había que leer el cuerpo entero, o probar y esperar al error. `Sumable T` lo dice sin tener que abrirla.',
        ],
      },
      {
        titulo: 'Al ejecutar no cuesta nada',
        parrafos: [
          'El control se pasa al compilar, y en el programa quedan las mismas instrucciones que si la función no pidiera nada.{buenos «Abstract», pág. 1} Lo que se paga es lo que tarda el compilador en contestar la pregunta.',
        ],
      },
    ],
  },

  'plantilla/condicion': {
    apartados: [
      {
        parrafos: [
          'En el sitio donde se escribía `typename` va ahora el nombre de [un concepto](concepto). `Sumable T` se lee «una `T` que sea sumable», y lo que el compilador entiende es la condición `Sumable<T>`{norma §13.2, párrs. 4 y 5}, que aquí se convierte en `Sumable<Compra>`.',
        ],
      },
      {
        titulo: 'Una sola palabra cambia de sitio el error',
        parrafos: [
          'Prueba a poner otra vez `typename`, sin tocar nada más. [La compra entra](caso:sin-concepto), llega hasta la suma y falla allí, en una línea de `total`. Con `Sumable`, [la misma compra](caso:preguntar-por-compra) no pasa de la entrada, y el error se da en la línea que ha escrito quien llama. En ninguno de los dos casos hay programa, pero en el segundo se sabe antes y se le dice a quien puede hacer algo.',
        ],
      },
      {
        titulo: 'Con `&&`, la segunda se mira si se cumple la primera',
        parrafos: [
          'Detrás de `requires` caben varias condiciones juntas, `requires Sumable<T> && (sizeof(T) <= 16)`. Se miran de izquierda a derecha, y en cuanto una falla se deja de mirar.{norma §13.5.2.2, párr. 2} Gracias a eso, la segunda puede hablar de algo que solo existe si se ha cumplido la primera.',
        ],
      },
    ],
  },

  concepto: {
    apartados: [
      {
        parrafos: [
          '`Sumable` es una pregunta sobre un tipo, con un nombre para poder repetirla. La respuesta es un `bool` que se sabe al compilar{norma §13.3, párr. 9}, así que también vale fuera de una plantilla, en un `static_assert` o en un `println`. Esta tiene dos partes, [la suma](concepto/suma) y [el tipo que sale de ella](concepto/resultado), y en el dibujo cada una lleva su barrera.',
        ],
      },
      {
        titulo: 'Lo que no se ha preguntado aparece después',
        parrafos: [
          'Una `Medida` se puede sumar con otra, pero para crearla hay que decir cuántos centímetros son. [El concepto la deja pasar](caso:no-se-puede-crear), porque de eso no ha preguntado nada, y el cuerpo falla en su primera línea, donde quiere una medida vacía para empezar a sumar. Para que se quede en la entrada hay que añadirle al concepto [otra línea](concepto/crear).',
        ],
      },
      {
        titulo: 'Uno que siempre dice que sí no protege de nada',
        parrafos: [
          '[`concept Sumable = true`](caso:no-pide-nada) también es un concepto, y el compilador lo acepta sin decir nada. La condición sigue escrita en la primera línea, pero no para a nadie, y la compra vuelve a fallar dentro.',
        ],
      },
      {
        titulo: 'Con `Compra` no se puede hacer una excepción',
        parrafos: [
          'Una plantilla de clase se puede escribir aparte para un tipo concreto, pero un concepto no lo admite{norma §13.7.9, nota 1}, así que no hay manera de decir que `Compra` es sumable aunque le falte el `+`. Aquí lo único que se puede hacer es ponérselo. Algunos conceptos de la biblioteca sí dejan una puerta. `std::ranges::view`, además de mirar lo que el tipo sabe hacer, mira una variable, `enable_view`, que cada uno puede poner a `true` para los suyos.{norma §26.4.4, párr. 7}',
        ],
      },
    ],
  },

  'concepto/objetos': {
    apartados: [
      {
        parrafos: [
          'Para preguntar si dos compras se suman hay que escribir `a + b`, y para eso hacen falta una `a` y una `b`. Aquí se les pone nombre y tipo, y nada más. No se crean, no ocupan sitio y no duran nada{norma §7.5.7.1, párr. 4}, de modo que se puede preguntar por una `Medida` aunque no se sepa crear ninguna.',
        ],
      },
      {
        titulo: 'Hay que preguntar con los mismos objetos que usa el cuerpo',
        parrafos: [
          'Al sumar dos `Bote` se vacían los dos, así que su `+` necesita botes que se puedan cambiar. `T a, T b` se pueden cambiar, y [el concepto contesta que sí](caso:hay-que-cambiarlos). El cuerpo, en cambio, suma con un `T const& uno`, que no se puede tocar, y falla dentro de `total`.',
          'Con [`T a, T const& b`](caso:como-el-cuerpo) se pregunta por la suma que se va a hacer, la de una `suma` que se puede cambiar y un `uno` que no, y el bote no entra. A la `a` no se le pone `const`, porque entonces se pediría de más. El concepto echaría, por ejemplo, a una `Jarra` cuyo `+` solo vacía la de la izquierda, y con esa el cuerpo puede.',
        ],
      },
    ],
  },

  'concepto/suma': {
    apartados: [
      {
        parrafos: [
          '`a + b` se lee como si se fuera a ejecutar, y no se ejecuta. El compilador busca un `+` que admita [esos dos objetos](concepto/objetos), igual que lo buscaría en cualquier otra línea del programa. Para dos `int` lo pone el lenguaje, para dos `std::string` lo pone la biblioteca y para dos compras no lo ha puesto nadie.',
        ],
      },
      {
        titulo: 'Que no exista es una respuesta',
        parrafos: [
          'En una línea corriente, una suma imposible es un error, mientras que aquí solo quiere decir que no, y la compilación sigue.{norma §7.5.7.1, párr. 5} Lo mismo pasa con [dos punteros](caso:dos-punteros), que se pueden restar para saber cuántos elementos hay entre uno y otro, pero no sumar.',
        ],
      },
      {
        titulo: 'De lo que hace el `+` no se pregunta nada',
        parrafos: [
          'El `+` de [dos textos](caso:dos-nombres) los pega, y la barrera se abre igual que con dos números, porque solo se ha preguntado si la línea se puede escribir. Un concepto que quisiera números y no textos tendría que pedir algo que los textos no tengan, como una resta.',
        ],
      },
    ],
  },

  'concepto/resultado': {
    apartados: [
      {
        parrafos: [
          'Detrás de la flecha va una condición sobre el tipo que sale de [la suma](concepto/suma). El compilador la completa poniendo ese tipo delante{norma §7.5.7.4, párr. 1.3.2}, y con dos `int` queda `std::same_as<int, int>`, que se cumple.',
        ],
      },
      {
        titulo: 'Dos `short` suman un `int`',
        parrafos: [
          'Los enteros más pequeños que un `int` se convierten en `int` antes de operar con ellos{norma §7.3.7, párr. 1, y §7.4, párr. 1.3}, y el resultado se queda así. Con [un vector de `short`](caso:un-short), lo que se pregunta es `std::same_as<int, short>`, y como no son el mismo tipo, la barrera no se abre, aunque 5, 20 y 12 se puedan sumar sin ningún problema.',
          'Cambia `std::same_as` por [`std::convertible_to`](caso:con-convertible), que se conforma con que el tipo se pueda convertir, y el mismo vector entra y da 37.',
        ],
      },
      {
        titulo: 'Si se pide de más, se quedan fuera tipos que servían',
        parrafos: [
          'El cuerpo no necesitaba tanto. Guarda cada suma en una variable de tipo `T`, y al guardarla se convierte sola, así que sin ninguna condición `total` habría dado 37 con los `short`. El concepto los rechazaba por algo que a la función le da igual, y a quien llama le salía un error en una línea que estaba bien.',
          'Con `std::convertible_to`, en cambio, nadie avisa si el total no cabe. Un `short` llega hasta 32\u202F767, y al sumar 30\u202F000 y 5000 sale −30\u202F536 sin una sola queja del compilador.',
        ],
      },
    ],
  },

  'concepto/crear': {
    seVeEn: 'concepto',
    apartados: [
      {
        parrafos: [
          '`T{}` crea uno sin darle ningún valor, y por ahí empieza [el cuerpo](plantilla/cuerpo), que hace una `suma` vacía antes de ponerse a sumar. `Sumable` no pregunta si se puede. Con [esa línea añadida](caso:pedir-que-se-cree) el control tiene una barrera más y la `Medida` se queda en ella, así que el error pasa de una línea de `total` a la de la llamada.',
        ],
      },
      {
        titulo: 'Quien escribe la clase decide si hay uno vacío',
        parrafos: [
          'Un `int` creado así vale 0{norma §9.4.1, párr. 9}, y un `std::string` no tiene ninguna letra. En una clase lo dice quien la escribe. Quien hizo `Medida` podría haber puesto que, si no se da nada, son 0 centímetros, y entonces a la medida se le abriría esta barrera, y el cuerpo también podría con ella.',
        ],
      },
      {
        titulo: 'La biblioteca ya tiene un concepto que lo pregunta',
        parrafos: [
          '`std::default_initializable` pide `T{}` y también `T t;`, sin las llaves.{norma §18.4.12} Parecen lo mismo, y con un `int const` no lo son. Con las llaves vale 0, y sin ellas se quedaría para siempre con un valor que nadie ha puesto, así que el compilador no lo admite.',
        ],
      },
    ],
  },

  si: {
    apartados: [
      {
        parrafos: [
          'Se han abierto todas las barreras, el concepto vale `true` y la ficha puede seguir. La plantilla cuenta como una más de las que se pueden llamar, y si es la mejor, o la única, se compila [el cuerpo](plantilla/cuerpo) con el tipo puesto.{norma §13.5.2.1, párr. 2}',
        ],
      },
      {
        titulo: 'Vale para lo que se ha preguntado',
        parrafos: [
          'Con [un `int`](caso:preguntar-por-int), a partir de aquí se sabe que la suma existe y que da otro `int`. De todo lo demás que haga el cuerpo no se sabe nada. [Una `Medida`](caso:no-se-puede-crear) llega hasta este mismo punto y no pasa de la primera línea del cuerpo.',
        ],
      },
      {
        titulo: 'La respuesta no puede cambiar a mitad del programa',
        parrafos: [
          'Si en una línea se pregunta por `Compra` y sale que no, y más abajo se le añade un `+` y se vuelve a preguntar, las dos respuestas serían distintas. Un programa así está mal, aunque nadie avise.{norma §13.5.2.3, párr. 3} Con esa regla el compilador puede guardarse la primera respuesta y no volver a preguntar, y por eso el `+` se escribe al lado de la clase, antes de que haga falta.',
        ],
      },
    ],
  },

  no: {
    apartados: [
      {
        parrafos: [
          'Basta con una barrera cerrada para que el concepto valga `false`. Se miran en el orden en el que están escritas y en la primera que falla se para{norma §7.5.7.1, párr. 5}, de manera que de `Compra` no se llega a preguntar de qué tipo sería la suma. La ficha se queda a un lado de la carretera, y del [cuerpo](plantilla/cuerpo) no se ha mirado nada.',
        ],
      },
      {
        titulo: 'Se retira la plantilla, y la llamada sigue viva',
        parrafos: [
          'Que la plantilla no sirva todavía no es un error.{norma §13.10.3.1, párr. 5} El compilador la quita de la lista y mira si hay otra función con el mismo nombre. Con [una segunda `total`](caso:hay-otra) que no pida nada, los números van a la primera y las compras a la segunda, sin que quien llama tenga que saber que son dos. Solo cuando no queda ninguna aparece [el mensaje](error).',
        ],
      },
    ],
  },

  'plantilla/cuerpo': {
    apartados: [
      {
        parrafos: [
          'Son dos líneas. La primera hace una `suma` vacía, que con un `int` es 0, y la segunda le va sumando lo que hay en el vector. Con [5, 20 y 12](caso:preguntar-por-int) pasa por 5 y por 25 y acaba en 37, que es lo que se devuelve.',
        ],
      },
      {
        titulo: 'Le pide al tipo cuatro cosas',
        parrafos: [
          'Tiene que poder crearse sin decir nada, sumarse, guardarse en `suma` y devolverse. [El concepto](concepto) solo pregunta por la segunda, y nadie ha comprobado que el cuerpo se conforme con eso. Con un `int` no se nota, y sí el día que llega [una `Medida`](caso:no-se-puede-crear), que puede ser años después de haber escrito la función.',
          'Al concepto se le puede pedir que [cree uno vacío](caso:pedir-que-se-cree), que sume [como suma el cuerpo](caso:como-el-cuerpo) y que se conforme con [un resultado que se pueda convertir](caso:con-convertible). Con las tres cosas puestas, [un bono](caso:no-se-puede-guardar) que una vez hecho no cambia de valor pasa todas las barreras y falla dentro, cuando el cuerpo quiere guardar el resultado.',
        ],
      },
      {
        titulo: 'Que C++ no lo compruebe fue una decisión',
        parrafos: [
          'Comprobarlo obligaría a poner en la primera línea hasta lo que hace falta para escribir un mensaje mientras se busca un fallo, y una plantilla con conceptos no podría usar otra que no los tuviera. Quienes diseñaron los conceptos calculan, a ojo, que el 90 % de lo que se gana con ellos está en decir mejor lo que se pide y en comprobarlo en la llamada.{buenos §8.2, págs. 20 y 21}',
        ],
      },
      {
        titulo: 'Se arregla en el concepto o en el cuerpo',
        parrafos: [
          'Si lo que falta es algo que la función necesita de verdad, se añade [a la pregunta](caso:pedir-que-se-cree). Si no lo es, se quita de aquí. Esta suma podría empezar por el primer elemento en lugar de por uno vacío, y entonces una `Medida` valdría, a cambio de decidir qué se devuelve cuando el vector no tiene ninguno.',
        ],
      },
    ],
  },

  error: {
    apartados: [
      {
        parrafos: [
          "Va clavado en la línea a la que culpa, que con [`Compra`](caso:preguntar-por-compra) es [la llamada](llamada), y dice `no matching function for call to 'total'`. Debajo, Clang da los motivos de uno en uno. La plantilla se ha descartado porque `Compra` no cumple `Sumable`, y no lo cumple porque `a + b` no se puede escribir.",
        ],
      },
      {
        titulo: 'Si señala el cuerpo, a quien llama no le sirve',
        parrafos: [
          'Hay cinco casos en los que aparece dentro de `total`. A [uno](caso:sin-concepto) le falta la condición, y la de [otro](caso:no-pide-nada) vale `true` para cualquiera. En los tres que quedan, el concepto no ha preguntado [si se puede crear](caso:no-se-puede-crear) o [si se puede guardar](caso:no-se-puede-guardar), o ha preguntado [con otros objetos](caso:hay-que-cambiarlos). Para que el error salga en la llamada hay que cambiar la plantilla, y eso no está en manos de quien llama.',
        ],
      },
      {
        titulo: 'El que mejor se entiende es el más largo',
        parrafos: [
          'Con el concepto, el mensaje de Clang pasa de 7 líneas a 13, y el de GCC, de 7 a 20. Aun así se entiende antes, porque la primera línea habla de lo que has escrito tú, y las que siguen van de ahí hacia dentro.',
        ],
      },
    ],
  },
};
