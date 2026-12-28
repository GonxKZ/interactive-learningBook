/**
 * Lo que se lee de cada pieza de la lámina. Las clases son las del capítulo: `Perro` hereda de `Animal`, y `Nave`, de
 * `Casco` y de `Motor`. Las direcciones son inventadas, y lo que se les suma, no.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  cpp23: '07-spec-2023-wg21-cpp23-n4950',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  estandar: {
    apartados: [
      {
        parrafos: [
          'Escribes `double n = letra;` y a la derecha hay un `char`. Alguien tiene que sacar un `double` de ahí, y lo hace el compilador sin que se lo pidas. Para eso tiene cuatro clases de cambio, que se hacen siempre en el mismo orden: [categoría](estandar/categoria), [valor](estandar/valor), [excepciones](estandar/excepciones) y [calificación](estandar/calificacion).{cpp23 §7.3.1, párr. 1, p. 98}',
          'De cada clase se puede hacer un cambio o ninguno. Una conversión corriente [gasta dos o tres](caso:un-puntero) y deja los demás vacíos.',
        ],
      },
      {
        titulo: 'Sin repetir, entre dos tipos solo hay un camino',
        parrafos: [
          'Con un cambio de cada clase como mucho, la pregunta se acaba enseguida y todos los compiladores contestan lo mismo. Entre dos tipos solo hay que mirar cuatro casillas, y si con eso no se llega, el programa no compila. Si se pudieran repetir, de `char` a `double` se podría ir de golpe o parando antes en `int`, y habría que decidir entre los dos caminos.',
        ],
      },
      {
        titulo: 'Una línea basta para saber si se va a hacer sola',
        parrafos: [
          'Escribe la línea `T t = e;` con el tipo que se pide y el valor que tienes. Si compila, el compilador hará lo mismo por su cuenta en una llamada o en un `return`.{cpp23 §7.3.1, párr. 3, p. 98}',
        ],
      },
    ],
  },

  'estandar/categoria': {
    apartados: [
      {
        parrafos: [
          'El nombre `letra` designa un sitio de la memoria, y para sumar o convertir hace falta lo que hay en ese sitio. Conseguirlo es leerlo, y la norma lo cuenta como una conversión aunque el tipo siga siendo `char`.{cpp23 §7.3.2, p. 99}',
        ],
      },
      {
        titulo: 'Un texto entra como array y sale como puntero',
        parrafos: [
          'El nombre de un array se cambia por un puntero a su primer elemento, y el de una función, [por un puntero a ella](caso:una-funcion).{cpp23 §7.3.3 y §7.3.4, p. 99} Los dos cambios son del mismo grupo que leer, así que en cada conversión solo cabe uno de los tres.',
          'De ahí que un texto entre comillas acabe tantas veces en un sitio raro. [Con `anotar`](caso:un-texto) se ve bien, porque en cuanto el array es un puntero se le puede hacer lo mismo que a cualquier puntero, y eso incluye convertirlo en un `bool`.',
        ],
      },
      {
        titulo: 'A un número escrito en la línea no le hace falta',
        parrafos: [
          'En `int n = 3.9;` no hay ninguna variable de la que sacar el 3.9, que ya es un valor, y [este hueco se queda vacío](caso:un-tres-con-nueve).',
          'Lleno o vacío, no cuenta al [elegir una función](rangos). Leer hay que leer siempre, y eso no sirve para preferir una u otra.',
        ],
      },
    ],
  },

  'estandar/valor': {
    apartados: [
      {
        parrafos: [
          'Aquí es donde cambia el tipo de verdad, y con él los bits. Un 65 en un `char` ocupa un byte, y [convertido en `double`](caso:una-letra) ocupa ocho que no se parecen en nada a ese. Sin este paso, a una función que pide un `double` no le podrías dar ni siquiera un 7.',
        ],
      },
      {
        titulo: 'La lista es larga y solo se hace uno',
        parrafos: [
          'Los hay de un número a otro, de un puntero a una clase [a un puntero a su base](caso:la-segunda-base) y de casi cualquier cosa a `bool`.{cpp23 §7.3.7 a §7.3.12 y §7.3.15, pp. 100-103} Los que llevan un tipo pequeño a `int` se llaman [promociones](rangos/promocion) y tienen trato de favor.',
        ],
      },
      {
        titulo: 'Se puede perder algo sin que nadie avise',
        parrafos: [
          'Al pasar [de `double` a `int`](caso:un-tres-con-nueve) se van los decimales, y [de un entero a otro más pequeño](caso:trescientos-en-un-byte), la parte que no cabe. [Un entero grande en un `float`](caso:un-float-justo) puede perder alguna cifra. [Un número convertido en `bool`](caso:un-bool) las pierde casi todas, porque de él solo queda si era cero o no.',
          'Cuando el número que se estropea está escrito en la misma línea, hay compiladores que avisan por su cuenta: de `std::uint8_t n = 300;` avisan GCC y Clang, y de `int n = 3.9;`, solo Clang. Si está guardado en una variable, ninguno de los dos dice nada hasta que se lo pides con `-Wconversion`.',
        ],
      },
    ],
  },

  'estandar/excepciones': {
    apartados: [
      {
        parrafos: [
          'Una función marcada con `noexcept` promete que no va a lanzar excepciones. Desde C++17 esa promesa es parte de su tipo, así que un puntero a ella no es del mismo tipo que un puntero a una función corriente. Este paso [quita el `noexcept`](caso:una-funcion) del tipo del puntero, y no sabe hacer nada más.{cpp23 §7.3.14, párr. 1, p. 102}',
        ],
      },
      {
        titulo: 'Quitarlo no hace daño y ponerlo sería mentir',
        parrafos: [
          'Quien va a llamar a través de `void (*tarea)()` está preparado para que la función lance, y si nunca lanza, mejor para él. Con `void (*p)() noexcept`, en cambio, se promete que no va a saltar nada, y por eso no compila si a ese puntero le das una función corriente.',
        ],
      },
      {
        titulo: 'A veces desempata',
        parrafos: [
          'En las demás conversiones de la lámina se queda vacío. Al elegir una función tampoco baja a ninguna [de peldaño](rangos/exacta), pero puede decidir entre dos: si hay una versión para punteros `noexcept` y otra para los corrientes, a una función `noexcept` le toca la suya, porque con esa no hay que quitar nada.',
        ],
      },
    ],
  },

  'estandar/calificacion': {
    apartados: [
      {
        parrafos: [
          'Un `Animal*` deja cambiar al animal, y un `Animal const*` solo deja mirarlo. Este paso va del primero al segundo: [añade el `const`](caso:un-puntero), o el `volatile`, a lo que señala un puntero.{cpp23 §7.3.6, p. 100}',
        ],
      },
      {
        titulo: 'Para quitarlo hay que escribirlo',
        parrafos: [
          'Quien te da un `const` te pide que no toques. Prometer eso de más no molesta a nadie, y el compilador lo hace solo, pero [quitar el `const`](caso:quitar-un-const) sería romper la promesa sin que se viera, así que hay que escribirlo con `const_cast`.',
        ],
      },
      {
        titulo: 'Con dos asteriscos se podría cambiar una constante',
        parrafos: [
          'De `char**` a `const char**` no se puede, aunque parezca que solo se añade un `const`. Si se pudiera, por ese segundo puntero se podría guardar la dirección de una constante en un `char*` corriente, y cambiarla después.{cpp23 §7.3.6, párr. 3, nota 1, p. 100}',
        ],
      },
      {
        titulo: 'Va el último porque no toca el número',
        parrafos: [
          'Trabaja sobre el puntero que haya salido de [los otros pasos](estandar), y la dirección que hay en él se queda como está. Cambia lo que el compilador te dejará hacer con ella.',
        ],
      },
      {
        titulo: 'Cada llamada va a su versión, la de mirar o la de cambiar',
        parrafos: [
          'Con el mismo nombre puede haber una función que pida un `Animal*` y otra que pida un `Animal const*`. Si lo que tienes se puede cambiar valen las dos, y aunque las dos son [exactas](rangos/exacta), [gana la que no lleva `const`](caso:dos-exactas) porque no necesita este paso. Si no se puede cambiar, solo vale la otra.',
        ],
      },
    ],
  },

  puntero: {
    apartados: [
      {
        parrafos: [
          'Un `Perro` hereda de `Animal`, o sea que lleva dentro un `Animal` entero. La variable `perro` es un `Perro*`, y se quiere guardar en un `Animal const*`, un puntero con el que solo se puede mirar al animal.',
          'Para llegar hay que [leer la variable](puntero/leer), [pasar a la base](puntero/base) y [añadir el `const`](puntero/const), que son [tres pasos](caso:un-puntero) y van en el orden que manda la norma.',
        ],
      },
      {
        titulo: 'En la máquina suele ser copiar ocho bytes',
        parrafos: [
          'Los tres pasos cambian lo que el compilador sabe del puntero. La dirección que hay dentro solo se mueve [cuando la base no está al principio](caso:la-segunda-base).',
        ],
      },
      {
        titulo: 'El camino contrario hay que pedirlo',
        parrafos: [
          'De un `Animal*` a un `Perro*` no hay ningún paso, porque el animal podría ser un gato y el compilador no tiene cómo saberlo. Tampoco lo hay para [quitar el `const`](caso:quitar-un-const).',
        ],
      },
    ],
  },

  'puntero/leer': {
    apartados: [
      {
        parrafos: [
          'La variable `perro` ocupa ocho bytes, y en ellos hay una dirección. Leerla, que es el paso de [categoría](estandar/categoria), consiste en sacar ese número, el 0x1000 del dibujo, y para eso no hace falta acercarse al perro.',
        ],
      },
      {
        titulo: 'Un puntero nulo se lee como los demás',
        parrafos: [
          '[Sale un 0](caso:un-puntero-nulo) que no señala a ninguna parte, y es el paso siguiente el que tendrá que contar con ello.',
        ],
      },
      {
        titulo: 'Leerlo sin haberle dado valor ya es un error',
        parrafos: [
          'Un puntero sin iniciar guarda lo que hubiera en esos ocho bytes. Aunque no llegues a usarlo para nada, solo con leerlo el programa ya tiene un comportamiento indefinido,{cpp23 §6.7.4, párr. 2, p. 67} y por eso conviene darle un `nullptr` al crearlo.',
        ],
      },
    ],
  },

  'puntero/base': {
    apartados: [
      {
        parrafos: [
          'Un puntero a una clase se puede usar como puntero a su base, porque dentro del objeto hay uno de la base.{cpp23 §7.3.12, párr. 3, p. 102} Cuenta como paso de [valor](estandar/valor), aunque si la base es la primera, como `Animal` en `Perro`, los dos objetos empiezan en el mismo byte y [la dirección no cambia](caso:un-puntero).',
        ],
      },
      {
        titulo: 'Con la segunda base hay que sumar',
        parrafos: [
          'Una `Nave` hereda de `Casco` y de `Motor`, que van uno detrás de otro. El casco ocupa 4 bytes, así que el motor empieza en 0x1000 + 4, y el compilador [suma ese 4](caso:la-segunda-base) sin decir nada. El puntero que sale es otro número.',
          'Con un puntero nulo [no lo suma](caso:un-puntero-nulo), porque un nulo más 4 sería la dirección 4, que ya no parecería nula. Antes de sumar tiene que comparar con cero, y eso son un par de instrucciones más.',
        ],
      },
      {
        titulo: 'A veces la base está ahí y no se puede llegar',
        parrafos: [
          'Si la herencia es privada, o si dentro hay dos objetos de la misma base y no se sabe a cuál ir, la línea no compila.{cpp23 §7.3.12, párr. 3, p. 102}',
        ],
      },
    ],
  },

  'puntero/const': {
    apartados: [
      {
        parrafos: [
          'El mismo 0x1000, con otro tipo. A partir de aquí `a->patas` se puede leer y no se puede cambiar. Es el paso de [calificación](estandar/calificacion), y no tiene vuelta: [de `Animal const*` a `Animal*`](caso:quitar-un-const) no hay ningún paso, y la línea no compila.',
        ],
      },
      {
        titulo: 'En el programa no deja rastro',
        parrafos: [
          'El `const` solo lo mira el compilador. Cuando el programa se ejecuta ya no queda nada de él, y por eso no cuesta ni una instrucción.',
        ],
      },
      {
        titulo: 'El animal puede cambiar de todas formas',
        parrafos: [
          'Lo que se promete es no cambiarlo a través de este puntero. Quien tenga el [`perro`](puntero/leer) de antes puede hacerlo cuando quiera, y `a` verá el cambio.',
        ],
      },
    ],
  },

  letra: {
    apartados: [
      {
        parrafos: [
          'Esta vez son números. A la derecha hay un `char` y a la izquierda un `double`, así que [se lee la letra](letra/leer), [se convierte](letra/convertir) y [con eso basta](caso:una-letra).',
          'Al convertir [un puntero](puntero), la dirección suele quedarse como estaba. Un 65 y un 65.0, en cambio, se escriben con bits distintos, y el procesador tiene una instrucción para pasar de uno a otro.',
        ],
      },
      {
        titulo: 'Cuatro que compilan y estropean el número',
        parrafos: [
          'En este renglón cabe cualquier pareja de tipos. Prueba con [un 3.9 en un `int`](caso:un-tres-con-nueve), con [un 300 en un solo byte](caso:trescientos-en-un-byte), con [un entero de ocho cifras en un `float`](caso:un-float-justo) o con [un 0.4 en un `bool`](caso:un-bool), y mira qué queda de cada uno.',
        ],
      },
    ],
  },

  'letra/leer': {
    apartados: [
      {
        parrafos: [
          "Un `char` guarda un número. Si has escrito `char letra = 'A';`, ese número es el 65, que es el que tiene la A en el código ASCII, y leer la variable, el paso de [categoría](estandar/categoria), es sacarlo.",
        ],
      },
      {
        titulo: 'Un 3.9 escrito no es el nombre de nada',
        parrafos: [
          '[Ya es un valor](caso:un-tres-con-nueve), y como no hay ningún sitio al que ir a buscarlo este hueco se queda vacío.',
        ],
      },
      {
        titulo: 'El viaje a la memoria puede sobrar',
        parrafos: [
          'Leer es traer un byte de la memoria a un registro. Si el compilador ya sabe lo que vale la variable, porque la acabas de iniciar dos líneas más arriba, puede ahorrárselo y poner el 65 directamente.',
        ],
      },
    ],
  },

  'letra/convertir': {
    apartados: [
      {
        parrafos: [
          'Del 65 al 65.0 en un solo paso, el de [valor](estandar/valor).{cpp23 §7.3.11, párr. 2, p. 101} No para antes en `int`, porque entonces serían dos pasos de la misma clase y solo se puede hacer uno.',
        ],
      },
      {
        titulo: 'Al pasar a entero se corta, sin redondear',
        parrafos: [
          '[Un 3.9 da 3](caso:un-tres-con-nueve) y un −3.9 da −3, siempre hacia el cero. Si lo que queda no cabe en el entero, el comportamiento es indefinido.{cpp23 §7.3.11, párr. 1, p. 101}',
        ],
      },
      {
        titulo: 'Lo que no cabe en el byte da la vuelta',
        parrafos: [
          'Se le quita, o se le suma, 256 las veces que haga falta para que quepa en el byte. En un byte sin signo, que va de 0 a 255, [un 300 se queda en 44](caso:trescientos-en-un-byte) y un −1, en 255. En uno con signo, que va de −128 a 127, el −1 cabe y se queda como está, mientras que un 200 pasa a ser un −56. Con 32 bits es lo mismo, con 4 294 967 296 en vez de 256.{cpp23 §7.3.9, párr. 3, p. 101}',
        ],
      },
      {
        titulo: 'Un entero muy grande pierde la última cifra',
        parrafos: [
          'Pasar de un entero a un `float` parece que no puede fallar, porque el `float` llega mucho más lejos. Lo que tiene son 24 bits para las cifras, y el 16 777 217 necesita 25, así que [sale un 16 777 216](caso:un-float-justo).{cpp23 §7.3.11, párr. 2, p. 101}',
        ],
      },
      {
        titulo: 'Solo el cero es falso',
        parrafos: [
          'Cualquier otro número convertido en `bool` da `true`,{cpp23 §7.3.15, p. 103} [también un 0.4](caso:un-bool), aunque ese mismo 0.4 en un `int` se habría quedado en 0.',
        ],
      },
    ],
  },

  propia: {
    apartados: [
      {
        parrafos: [
          'Los [cuatro pasos](estandar) son para los tipos que ya trae el lenguaje. De tus clases el compilador no sabe nada, así que le tienes que decir tú cómo se llega a ellas o cómo se sale.',
          'Lo que escribas se combina con lo que él ya sabe, porque puede poner una secuencia estándar [antes](propia/antes) de [la tuya](propia/tuya) y otra [después](propia/despues).{cpp23 §12.2.4.2.3, párr. 1, p. 348}',
        ],
      },
      {
        titulo: 'Se puede ir y se puede volver',
        parrafos: [
          'Pon que la clase guarda grados. [Un 21 se convierte en un `Celsius`](caso:un-numero) pasando antes por `double`, y [un `Celsius` se convierte en un `float`](caso:de-vuelta) pasando después por `double`.',
        ],
      },
      {
        titulo: 'Dos tuyas seguidas no caben',
        parrafos: [
          'Con dos seguidas habría que probar todas las clases del programa como parada intermedia, y añadir un constructor en un archivo podría cambiar lo que hace otro. La norma [corta en una](caso:dos-tuyas).{cpp23 §11.4.8.1, párr. 4, p. 286}',
        ],
      },
    ],
  },

  'propia/antes': {
    apartados: [
      {
        parrafos: [
          'Lleva lo que tienes a lo que pide tu función. `Celsius(double)` pide un `double` y tú le das un `21`, que es un `int`, así que [el 21 pasa a 21.0](caso:un-numero) y ya puede entrar en [tu constructor](propia/tuya).',
        ],
      },
      {
        titulo: 'También puede estropear el número',
        parrafos: [
          'Aquí cabe todo lo que hacen los [cuatro pasos](estandar), y entre lo que hacen está perder decimales. Si el constructor pidiera un `int` y le dieras un 21.7, entraría un 21.',
        ],
      },
      {
        titulo: 'Para salir de la clase no hace falta',
        parrafos: [
          'Si vas [de un `Celsius` a un número](caso:de-vuelta), lo que recibe tu función es el propio `Celsius`, así que no hay nada que cambiar y esta parte se queda vacía.',
        ],
      },
    ],
  },

  'propia/tuya': {
    apartados: [
      {
        parrafos: [
          'La que has escrito tú, que puede ir en dos sentidos. Un constructor que se puede llamar con un solo argumento lleva [hacia la clase](caso:un-numero), y una función como `operator double()` lleva [desde la clase](caso:de-vuelta) a otro tipo.',
        ],
      },
      {
        titulo: 'Las de la biblioteca gastan el mismo turno',
        parrafos: [
          'Para el compilador, `std::string` es una clase como otra cualquiera, y hacer uno con un texto entre comillas es llamar a un constructor. Como detrás solo cabe [una estándar](propia/despues), [`saludar("Carla")` no compila](caso:dos-tuyas): el constructor del `std::string` ya ha gastado la única que se admite.',
          'Se arregla escribiendo una de las dos. Con `saludar(Nombre{"Carla"})`, el compilador solo tiene que poner la otra.',
        ],
      },
      {
        titulo: 'Una palabra le prohíbe usarla por su cuenta',
        parrafos: [
          'Si pones `explicit` delante, [el constructor sigue ahí](caso:con-explicit) pero hay que escribir su nombre, `Celsius t{21};`. Conviene ponerlo casi siempre, porque sin él una función que espera un `Vector` acepta un 7 y crea un vector de siete elementos.',
        ],
      },
    ],
  },

  'propia/despues': {
    apartados: [
      {
        parrafos: [
          'Lleva lo que da [tu función](propia/tuya) a lo que se pide. `operator double` da un `double`, y si hacía falta un `float`, [se convierte](caso:de-vuelta). Aquí valen los [cuatro pasos](estandar), y [otra tuya](caso:dos-tuyas) ya no cabe.',
        ],
      },
      {
        titulo: 'Por este hueco se pueden sumar dos cajas',
        parrafos: [
          'Pon que una clase `Caja` tiene un `operator bool` que dice si hay monedas. De `bool` a `int` hay una promoción, y como la promoción cabe aquí detrás, `roja == azul` compila y compara dos unos, y `roja + azul` da 2. Para que no pase se escribe `explicit operator bool`.',
        ],
      },
    ],
  },

  rangos: {
    apartados: [
      {
        parrafos: [
          'Puede haber varias funciones con el mismo nombre. Escribes `f(letra)`, hay una `f(int)` y una `f(double)`, y a las dos se puede llegar. El compilador mira cuánto hay que cambiar el argumento para cada una y se queda con la que [menos cambia](caso:gana-la-promocion).',
          'La escalera va de mejor a peor, y un peldaño más alto gana siempre, sin mirar nada más.',
        ],
      },
      {
        titulo: 'Cuenta el peor de sus pasos',
        parrafos: [
          'De [`Perro*` a `Animal const*`](puntero) hay que leer, convertir y añadir un `const`. Leer y añadir el `const` no bajan de peldaño, pero convertir sí, así que el conjunto es una [conversión](rangos/conversion).{cpp23 §12.2.4.2.2, párr. 3, p. 348}',
        ],
      },
      {
        titulo: 'Dos en el mismo peldaño no siempre empatan',
        parrafos: [
          'Se mira si una hace todo lo que hace la otra y algo más, y en ese caso [gana la que hace menos](caso:dos-exactas).{cpp23 §12.2.4.3, párr. 3, p. 353} Si cada una hace algo distinto, casi siempre [no gana ninguna](caso:un-empate) y la llamada no compila, que es mejor que elegir una sin decir cuál.',
        ],
      },
      {
        titulo: 'Lo que se pierda le da igual',
        parrafos: [
          'En [`anotar("comprar pan")`](caso:un-texto) gana la función que recibe un `bool`, y del texto solo queda un `true`. La otra lo habría guardado entero, pero está un peldaño más abajo.',
        ],
      },
    ],
  },

  'rangos/exacta': {
    apartados: [
      {
        parrafos: [
          'Lo que se da es justo lo que se pide, como cuando a una `f(int)` le llega un `int`. [Gana a todas](caso:una-exacta).',
        ],
      },
      {
        titulo: 'Tres de los cuatro pasos no bajan de aquí',
        parrafos: [
          'Son los que dejan el valor como estaba: la [categoría](estandar/categoria), las [excepciones](estandar/excepciones) y la [calificación](estandar/calificacion).{cpp23 §12.2.4.2.2, tabla 19, p. 348} Si a `f(int)` le das una variable hay que leerla, y sigue siendo exacta.',
          'Un texto entre comillas con una `f(char const*)` también lo es, porque cambiar el array por un puntero es del primer paso. Eso arregla el lío de [`anotar`](caso:un-texto): basta con añadir una versión que reciba un `char const*`.',
        ],
      },
      {
        titulo: 'Entre dos exactas gana la que no añade nada',
        parrafos: [
          '[Con un `int*`](caso:dos-exactas) se llega igual de bien a `f(int*)` y a `f(int const*)`, y aun así no hay empate, porque la segunda necesita lo mismo que la primera y además un `const`. Leer la variable no se tiene en cuenta en esta comparación, y los otros dos pasos sí.{cpp23 §12.2.4.3, párr. 3, p. 353}',
          '[Entre `f(int const*)` y `f(int volatile*)`](caso:const-o-volatile) cada una añade una cosa. Como ninguna hace menos que la otra, no compila.',
        ],
      },
    ],
  },

  'rangos/promocion': {
    apartados: [
      {
        parrafos: [
          'El paso de un tipo pequeño a `int`, o de `float` a `double`.{cpp23 §7.3.7 y §7.3.8, pp. 100-101} El valor cabe entero en el nuevo tipo y no se puede perder nada, así que tiene su propio peldaño, por encima de las demás conversiones.',
        ],
      },
      {
        titulo: 'Sin ese peldaño habría un empate',
        parrafos: [
          'Un `char` se puede convertir en `int` y se puede convertir en `double`. Si las dos conversiones valieran lo mismo, `f(letra)` no compilaría. Como la promoción va por delante, [gana `f(int)`](caso:gana-la-promocion).',
        ],
      },
      {
        titulo: 'No todo lo que cabe es una promoción',
        parrafos: [
          'De `int` a `long` no se pierde nada, ni de `char` a `short`, y ninguna de las dos lo es. Cuentan las que llevan un tipo pequeño a `int`, o a `unsigned` si en `int` no cabe, y la de `float` a `double`. Las otras son [conversiones](rangos/conversion) corrientes, y por eso [`f(largo)`](caso:un-empate) empata.',
          'Hay una excepción para las enumeraciones. Una que tenga un valor de cinco mil millones no cabe en ninguno de los dos, y se promociona a `long`.{cpp23 §7.3.7, párr. 3, p. 101}',
        ],
      },
    ],
  },

  'rangos/conversion': {
    apartados: [
      {
        parrafos: [
          'Todos los demás cambios de [valor](estandar/valor), como ir de `int` a `double`, de un puntero a su base o de cualquier cosa a `bool`. Están todos en el mismo peldaño, pierdan mucho, poco o nada.',
        ],
      },
      {
        titulo: 'De ahí salen los empates',
        parrafos: [
          'De `long` a `int` se puede perder la mitad del número, mientras que de `long` a `double` se conservan casi todas las cifras. Para elegir función [valen lo mismo](caso:un-empate), y la llamada no compila.',
        ],
      },
      {
        titulo: 'Un puntero hecho bool gana a una clase',
        parrafos: [
          'Esa conversión también está en este peldaño, por encima de [cualquiera de una clase](rangos/usuario), y es lo que le pasa a [`anotar`](caso:un-texto).',
        ],
      },
    ],
  },

  'rangos/usuario': {
    apartados: [
      {
        parrafos: [
          'Aquí están las que necesitan [un constructor o un `operator`](propia/tuya), sea tuyo o de la biblioteca. Pierden contra cualquier secuencia estándar.{cpp23 §12.2.4.3, párr. 2, p. 352}',
        ],
      },
      {
        titulo: 'Ante la duda se prefiere lo que ya sabe el lenguaje',
        parrafos: [
          'Una conversión de una clase puede pedir memoria, abrir un archivo o fallar, y una de números no hace nada de eso. Puestas tan abajo no se cuelan cuando hay otra cosa que elegir, y el precio es que [a veces gana la que menos te interesa](caso:un-texto).',
        ],
      },
      {
        titulo: 'Entre dos clases hay que elegir a mano',
        parrafos: [
          'Si una función pide un `Celsius` y otra un `Kelvin`, y las dos clases se hacen con un `double`, un 21 vale para las dos por caminos que no se pueden comparar. La llamada es un empate hasta que escribes cuál quieres, `f(Celsius{21})`.',
        ],
      },
    ],
  },

  'rangos/puntos': {
    apartados: [
      {
        parrafos: [
          'Una función `f(...)` acepta cualquier cosa, y las que quieras. Los puntos vienen de C, donde `printf` los lleva detrás del texto, y una función así solo se elige [cuando no queda otra](caso:solo-los-puntos).{cpp23 §12.2.4.3, párr. 2, p. 352}',
        ],
      },
      {
        titulo: 'La función no se entera de qué le han dado',
        parrafos: [
          'Tiene que adivinarlo o leerlo en otro argumento, como hace `printf` con el `%d`. Si lo que pone ahí no coincide con lo que le has pasado, lee mal, y por eso todas las demás van por delante.',
        ],
      },
      {
        titulo: 'Se usó para hacerle preguntas al compilador',
        parrafos: [
          'Se escribía una `f(int)` y una `f(...)`, y según cuál se eligiera se sabía si un tipo se podía convertir en [`int`](rangos/conversion). Con los conceptos de C++20 ya no hace falta.',
        ],
      },
    ],
  },
};
