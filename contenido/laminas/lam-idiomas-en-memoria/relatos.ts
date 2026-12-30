/**
 * Lo que se lee de cada pieza. Los números son los de los ejemplos del capítulo, ejecutados con GCC 15 y rustc 1.98 en
 * x86-64. Aparte se ha probado lo que no está en ellos: escribir delante de un bloque o en su hueco, cambiar el tamaño
 * de uno que está libre, una chispa sin su destructor o con él en la cabecera, una guarda sin nombre o que se mueve
 * después de soltarla, salir con `std::exit`, asignar una curva a otra de distinta clase, una curva sin `en`, sacarle a
 * una fuerza lo que lleva, sumar en el mismo vector y sumar dos de distinto largo, fallar a media edición y cuánto miden
 * `lock_guard`, `unique_lock`, `Box<dyn Curva>`, `RefCell<Escena>` y el `std::variant` de las tres curvas.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  abi: '06-2026-itanium-cxx-abi',
  alexandrescu: '07-paper-2000-alexandrescu-marginean-scopeguard',
  celdas: '10-2026-rust-std-cell',
  empotrados: 'rust-2026-embedded-book',
  glibc: '04-especificacion-2026-gnu-glibc-memory-manual',
  lea: '04-especificacion-2000-dlmalloc-lea',
  nomicon: '10-2026-rustonomicon-print',
  norma: '07-spec-2023-wg21-cpp23-n4950',
  olvidar: '10-2026-rust-std-mem-forget',
  p0052: '07-paper-2019-sommerlad-p0052r10-scope-guard',
  patrones: '10-2026-rust-design-patterns-print',
  referencia: '10-2026-the-rust-reference-print',
  sutter: '07-guide-2011-sutter-gotw100',
  veldhuizen: '08-paper-1995-veldhuizen-expression-templates',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  chispa: {
    apartados: [
      {
        parrafos: [
          'Una chispa son cinco números que dicen dónde está, a qué velocidad va y cuánto le queda. Escrita de la manera corriente, los cinco están allí donde se declara y ocupan 20 bytes. Esta usa un truco que se llama PImpl, y en ese sitio solo tiene [una dirección](chispa/puntero), porque los números se han ido [al montón](chispa/dentro), a un bloque que se pide para cada una.',
        ],
      },
      {
        titulo: 'Quién tenía que ver los cinco números',
        parrafos: [
          'Para reservarle sitio en la pila a una chispa hay que saber cuánto mide, y eso sale de sumar todo lo que lleva dentro, también lo privado.{sutter «1. What is the Pimpl Idiom, and why is it useful?»} Por eso los veían todos los archivos que tuvieran una, y al cambiar cualquiera de los cinco había que compilarlos otra vez. Ahora se le pueden [añadir el brillo y el giro](caso:otra-variable) y se compila uno solo, el que tiene escritas sus funciones.',
        ],
      },
      {
        titulo: 'De 20 bytes a 40',
        parrafos: [
          'La dirección son 8 y el bloque, 32, porque `malloc` [apunta delante cuánto mide](chispa/cabecera) y [reparte de 16 en 16](chispa/relleno). De todo lo que hay en el dibujo es [de lo que más ocupa](caso:una-chispa-por-dentro). Con cien mil chispas son 4 MB donde había 2, y además hay que pedir memoria cien mil veces.',
        ],
      },
      {
        titulo: 'Preguntarle la altura',
        parrafos: [
          '[Primero se lee la dirección y después el número](caso:preguntar-la-altura), dos viajes a la memoria donde antes bastaba uno. Además, como en la cabecera ya no se sabe qué hay en el bloque, la función que contesta tiene que estar en otro archivo, y el compilador no puede meterla en el bucle de quien la llama porque no la ve. Con una pregunta por fotograma da lo mismo, pero quien recorre cien mil chispas lo paga cien mil veces.',
        ],
      },
      {
        titulo: 'Dos chispas con los números de una',
        parrafos: [
          'Con un puntero corriente, [copiar la chispa](caso:dos-duenos) es copiar la dirección y nada más, y las dos borran el mismo bloque al morir. Un `unique_ptr` no se deja copiar, así que `Chispa otra = una;` no compila hasta que alguien escriba cómo se hace, que es pedir otro bloque y copiar en él los cinco números.',
        ],
      },
      {
        titulo: 'Está escondida, y se puede llegar a ella',
        parrafos: [
          'De la cabecera ha desaparecido la descripción, pero los 20 bytes siguen en la memoria del programa. Quien tenga una chispa puede leer su dirección, ir allí y cambiarle la altura sin llamar a ninguna función.',
        ],
      },
    ],
  },

  'chispa/puntero': {
    apartados: [
      {
        parrafos: [
          'Se llama `d` y es un `unique_ptr<Dentro>`. La cabecera dice que `Dentro` es una estructura sin contar qué lleva, y al compilador le basta, porque una dirección mide 8 bytes señale a lo que señale.',
          'La que tiene es la …020, el byte en el que empieza la `x`. El bloque empieza un poco antes, [con lo que apunta `malloc`](chispa/cabecera), aunque eso desde aquí no se sabe.',
        ],
      },
      {
        titulo: 'Se lee en cada llamada',
        parrafos: [
          'Quien quiere [la altura](caso:preguntar-la-altura), la velocidad y lo que le queda hace tres llamadas, y las tres empiezan leyendo esta dirección. Ninguna puede aprovechar lo que leyó la anterior, porque a cada función solo le dicen dónde está la chispa, y se ha compilado en otro archivo sin saber quién la iba a llamar.',
        ],
      },
      {
        titulo: 'Quién borra los números',
        parrafos: [
          'De eso se encarga `unique_ptr` cuando muere la chispa. Con un puntero corriente habría que escribir el `delete` en el destructor y acordarse también de prohibir la copia, porque si se olvida lo segundo el programa compila y [los números se borran dos veces](caso:dos-duenos).',
        ],
      },
      {
        titulo: 'Dónde se escribe el destructor',
        parrafos: [
          'Con un `= default` basta, siempre que [vaya en `chispa.cpp`](caso:quien-escribe-el-destructor) y la cabecera solo lo declare.{sutter «2. What is the best way to express the basic Pimpl Idiom in C++11?»} Si no se declara, el compilador pone uno en cada archivo en el que muera una chispa, y allí de `Dentro` no sabe más que el nombre. El error, `invalid application of ‘sizeof’ to incomplete type`, sale dentro de la biblioteca y de tu código solo enseña la línea `class Chispa {`, así que cuesta adivinar que lo que falta es un destructor.',
        ],
      },
      {
        titulo: 'Mover una chispa',
        parrafos: [
          'La nueva se lleva estos 8 bytes y en la vieja queda un 0, igual que [al mover una fuerza](caso:mover-la-fuerza). Los números no cambian de sitio, así que cuesta lo mismo con cinco variables que con cincuenta. La cabecera tiene que decir que se puede, porque C++ deja de ponerlo por su cuenta en cuanto se declara un destructor.{norma §11.4.5.3, párr. 8} La vieja sigue existiendo, y si alguien le pregunta la altura, la función lee en la dirección 4 y el sistema para el programa.',
        ],
      },
    ],
  },

  'chispa/cabecera': {
    apartados: [
      {
        parrafos: [
          'Pone 33, que son los 32 bytes del bloque y un 1. Como los tamaños son siempre múltiplos de 16, sus últimos bits serían ceros, y `malloc` los aprovecha para apuntar otras cosas. Ese 1 quiere decir que el bloque de antes está ocupado.',
        ],
      },
      {
        titulo: 'Para qué lo quiere `free`',
        parrafos: [
          'Solo le llega una dirección, la …020, y mirando los 8 bytes que hay delante sabe cuánto se le está devolviendo.{lea «Algorithms»} Sin ellos, quien pide memoria tendría que acordarse de cuánta pidió hasta el momento de soltarla.',
        ],
      },
      {
        titulo: 'No sale en `sizeof`',
        parrafos: [
          '`sizeof(Dentro)` contesta 20, y la dirección que devuelve `new` ya está detrás de estos 8 bytes. Por eso, si se suma lo que miden los objetos de un programa, sale siempre menos memoria de la que gasta. Un `float` pedido por su cuenta son 32 bytes para guardar 4.',
        ],
      },
      {
        titulo: 'Del 33 al 49',
        parrafos: [
          '[Con el brillo](caso:otra-variable) sigue poniendo 33, porque cabía en el bloque. El giro ya no cabe, y el siguiente tamaño es 48, que con su 1 es un 49.',
        ],
      },
      {
        titulo: 'Si alguien escribe encima',
        parrafos: [
          'Basta con usar el índice −1 de un array. No pasa nada en ese momento ni mucho después, hasta que se suelta el bloque y `free` se encuentra con un tamaño imposible. En la prueba paró el programa diciendo `double free or corruption (out)`, y quien lee eso se pone a buscar un bloque que se haya soltado dos veces, cuando lo que está mal es un índice.',
        ],
      },
      {
        titulo: 'Con el bloque ya libre',
        parrafos: [
          '[El 33 sigue ahí](caso:dos-duenos), aunque `malloc` no lo lee para volver a dar el bloque. Lo saca de una lista en la que todos miden 32,{lea «Algorithms»} y quien lo mira es `free`, la próxima vez que se lo devuelvan. En la prueba se cambió por un 65 después de soltarlo, y el bloque se volvió a dar como si nada. Al soltarlo otra vez fue a parar a la lista de los de 64, y el siguiente que pidió 56 bytes se llevó uno en el que caben 24.',
          'Lo que `malloc` tiene que apuntar de más va detrás, encima de los números de la chispa.',
        ],
      },
    ],
  },

  'chispa/dentro': {
    apartados: [
      {
        parrafos: [
          'Los cinco `float` van pegados, 4 bytes cada uno y en el orden en que están escritos. Empiezan por la `x` y la `y`, siguen las dos velocidades y al final está lo que le queda, que es un 2.',
        ],
      },
      {
        titulo: 'Cómo se sabe cuál es cuál',
        parrafos: [
          'En la memoria no lo pone. El compilador sabe que la `y` va detrás de un `float`, y en el código de `altura` escribe [un 4 que se suma a la dirección](caso:preguntar-la-altura). En el que lee la velocidad pone un 8 y un 12. Esos números se quedan dentro del programa ya compilado, y por eso hay que compilarlo otra vez en cuanto alguien cambia el orden o mete una variable en medio.',
        ],
      },
      {
        titulo: 'Sitio para dos más',
        parrafos: [
          '[El brillo y el giro](caso:otra-variable) quedan a 20 y a 24 bytes del principio. Si alguien los hubiera puesto delante, los otros cinco se habrían corrido 8 bytes, y tampoco se habría enterado nadie, porque el único archivo que los busca es `chispa.cpp`.',
        ],
      },
      {
        titulo: 'Lo que se lee después de borrarlos',
        parrafos: [
          '`malloc` escribe [en los 16 primeros bytes](caso:dos-duenos), y a quien lea ahí la altura le sale un número sin sentido. El último `float` no lo toca y sigue poniendo un 2. Si el programa hubiera preguntado cuánto le queda a la chispa, la respuesta habría sido buena, y nadie sospecharía nada hasta que ese bloque tuviera otro dueño.',
        ],
      },
      {
        titulo: 'Tres por viaje, o dos, o una',
        parrafos: [
          'El procesador trae la memoria en trozos de 64 bytes. Con los números a la vista, en cada trozo vienen tres chispas y parte de la siguiente, y aquí dos, porque cada una trae también los 8 bytes de `malloc` y su hueco. Eso si se pidieron seguidas. En cuanto se ordena el vector por altura, la chispa que toca después puede estar en cualquier otra parte.',
        ],
      },
    ],
  },

  'chispa/relleno': {
    apartados: [
      {
        parrafos: [
          'Se pidieron 20 bytes y hay sitio para 24. Los 8 de [`malloc`](chispa/cabecera) y los 20 de los números suman 28, y el bloque se redondea a 32.',
        ],
      },
      {
        titulo: 'Por qué de 16 en 16',
        parrafos: [
          '`malloc` no sabe para qué es la memoria que le piden, así que la da siempre empezando en un múltiplo de 16,{glibc «Allocating Aligned Memory Blocks»} que es lo más que exige cualquiera de los tipos que trae C++. Con bloques de 28 bytes, el segundo ya empezaría torcido.',
        ],
      },
      {
        titulo: 'El brillo sale gratis',
        parrafos: [
          '[Ocupa estos mismos 4 bytes](caso:otra-variable), y la chispa no gasta más. El siguiente `float` cuesta 16, porque el bloque crece de golpe y 12 de ellos vuelven a quedarse vacíos.',
        ],
      },
      {
        titulo: 'Un fallo que aquí no se nota',
        parrafos: [
          'Un bucle que da una vuelta de más por los números de la chispa acaba escribiendo en este hueco. Todo sigue funcionando, hasta que un día alguien añade el brillo y ve que cambia sin que nadie lo toque. El detector de direcciones de GCC (`-fsanitize=address`) sí protesta desde el principio, porque él recuerda que se pidieron 20 bytes y no 24.',
        ],
      },
      {
        titulo: 'Cuánto se va en huecos',
        parrafos: [
          'En cien mil chispas son 400 000 bytes, y se nota por lo pequeñas que son. En un objeto de 5000 bytes también se redondea, y lo que se pierde nunca llega a 16.',
        ],
      },
    ],
  },

  virtual: {
    apartados: [
      {
        parrafos: [
          'Una curva dice cuánto brilla [una chispa](chispa) según el trozo de vida que lleva. Esta baja en línea recta, y para eso le basta con guardar [cuánto brilla al final](virtual/dato), que es un `float` de 4 bytes metido en un objeto de 16.',
        ],
      },
      {
        titulo: 'En qué se van los otros 12',
        parrafos: [
          'Quien dibuja las chispas escribe `c.en(0.25)` sin saber si `c` es una recta, una curva suave o un escalón. [La misma línea acaba en una función o en otra](caso:la-misma-llamada), y para elegirla cada curva lleva [8 bytes que dicen de qué clase es](virtual/direccion). Los 4 que faltan son un hueco que sale de ahí. A cambio, mañana puede haber una curva nueva sin que haya que tocar nada de lo que las dibuja.',
        ],
      },
      {
        titulo: 'Con más números pesa menos',
        parrafos: [
          'Con uno, la curva mide cuatro veces lo que guarda. [Con tres](caso:mas-numeros), que son 12 bytes de 24, solo el doble, porque la dirección no crece. En una clase de 500 bytes nadie se fijaría en esos 8.',
        ],
      },
      {
        titulo: 'Lo que el compilador deja de ver',
        parrafos: [
          'Dar un salto de más cuesta poco. Lo que se paga es que el compilador no sabe a qué función va, y [si se le pregunta 64 veces seguidas](caso:la-media-de-las-dos-maneras) no puede poner esa cuenta dentro del bucle ni ahorrarse lo que se repite. Salen 21 instrucciones por valor, y [cuando sabe la clase](recurrente), 5,6.',
        ],
      },
      {
        titulo: 'Un vector con curvas distintas',
        parrafos: [
          'En un `std::vector<Curva>` no se puede meter ninguna, porque una `Curva` a secas no sabe contestar y C++ no deja construirla. Aunque supiera, en un vector todos los elementos miden lo mismo, y a cada curva se le cortaría lo que tuviera de más. Lo que se guarda son punteros, y entonces cada curva pasa a ser un bloque del montón.',
        ],
      },
    ],
  },

  'virtual/direccion': {
    apartados: [
      {
        parrafos: [
          'Pone …ce8, que es donde tiene el programa la tabla de la clase `Recta`. Como solo hay una, en mil rectas está escrita mil veces la misma dirección.',
        ],
      },
      {
        titulo: 'Qué hay en la …ce8',
        parrafos: [
          'Allí están las funciones de la clase, una dirección detrás de otra. Las dos primeras son del destructor y [la tercera es la de `en`](caso:la-misma-llamada). Delante hay dos casillas más, una con la distancia al principio del objeto, que hace falta cuando una clase hereda de varias, y otra con la descripción de la clase, que es lo que mira `dynamic_cast`.{abi §2.5.2} Son cinco en total, 40 bytes. La tabla del escalón está 80 más allá, porque entre las dos cabe la de la curva suave.',
        ],
      },
      {
        titulo: 'Se escribe dos veces',
        parrafos: [
          'Al nacer una recta, el constructor de `Curva` pone la dirección de su propia tabla, y después el de `Recta` la cambia por la suya. Si el primero llamara a `en`, el objeto todavía no sería una recta y se buscaría la función de `Curva`,{norma §11.9.5, párr. 4} que está sin escribir. El programa se pararía con un `pure virtual method called`.',
        ],
      },
      {
        titulo: 'Asignar otra curva no la cambia',
        parrafos: [
          'Si `c` es una `Curva&` que lleva a una curva suave, `c = recta;` copia los miembros que tienen en común, que en `Curva` no son ninguno, y no toca esta dirección. Después de esa línea sigue siendo suave y contesta lo mismo que antes, y GCC la ha compilado sin avisar.',
        ],
      },
      {
        titulo: 'En Rust va en otro sitio',
        parrafos: [
          'Un `Box<dyn Curva>` son 16 bytes, la dirección de la curva y, al lado, la de su tabla.{nomicon «Dynamically Sized Types (DSTs)»} La recta se queda en sus 4 bytes, y los de la tabla solo se pagan donde de verdad no se sabe de qué clase es.',
        ],
      },
    ],
  },

  'virtual/dato': {
    apartados: [
      {
        parrafos: [
          'Se llama `hasta` y es lo que brilla la chispa al morir. Con un 0, la recta baja de 1 a 0, y [al cuarto de su vida va por 0,75](caso:la-misma-llamada).',
        ],
      },
      {
        titulo: 'Los 4 bytes de detrás',
        parrafos: [
          'Están por si hay otra curva a continuación. En un array cada una empieza donde acaba la anterior, y si midiera 12 bytes, la segunda tendría [la dirección de su tabla](virtual/direccion) en el 12, que no es múltiplo de 8. Con 16 caen todas bien.',
        ],
      },
      {
        titulo: 'Añadir un número puede costar 0 u 8',
        parrafos: [
          '[El segundo cabe donde sobraba](caso:mas-numeros) y la curva mide lo mismo, mientras que el tercero ocupa 4 bytes y la hace crecer 8. También aprovecha el hueco quien hereda. Si una clase derivada añade un `float`, el compilador lo pone aquí, y ella y su base miden 16 las dos.',
        ],
      },
      {
        titulo: 'Cada función lee el suyo',
        parrafos: [
          'En el escalón, en este mismo sitio está `cuando`, el momento en que se apaga. Ninguna de las dos funciones lo comprueba, porque por la tabla solo les llegan objetos de su clase. Si por otro camino les llega uno distinto, como [el parpadeo que copió la base de la recta](caso:la-base-equivocada), leen lo que haya y siguen.',
        ],
      },
    ],
  },

  recurrente: {
    apartados: [
      {
        parrafos: [
          'Son los 4 bytes del `float`. Contesta lo mismo que [la recta de la tabla](virtual) sin llevar ni la dirección ni el hueco, porque al compilar ya se sabe que es una recta y luego no queda nada que averiguar.',
        ],
      },
      {
        titulo: 'Quién sabe ahora de qué clase es',
        parrafos: [
          '`Curva` es ahora una plantilla, un molde del que el compilador saca una clase distinta por cada nombre que se ponga entre los ángulos. La recta hereda de la que lleva el suyo, `Curva<Recta>`, y en el código de esa, donde la otra iba a mirar la tabla, pone que hay que llamar a `Recta::en`. Cuando una clase hereda así, de un molde relleno con su propio nombre, se habla de CRTP, por *curiously recurring template pattern*.',
        ],
      },
      {
        titulo: 'Una media para cada una',
        parrafos: [
          '[Al pedir la media](caso:la-media-de-las-dos-maneras), la cuenta de la recta acaba dentro del bucle y no hay llamadas. A cambio hay tres bases, `Curva<Recta>`, `Curva<Suave>` y `Curva<Escalon>`, y cada una trae su `media`. Con cincuenta clases habría cincuenta funciones casi iguales.',
        ],
      },
      {
        titulo: 'La base se cree lo que le digan',
        parrafos: [
          'Un parpadeo que [dice ser una recta](caso:la-base-equivocada) compila, y su número se lee como si fuera el de una recta, sin más señal que una media que no cuadra. Por eso el constructor de la base se deja privado, y solo puede usarlo la clase que está escrita entre los ángulos.',
        ],
      },
      {
        titulo: 'Olvidarse de `en`, y que compile',
        parrafos: [
          '[Una curva sin `en`](caso:la-que-olvida-en) se puede crear, y hasta puede estar meses en el juego, porque de un molde solo se escriben las funciones que se usan.{norma §13.9.2, párr. 11} El día que alguien le pide la media, el error sale dentro de `curvas.hpp`, en una línea que está bien. Con [funciones virtuales](virtual) se ve mucho antes. La base deja dicho que `en` es obligatoria, y el compilador no deja crear una curva que no la tenga.',
        ],
      },
      {
        titulo: 'Cuando hay que tenerlas juntas',
        parrafos: [
          'Con [las virtuales](virtual) se podía hacer un vector de punteros a la base, y aquí no hay una base que les valga a la recta y al escalón. Si la curva se elige en un menú, con el juego en marcha, hay que volver a ellas o escribir la lista de las que puede haber. Un `std::variant<Recta, Suave, Escalon>` guarda cualquiera de las tres en 8 bytes, y añadir una cuarta obliga a compilar otra vez todo lo que lo use.',
        ],
      },
      {
        titulo: 'Una curva que no guarda nada',
        parrafos: [
          'Mediría 1 byte. C++ no deja que dos objetos estén en el mismo sitio,{norma §6.7.2, párr. 8 y 9} y para eso cada uno tiene que ocupar algo, aunque no lleve nada dentro. Es lo mismo que le pasa [al estado de un pin](caso:el-mismo-en-cpp) cuando se escribe en C++.',
        ],
      },
    ],
  },

  fuerza: {
    apartados: [
      {
        parrafos: [
          'Por fuera son 8 bytes a los que se les puede preguntar hacia dónde empujan, y lo que contesta está en el montón. Ahora es un peso, y podría ser un viento, un imán o algo que alguien invente el año que viene, y desde aquí se vería igual.',
        ],
      },
      {
        titulo: 'La línea en la que se olvida el tipo',
        parrafos: [
          'En `Fuerza f = Peso{};` el compilador todavía sabe que eso es un `Peso`, y lo aprovecha para escribir una clase, `Modelo<Peso>`, que lleva el peso dentro y sabe copiarlo y preguntarle. De esa línea en adelante `f` es una `Fuerza` a secas, y lo que se sabía del peso solo está [en la tabla de su modelo](fuerza/direccion). Por eso se habla de borrado de tipos.',
        ],
      },
      {
        titulo: 'Tres lecturas para cambiar un signo',
        parrafos: [
          '[De la fuerza al modelo, del modelo a la tabla y de la tabla a la función](caso:preguntar-a-la-fuerza). Cuando por fin se llega al peso, lo único que hace es devolver su `g` con el signo cambiado, y cuesta más el camino que la cuenta. En una fuerza que tuviera que recorrer un mapa entero no se notaría.',
        ],
      },
      {
        titulo: 'Poner otra en su lugar',
        parrafos: [
          '[`f = Viento{}`](caso:un-viento-en-su-sitio) cambia lo que hay dentro con el programa en marcha, y `f` ni crece ni se mueve. Por eso pueden ir todas seguidas en un vector, aunque cada nivel las lea de un archivo y mezcle las que quiera.',
        ],
      },
      {
        titulo: 'Un `=` que pide memoria',
        parrafos: [
          '[Copiar una fuerza](caso:copiar-la-fuerza) es hacer otro modelo en otro bloque, y al leer la línea no hay nada que lo diga. [Moverla](caso:mover-la-fuerza) son 8 bytes, y la que había se queda sin nada.',
        ],
      },
      {
        titulo: 'Lo que ya no se le puede sacar',
        parrafos: [
          '[Con un imán dentro](caso:pedirle-otra-cosa) se puede saber cómo empuja en un punto, y no dónde tiene el centro, aunque esté justo detrás de la dirección de la tabla. Quien quiera dibujarlo tiene que apuntarse el centro antes de meterlo o añadir otra función al `Concepto`, y entonces la necesitan todas las fuerzas, también el peso, que no está en ningún sitio. `std::any` y `std::function` sí dejan sacar lo que llevan, si se acierta con el tipo.',
        ],
      },
      {
        titulo: 'Qué hace falta para ser una fuerza',
        parrafos: [
          'Vale cualquier cosa que se pueda copiar y que tenga una función `en` a la que se le dé un punto. No hay que heredar de nada ni saber que existe `Fuerza`. Si falta la función, el error del compilador sale dentro de `fuerza.hpp`, en una línea que no ha escrito quien se ha equivocado.',
        ],
      },
    ],
  },

  'fuerza/puntero': {
    apartados: [
      {
        parrafos: [
          'Un `unique_ptr`, como el de [la chispa](chispa), con la …040, que es donde está el modelo. Una `Fuerza` no tiene nada más, y por eso mide lo mismo con 16 bytes al otro lado que con 16 000.',
        ],
      },
      {
        titulo: 'Primero se construye y luego se cambia',
        parrafos: [
          '[Al poner un viento](caso:un-viento-en-su-sitio), su modelo se hace en otro bloque, y solo cuando está terminado se cambia esta dirección y se borra el peso. Si al pedir el bloque no quedara memoria, saltaría una excepción antes de haber tocado nada, y `f` seguiría con lo que tenía.',
        ],
      },
      {
        titulo: 'Un 0 donde había una fuerza',
        parrafos: [
          'Es lo que queda [al moverla](caso:mover-la-fuerza), y preguntarle después para el programa. La clase podría comprobarlo, pero sería un `if` en todas las llamadas para avisar de un fallo que está en otro sitio, en quien sigue usando una fuerza que ya ha dado.',
        ],
      },
      {
        titulo: 'Señala a algo que no se puede cambiar',
        parrafos: [
          'Es un `unique_ptr<const Concepto>`, así que para tener un peso con otra gravedad se hace otro peso y se pone en su lugar. Gracias a eso, el día que dos fuerzas quieran compartir un modelo grande bastará con cambiar este puntero por uno que cuente dueños, porque ninguna de las dos podrá estropeárselo a la otra.',
        ],
      },
      {
        titulo: 'Cuando el vector se queda pequeño',
        parrafos: [
          'Pide otro mayor y pasa a él estas direcciones, 8 bytes por fuerza, mientras los modelos se quedan donde estaban, por grandes que sean.',
        ],
      },
    ],
  },

  'fuerza/direccion': {
    apartados: [
      {
        parrafos: [
          'Con ella empieza el modelo, igual que [cualquier objeto con funciones virtuales](virtual/direccion). Lleva a la tabla de `Modelo<Peso>`, que tiene cuatro funciones, dos para destruirlo, `copia` y `en`.',
        ],
      },
      {
        titulo: 'Quién las ha escrito',
        parrafos: [
          'Las hizo el compilador, al encontrarse con la primera línea que metía un `Peso` en una `Fuerza`. Para los vientos hizo otras y otra tabla, la de la …cc0. Si ningún nivel usara imanes, para ellos no habría hecho ninguna.',
        ],
      },
      {
        titulo: 'Dos para destruir',
        parrafos: [
          'Una destruye el modelo y la otra, además, devuelve su memoria.{abi §2.5.2} [Al cambiar el peso por un viento](caso:un-viento-en-su-sitio) se llama a la segunda. Hay que buscarla en la tabla porque lo que tiene la fuerza es un puntero a un `Concepto`, que no dice qué clase hay que destruir ni cuántos bytes son.',
        ],
      },
      {
        titulo: 'Copiar algo sin saber cuánto mide',
        parrafos: [
          'Un modelo puede ser de 16 bytes, de 24 o de los que sean. La fuerza no lo sabe y [se lo pide a él](caso:copiar-la-fuerza), que hace otro como él mismo. El nuevo lleva esta misma dirección, porque también es un `Modelo<Peso>`.',
        ],
      },
      {
        titulo: 'Quién deja de llevarla',
        parrafos: [
          'Los modelos heredan todos de `Concepto`, pero eso está en la parte privada de una clase y no lo ve nadie. En una jerarquía corriente estos 8 bytes los llevaría cada `Peso`, también [los que están sueltos](fuerza/peso) en la pila y no se mezclan con nada.',
        ],
      },
    ],
  },

  'fuerza/peso': {
    apartados: [
      {
        parrafos: [
          'Un `Peso` como el que se podría tener en la pila, con su `g` de 9,8. No hereda de nada ni sabe que está dentro de otra cosa. Los 4 bytes que hay detrás no se usan, y están para que el modelo mida un múltiplo de 8.',
        ],
      },
      {
        titulo: 'Es una copia del que le dieron',
        parrafos: [
          'Si luego alguien le pone al suyo la gravedad de la Luna, 1,6, este sigue empujando 9,8 hacia abajo. Para cambiar lo que hay en `f` hay que [darle otra fuerza](caso:un-viento-en-su-sitio).',
        ],
      },
      {
        titulo: 'Se puede probar sin lo demás',
        parrafos: [
          '[El modelo le pasa la pregunta](caso:preguntar-a-la-fuerza) y él contesta como si se la hubieran hecho directamente. Para saber si está bien escrito no hace falta montar un campo de fuerzas. Se hace un `Peso`, se le pregunta en un punto cualquiera y tiene que salir (0, −9,8).',
        ],
      },
      {
        titulo: 'Un viento lleva tres números',
        parrafos: [
          'Guarda [con cuánta fuerza sopla y entre qué alturas](caso:un-viento-en-su-sitio), que con la dirección de la tabla son 20 bytes, y el modelo mide 24.',
        ],
      },
      {
        titulo: 'Un bloque entero para 4 bytes',
        parrafos: [
          'El modelo del peso son 16, que en el montón gastan 32. `std::function` funciona de la misma manera, y se ahorra esa petición guardándose dentro lo que es pequeño. A cambio, en la biblioteca de GCC mide siempre 32 bytes.',
        ],
      },
      {
        titulo: 'Si dentro lleva una dirección',
        parrafos: [
          'La copia será tan buena como la que sepa hacer él. Con un mapa de vientos que guardase sus datos detrás de un puntero corriente, las dos copias señalarían al mismo sitio y se volvería a lo de [las dos chispas](caso:dos-duenos), por muy bien escrita que esté la `Fuerza`.',
        ],
      },
    ],
  },

  cuenta: {
    apartados: [
      {
        parrafos: [
          '`a + b` devuelve estos 16 bytes, que dicen [dónde están los dos vectores](cuenta/lados), y la suma se queda sin hacer. Que haya que sumarlos y no restarlos tampoco está en la memoria. Lo dice su tipo, `Cuenta<Suma, Vec, Vec>`, y como los tipos así se escriben con plantillas, a esto se le llama plantillas de expresión.',
        ],
      },
      {
        titulo: 'Los vectores que se ahorran',
        parrafos: [
          'Un operador corriente tiene que devolver un vector, y para eso pide memoria, lo llena y lo entrega. En `(a + b) / (c - d)` salen tres, y dos de ellos solo han servido para calcular el tercero. Con un millón de números son 8 MB cada uno, que se escriben enteros para leerlos una vez.',
        ],
      },
      {
        titulo: 'Cuándo se suma de verdad',
        parrafos: [
          'La suma se hace [al asignarla](caso:hacer-la-cuenta). El bucle lo tiene `y`, que va pidiendo los elementos de uno en uno. Al pedir el primero se suman el 1 y el 10, y el 11 va directo a su sitio. La cuenta no se queda con ningún resultado, así que pedirle dos veces el mismo elemento es sumarlo dos veces.',
        ],
      },
      {
        titulo: 'Si `a` cambia antes de tiempo',
        parrafos: [
          '[El resultado sale con el valor nuevo](caso:cambiar-un-lado). Quien escribe `auto suma = a + b;` espera un vector con los números de ese momento, que es lo que le habría dado un operador corriente.',
        ],
      },
      {
        titulo: 'Si `b` es más corto que `a`',
        parrafos: [
          '[Con dos números en `b` y cuatro en `a`](caso:uno-mas-corto) la línea compila, y GCC no avisa ni con `-Wall -Wextra`. Los que faltan se leen detrás de `b`, donde en la prueba había un hueco a 0 y el 49 de `malloc`, que como `double` es 2,4 × 10⁻³²². Por eso salen 11, 22, 3 y 4, que parece lo que daría un `b` con dos ceros al final. Compilada sin optimizar, la biblioteca de GCC 15 mira cada índice y para el programa en el primero que se sale, pero el juego se entrega optimizado. Lo que se hace es comparar los dos largos en el operador, una sola vez por cuenta.',
        ],
      },
      {
        titulo: 'Guardar el resultado encima de `a`',
        parrafos: [
          '`a = a + b` sale bien, porque para el elemento 2 solo hacen falta los elementos 2. Con una operación que mire también al de antes, ya no. Sumar cada número con el anterior, si son 1, 2, 3 y 4, tiene que dar 1, 3, 5 y 7, y escrito en el mismo vector da 1, 3, 6 y 10, porque cada suma se encuentra con la que se acaba de escribir.',
        ],
      },
    ],
  },

  'cuenta/lados': {
    apartados: [
      {
        parrafos: [
          'Son dos referencias, que dentro de un objeto ocupan lo que dos direcciones. La …600 es la de `a` y la …620, la de `b`. Cada una lleva a un `Vec`, que es quien sabe dónde están sus números.',
        ],
      },
      {
        titulo: 'Un lado puede ser otra cuenta',
        parrafos: [
          'En `(a + b) / (c - d)` [la división no señala a ningún vector](caso:guardada-para-luego). Señala a una suma y a una resta, y son ellas las que saben de los cuatro. Al optimizar, el compilador ve el camino entero y el bucle acaba leyendo los números directamente.',
        ],
      },
      {
        titulo: 'Hasta cuándo valen',
        parrafos: [
          '`a` y `b` son variables y siguen ahí en la línea siguiente. La suma y la resta no tienen nombre, y mueren [en el punto y coma](caso:guardada-para-luego),{norma §6.7.7, párr. 4} que cuando todo va en una línea es después de haber escrito el resultado. Si se parte en dos, la segunda lee donde ya no hay nada. Sin optimizar sale bien, porque nadie ha usado todavía esa memoria para otra cosa.',
        ],
      },
      {
        titulo: 'Devolver una suma desde una función',
        parrafos: [
          'Si los dos vectores son de la función, `return a + b;` devuelve las direcciones de algo que se destruye al salir. GCC lo compila sin avisar con `-Wall -Wextra`, y al leer el resultado el sistema para el programa. Hay que hacer la suma dentro, en un `Vec`, y devolver el `Vec`.',
        ],
      },
      {
        titulo: 'Por qué no se copian',
        parrafos: [
          'Copiar un vector de un millón de números para apuntar que hay que sumarlo costaría tanto como sumarlo. Las cuentas intermedias sí se podrían copiar, que son 16 bytes. Es lo que hacía Veldhuizen,{veldhuizen «Optimizing Vector Expressions»} y así la división guardada en una variable seguiría valiendo mientras vivieran los cuatro vectores.',
        ],
      },
    ],
  },

  guarda: {
    apartados: [
      {
        parrafos: [
          'Es una guarda de ámbito, un objeto que está en la pila esperando a que lo destruyan. Eso ocurre cuando el programa sale de su bloque, da igual por dónde, y entonces hace [lo que tenía apuntado](guarda/accion), que aquí es restar un archivo de los que hay abiertos.',
        ],
      },
      {
        titulo: 'Todas las maneras de salir',
        parrafos: [
          'Una función puede acabar por el final, por un `return` a la mitad o porque algo de lo que llama lanza una excepción. Para que la cuenta quedara bien en todas hacía falta un `try`, y con dos cosas que deshacer, uno dentro de otro.{alexandrescu «Solution 1: Brute Force»}',
        ],
      },
      {
        titulo: 'Tres finales',
        parrafos: [
          '[Si falla la escritura](caso:falla-al-escribir), resta. [Si todo va bien](caso:todo-ha-ido-bien), la última línea le ha dicho que no hacía falta y se destruye sin hacer nada. [Si a alguien se le olvida esa línea](caso:nadie-la-suelta), resta también, y quedan cuatro archivos abiertos con una cuenta que dice tres.',
        ],
      },
      {
        titulo: 'Tiene que llevar nombre',
        parrafos: [
          '`scope_exit{[&] { --abiertos; }};` compila, y GCC no dice nada. Pero un objeto sin nombre muere en el punto y coma,{norma §6.7.7, párr. 4} así que resta ahí mismo, antes de haber escrito nada, y cuando llega el fallo ya no queda nadie para deshacerlo.',
        ],
      },
      {
        titulo: 'Cuando no llega a actuar',
        parrafos: [
          'Si nadie recoge la excepción, C++ permite parar el programa sin destruir lo que hay en la pila,{norma §14.6.2, párr. 2} y GCC lo hace así. Con `std::exit` tampoco se destruye.{norma §8.7.1, párr. 2} Para una cuenta que está en la memoria da igual, porque el programa se ha acabado, pero un archivo temporal que la guarda tenía que borrar se queda en el disco.',
        ],
      },
      {
        titulo: 'Si hay varias',
        parrafos: [
          'Actúan en el orden contrario al que se pusieron.{norma §8.8, párr. 2} Lo último que se hizo es lo primero que se deshace, y así cada una se encuentra las cosas como estaban cuando nació.',
        ],
      },
    ],
  },

  'guarda/accion': {
    apartados: [
      {
        parrafos: [
          '`[&] { --abiertos; }`. Con una lambda, el compilador escribe una clase que tiene un miembro por cada variable que se nombra entre las llaves. Aquí es una, y de ella se guarda dónde está, la …694.',
        ],
      },
      {
        titulo: 'Mide lo que tenga que recordar',
        parrafos: [
          '[Un vector son 8 bytes, y dos vectores con un número, 24](caso:lo-que-lleva-la-accion). Si solo toca una variable global no necesita recordar nada, y de la guarda queda [el `bool`](guarda/activa).',
        ],
      },
      {
        titulo: 'Dónde está, o cuánto valía',
        parrafos: [
          'El `&` apunta dónde está una variable, y lo que se lea al final será lo que haya al final, igual que en [una cuenta sin hacer](cuenta). Para volver a dejar algo como estaba hay que haberse guardado el valor de antes. Si la acción es `volumen = antes`, de `volumen` hace falta el sitio y de `antes`, una copia.',
        ],
      },
      {
        titulo: 'El código no está aquí',
        parrafos: [
          'Tampoco está su dirección. Qué función hay que ejecutar lo dice el tipo de la guarda, y al optimizar el compilador la escribe en el sitio en el que muere, sin llamar a nadie. Un `std::function` tendría que recordar también a dónde ir, y son 32 bytes capture lo que capture.',
        ],
      },
      {
        titulo: 'Si la que falla es ella',
        parrafos: [
          'Puede que ya haya una excepción en camino, y no hay manera de llevar dos a la vez. Por eso el destructor promete que no va a lanzar ninguna,{p0052 §7.5.2, párr. 26} y si la acción lo hace, el programa se para en ese punto.',
        ],
      },
      {
        titulo: 'El `return` va por delante',
        parrafos: [
          'En una función que acaba en `return abiertos;`, primero se copia el número que se va a devolver y después muere la guarda. Quien ha llamado recibe un 4, y la variable se ha quedado en 3.{p0052 §7.5.2, párr. 2}',
        ],
      },
    ],
  },

  'guarda/activa': {
    apartados: [
      {
        parrafos: [
          'Un 1 en un solo byte, que quiere decir que al salir hay que actuar. Nace puesto, y así, si algo falla a la mitad, no hace falta que nadie avise.',
        ],
      },
      {
        titulo: '`release` no libera nada',
        parrafos: [
          'El nombre engaña. [Cambia este 1 por un 0](caso:todo-ha-ido-bien) y ahí acaba su trabajo.{p0052 §7.5.2, párr. 31} La guarda sigue en la pila y se destruye cuando le toca.',
        ],
      },
      {
        titulo: 'La guarda que no necesita que se lo digan',
        parrafos: [
          '[Olvidarse del `release`](caso:nadie-la-suelta) no da ningún aviso. Con `scope_fail` no hay nada que olvidar. Al nacer apunta cuántas excepciones hay en marcha, al morir las vuelve a contar, y si hay más es que algo ha fallado.{p0052 §7.5.2, párr. 27} Mirar solo si hay alguna no bastaría, porque la guarda pudo nacer en un destructor que se estaba ejecutando por culpa de otra.',
        ],
      },
      {
        titulo: 'Los 7 bytes que siguen',
        parrafos: [
          '[La acción](guarda/accion) empieza por una dirección, y eso obliga a que la guarda entera mida un múltiplo de 8. La `scope_fail` de GCC no tiene este byte. En su sitio lleva el número de excepciones, que ocupa 4, y las dos guardas miden lo mismo.',
        ],
      },
      {
        titulo: 'Al mover la guarda',
        parrafos: [
          'La nueva tiene que quedarse con la acción y con lo que ponga aquí, y en la vieja se escribe un 0,{p0052 §7.5.2, párr. 22} porque con un 1 en las dos el mismo archivo se restaría dos veces. En la biblioteca de GCC 15 la nueva nace con un 1 aunque en la vieja ya hubiera un 0, y una guarda que se había soltado vuelve a actuar si se mueve.',
        ],
      },
      {
        titulo: 'Las que no lo llevan',
        parrafos: [
          '`std::lock_guard` suelta el cerrojo siempre, y mide 8 bytes. `std::unique_lock` deja soltarlo antes de tiempo, así que tiene que recordar si ya se ha soltado, y mide 16.',
        ],
      },
    ],
  },

  pin: {
    apartados: [
      {
        parrafos: [
          'Un pin es una patilla de un microcontrolador. Si es de entrada, el programa mira si le llega tensión, y si es de salida, la pone él. En la memoria son los 8 bytes de [la dirección de su registro](pin/direccion), y cuál de las dos cosas es [lo dice su tipo](pin/estado).',
        ],
      },
      {
        titulo: 'Lo que se podía hacer mal',
        parrafos: [
          'Nada impedía preguntarle qué le llega a un pin de salida, o ponerle tensión a uno de entrada. Hay placas en las que no pasa nada y otras en las que puede pasar cualquier cosa.{empotrados «Hardware Representation»} Se puede guardar en una variable cómo está cada pin y mirarla en todas las operaciones, pero entonces el fallo sale con el aparato ya funcionando.',
        ],
      },
      {
        titulo: 'Un pin que se cambia por otro',
        parrafos: [
          '[`a_salida` recibe el pin y se lo queda](caso:pasar-a-salida). Pone un bit en el registro y devuelve un pin nuevo, con la misma dirección y de otro tipo. El viejo ya no se puede usar,{empotrados «Strong Types»} y así no queda por ahí uno que diga ser de entrada cuando ha dejado de serlo.',
        ],
      },
      {
        titulo: 'Dos con el mismo registro',
        parrafos: [
          '[Cada uno cree lo suyo](caso:dos-pines-un-registro) y el compilador no se entera. Para evitarlo, el libro de Rust para sistemas empotrados propone que los reparta un solo sitio, que recuerde los que ha dado y pare el programa si alguien pide el mismo por segunda vez.{empotrados «Singletons»}',
        ],
      },
      {
        titulo: 'Escrito en C++',
        parrafos: [
          '[Mide 16 bytes, u 8 con un atributo](caso:el-mismo-en-cpp). Lo que C++ no sabe hacer es quedarse con el pin viejo, porque después de mover un objeto su nombre sigue ahí, y usarlo compila.',
        ],
      },
    ],
  },

  'pin/direccion': {
    apartados: [
      {
        parrafos: [
          'En el ejemplo es la …504, la de una variable que hace de registro. En una placa es un número fijo que viene en su manual, y escribir allí cambia algo fuera del programa.{empotrados «Memory Mapped Peripherals»}',
        ],
      },
      {
        titulo: 'Un bit para cada cosa',
        parrafos: [
          'El registro tiene 32, y el ejemplo usa tres. [El bit 1 dice que el pin es de salida, el 4, que ponga tensión, y en el 5 escribe la placa lo que le llega](caso:pasar-a-salida).',
        ],
      },
      {
        titulo: 'Que el compilador no ahorre',
        parrafos: [
          'Cuando un programa escribe dos veces seguidas en la misma variable, el compilador quita la primera, que no sirve de nada. Aquí sí sirve, porque entre una y otra se ha encendido una luz. `write_volatile` le dice que no quite ninguna, y `read_volatile`, que lea otra vez aunque acabe de leer.{empotrados «Volatile Accesses»}',
        ],
      },
      {
        titulo: 'Cambiar un bit son tres pasos',
        parrafos: [
          'Se lee el registro, se pone el bit y se escribe entero. Si justo en medio salta una interrupción que cambia otro bit, al escribir se vuelve a dejar como estaba y ese cambio se pierde. Le pasa a todo lo que compartan el programa y una interrupción.{empotrados «Global Mutable Data»}',
        ],
      },
      {
        titulo: 'Por qué hace falta un `unsafe`',
        parrafos: [
          'Rust vigila las referencias, y esto es un puntero suelto, del que no sabe nada. No puede saber si ahí hay un registro ni si [ya hay otro pin con él](caso:dos-pines-un-registro). Quien llama a `nuevo` es quien responde de las dos cosas.',
        ],
      },
      {
        titulo: 'Puede medir 4, y puede no estar',
        parrafos: [
          'En un microcontrolador de 32 bits las direcciones ocupan 4 bytes. Como la de cada pin se conoce al escribir el programa, también se puede llevar al tipo, y entonces el pin no ocupa ninguno.{empotrados «Zero Cost Abstractions»}',
        ],
      },
    ],
  },

  'pin/estado': {
    apartados: [
      {
        parrafos: [
          '`struct Entrada;` no tiene campos y no ocupa nada. El pin la lleva dentro como llevaría un número, y en la memoria no hay ningún byte que señalar. La placa oscura del dibujo está para poder tocarla.',
        ],
      },
      {
        titulo: 'De qué sirve algo que no está',
        parrafos: [
          'Gracias a él, `Pin<Entrada>` y `Pin<Salida>` son dos tipos distintos, cada uno con sus funciones. [`esta_alto` está escrita para los de entrada](caso:pasar-a-salida), y si se le pide a uno de salida, el compilador la busca y no la encuentra. Un estado que solo está en el tipo es un estado de tipo, o *typestate* si el libro está en inglés.',
        ],
      },
      {
        titulo: 'Cero bytes y un byte a cero',
        parrafos: [
          'Un `bool` que vale 0 ocupa un byte. Un millón de `Entrada` seguidas no ocupan ninguno, y un `Vec` que las tenga todas no ha llegado a pedir memoria. Como solo hay una posible, Rust no necesita ni leerla ni escribirla.{nomicon «Zero Sized Types (ZSTs)»}',
        ],
      },
      {
        titulo: 'En C++ sí que ocupa',
        parrafos: [
          '[Dos objetos no pueden estar en el mismo sitio](caso:el-mismo-en-cpp), y para eso cada uno tiene que medir por lo menos 1 byte.{norma §6.7.2, párr. 8 y 9} Junto a una dirección, ese byte arrastra otros 7 de hueco. `[[no_unique_address]]` libra de la regla a un miembro.{norma §9.12.11}',
        ],
      },
      {
        titulo: 'No mira la placa',
        parrafos: [
          'Pone lo que se escribió en el programa. [Si otro cambia el registro](caso:dos-pines-un-registro), aquí sigue poniendo `Entrada`, y se le puede seguir preguntando como a uno de entrada.',
        ],
      },
      {
        titulo: 'Con más estados',
        parrafos: [
          'Un pin de verdad puede además estar apagado, o ser de entrada con una resistencia puesta.{empotrados «Peripherals as State Machines»} Cada estado es otra estructura vacía y el pin sigue en 8 bytes. Crece lo que hay que escribir, una función por cada cambio que se permita, y el que nadie ha escrito no se puede hacer.',
        ],
      },
    ],
  },

  distancia: {
    apartados: [
      {
        parrafos: [
          'Unos `Kilometros` llevan dentro un `f64` y nada más. Tres kilómetros y medio y tres millas y media tienen los mismos 8 bytes, y en ninguno pone qué son.',
        ],
      },
      {
        titulo: 'Cuando las dos eran `f64`',
        parrafos: [
          '[La suma daba 13,5](caso:sumar-millas), que no es una distancia en ninguna unidad. El compilador había hecho lo que se le pidió, sumar dos números, y para dar con el error alguien tenía que mirar el resultado y sospechar.',
        ],
      },
      {
        titulo: 'Para quién es la diferencia',
        parrafos: [
          'Solo la ve el compilador, y mientras compila. Le pasa lo mismo a [un pin](pin), que en la memoria tampoco dice si es de entrada o de salida. Si la distancia se guarda en un archivo o se manda por la red salen 8 bytes, y quien los lea tiene que enterarse por otro lado de lo que eran.',
        ],
      },
      {
        titulo: 'Dónde está el 1,609344',
        parrafos: [
          'Está en la función que pasa de millas a kilómetros y en ningún otro sitio. [`into()` la llama](caso:sumar-millas), y quien suma no tiene que acordarse del número ni de si tocaba multiplicar o dividir.',
        ],
      },
      {
        titulo: 'El `.0` se lo salta',
        parrafos: [
          '`a_pie.0 + en_coche.0` compila y vuelve a dar 13,5, porque son otra vez dos `f64`. El campo solo se ve en el módulo en el que está escrito el tipo,{patrones «Newtype»} así que poniendo `Kilometros` en un archivo suyo los demás ya no llegan a él.',
        ],
      },
      {
        titulo: 'Al dársela a una función de C',
        parrafos: [
          'Allí se espera un `double`. Rust no promete que una estructura de un campo se entregue igual que el campo suelto, y con `#[repr(transparent)]` delante, sí.{referencia «The transparent representation»}',
        ],
      },
    ],
  },

  edicion: {
    apartados: [
      {
        parrafos: [
          'Un guardián son 8 bytes en la pila, la …4a8, que es donde está la escena. Mientras vive, quien quiera tocar las chispas se las tiene que pedir a él, y al morir deja la caja puesta al día.',
        ],
      },
      {
        titulo: 'Una vuelta en lugar de cien',
        parrafos: [
          'La caja dice desde dónde y hasta dónde llegan las chispas, y sirve para no dibujar la escena si queda fuera de la pantalla. Para rehacerla hay que recorrerlas todas, así que si se hiciera con cada cambio, añadir cien serían cien vueltas. [Con el guardián es una](caso:editar-y-soltar), al final.',
        ],
      },
      {
        titulo: 'Mientras tanto la caja no vale',
        parrafos: [
          '[Preguntar por ella a media edición](caso:mirar-a-medias) no compila, porque la escena está prestada. En la memoria no hay nada que lo diga, y es el compilador quien lo sabe. Un `RefCell` sí lo lleva apuntado, con 8 bytes más por escena, y al que pregunta a destiempo le para el programa.{celdas «RefCell<T>»}',
        ],
      },
      {
        titulo: 'Cuándo muere',
        parrafos: [
          'Al cerrarse la llave de su bloque, o antes si alguien escribe `drop(e)`. También cuando algo falla a la mitad, igual que [la guarda de C++](guarda). En la prueba se añadieron dos chispas y se hizo fallar la edición antes de la tercera, y la caja salió bien con las dos.',
        ],
      },
      {
        titulo: 'Puede que no muera',
        parrafos: [
          '[`forget` se lo queda](caso:olvidar-al-guardian) y la chispa del 50 no entra en la caja. Rust no lo trata como un error, y en su documentación pone que no promete ejecutar todos los destructores.{olvidar «Safety»} Con una caja, lo peor que puede pasar es que la escena no se dibuje.',
        ],
      },
      {
        titulo: 'Si no queda ninguna chispa',
        parrafos: [
          '`drop` empieza con la caja del revés, desde el número más grande que cabe en un `f32` hasta el más pequeño, y la va abriendo con cada chispa que encuentra. En una escena vacía se queda así, de 3,4 × 10³⁸ a −3,4 × 10³⁸. Quien la use tiene que saber que eso quiere decir que no hay nada.',
        ],
      },
    ],
  },
};
