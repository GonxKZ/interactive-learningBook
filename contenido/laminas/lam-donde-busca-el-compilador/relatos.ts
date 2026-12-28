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
          'Es la línea `avisar(p)`, escrita dentro de un método de la clase `Alarma`, que está en el espacio de nombres `app`. Lo que se le pasa, `p`, es un `geo::Punto`.',
          'En este programa hay cuatro funciones que se llaman `avisar`: una en `app`, otra fuera de todo y dos en `geo`. Como la línea no dice cuál quiere, el compilador primero busca, que es reunir todas las que podrían ser, y cuando ya las tiene elige entre ellas la que mejor encaja con lo que se le da.{norma §6.5.1, párr. 1}',
        ],
      },
      {
        titulo: 'Se busca por dos caminos',
        parrafos: [
          '[El de siempre](caso:la-de-siempre) parte del [nombre](llamada/nombre) y va [de dentro afuera](fuera), por los sitios que rodean a la llamada, mientras que [el otro](caso:la-del-argumento) parte del [argumento](llamada/argumento) y se va derecho al [sitio donde se declaró su tipo](tipos).',
        ],
      },
      {
        titulo: 'Cuando se dice de dónde es',
        parrafos: [
          'Con [`geo::avisar(p)`](caso:con-el-apellido) se mira en `geo` y en ningún otro sitio, y no hay nada que averiguar. Lo malo es que no siempre se puede escribir así. En `std::cout << p` también se llama a una función, pero va en medio de una línea y no hay dónde ponerle el `geo::`.',
        ],
      },
      {
        titulo: 'Lo que cuesta',
        parrafos: [
          'Tiempo al compilar, y nada cuando el programa está en marcha, porque todo lo que se ve aquí ha terminado antes de que exista el ejecutable. Dentro de él solo queda una llamada a la función elegida, la misma que si se hubiera escrito su nombre entero.',
        ],
      },
    ],
  },

  'llamada/nombre': {
    apartados: [
      {
        parrafos: [
          'La palabra `avisar`, sin nada delante. A un nombre así se le llama no calificado, porque calificarlo sería decir de dónde es: con `geo::` delante si está en un espacio de nombres, o detrás de un punto o de una flecha si es de un objeto.{norma §6.5.3, párr. 4}',
        ],
      },
      {
        titulo: 'Todavía da igual qué sea',
        parrafos: [
          'El compilador va [sitio por sitio](fuera) preguntando si hay algo que se llame así, y no pregunta nada más. Puede dar con una función, con [un método](caso:un-metodo-en-medio) o con [una variable](caso:una-variable-igual), y con cualquiera de las tres deja de buscar por ese camino, aunque lo que ha encontrado no le sirva.',
        ],
      },
      {
        titulo: 'Entre paréntesis no es lo mismo',
        parrafos: [
          'Unos paréntesis de más no suelen cambiar nada, pero en [`(avisar)(p)`](caso:entre-parentesis) hacen que el compilador se conforme con la primera búsqueda.{norma §6.5.4, ejemplo 1} Se ponen para pedir que el [argumento](llamada/argumento) no aporte ninguna función. Aquí dejan fuera a la única que valía.',
        ],
      },
    ],
  },

  'llamada/argumento': {
    apartados: [
      {
        parrafos: [
          'La variable `p`, un `geo::Punto` con un 3 y un 4 dentro. Esos números dan igual para saber a qué función se llama, y eso que aquí el compilador los tiene delante, escritos en el programa. Solo mira el tipo.',
        ],
      },
      {
        titulo: 'Lo que aporta a la búsqueda',
        parrafos: [
          '`Punto` está declarado en `geo`, y con eso basta para que el compilador [vaya a mirar allí](tipos) y [aparezcan las funciones que `geo` tiene para él](caso:la-del-argumento), aunque en la línea no se nombre `geo` por ninguna parte.',
        ],
      },
      {
        titulo: 'Con otros argumentos',
        parrafos: [
          '[Un 7](caso:con-un-siete) es un `int`, que viene con el lenguaje y no es de ningún espacio de nombres, así que no aporta ningún sitio.{norma §6.5.4, párr. 3.1} [Un vector de puntos](caso:una-lista-de-puntos) aporta dos, `std` y `geo`, y un puntero a un punto lleva al mismo que el punto.{norma §6.5.4, párr. 3.4} Si hay varios argumentos se juntan los sitios de todos, y si no hay ninguno, como en `avisar()`, solo queda la primera búsqueda.',
        ],
      },
      {
        titulo: 'Ponerle otro nombre al tipo no lo cambia de sitio',
        parrafos: [
          'Aunque en `app` ponga `using Sitio = geo::Punto;`, con un `Sitio` se sigue mirando en `geo` y no en `app`, porque lo que cuenta es dónde se declaró la clase.{norma §6.5.4, párr. 3}',
        ],
      },
    ],
  },

  fuera: {
    apartados: [
      {
        parrafos: [
          'Los sitios que rodean a [la llamada](llamada), metidos uno en otro: [el bloque](fuera/bloque), [la clase](fuera/clase), [el espacio de nombres](fuera/espacio) y [el global](fuera/global). Se miran en ese orden, y en cuanto el nombre aparece en uno ya no se sigue.{norma §6.5.3, párrs. 2 y 3} En los libros se llama búsqueda no calificada.',
        ],
      },
      {
        titulo: 'Por qué se empieza por dentro',
        parrafos: [
          'Para que lo que se escribe cerca mande sobre lo que está lejos. Quien programa `app` puede ponerle `avisar` a su función sin saber si en el resto del programa hay otra, y sin miedo a que mañana alguien añada una en cualquier archivo y esta línea empiece a llamarla.',
        ],
      },
      {
        titulo: 'Lo que se pierde al pararse',
        parrafos: [
          'Las de más allá quedan tapadas, aunque encajen mejor. [Con un 7](caso:con-un-siete) se llama a la de `app`, que pide un `double`, y eso que fuera hay otra que pide justo un `int`, porque hasta esa no se ha llegado.',
        ],
      },
      {
        titulo: 'Acabar sin nada todavía no es un error',
        parrafos: [
          'Aunque [se llegue hasta el último](caso:nadie-alrededor) y no haya aparecido en ninguno, puede que lo haya por el otro camino, el [del argumento](tipos).',
        ],
      },
    ],
  },

  'fuera/bloque': {
    apartados: [
      {
        parrafos: [
          'Se empieza por lo más cercano, que es lo que hay entre las llaves de la función en la que está la llamada. Cuentan sus parámetros y las variables que se hayan declarado antes de esa línea, y si hay unas llaves dentro de otras se va también de dentro afuera.',
          'Lo normal es que aquí [no haya ningún `avisar`](caso:la-de-siempre) y se siga hacia [la clase](fuera/clase).',
        ],
      },
      {
        titulo: 'Una variable que se llama igual',
        parrafos: [
          '[Un `bool avisar = true;`](caso:una-variable-igual) tapa todas las funciones `avisar` del programa, y la llamada deja de compilar. Es un error de los que despistan, porque la función sigue estando donde estaba. Pasa lo mismo cuando se guarda un tamaño en una variable que se llama `size` y unas líneas más abajo se quiere llamar a `size(v)`.',
        ],
      },
      {
        titulo: 'Una función declarada aquí mismo',
        parrafos: [
          'Se usa poco, pero dentro de una función se puede escribir [`void avisar(int);`](caso:declarada-en-el-bloque), que dice que hay una así y que está escrita en otra parte. Tapa a las de fuera y, como la variable, [no deja mirar](freno) en el tipo del argumento.',
        ],
      },
      {
        titulo: 'Un `using`',
        parrafos: [
          '[`using lib::avisar;`](caso:un-using-en-el-bloque) trae aquí el nombre de una función de otra biblioteca, que tapa lo de fuera pero sí deja mirar en el argumento. Con `std::swap` se hace a propósito, porque después de `using std::swap;` la línea `swap(a, b);` llama a la función que traiga el tipo, y si no trae ninguna, a la de `std`.',
        ],
      },
    ],
  },

  'fuera/clase': {
    apartados: [
      {
        parrafos: [
          'Como la llamada está en un método, después del bloque se mira en su clase, con todo lo que tenga. Cuenta también lo que está escrito más abajo, porque el compilador deja los cuerpos de los métodos para cuando ya conoce la clase entera.{norma §11.4.1, párrs. 7 y 8} Así, un método puede llamar a otro sin poner nada delante, y da igual cuál se escribiera primero.',
        ],
      },
      {
        titulo: 'Las clases de las que hereda',
        parrafos: [
          'Van antes que el [espacio de nombres](fuera/espacio). Si el nombre no está en `Alarma` se busca en sus clases base,{norma §6.5.3, nota 1} y por eso lo que se hereda se puede usar como si fuera propio.',
        ],
      },
      {
        titulo: 'Un método tapa a todas las de fuera',
        parrafos: [
          '[Si `Alarma` tiene un `avisar(int)`](caso:un-metodo-en-medio), la búsqueda se para en él. A ese método no le sirve un punto, así que el programa no compila, y da igual que en `geo` haya una función hecha para puntos. Quien quiera esa tiene que escribir `geo::avisar(p)`.',
          'Un método privado de una clase base tapa igual, porque primero se busca, luego se elige, y solo al final se mira si hay permiso para usar lo elegido.{norma §6.5.1, párr. 1} El error dice entonces que es privado.',
        ],
      },
      {
        titulo: 'La base que todavía no se conoce',
        parrafos: [
          'En una plantilla, [la base que depende de `T`](caso:la-base-que-depende-de-t) se salta.{norma §13.8.2, nota 1} `Alarma<T>` hereda de `Base<T>`, que tiene un `avisar(int)`, y aun así la línea `avisar(7)` llama a la de `app`. Al leer la plantilla no se sabe qué `Base` será, y como puede haber una escrita para un tipo concreto que no tenga ese método, no se cuenta con él. Con `this->avisar(7)` se le dice al compilador que espere a saberlo.',
        ],
      },
    ],
  },

  'fuera/espacio': {
    apartados: [
      {
        parrafos: [
          'Un espacio de nombres le da un apellido común a todo lo de una biblioteca o de un programa. Desde fuera hay que decirlo, `app::avisar`, pero desde dentro de `app` no hace falta, porque esta búsqueda pasa por él antes de llegar al [global](fuera/global).',
          'En `app` hay una función, `avisar(double)`, y [la búsqueda se para en ella](caso:la-de-siempre).',
        ],
      },
      {
        titulo: 'Si hay varias',
        parrafos: [
          'La búsqueda se para en el primer sitio que tenga alguna, pero de ese sitio se las lleva todas a la [bandeja](reunidas). [Con dos en `app`](caso:dos-en-el-mismo-sitio), una para `double` y otra para `int`, un 7 va a la del `int`.',
          'Un espacio de nombres se puede repartir en varios archivos, y cuentan todos los que se hayan leído hasta esa línea. Si `app` estuviera dentro de otro, `taller::app`, y no tuviera ninguna, después de `app` se miraría en `taller`.',
        ],
      },
      {
        titulo: 'Solo lo que ya se ha leído',
        parrafos: [
          'El compilador lee de arriba abajo, y fuera de las clases no ve lo que viene después. [Con la función escrita debajo de `Alarma`](caso:escrita-mas-abajo) la búsqueda sigue hacia fuera, da con la global y se la llama, así que el programa compila y hace otra cosa solo porque unas líneas han cambiado de sitio. Se evita declarando cada función en una cabecera, que se lee al principio.',
        ],
      },
      {
        titulo: 'Estar cerca no da ventaja al elegir',
        parrafos: [
          'La de `app` sale antes, pero eso solo le sirve para tapar a las de más afuera. Contra las que trae el argumento compite como una más, y [si las dos piden un punto](caso:dos-iguales) hay un empate.',
        ],
      },
    ],
  },

  'fuera/global': {
    apartados: [
      {
        parrafos: [
          'Es el último sitio en el que se mira, donde está lo que no se ha metido en ninguna clase ni en ningún espacio de nombres. En este programa hay un `avisar(int)`.',
        ],
      },
      {
        titulo: 'Casi siempre queda tapado',
        parrafos: [
          'Basta con que `app` tenga una función con ese nombre para que [a esta no se llegue](caso:con-un-siete), encaje como encaje, y [solo aparece](caso:escrita-mas-abajo) cuando en `app` todavía no hay ninguna. Para llamarla a propósito se escribe `::avisar(7)`, con los dos puntos y sin nada delante.',
        ],
      },
      {
        titulo: 'Si tampoco está aquí',
        parrafos: [
          'Queda el otro camino, el del [argumento](tipos), y puede que [por ahí salga alguna](caso:nadie-alrededor). Si [no la hay por ninguno de los dos](caso:nada-por-ningun-lado), GCC contesta `‘avisar’ was not declared in this scope`, que quiere decir que no está declarado en ninguno de los sitios que tocaba mirar. Como muchas veces la función existe y lo que falta es escribir de dónde es, debajo del error enseña las que se llaman igual en otros sitios.',
        ],
      },
    ],
  },

  freno: {
    apartados: [
      {
        parrafos: [
          'Al argumento no se le pregunta siempre. En el camino que va hacia [sus sitios](tipos) hay una barrera, que se levanta si la primera búsqueda ha dado con una función corriente o [con nada](caso:nadie-alrededor) y se queda bajada con todo lo demás.{norma §6.5.4, párr. 1}',
        ],
      },
      {
        titulo: 'Lo que la deja bajada',
        parrafos: [
          '[Un método](caso:un-metodo-en-medio), porque dentro de una clase `avisar(p)` quiere decir `this->avisar(p)`, y ahí no pinta nada una función de otra biblioteca. También [una función declarada en el mismo bloque](caso:declarada-en-el-bloque), porque quien ha escrito esa línea ya ha dicho cuál quiere.',
          'Y [algo que no es una función](caso:una-variable-igual), como una variable. Aquí entran los objetos a los que se llama como si fueran funciones, y por eso `std::ranges::swap` está hecho así, para que nadie pueda contestar en su lugar. Con unos [paréntesis](caso:entre-parentesis) alrededor del [nombre](llamada/nombre) pasa lo mismo.',
        ],
      },
      {
        titulo: 'Un `using` no la baja',
        parrafos: [
          'La regla pregunta dónde está declarada la función, y la que trae [un `using` en el bloque](caso:un-using-en-el-bloque) sigue estando en `lib`. Lo único que ha venido es el nombre.',
        ],
      },
      {
        titulo: 'Sin ella, una clase podría perder sus métodos',
        parrafos: [
          'Bastaría con que la biblioteca de un argumento añadiera una función que se llamara igual y encajara mejor. La clase empezaría a llamarla en lugar de llamar a su propio método, sin que nadie hubiera tocado su código.',
        ],
      },
    ],
  },

  tipos: {
    apartados: [
      {
        parrafos: [
          'El tipo del [argumento](llamada/argumento) lleva a otros sitios, y en ellos están las funciones que lo acompañan. Gracias a esta búsqueda se las puede llamar desde cualquier parte sin decir de dónde son. Se llama búsqueda dependiente de argumentos, y mucha gente la nombra por sus siglas en inglés, ADL.{norma §6.5.4, párr. 1}',
        ],
      },
      {
        titulo: 'Para qué hacía falta',
        parrafos: [
          '`std::cout << p` es una llamada a una función que se llama `operator<<`. La que sabe escribir puntos la ha hecho quien hizo el punto y está a su lado, en `geo`, pero en medio de una línea así no hay sitio para poner `geo::`. Tiene que ir a mirar el compilador.',
        ],
      },
      {
        titulo: 'Aquí no se para en el primero',
        parrafos: [
          'Se mira en todos: en [el del tipo](tipos/suyo), en [los de sus clases base](tipos/bases), en [los de lo que lleve entre ángulos](tipos/huecos) y en [sus amigas](tipos/amigas). Lo que haya en cada uno se suma a lo que ya estaba en la [bandeja](reunidas).',
        ],
      },
      {
        titulo: 'Funciones que nadie ha pedido',
        parrafos: [
          'Si `geo` publica mañana una versión con otro `avisar` que encaje mejor que el tuyo, tu programa empezará a llamarlo la próxima vez que se compile, y nadie avisa. Con [el nombre entero](caso:con-el-apellido) no puede pasar.',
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
          'El primer cajón es el espacio de nombres en el que está declarada la clase `Punto`, que es `geo`.{norma §6.5.4, párr. 4} Se recogen todas las funciones que haya en él con el nombre que se busca, y [hay una](caso:la-del-argumento), `avisar(Punto)`.',
          'Los métodos no cuentan. Si la clase `Punto` tuviera un método `avisar`, por aquí no saldría, porque para llamarlo hay que poner el objeto delante, `p.avisar()`.',
        ],
      },
      {
        titulo: 'No se mira alrededor de él',
        parrafos: [
          'Esta búsqueda no va de dentro afuera como [la otra](fuera). Con una clase de `geo::detalle` se mira en `geo::detalle`, y lo que haya en `geo`, que lo contiene, no aparece aunque esté hecho para ella. Solo se mira en los dos si `detalle` se declaró con `inline namespace`, que es la manera de decir que cuenta como parte de `geo`.{norma §6.5.4, párr. 4}',
        ],
      },
      {
        titulo: 'Cuando el tipo es de otro',
        parrafos: [
          'Con [un vector de puntos](caso:una-lista-de-puntos) este cajón es `std`, que no sabe nada de avisos, y hace falta mirar también [lo que el vector lleva dentro](tipos/huecos).',
        ],
      },
      {
        titulo: 'Dos igual de buenas',
        parrafos: [
          '[Si `app` tuviera otra que pidiera un punto](caso:dos-iguales), las dos servirían igual y el programa no compilaría hasta que se dijera cuál se quiere, con `app::avisar(p)` o con `geo::avisar(p)`.',
        ],
      },
    ],
  },

  'tipos/bases': {
    apartados: [
      {
        parrafos: [
          'En el programa del dibujo `Punto` no hereda de nadie, y este cajón [no tiene nada que enseñar](caso:la-del-argumento). Si heredara de una clase, se miraría también en el espacio de nombres de esa clase, y en los de las clases de las que ella hereda.{norma §6.5.4, párr. 3.2}',
        ],
      },
      {
        titulo: 'Por qué se mira',
        parrafos: [
          'Un objeto de una clase derivada se puede usar donde se pide uno de la base. Las funciones que la biblioteca de la base haya escrito para los suyos le sirven también a él, así que hay que ir a buscarlas.',
        ],
      },
      {
        titulo: 'Con una base de otra biblioteca',
        parrafos: [
          '[`Punto` hereda de `mapa::Marca`](caso:la-de-su-base), y como en `geo` no hay ningún `avisar`, se encuentra el de `mapa`, que pide una `Marca`. Si `geo` tuviera además uno para puntos se llamaría a ese, porque recibe el punto tal como es y no solo la parte que hereda.',
        ],
      },
    ],
  },

  'tipos/huecos': {
    apartados: [
      {
        parrafos: [
          'Un `std::vector<geo::Punto>` es de `std`, pero lleva un `geo::Punto` entre los ángulos. Por eso se mira en los dos sitios, [donde está el vector](tipos/suyo) y donde está el punto.{norma §6.5.4, párr. 3.2} Un `geo::Punto` a secas no lleva nada, y este cajón se queda vacío.',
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
          'En `std::array<geo::Punto, 3>` van un tipo y un 3. Por el tipo se mira en `geo`, y el 3 no lleva a ningún sitio.{norma §6.5.4, nota 2}',
        ],
      },
      {
        titulo: 'La biblioteca se presenta aunque no la llames',
        parrafos: [
          'Un `std::vector<int>` lleva a `std` aunque dentro solo haya enteros, así que si tu programa tiene una función que se llama como una de la biblioteca, al darle un vector aparecen las dos.',
        ],
      },
    ],
  },

  'tipos/amigas': {
    apartados: [
      {
        parrafos: [
          'Una amiga es una función de fuera a la que una clase deja tocar lo que tiene privado. El permiso se da con la palabra `friend`, y la función entera se puede escribir allí mismo, entre las llaves de la clase, como la que tiene `Punto`, `friend void avisar(Punto, int)`. Aunque esté ahí dentro es una función corriente, y el punto le llega como un dato más.',
          'Es de `geo`, pero en `geo` no queda escrito su nombre.{norma §6.4.1, nota 1} Para dar con ella hay que mirar dentro de la clase, y solo lo hace esta búsqueda.{norma §6.5.4, párr. 4.2}',
        ],
      },
      {
        titulo: 'Con el apellido no se la encuentra',
        parrafos: [
          'Con [`geo::avisar`](caso:con-el-apellido) sale la otra de `geo`, y esta no. Por eso `geo::avisar(p, 1)` no compila, aunque un punto y un número sean justo lo que pide la amiga, y en cambio `avisar(p, 1)`, que dice menos, compila y la llama.',
        ],
      },
      {
        titulo: 'Por qué se esconde',
        parrafos: [
          'Para que no estorbe a los demás. Una función a la vista en `geo` se presenta en todas las llamadas que miran allí, mientras que esta solo aparece si uno de los argumentos es un `Punto`, hereda de él o lo lleva [entre ángulos](tipos/huecos). Con los operadores se nota mucho, porque se llaman todos igual.',
        ],
      },
      {
        titulo: 'Que aparezca no quiere decir que sirva',
        parrafos: [
          'En la llamada del dibujo [se la encuentra y no se la llama](caso:la-del-argumento), porque pide un punto y un número y solo se le da el punto.',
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
          'Primero se apartan las que no se pueden llamar con lo que hay. Un punto no se convierte en `double` y a la amiga le falta un dato, así que queda la de `geo`. Si quedaran varias, ganaría la que menos tuviera que convertir, y con [un 7](caso:con-un-siete) habría sido la global si hubiera llegado hasta aquí. Las reglas enteras son el asunto del capítulo «Sobrecargar y especializar».',
        ],
      },
      {
        titulo: 'Cuando no se queda con ninguna',
        parrafos: [
          '[Si no vale ninguna](caso:un-metodo-en-medio), el compilador se queja de las que ha encontrado. Aquí dice que no puede convertir un `geo::Punto` en `int`, y de la función de `geo` no dice nada, porque no la ha visto.',
          'Cuando [no ha llegado ninguna](caso:nada-por-ningun-lado) contesta que el nombre no está declarado, y con [dos que valen lo mismo](caso:dos-iguales), que la llamada es ambigua. Haber aparecido antes no desempata.',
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
