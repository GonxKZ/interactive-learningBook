/**
 * Lo que se lee de cada pieza. A quién se llama en cada situación, y qué contesta el compilador cuando no puede, está
 * grabado en `ejemplos/nombres-dependientes/alarma`, con GCC y con Clang. Lo del espacio de nombres metido en otro, en
 * `ejemplos/nombres-dependientes/un-piso-adentro`.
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
          'Es la línea `avisar(p)`, escrita dentro de un método de la clase `Alarma`, que está en el espacio de nombres `app`. `p` es un `geo::Punto`.',
          'En este programa hay cuatro funciones que se llaman `avisar`: una en `app`, otra fuera de todo y dos en `geo`. El compilador tiene que decidir a cuál se refiere la línea, y lo hace en dos tiempos. Primero busca, que es reunir las que podrían ser. Después elige entre las reunidas la que mejor encaja con lo que se le da.{norma §6.5.1, párr. 1}',
        ],
      },
      {
        titulo: 'Se busca por dos caminos',
        parrafos: [
          '[El de siempre](caso:la-de-siempre) parte del [nombre](llamada/nombre) y va [de dentro afuera](fuera), por los sitios que rodean a la llamada. [El otro](caso:la-del-argumento) parte del [argumento](llamada/argumento) y va al [sitio donde se declaró su tipo](tipos).',
        ],
      },
      {
        titulo: 'Cuando se dice de dónde es',
        parrafos: [
          'Con [`geo::avisar(p)`](caso:con-el-apellido) no hay nada que averiguar. Se mira en `geo` y en ningún otro sitio. Hay llamadas en las que no se puede escribir así. En `std::cout << p` se llama a una función, y no hay dónde ponerle el `geo::`.',
        ],
      },
      {
        titulo: 'Lo que cuesta',
        parrafos: [
          'Tiempo al compilar, y nada cuando el programa funciona. Todo lo que se ve aquí ha terminado antes de que exista el ejecutable. En él solo queda una llamada a la función elegida, la misma que si se hubiera escrito su nombre entero.',
        ],
      },
    ],
  },

  'llamada/nombre': {
    apartados: [
      {
        parrafos: [
          'La palabra `avisar`, sin nada delante. A un nombre así se le llama nombre no calificado. Calificarlo es decir de dónde es: con `geo::` delante si está en un espacio de nombres, o detrás de un punto o de una flecha si es de un objeto.{norma §6.5.3, párr. 4}',
        ],
      },
      {
        titulo: 'Se busca una palabra',
        parrafos: [
          'El compilador va [sitio por sitio](fuera) preguntando si hay algo que se llame así. Todavía no le importa qué es ni si sirve. Puede dar con una función, con [un método](caso:un-metodo-en-medio) o con [una variable](caso:una-variable-igual), y con cualquiera de las tres deja de buscar por ese camino.',
        ],
      },
      {
        titulo: 'Entre paréntesis no es lo mismo',
        parrafos: [
          '[`(avisar)(p)`](caso:entre-parentesis) parece la misma llamada. Con el nombre entre paréntesis solo se hace la primera búsqueda.{norma §6.5.4, ejemplo 1} Es la manera de pedir que el [argumento](llamada/argumento) no aporte ninguna función, y aquí deja fuera a la única que valía.',
        ],
      },
    ],
  },

  'llamada/argumento': {
    apartados: [
      {
        parrafos: [
          'La variable `p`, un `geo::Punto` con un 3 y un 4 dentro. Para saber a qué función se llama solo se mira su tipo. Los números dan igual, también cuando el compilador los sabe, como aquí, que están escritos en el programa.',
        ],
      },
      {
        titulo: 'Lo que aporta a la búsqueda',
        parrafos: [
          'El tipo dice [en qué otros sitios se puede mirar](tipos). `Punto` está declarado en `geo`, y por eso [aparecen las funciones que `geo` tiene para él](caso:la-del-argumento), aunque la línea no nombre `geo`.',
        ],
      },
      {
        titulo: 'Con otros argumentos',
        parrafos: [
          '[Un 7](caso:con-un-siete) es un `int`, que no es de ningún espacio de nombres, y no aporta ningún sitio.{norma §6.5.4, párr. 3.1} [Un vector de puntos](caso:una-lista-de-puntos) aporta dos, `std` y `geo`. Un puntero a un punto lleva al mismo sitio que el punto.{norma §6.5.4, párr. 3.4} Si hay varios argumentos, se juntan los sitios de todos, y si no hay ninguno, como en `avisar()`, solo queda la primera búsqueda.',
        ],
      },
      {
        titulo: 'Ponerle otro nombre al tipo no lo cambia de sitio',
        parrafos: [
          'Con `using Sitio = geo::Punto;` escrito en `app`, un `Sitio` es un `geo::Punto` con otro nombre. Se sigue mirando en `geo`, y no en `app`, porque lo que cuenta es dónde se declaró la clase.{norma §6.5.4, párr. 3}',
        ],
      },
    ],
  },

  fuera: {
    apartados: [
      {
        parrafos: [
          'Los sitios que rodean a [la llamada](llamada), metidos uno en otro: [el bloque](fuera/bloque), [la clase](fuera/clase), [el espacio de nombres](fuera/espacio) y [el global](fuera/global). Se miran en ese orden, y se para en el primero en el que aparezca el nombre.{norma §6.5.3, párrs. 2 y 3} En los libros se llama búsqueda no calificada.',
        ],
      },
      {
        titulo: 'Por qué se empieza por dentro',
        parrafos: [
          'Así, lo que se escribe cerca manda sobre lo que está lejos. Quien programa `app` puede llamar `avisar` a su función sin saber si en el resto del programa hay otra. Si se miraran todos los sitios a la vez, una función nueva en cualquier archivo podría cambiar a quién llama esta línea.',
        ],
      },
      {
        titulo: 'Lo que se pierde al pararse',
        parrafos: [
          'Las de más allá quedan tapadas, aunque encajen mejor. [Con un 7](caso:con-un-siete), la de `app` pide un `double` y la global pide justo un `int`. Se llama a la de `app`, porque a la otra no se ha llegado.',
        ],
      },
      {
        titulo: 'Si no aparece en ninguno',
        parrafos: [
          '[Se llega hasta el último](caso:nadie-alrededor) y esta búsqueda acaba sin nada. Eso todavía no es un error. Puede que por el otro camino, el [del argumento](tipos), haya alguna.',
        ],
      },
    ],
  },

  'fuera/bloque': {
    apartados: [
      {
        parrafos: [
          'Lo que hay entre las llaves de la función en la que está la llamada. Cuentan las variables que se hayan declarado antes de esa línea y los parámetros de la función. Si hay unas llaves dentro de otras, se empieza por las de dentro.',
          'Lo normal es que aquí [no haya ningún `avisar`](caso:la-de-siempre) y se siga hacia [la clase](fuera/clase).',
        ],
      },
      {
        titulo: 'Una variable que se llama igual',
        parrafos: [
          '[Un `bool avisar = true;`](caso:una-variable-igual) tapa todas las funciones `avisar` del programa, y la llamada deja de compilar. Es un error de los que despistan, porque la función sigue estando donde estaba. Pasa igual al guardar en una variable `size` un tamaño y querer llamar después a `size(v)`.',
        ],
      },
      {
        titulo: 'Una función declarada aquí mismo',
        parrafos: [
          'Dentro de una función se puede escribir [`void avisar(int);`](caso:declarada-en-el-bloque), que dice que existe y que está escrita en otra parte. Se usa poco. También tapa a las de fuera, y además [no deja mirar](freno) en el tipo del argumento.',
        ],
      },
      {
        titulo: 'Un `using`',
        parrafos: [
          '[`using lib::avisar;`](caso:un-using-en-el-bloque) pone aquí el nombre de una función que es de otra biblioteca. Tapa lo de fuera, y sí deja mirar en el argumento. Con `std::swap` se hace a propósito. Después de `using std::swap;`, la línea `swap(a, b);` llama a la función del tipo si la tiene, y si no, a la de `std`.',
        ],
      },
    ],
  },

  'fuera/clase': {
    apartados: [
      {
        parrafos: [
          'La clase del método en el que está la llamada, con todos sus miembros. Cuenta también lo que está escrito más abajo, porque los cuerpos de los métodos se miran cuando ya se conoce la clase entera.{norma §11.4.1, párrs. 7 y 8} Gracias a eso, un método puede llamar a otro sin poner nada delante, y da igual en qué orden estén.',
        ],
      },
      {
        titulo: 'Las clases de las que hereda',
        parrafos: [
          'Si el nombre no está en `Alarma`, se busca en sus clases base antes de salir al [espacio de nombres](fuera/espacio).{norma §6.5.3, nota 1} Lo que se hereda se puede usar como si fuera propio.',
        ],
      },
      {
        titulo: 'Un método tapa a todas las de fuera',
        parrafos: [
          '[Si `Alarma` tiene un `avisar(int)`](caso:un-metodo-en-medio), la búsqueda se para en él. Un punto no le sirve, y el programa no compila, aunque en `geo` haya una función hecha para puntos. Quien quiera esa tiene que escribir `geo::avisar(p)`.',
          'Un método privado de una clase base tapa igual. Primero se busca, luego se elige, y solo al final se mira si hay permiso para usar lo elegido.{norma §6.5.1, párr. 1} El error dice entonces que es privado.',
        ],
      },
      {
        titulo: 'La base que todavía no se conoce',
        parrafos: [
          'En una plantilla, [la base que depende de `T`](caso:la-base-que-depende-de-t) se salta.{norma §13.8.2, nota 1} `Alarma<T>` hereda de `Base<T>`, que tiene un `avisar(int)`, y la línea `avisar(7)` llama a la de `app`. Al leer la plantilla no se sabe qué `Base` será, y puede haber una escrita para un tipo concreto que no tenga ese método. Con `this->avisar(7)` se espera a saberlo.',
        ],
      },
    ],
  },

  'fuera/espacio': {
    apartados: [
      {
        parrafos: [
          'Un espacio de nombres da un apellido común a todo lo de una biblioteca o de un programa. Desde fuera hay que decirlo, `app::avisar`. Dentro de `app` no hace falta, y es por esta búsqueda, que pasa por él antes de llegar al [global](fuera/global).',
          'En `app` hay una función, `avisar(double)`, y [la búsqueda se para en ella](caso:la-de-siempre).',
        ],
      },
      {
        titulo: 'Si hay varias',
        parrafos: [
          'Se recogen todas las que se llamen así y van juntas a la [bandeja](reunidas). [Con dos en `app`](caso:dos-en-el-mismo-sitio), una para `double` y otra para `int`, un 7 va a la del `int`. La búsqueda se para en el primer sitio que tenga alguna, y de ese sitio se las lleva todas.',
          'Un espacio de nombres se puede repartir en varios archivos, y cuentan todos los que se hayan leído hasta esa línea. Si `app` estuviera dentro de otro, `taller::app`, y no tuviera ninguna, después de `app` se miraría en `taller`.',
        ],
      },
      {
        titulo: 'Solo lo que ya se ha leído',
        parrafos: [
          'El compilador lee de arriba abajo, y fuera de las clases no ve lo que viene después. [Con la función escrita debajo de `Alarma`](caso:escrita-mas-abajo) se sigue hacia fuera, y si allí hay otra se la llama. El programa compila, y basta con cambiar de sitio unas líneas para que haga otra cosa. Se evita declarando cada función en una cabecera, que se lee al principio.',
        ],
      },
      {
        titulo: 'Estar cerca no da ventaja al elegir',
        parrafos: [
          'La de `app` sale antes, y con eso solo tapa a las de más afuera. Contra las que trae el argumento compite como una más. [Si las dos piden un punto](caso:dos-iguales), hay un empate.',
        ],
      },
    ],
  },

  'fuera/global': {
    apartados: [
      {
        parrafos: [
          'Lo que no está dentro de ninguna clase ni de ningún espacio de nombres. Es el último sitio en el que se mira. En este programa hay aquí un `avisar(int)`.',
        ],
      },
      {
        titulo: 'Casi siempre queda tapado',
        parrafos: [
          'Basta con que `app` tenga una función con ese nombre para que [a esta no se llegue](caso:con-un-siete), encaje como encaje. Para llamarla hay que escribir `::avisar(7)`, con los dos puntos y sin nada delante. [Solo aparece](caso:escrita-mas-abajo) cuando en `app` todavía no hay ninguna.',
        ],
      },
      {
        titulo: 'Si tampoco está aquí',
        parrafos: [
          'Queda el otro camino, el del [argumento](tipos), y puede que [por ahí salga alguna](caso:nadie-alrededor). Si [no la hay por ninguno de los dos](caso:nada-por-ningun-lado), GCC contesta `‘avisar’ was not declared in this scope`, que quiere decir que no está declarado en ninguno de los sitios que tocaba mirar. Muchas veces la función existe y falta escribir de dónde es. Por eso, debajo del error, enseña las que se llaman igual en otros sitios.',
        ],
      },
    ],
  },

  freno: {
    apartados: [
      {
        parrafos: [
          'Entre las dos búsquedas hay una condición, y aquí es una barrera en el camino que va hacia [los sitios del argumento](tipos). Se levanta si la primera ha dado con una función corriente o [con nada](caso:nadie-alrededor).{norma §6.5.4, párr. 1}',
        ],
      },
      {
        titulo: 'Lo que la deja bajada',
        parrafos: [
          '[Un método](caso:un-metodo-en-medio). Dentro de una clase, `avisar(p)` quiere decir `this->avisar(p)`, y ahí no pinta nada una función de otra biblioteca.',
          '[Una función declarada en el mismo bloque](caso:declarada-en-el-bloque). Quien ha escrito esa línea ya ha dicho cuál quiere.',
          '[Algo que no es una función](caso:una-variable-igual). Aquí entran también los objetos a los que se llama como si fueran funciones. `std::ranges::swap` es uno, y está hecho así para que nadie pueda contestar en su lugar.',
          '[Unos paréntesis](caso:entre-parentesis) alrededor del [nombre](llamada/nombre).',
        ],
      },
      {
        titulo: 'Lo que no la baja',
        parrafos: [
          '[Un `using` en el bloque](caso:un-using-en-el-bloque). La regla pregunta dónde está declarada la función, y sigue estando en `lib`. El `using` solo ha traído su nombre.',
        ],
      },
      {
        titulo: 'Si no existiera',
        parrafos: [
          'Una clase podría perder sus propios métodos. Bastaría con que la biblioteca de un argumento añadiera una función que se llamara igual y encajara mejor. La clase empezaría a llamarla sin que nadie hubiera tocado su código.',
        ],
      },
    ],
  },

  tipos: {
    apartados: [
      {
        parrafos: [
          'Los sitios a los que lleva el tipo del [argumento](llamada/argumento). De ellos salen las funciones que acompañan a ese tipo, y se las puede llamar desde cualquier parte sin decir de dónde son. Se llama búsqueda dependiente de argumentos, y mucha gente la nombra por sus siglas en inglés, ADL.{norma §6.5.4, párr. 1}',
        ],
      },
      {
        titulo: 'Para qué hacía falta',
        parrafos: [
          '`std::cout << p` es una llamada a una función que se llama `operator<<`. Sabe escribir puntos porque la ha hecho quien hizo el punto, y está a su lado, en `geo`. En medio de una cuenta no hay sitio para poner `geo::`, así que el compilador tiene que ir a mirar él.',
        ],
      },
      {
        titulo: 'Aquí no se para en el primero',
        parrafos: [
          'Se mira en todos y se junta lo que haya en cada uno: en [el del tipo](tipos/suyo), en [los de sus clases base](tipos/bases), en [los de lo que lleve entre ángulos](tipos/huecos) y en [sus amigas](tipos/amigas). Lo encontrado se suma a lo que ya había en la [bandeja](reunidas).',
        ],
      },
      {
        titulo: 'Funciones que nadie ha llamado',
        parrafos: [
          'La comodidad tiene su precio. Si `geo` publica mañana una versión con otro `avisar` que encaje mejor que el tuyo, tu programa lo llamará la próxima vez que se compile, y nadie avisa. Con [el nombre entero](caso:con-el-apellido) no puede pasar.',
        ],
      },
      {
        titulo: 'Con un número no hay dónde ir',
        parrafos: ['[Un `int`](caso:con-un-siete) es del lenguaje, y los cuatro cajones se quedan vacíos.'],
      },
    ],
  },

  'tipos/suyo': {
    apartados: [
      {
        parrafos: [
          'El espacio de nombres en el que está declarada la clase `Punto`, que es `geo`.{norma §6.5.4, párr. 4} Se recogen todas las funciones que haya en él con el nombre que se busca. [Hay una](caso:la-del-argumento), `avisar(Punto)`.',
          'Los métodos no cuentan. Si la clase `Punto` tuviera un método `avisar`, por aquí no saldría. Para llamarlo hay que escribir `p.avisar()`.',
        ],
      },
      {
        titulo: 'No se mira alrededor de él',
        parrafos: [
          'Esta búsqueda no va de dentro afuera como [la otra](fuera). Con una clase de `geo::detalle` se mira en `geo::detalle`. Lo que haya en `geo`, que lo contiene, no aparece aunque esté hecho para ella. Solo se mira en los dos si `detalle` se declaró con `inline namespace`, que es la manera de decir que cuenta como parte de `geo`.{norma §6.5.4, párr. 4}',
        ],
      },
      {
        titulo: 'Cuando el tipo es de otro',
        parrafos: [
          'Con [un vector de puntos](caso:una-lista-de-puntos), este cajón es `std`, que no sabe nada de avisos. Ahí es donde hace falta mirar también [lo que lleva dentro](tipos/huecos).',
        ],
      },
      {
        titulo: 'Dos igual de buenas',
        parrafos: [
          '[Si `app` tuviera otra que pidiera un punto](caso:dos-iguales), las dos servirían igual y el programa no compilaría. Hay que decir cuál se quiere, con `app::avisar(p)` o con `geo::avisar(p)`.',
        ],
      },
    ],
  },

  'tipos/bases': {
    apartados: [
      {
        parrafos: [
          'Si `Punto` hereda de una clase, se mira también en el espacio de nombres de esa clase, y en los de las clases de las que ella hereda.{norma §6.5.4, párr. 3.2} En el programa del dibujo no hereda de nadie, y el cajón [no tiene nada que enseñar](caso:la-del-argumento).',
        ],
      },
      {
        titulo: 'Por qué se mira',
        parrafos: [
          'Un objeto que hereda de otro se puede usar donde se pide el otro. Lo que la biblioteca de la base haya escrito para los suyos sirve también para él, y hay que ir a buscarlo.',
        ],
      },
      {
        titulo: 'Con una base de otra biblioteca',
        parrafos: [
          '[`Punto` hereda de `mapa::Marca`](caso:la-de-su-base), y en `geo` no hay ningún `avisar`. Se encuentra el de `mapa`, que pide una `Marca`. Si `geo` tuviera además uno para puntos, se llamaría a ese, porque recibe el punto tal como es y no solo la parte que hereda.',
        ],
      },
    ],
  },

  'tipos/huecos': {
    apartados: [
      {
        parrafos: [
          'Los tipos que un tipo lleva entre ángulos. Un `std::vector<geo::Punto>` lleva un `geo::Punto`, y entonces se mira [donde está el vector](tipos/suyo), que es `std`, y también donde está el punto.{norma §6.5.4, párr. 3.2} Un `geo::Punto` a secas no lleva nada.',
        ],
      },
      {
        titulo: 'Quién lo aprovecha',
        parrafos: [
          'Quien hace el punto puede haber escrito [qué hacer con una lista entera](caso:una-lista-de-puntos). Esa función no puede ir en `std`, porque ahí un programa no puede añadir las suyas.{norma §16.4.5.2.1, párr. 1} La pone en `geo`, y se la encuentra por el punto que hay entre los ángulos.',
        ],
      },
      {
        titulo: 'Un número entre los ángulos no aporta nada',
        parrafos: [
          'En `std::array<geo::Punto, 3>` van un tipo y un 3. Se mira en `geo` por el tipo. El 3 no lleva a ningún sitio.{norma §6.5.4, nota 2}',
        ],
      },
      {
        titulo: 'Lo que puede sorprender',
        parrafos: [
          'Un `std::vector<int>` lleva a `std` aunque dentro solo haya enteros. Si tu programa tiene una función que se llama como una de la biblioteca, al darle un vector aparecen las dos.',
        ],
      },
    ],
  },

  'tipos/amigas': {
    apartados: [
      {
        parrafos: [
          'Una amiga es una función de fuera a la que una clase deja tocar lo que tiene privado. El permiso se da con la palabra `friend`, y la función entera se puede escribir allí mismo, entre las llaves de la clase. `Punto` tiene una así, `friend void avisar(Punto, int)`. Aunque esté ahí dentro es una función corriente, y el punto le llega como un dato más.',
          'Es de `geo`, pero en `geo` no queda escrito su nombre.{norma §6.4.1, nota 1} Para dar con ella hay que mirar dentro de la clase, y solo lo hace esta búsqueda.{norma §6.5.4, párr. 4.2}',
        ],
      },
      {
        titulo: 'Con el apellido no se la encuentra',
        parrafos: [
          'Con [`geo::avisar`](caso:con-el-apellido) sale la otra de `geo`, y esta no. `geo::avisar(p, 1)` no compila, aunque sea justo lo que pide la amiga. `avisar(p, 1)` sí, y la llama.',
        ],
      },
      {
        titulo: 'Por qué se esconde',
        parrafos: [
          'Para que no estorbe a los demás. Una función a la vista en `geo` se presenta en todas las llamadas que miran allí. Esta solo aparece si uno de los argumentos es un `Punto`, hereda de él o lo lleva [entre ángulos](tipos/huecos). Con los operadores se nota mucho, porque se llaman todos igual.',
        ],
      },
      {
        titulo: 'Que aparezca no quiere decir que sirva',
        parrafos: [
          'En la llamada del dibujo [se la encuentra y no se la llama](caso:la-del-argumento). Pide un punto y un número, y solo se le da el punto.',
        ],
      },
    ],
  },

  reunidas: {
    apartados: [
      {
        parrafos: [
          'Lo que han traído entre las dos búsquedas. [Aquí son tres](caso:la-del-argumento): la de `app`, que pide un `double`, la amiga, que pide un punto y un número, y la de `geo`, que pide un punto. Desde este momento da igual de dónde ha salido cada una.{norma §12.2.2.2.2, párr. 3}',
        ],
      },
      {
        titulo: 'Con cuál se queda',
        parrafos: [
          'Primero se apartan las que no se pueden llamar con lo que hay. Un punto no se convierte en `double`, y a la amiga le falta un dato. Queda la de `geo`. Si quedaran varias, ganaría la que menos tuviera que convertir, y con [un 7](caso:con-un-siete) habría ganado la global si hubiera llegado hasta aquí. Las reglas enteras son el asunto del capítulo «Sobrecargar y especializar».',
        ],
      },
      {
        titulo: 'Cuando no se queda con ninguna',
        parrafos: [
          '[Si no vale ninguna](caso:un-metodo-en-medio), el compilador se queja de las que ha encontrado. Aquí dice que no puede convertir un `geo::Punto` en `int`, y de la función de `geo` no dice nada, porque no la ha visto.',
          '[Si no ha llegado ninguna](caso:nada-por-ningun-lado), dice que el nombre no está declarado.',
          '[Si valen dos por igual](caso:dos-iguales), dice que la llamada es ambigua. Haber aparecido antes no desempata.',
        ],
      },
      {
        titulo: 'Con una sola también hay sorpresas',
        parrafos: [
          'Que haya una y valga no quiere decir que sea la que se quería. [Con la de `app` escrita más abajo](caso:escrita-mas-abajo), a la bandeja llega solo la global, y se la llama sin ningún aviso.',
        ],
      },
    ],
  },
};
