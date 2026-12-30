import type { Relato } from '#dominio/anatomia/relato.ts';

export const OBRAS = {
  cpp23: '07-spec-2023-wg21-cpp23-n4950',
  historia: '05-1993-stroustrup-hopl2-history-of-cpp-1979-1991',
} as const;

export const RELATOS: Readonly<Record<string, Relato>> = {
  new: {
    apartados: [
      {
        parrafos: [
          'En `Particula* p = new Particula(1, 2);` hay escritas dos órdenes. La primera [pide 8 bytes](new/pedir) y la segunda [construye en ellos](new/construir) una partícula con un 1 y un 2, y lo que se guarda en `p` es la dirección del primer byte.',
          'En C hacen falta varias líneas para lo mismo. Se llama a `malloc` con el tamaño, se mira si ha dado algo y se llama a la función que pone los valores, y si falta cualquiera de las dos últimas el programa compila igual. Stroustrup tomó de Simula la idea de juntarlo todo en una palabra, para que no se pudiera recibir la memoria sin los valores puestos.{historia §3.3.6, p. 26}',
        ],
      },
      {
        titulo: 'El tamaño lo saca el compilador de la clase',
        parrafos: [
          'Con `malloc`, el tamaño lo pone quien programa. Si escribe un 8 y un día la partícula tiene tres miembros, hay que acordarse de cambiarlo, y por eso se acostumbra a poner `sizeof(Particula)`. Aquí basta con el nombre de la clase, y de él salen los 8 bytes y también el tipo de lo que se guarda en `p`, que es un `Particula*`.',
        ],
      },
      {
        titulo: 'O sale una partícula entera o no sale nada',
        parrafos: [
          'Si lo que falta es memoria, [no se llega a construir](caso:sin-memoria). Si la memoria está y es el constructor el que falla, `new` [devuelve los bytes](new/lanza) antes de dejar pasar el error. En ninguno de los dos casos hay que recoger nada.',
        ],
      },
      {
        titulo: 'Quien escribe `new` se queda con un encargo',
        parrafos: [
          'A partir de ahí alguien tiene que escribir [un `delete`](delete), porque la partícula no se va a ir sola. Recorre [una vida entera](caso:una-vida) y verás las cuatro operaciones por orden, las dos de esta palabra y las dos de la otra.',
        ],
      },
    ],
  },

  'new/pedir': {
    apartados: [
      {
        parrafos: [
          'Es una llamada a `operator new(8)`, una función que recibe cuántos bytes hacen falta y contesta con la dirección del primero. No le han dicho que sean para una partícula. [A `malloc` tampoco](caso:con-malloc), y por eso ninguna de las dos puede [llamar a un constructor](new/construir).',
          'Lo que garantiza es que esos bytes no son de nadie más.{cpp23 §6.7.5.5.2, párr. 2, p. 69} Quién tiene cada trozo lo lleva apuntado el gestor de memoria, que en este programa es el de la biblioteca de C.',
        ],
      },
      {
        titulo: 'La dirección le vale a cualquier tipo corriente',
        parrafos: [
          'Un `int` tiene que empezar en un múltiplo de 4, y un `double`, en uno de 8. Como la función no sabe para qué son los bytes, da siempre una dirección que sirva para cualquier objeto de ese tamaño que no pida nada especial.{cpp23 §6.7.5.5.2, párr. 3, p. 69} En esta máquina son múltiplos de 16, y por eso la del dibujo acaba en 0.',
        ],
      },
      {
        titulo: 'Pedir 8 bytes gasta 32',
        parrafos: [
          'El gestor guarda el tamaño de cada trozo en los 8 bytes de delante, y el trozo más pequeño que reparte es de 32, así que [un millón de partículas](caso:sin-delete) ocupa 32 000 000 de bytes para guardar 8 000 000.',
        ],
      },
      {
        titulo: 'Si no hay bytes, no contesta',
        parrafos: [
          '[Pide un pebibyte](caso:sin-memoria) y no habrá dirección que dar. En lugar de contestar con un puntero nulo, como `malloc`, la función lanza `std::bad_alloc`,{cpp23 §6.7.5.5.2, párr. 4, p. 70} así que después de un `new` corriente no sirve de nada mirar si el puntero es nulo.',
        ],
      },
      {
        titulo: 'La función se puede cambiar por otra',
        parrafos: [
          'Un programa puede traer su propio `operator new`, y entonces lo usan también sus bibliotecas. Así se averigua quién pide memoria y cuánta. Una clase puede tener uno para ella sola, como [la que llenaba su sitio de ceros](caso:escribir-antes).',
        ],
      },
    ],
  },

  'new/construir': {
    apartados: [
      {
        parrafos: [
          'El constructor recibe la dirección que acaba de dar [la petición](new/pedir) y escribe en ella el 1 y el 2. Hasta que no termina no hay ninguna partícula, aunque los 8 bytes estén desde antes.{cpp23 §6.7.3, párr. 1, p. 64}',
          'Si se saltara, `p->x()` leería [lo que dejó en ese sitio](sitio/antes) quien lo tuvo antes, que puede ser un trozo de un nombre. En C es un fallo corriente, porque nada obliga a llamar a la función que pone los valores, y evitarlo fue una de las primeras cosas que Stroustrup añadió a C. Ya en 1980 el compilador garantizaba que esa función se ejecutase antes de usar el objeto.{historia §2.4, p. 7}',
        ],
      },
      {
        titulo: 'Le da igual de dónde haya salido el sitio',
        parrafos: [
          'Escrito `new (sitio) Particula(1, 2)`, con una dirección entre paréntesis, construye ahí y no pide nada, y así pasan [tres partículas](caso:un-pool) por los mismos 8 bytes. Un `std::vector` lo hace cada vez que le añades algo y todavía le queda hueco.',
        ],
      },
      {
        titulo: 'Mientras se ejecuta, el objeto está a medias',
        parrafos: [
          'Puede tener puesto el primer miembro y todavía no el segundo, y una función a la que se llame desde ahí dentro leería uno que aún no se ha escrito. También puede no acabar nunca, si [los valores no le sirven y lanza](caso:constructor-que-lanza).',
        ],
      },
      {
        titulo: 'Construir donde ya vive una acaba con ella',
        parrafos: [
          '[La nueva](caso:construir-encima) escribe un 3 y un 4 sobre el 1 y el 2, y la vida de la anterior termina porque le han usado el sitio. Su destructor no se ejecuta, y el lenguaje lo permite.{cpp23 §6.7.3, párr. 5, p. 64} Una partícula no pierde nada con eso, pero [una carta](caso:liberar-sin-destruir) perdería sus letras.',
        ],
      },
    ],
  },

  'new/lanza': {
    apartados: [
      {
        parrafos: [
          'Un constructor no devuelve nada, así que tampoco puede devolver un error. Cuando le piden una partícula imposible, como [una con masa 0](caso:constructor-que-lanza), lanza una excepción, y para entonces los bytes ya están pedidos.',
          'Quien ha escrito `new` no puede liberarlos, porque la dirección no ha llegado a su variable. El único que la conoce es `new`, y por eso es él quien los devuelve antes de dejar que la excepción siga su camino.{cpp23 §7.6.2.8, párr. 26, p. 141}',
        ],
      },
      {
        titulo: 'El destructor de lo que no llegó a nacer no se ejecuta',
        parrafos: [
          '`~Particula()` está escrito para una partícula entera, y aquí no la hay. Lo que sí se destruye son los miembros que ya se habían terminado de construir, empezando por el último.{cpp23 §14.3, párr. 3, p. 455} Si uno de ellos fuera un `std::string`, devolvería ahí sus letras.',
        ],
      },
      {
        titulo: 'Hecho a mano se olvida, y tarda en notarse',
        parrafos: [
          'Con la petición en una línea y la construcción en otra hace falta un `try` que libere los bytes y vuelva a lanzar. Un programa sin él va bien con todas las masas buenas y pierde un trozo de memoria con cada una de las malas, que son las que casi nunca se prueban.',
        ],
      },
      {
        titulo: 'En el `catch` no va ningún `delete`',
        parrafos: [
          'La variable en la que iba a guardarse la dirección [no ha recibido nada](puntero/liberado), y no hay partícula que destruir ni bytes que devolver.',
        ],
      },
    ],
  },

  delete: {
    apartados: [
      {
        parrafos: [
          'Deshace lo que hizo [`new`](new), empezando por el final. Primero [llama al destructor](delete/destruir) y después [devuelve los bytes](delete/liberar). Al revés no funcionaría, porque un destructor suele tener que leer los miembros, y los estaría leyendo en memoria que ya puede ser de otro.',
        ],
      },
      {
        titulo: 'Nadie lo escribe por ti',
        parrafos: [
          'En Java hay un recolector, que busca los objetos a los que ya no llega nadie y recupera su memoria. Stroustrup venía de Simula, que también tenía uno, y había medido que en su simulador se llevaba más del 80 % del tiempo sin encontrar nada que recoger.{historia §2.1, p. 3} Como no quería que su lenguaje dependiera de eso, puso esta palabra al lado de `new`.{historia §3.3.6, p. 26}',
          'A cambio, si se olvida, [la partícula se queda donde está](caso:sin-delete) hasta que acabe el programa.',
        ],
      },
      {
        titulo: 'La variable `p` no se entera',
        parrafos: [
          'Después de `delete p` guarda el mismo número que antes, y nada en él dice [que haya caducado](puntero/liberado). Si se escribe otra vez, [el segundo `delete`](caso:delete-dos-veces) destruye algo que ya no existe.',
        ],
      },
      {
        titulo: 'Con un puntero nulo no hay que preguntar antes',
        parrafos: [
          '`delete` ya mira [si le han dado un nulo](caso:un-puntero-nulo) y entonces no llama a ningún destructor,{cpp23 §7.6.2.9, párr. 6, p. 142} de modo que el `if (p != nullptr)` que se ve muchas veces delante sobra.',
        ],
      },
      {
        titulo: 'Conviene que lo escriba un destructor',
        parrafos: [
          'En una función con tres `return` y alguna excepción es fácil que por uno de los caminos falte, y por eso se suele guardar el puntero en una variable cuya clase haga el `delete` al destruirse. Así lo pone el compilador en todas las salidas.',
        ],
      },
    ],
  },

  'delete/destruir': {
    apartados: [
      {
        parrafos: [
          'El destructor se llama como la clase con una tilde delante, `~Particula()`, y deja recogido lo que el objeto tuviera a su cargo. El de un `std::string` [devuelve la memoria de sus letras](caso:liberar-sin-destruir), y el de un archivo lo cierra.',
          'En C, quien termina de usar una `struct` tiene que saber qué hay que soltar y con qué función, mientras que aquí lo sabe la clase y basta con destruir el objeto.',
        ],
      },
      {
        titulo: 'La vida se acaba al empezar, y los miembros van después',
        parrafos: [
          'En cuanto se entra en el destructor, la partícula [deja de contar como viva](caso:una-vida).{cpp23 §6.7.3, párr. 1, p. 64} Dentro se pueden leer todavía sus miembros, que no se destruyen hasta que se ha ejecutado el cuerpo, y lo hacen en el orden contrario a como nacieron.{cpp23 §11.4.7, párr. 13, p. 284}',
        ],
      },
      {
        titulo: 'Destruir no borra nada',
        parrafos: [
          'El 1 y el 2 [siguen escritos](sitio/despues), porque ponerlos a cero sería un trabajo que nadie ha pedido. Esta partícula tiene un destructor solo para que se vea el momento. Con dos `int` no hace falta ninguno, y sin él el compilador no pondría ni la llamada.',
        ],
      },
      {
        titulo: 'En una variable lo llama la llave que cierra',
        parrafos: [
          'El compilador lo pone [al final del bloque](caso:una-variable) en el que está declarada, sin que se vea escrito en ninguna parte.{cpp23 §11.4.7, párr. 14, p. 284} Si además lo llamas tú, [se ejecuta dos veces](caso:destruir-dos-veces).',
        ],
      },
      {
        titulo: '`delete` elige el destructor por el tipo de `p`',
        parrafos: [
          'Se fija en cómo está declarado el puntero, y casi siempre es lo mismo que hay al otro lado. Deja de serlo cuando una clase se ha hecho a partir de otra, porque un puntero a la primera puede llevar a un objeto de la segunda. Borrarlo así es comportamiento indefinido,{cpp23 §7.6.2.9, párr. 3, p. 142} y lo que suele ocurrir es que se ejecuta solo el destructor de la primera y se pierde lo que la otra hubiera añadido. Para que `delete` se lo pregunte al objeto, ese destructor tiene que llevar delante la palabra `virtual`.',
        ],
      },
    ],
  },

  'delete/liberar': {
    apartados: [
      {
        parrafos: [
          '`operator delete` recibe la dirección que dio [la petición](new/pedir) y apunta que esos bytes vuelven a estar libres. Desde ese momento el programa no puede contar con ellos para nada.',
        ],
      },
      {
        titulo: 'Quien pida lo mismo se queda con tu sitio',
        parrafos: [
          'El gestor de la biblioteca de C se guarda los trozos que le devuelven y los reparte antes de cortar otros nuevos, y por eso [la siguiente partícula](caso:despues-de-liberar) cae justo donde estaba esta. Un puntero viejo acaba leyendo los números de otra.',
        ],
      },
      {
        titulo: 'Liberar y destruir son dos funciones distintas',
        parrafos: [
          'Se puede [llamar solo a esta](caso:liberar-sin-destruir), y no es un error del lenguaje.{cpp23 §6.7.3, párr. 5, p. 64} La vida del objeto se acaba igual, porque se ha quedado sin sitio. A una partícula le da lo mismo, y una carta deja sus letras pedidas para siempre.',
        ],
      },
      {
        titulo: 'Si falta, el programa solo crece',
        parrafos: [
          'En uno que acaba enseguida no se nota, porque al terminar el sistema recupera toda su memoria. En un servidor que lleva semanas en marcha, [32 bytes por partícula](caso:sin-delete) acaban siendo todos los que hay.',
        ],
      },
      {
        titulo: 'Cada forma de pedir tiene su forma de devolver',
        parrafos: [
          'Lo de `new` vuelve con `delete` y lo de `malloc`, [con `free`](caso:con-malloc), que no llama a ningún destructor. El sitio de [una variable](caso:una-variable) se devuelve al salir de la función, sin escribir nada. Darle a `delete` una dirección que no dio `new` es comportamiento indefinido.{cpp23 §7.6.2.9, párr. 2, p. 141}',
        ],
      },
    ],
  },

  sitio: {
    apartados: [
      {
        parrafos: [
          'Son 8 bytes con su dirección, y la norma los llama almacenamiento. Están [antes de que haya partícula](sitio/antes) y también [cuando ya no la hay](sitio/despues).',
          'Mientras los dos nacen y mueren a la vez, que es lo que pasa en casi todo el código, distinguir el sitio de quien vive en él parece rebuscado. Hace falta en cuanto se quiere tener uno sin el otro, como en un `std::vector` que ha reservado para mil y tiene tres.',
        ],
      },
      {
        titulo: 'Cuánto dura depende de quién lo haya puesto',
        parrafos: [
          'El que da `new` dura hasta que alguien lo libera. El de [una variable corriente](caso:una-variable) acaba con el bloque en el que está,{cpp23 §6.7.5.4, párr. 1, p. 68} y el de [una declarada fuera de las funciones](caso:una-estatica) está desde que arranca el programa hasta que termina.{cpp23 §6.7.5.2, párr. 1, p. 68} Dentro de los tres pasa lo mismo, se construye y después se destruye.',
        ],
      },
      {
        titulo: 'Guardarlo sale más barato que pedir otro',
        parrafos: [
          'Stroustrup cuenta que en los primeros años hubo programas que pasaban en `malloc` la mitad de su tiempo o más. Casi todo se iba en pedir y soltar objetos pequeños de unas pocas clases, y lo arregló dándole a cada una de esas clases su propio repartidor.{historia §3.3.6, p. 26} [Tres partículas](caso:un-pool) que pasan por aquí le cuestan al gestor de memoria una sola petición.',
        ],
      },
    ],
  },

  'sitio/antes': {
    apartados: [
      {
        parrafos: [
          'Los 8 bytes ya son del programa y en ellos está lo que dejara el último que los usó. El `?` del dibujo no quiere decir que estén vacíos, porque un byte tiene siempre algún valor. Lo que pasa es que nadie ha dicho cuál.',
          'La partícula todavía no existe, y [con su dirección](puntero/vacio) se puede hacer muy poco más que construirla.',
        ],
      },
      {
        titulo: 'Unas veces hay ceros y otras no',
        parrafos: [
          'El sitio de [una variable de fuera de las funciones](caso:una-estatica) llega lleno de ceros, porque la norma lo promete.{cpp23 §6.9.3.2, párr. 2, p. 91} De los bytes que da `new` dice que no se sabe qué traen.{cpp23 §6.7.5.5.2, párr. 2, p. 69} En un programa recién arrancado pueden salir a cero, y entonces el fallo de no haber puesto los valores no aparece hasta que el sitio ha tenido otro dueño.',
        ],
      },
      {
        titulo: 'Lo que escribas aquí no lo hereda la partícula',
        parrafos: [
          'Parece cómodo llenar el sitio de ceros al pedirlo y ahorrarse el `= 0` de cada miembro. [Una clase que lo hacía](caso:escribir-antes) funcionó hasta que se compiló con `-O2`. Un objeto creado con `new` empieza con valores indeterminados{cpp23 §6.7.4, párr. 1, p. 67} aunque un momento antes hubiera ceros en su sitio, así que GCC entiende que nadie los va a leer y no los escribe.',
        ],
      },
      {
        titulo: 'Con `new` dura un instante, y puede durar más',
        parrafos: [
          'En una misma línea, entre pedir y construir no da tiempo a nada. Si se pide con `operator new(8)` y se construye en otra parte, el sitio puede estar así todo lo que haga falta. Es como está el hueco que le sobra a un `std::vector`.',
        ],
      },
    ],
  },

  'sitio/vida': {
    apartados: [
      {
        parrafos: [
          'Va desde que el constructor termina hasta que empieza el destructor.{cpp23 §6.7.3, párr. 1, p. 64} En ese tramo existe la partícula, y es el único en el que se le puede [preguntar algo](puntero/vivo).',
        ],
      },
      {
        titulo: 'En los bytes no se nota si está viva',
        parrafos: [
          'Tienen un 1 y un 2 mientras vive y los siguen teniendo [justo después](sitio/despues). Quien sí la tiene en cuenta es el compilador, que al traducir el programa sabe por las reglas del lenguaje qué objetos pueden estar vivos en cada línea. Si ve que ninguno puede leer lo que se va a escribir en un sitio, [se ahorra escribirlo](caso:escribir-antes).',
        ],
      },
      {
        titulo: 'Algunos objetos nacen sin constructor',
        parrafos: [
          'A una `struct` con dos `int` y nada más no hay que ejecutarle nada para que exista. Desde C++20, [la que se usa en los bytes de un `malloc`](caso:con-malloc) se da por creada en esa misma llamada, con los valores que hubiera.{cpp23 §6.7.2, párr. 10, p. 63}',
        ],
      },
      {
        titulo: 'También se acaba si se queda sin sitio',
        parrafos: [
          'Basta con que alguien [libere los bytes](caso:liberar-sin-destruir) o [construya otra en ellos](caso:construir-encima), y entonces termina sin que se ejecute ningún destructor.',
        ],
      },
      {
        titulo: 'Que se olviden de ella no la termina',
        parrafos: [
          '[Cuando se pierde la última copia de su dirección](caso:sin-delete), la partícula sigue viva y ocupando su sitio, y ya no hay manera de llegar a ella para destruirla.',
        ],
      },
    ],
  },

  'sitio/despues': {
    apartados: [
      {
        parrafos: [
          'El destructor ya se ha ejecutado, y los bytes todavía son del programa. El 1 y el 2 suelen seguir ahí, pero leerlos como si fueran de la partícula es comportamiento indefinido,{cpp23 §6.7.3, párr. 6, p. 65} porque ya no hay ninguna.',
          'Dentro de un `delete` este rato es muy corto, ya que lo siguiente que hace es [liberar](delete/liberar). Si se destruye a mano, con `p->~Particula()`, dura lo que se quiera, porque esa llamada no toca la memoria.',
        ],
      },
      {
        titulo: 'De este rato vive un *pool*',
        parrafos: [
          'Un *pool* pide los sitios una vez y se los queda. [Cuando una partícula muere](caso:un-pool), la siguiente se construye en el suyo, y el gestor de memoria no se entera de ninguna de las dos cosas.',
        ],
      },
      {
        titulo: 'Volver a destruir es un error que a veces no se ve',
        parrafos: [
          'Después de llamar a mano al destructor, [un `delete` lo ejecuta otra vez](caso:destruir-dos-veces) sobre unos bytes en los que ya no hay nadie. Con dos `int` el programa sigue como si nada. Con un `std::string` de más de quince letras, que son las que le caben dentro, el segundo intentaría devolver lo que ya devolvió el primero, y ahí se acabaría el programa.',
          'Lo que se ha destruido a mano se devuelve con `operator delete`, que solo libera.',
        ],
      },
    ],
  },

  puntero: {
    apartados: [
      {
        parrafos: [
          'En `p` hay un número, la dirección del primer byte del sitio. Es …c030 cuando los bytes se acaban de pedir y cuando la partícula está viva, y sigue siendo …c030 cuando ha muerto y cuando el sitio ya es de otro.',
          'Lo que cambia es qué se puede hacer con él. Como el número es siempre el mismo, un programa no tiene forma de preguntarle a un puntero si al otro lado queda alguien, y quien lo usa tiene que saberlo por otro camino.',
        ],
      },
      {
        titulo: 'El único que se reconoce es el nulo',
        parrafos: [
          'Es una dirección que no señala a nada, y se puede comprobar. La da [`new (std::nothrow)`](caso:sin-memoria) cuando no hay memoria, y [`delete` la acepta](caso:un-puntero-nulo) sin hacer nada con ella. Por eso hay quien escribe `p = nullptr;` después de liberar.',
        ],
      },
      {
        titulo: 'Copiar `p` no copia la partícula',
        parrafos: [
          'Con `Particula* q = p;` hay dos variables con el mismo número y una sola partícula. Un `delete` escrito con cualquiera de las dos deja [caducada](puntero/liberado) también a la otra, y poner `p` a nulo no cambia lo que hay en `q`.',
        ],
      },
      {
        titulo: 'Si se pierde `p`, la partícula se queda',
        parrafos: [
          '`p` es una variable corriente y desaparece en la llave que cierra su función. [A lo que señalaba no le pasa nada](caso:sin-delete), porque un puntero no tiene destructor que avise a nadie.',
        ],
      },
    ],
  },

  'puntero/vacio': {
    apartados: [
      {
        parrafos: [
          'La dirección es buena y en ella no hay nadie. Ocurre [antes de construir](sitio/antes) y otra vez [después de destruir](sitio/despues), y en los dos momentos está permitido lo mismo.',
          'Se puede guardar, comparar con otra y pasar a una función que espere un `void*`, que es una dirección de la que no se sabe el tipo.{cpp23 §6.7.3, párr. 6, p. 64} Y se puede [construir ahí](new/construir), que es para lo que se tiene, y [volver a hacerlo](caso:un-pool) cada vez que el sitio se quede libre.',
        ],
      },
      {
        titulo: 'El compilador deja escribir `p->x()`',
        parrafos: [
          'Le basta con el tipo de `p`, que es `Particula*`, y la función lee [lo que hubiera en el sitio](sitio/antes) y lo da por bueno. Para la norma es comportamiento indefinido.{cpp23 §6.7.3, párr. 6.2, p. 65}',
          'Con bytes de `operator new`, ni GCC ni Clang avisan de que ahí no hay ninguna partícula, ni siquiera con `-Wall -Wextra`. Con los de `malloc`, GCC sí ve que se va a leer algo que nadie ha escrito.',
        ],
      },
      {
        titulo: 'A `delete` tampoco se le puede dar',
        parrafos: [
          'Lo primero que haría es [destruir lo que no hay](delete/destruir).{cpp23 §6.7.3, párr. 6.1, p. 65} Unos bytes pedidos con `operator new(8)` en los que todavía no se ha construido nada se devuelven con `operator delete`.',
        ],
      },
    ],
  },

  'puntero/vivo': {
    apartados: [
      {
        parrafos: ['Es para lo que se quería. `p->x()` va a …c030, encuentra una partícula y contesta 1.'],
      },
      {
        titulo: 'Con una dirección se llega a todos los miembros',
        parrafos: [
          '`x_` empieza en …c030 y `v_`, que va detrás, en …c034. Ese 4 lo sabe el compilador porque ha leído la clase, y lo deja puesto dentro de la instrucción que lee `v_`.',
        ],
      },
      {
        titulo: 'Valen todas las copias, y la que importa es la última',
        parrafos: [
          'La misma dirección puede estar en diez variables, y se puede usar cualquiera [mientras la partícula viva](sitio/vida). Cuando [desaparece la última](caso:sin-delete) sin que nadie haya escrito el `delete`, el sitio queda ocupado para siempre. Eso es una fuga de memoria.',
        ],
      },
      {
        titulo: 'Si se construye otra encima, `p` pasa a ser suyo',
        parrafos: [
          '[`new (p) Particula(3, 4)`](caso:construir-encima) está permitido aunque haya una viva. Como la nueva es del mismo tipo y ocupa justo el mismo sitio, `p->x()` contesta 3 sin haber tocado `p`.{cpp23 §6.7.3, párr. 8, p. 65}',
        ],
      },
      {
        titulo: 'A la dirección de una variable no se le pone `delete`',
        parrafos: [
          'Con `&p` se tiene la dirección de [una partícula que es una variable](caso:una-variable), y mientras vive se usa como otra cualquiera, pero su sitio no lo dio `new` y `delete &p` es comportamiento indefinido.{cpp23 §7.6.2.9, párr. 2, p. 141} GCC avisa si ve las dos cosas juntas.',
        ],
      },
    ],
  },

  'puntero/liberado': {
    apartados: [
      {
        parrafos: [
          'Los bytes [han vuelto al gestor de memoria](delete/liberar), que se los puede dar a cualquiera en la petición siguiente. `p` conserva el número y ya no sirve para nada, ni siquiera para construir. A un puntero así se le llama colgante.',
        ],
      },
      {
        titulo: 'Contesta, y lo que contesta es de otro',
        parrafos: [
          '[Otra partícula cae en el mismo sitio](caso:despues-de-liberar) y `p->x()` da 7, un número tan normal como el 1. Seguir una dirección caducada es comportamiento indefinido,{cpp23 §6.7.5.1, párr. 4, p. 68} y el programa puede ir bien durante meses y dar un día un resultado raro lejos de aquí.',
        ],
      },
      {
        titulo: 'Un segundo `delete` estropea las cuentas',
        parrafos: [
          'La biblioteca de C apunta en una lista los trozos que le devuelven. Si uno entrara dos veces, más tarde se lo daría a dos dueños distintos, así que cuando [lo ve repetido](caso:delete-dos-veces) aborta el programa. No siempre lo ve, porque basta con que alguien haya pedido ese trozo entre un `delete` y el otro.',
        ],
      },
      {
        titulo: 'GCC lo ve si las dos líneas están cerca',
        parrafos: [
          'Avisa con `-Wuse-after-free` cuando el `delete` y el uso caen en la misma función. Si están en archivos distintos hay que ejecutar el programa con AddressSanitizer, que apunta qué bytes se han liberado y para en el primero que se toca.',
        ],
      },
      {
        titulo: 'A veces caduca antes de que la vea nadie',
        parrafos: [
          'Es lo que pasa con [un constructor que lanza](caso:constructor-que-lanza). La dirección no ha llegado a ninguna variable, y por eso ahí no hay ningún puntero colgante del que cuidarse.',
        ],
      },
    ],
  },
};
