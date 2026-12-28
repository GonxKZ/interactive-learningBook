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
          'Escribes `double n = letra;` y a la derecha hay un `char`. Alguien tiene que hacer un `double` con él, y lo hace el compilador, sin que se lo pidas. Para eso tiene cuatro clases de cambio, que se hacen siempre en el mismo orden: [categoría](estandar/categoria), [valor](estandar/valor), [excepciones](estandar/excepciones) y [calificación](estandar/calificacion).{cpp23 §7.3.1, párr. 1, p. 98}',
          'De cada clase se puede hacer un cambio o ninguno. Una conversión corriente [gasta dos o tres](caso:un-puntero) y deja los demás vacíos.',
        ],
      },
      {
        titulo: 'Por qué el orden es fijo',
        parrafos: [
          'Para que la respuesta sea rápida y la misma en todos los compiladores. Entre dos tipos solo hay que mirar cuatro casillas. Si no se llega con una de cada, no se llega, y el programa no compila.',
          'Si se pudieran repetir, de `char` a `double` se podría ir de golpe o parando antes en `int`, y habría que decidir entre los dos caminos.',
        ],
      },
      {
        titulo: 'Cómo saber si se va a hacer sola',
        parrafos: [
          'Escribe la línea `T t = e;` con el tipo que se pide y el valor que tienes. Si compila, el compilador la hará también en una llamada o en un `return`.{cpp23 §7.3.1, párr. 3, p. 98}',
        ],
      },
    ],
  },

  'estandar/categoria': {
    apartados: [
      {
        parrafos: [
          'El nombre `letra` designa un sitio de la memoria. Para sumar o convertir hace falta lo que hay en ese sitio, y conseguirlo es leerlo. La norma lo cuenta como una conversión, aunque el tipo siga siendo `char`.{cpp23 §7.3.2, p. 99}',
        ],
      },
      {
        titulo: 'Las otras dos',
        parrafos: [
          'El nombre de un array se cambia por un puntero a su primer elemento, y el de una función, [por un puntero a ella](caso:una-funcion).{cpp23 §7.3.3 y §7.3.4, p. 99} Son del mismo grupo que leer, así que en cada conversión solo cabe una de las tres.',
          'Por eso un texto entre comillas acaba tantas veces en un sitio raro. [Entra como un array](caso:un-texto), sale como un puntero, y a partir de ahí es lo que se le puede hacer a un puntero.',
        ],
      },
      {
        titulo: 'Cuándo se queda vacío',
        parrafos: [
          'Cuando lo escrito ya es un valor. En `int n = 3.9;` [no hay ninguna variable que leer](caso:un-tres-con-nueve).',
          'Este paso no cuenta al [elegir una función](rangos). Leer hay que leer siempre, y no sirve para preferir una u otra.',
        ],
      },
    ],
  },

  'estandar/valor': {
    apartados: [
      {
        parrafos: [
          'Aquí es donde cambia el tipo de verdad, y con él los bits. Un 65 en un `char` ocupa un byte. [Convertido en `double`](caso:una-letra) son ocho, y no se parecen en nada.',
        ],
      },
      {
        titulo: 'Qué se puede hacer',
        parrafos: [
          'Pasar de un número a otro, de un puntero a una clase [a un puntero a su base](caso:la-segunda-base), o de casi cualquier cosa a `bool`.{cpp23 §7.3.7 a §7.3.12 y §7.3.15, pp. 100-103} Se hace uno solo de esos cambios. Los que pasan un tipo pequeño a `int` se llaman [promociones](rangos/promocion) y tienen trato de favor.',
        ],
      },
      {
        titulo: 'Qué se puede perder',
        parrafos: [
          'Los decimales, si se va [de `double` a `int`](caso:un-tres-con-nueve). La parte que no cabe, si se va [de un entero a otro más pequeño](caso:trescientos-en-un-byte). Alguna cifra, si se va [de un entero grande a un `float`](caso:un-float-justo). Y casi todo, si se va [a un `bool`](caso:un-bool).',
          'El compilador los hace sin preguntar. Si lo que se pierde es un número escrito en la misma línea, avisa por su cuenta: de `std::uint8_t n = 300;` avisan GCC y Clang, y de `int n = 3.9;`, solo Clang. Si está en una variable, no dice nada ninguno de los dos hasta que se lo pides con `-Wconversion`.',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: ['A una función que pide un `double` no le podrías dar un 7.'],
      },
    ],
  },

  'estandar/excepciones': {
    apartados: [
      {
        parrafos: [
          'Una función marcada con `noexcept` promete que no va a lanzar excepciones. Desde C++17 esa promesa es parte de su tipo, así que un puntero a ella no es del mismo tipo que un puntero a una función corriente.',
          'Este paso [quita el `noexcept`](caso:una-funcion) del tipo del puntero, y no sabe hacer nada más.{cpp23 §7.3.14, párr. 1, p. 102}',
        ],
      },
      {
        titulo: 'Por qué quitarlo no hace daño',
        parrafos: [
          'Quien va a llamar a través de `void (*tarea)()` está preparado para que la función lance. Si nunca lanza, mejor para él.',
          'Al revés sería mentir. Con `void (*p)() noexcept` se promete que no va a saltar nada, y a ese puntero no se le puede dar una función corriente. No compila.',
        ],
      },
      {
        titulo: 'Cuándo se usa',
        parrafos: [
          'Poco. En las demás conversiones de la lámina se queda vacío.',
          'Al elegir una función no baja a ninguna [de peldaño](rangos/exacta), y puede desempatar. Si hay una versión para punteros `noexcept` y otra para los corrientes, a una función `noexcept` le toca la suya, porque con esa no hay que quitar nada.',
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
        titulo: 'Por qué solo añade',
        parrafos: [
          'Quien te da un `const` te pide que no toques. Prometer de más no molesta a nadie, y por eso se hace solo. [Quitar el `const`](caso:quitar-un-const) sería romper esa promesa sin que se viera, y hay que escribirlo con `const_cast`.',
        ],
      },
      {
        titulo: 'La que parece que debería valer',
        parrafos: [
          'De `char**` a `const char**` no se puede, aunque parezca que solo se añade un `const`. Si se pudiera, por ese segundo puntero se podría guardar la dirección de una constante en un `char*` corriente, y cambiarla después.{cpp23 §7.3.6, párr. 3, nota 1, p. 100}',
        ],
      },
      {
        titulo: 'Por qué va el último',
        parrafos: [
          'Porque trabaja sobre el puntero que haya salido de [los otros pasos](estandar). El número que guarda no cambia. Cambia lo que el compilador te dejará hacer con él.',
        ],
      },
      {
        titulo: 'Si hay una versión con const y otra sin él',
        parrafos: [
          'Para las dos vale lo que tienes, y las dos son [exactas](rangos/exacta). [Gana la que no lleva `const`](caso:dos-exactas), que no necesita este paso. Así se escribe una función para mirar y otra para cambiar con el mismo nombre, y cada llamada va a la suya.',
        ],
      },
    ],
  },

  puntero: {
    apartados: [
      {
        parrafos: [
          'Un `Perro` hereda de `Animal`, o sea que lleva dentro un `Animal` entero. La variable `perro` es un `Perro*`, y se quiere guardar en un `Animal const*`, un puntero con el que solo se puede mirar al animal.',
          'Hay que [leer la variable](puntero/leer), [pasar a la base](puntero/base) y [añadir el `const`](puntero/const). [Son tres pasos](caso:un-puntero), y están en el orden que manda la norma.',
        ],
      },
      {
        titulo: 'Qué ocurre en la máquina',
        parrafos: [
          'Muchas veces, copiar ocho bytes y nada más. Los tres pasos cambian lo que el compilador sabe del puntero. El número que hay dentro solo se mueve [cuando la base no está al principio](caso:la-segunda-base).',
        ],
      },
      {
        titulo: 'Lo que no se hace solo',
        parrafos: [
          'El camino contrario. De un `Animal*` a un `Perro*` no hay ningún paso, porque el animal podría ser un gato. Tampoco lo hay para [quitar el `const`](caso:quitar-un-const).',
        ],
      },
    ],
  },

  'puntero/leer': {
    apartados: [
      {
        parrafos: [
          'La variable `perro` ocupa ocho bytes, y en ellos hay una dirección. Leerla es sacar ese número, el 0x1000 del dibujo. Es el paso de [categoría](estandar/categoria).',
          'El perro no se toca. Lo que se ha leído es dónde está.',
        ],
      },
      {
        titulo: 'Si lo que hay es un puntero nulo',
        parrafos: [
          'Se lee igual. [Sale un 0](caso:un-puntero-nulo), que no señala a ninguna parte, y el paso siguiente tiene que saberlo.',
        ],
      },
      {
        titulo: 'Si no se le ha dado ningún valor',
        parrafos: [
          'Ahí sí hay problema. Un puntero sin iniciar guarda lo que hubiera en esos ocho bytes, y leerlo ya es un error, aunque no se llegue a usar para nada. Por eso conviene darle un `nullptr`.',
        ],
      },
    ],
  },

  'puntero/base': {
    apartados: [
      {
        parrafos: [
          'Un puntero a una clase se puede usar como puntero a su base, porque dentro del objeto hay uno de la base.{cpp23 §7.3.12, párr. 3, p. 102} Es el paso de [valor](estandar/valor).',
          'Si la base es la primera, como `Animal` en `Perro`, los dos empiezan en el mismo byte y [la dirección no cambia](caso:un-puntero).',
        ],
      },
      {
        titulo: 'Cuando la base no es la primera',
        parrafos: [
          'Una `Nave` hereda de `Casco` y de `Motor`, y van uno detrás de otro. El casco ocupa 4 bytes, así que el motor empieza en 0x1000 + 4. El compilador [suma ese 4](caso:la-segunda-base) sin avisar, y el puntero que sale es otro número.',
          'Con un puntero nulo [no lo suma](caso:un-puntero-nulo). Un nulo más 4 sería la dirección 4, que ya no parecería nula. Así que antes de sumar tiene que comparar con cero, y eso son un par de instrucciones más.',
        ],
      },
      {
        titulo: 'Cuándo no se puede',
        parrafos: [
          'Si la herencia es privada, o si dentro hay dos objetos de la misma base y no se sabe a cuál ir. En los dos casos hay un error al compilar.',
        ],
      },
    ],
  },

  'puntero/const': {
    apartados: [
      {
        parrafos: [
          'El mismo 0x1000, con otro tipo. A partir de aquí `a->patas` se puede leer y no se puede cambiar. Es el paso de [calificación](estandar/calificacion).',
        ],
      },
      {
        titulo: 'Cuánto cuesta',
        parrafos: [
          'Nada en el programa. El `const` lo mira el compilador, y cuando el programa se ejecuta ya no queda rastro de él.',
        ],
      },
      {
        titulo: 'Qué no promete',
        parrafos: [
          'Que el animal no vaya a cambiar. Solo que no lo vas a cambiar a través de este puntero. Quien tenga el [`perro`](puntero/leer) de antes puede hacerlo cuando quiera, y `a` verá el cambio.',
        ],
      },
      {
        titulo: 'En el otro sentido',
        parrafos: [
          '[De `Animal const*` a `Animal*`](caso:quitar-un-const) no hay paso, y la línea no compila.',
        ],
      },
    ],
  },

  letra: {
    apartados: [
      {
        parrafos: [
          'Una conversión de números. A la derecha hay un `char` y a la izquierda un `double`. [Se lee la letra](letra/leer) y [se convierte](letra/convertir), y [con eso basta](caso:una-letra).',
        ],
      },
      {
        titulo: 'Con otros tipos',
        parrafos: [
          'En este renglón cabe cualquier pareja de números. Prueba con [un 3.9 en un `int`](caso:un-tres-con-nueve), con [un 300 en un solo byte](caso:trescientos-en-un-byte), con [un entero de ocho cifras en un `float`](caso:un-float-justo) y con [un 0.4 en un `bool`](caso:un-bool). Las cuatro compilan y las cuatro pierden algo.',
        ],
      },
      {
        titulo: 'En qué se diferencia del renglón de arriba',
        parrafos: [
          'Al convertir [un puntero](puntero) el número suele quedarse como estaba. Aquí se escribe siempre de otra manera, y el procesador tiene una instrucción para eso.',
        ],
      },
    ],
  },

  'letra/leer': {
    apartados: [
      {
        parrafos: [
          "Un `char` guarda un número. Si has escrito `char letra = 'A';`, el número es el 65, que es el que tiene la A en el código ASCII. Leer la variable es sacar ese 65. Es el paso de [categoría](estandar/categoria).",
        ],
      },
      {
        titulo: 'Si no hay variable',
        parrafos: [
          'Un `3.9` o un `0.4` escritos en el programa no están guardados en ninguna variable. [Ya son un valor](caso:un-tres-con-nueve), y este hueco se queda vacío.',
        ],
      },
      {
        titulo: 'Qué hace la máquina',
        parrafos: [
          'Traer un byte de la memoria a un registro. Si el compilador ya sabe lo que vale la variable, puede ahorrárselo y poner el 65 directamente.',
        ],
      },
    ],
  },

  'letra/convertir': {
    apartados: [
      {
        parrafos: [
          'Del 65 al 65.0, en un solo paso, el de [valor](estandar/valor).{cpp23 §7.3.11, párr. 2, p. 101} No para antes en `int`. Serían dos pasos de la misma clase, y solo se puede hacer uno.',
        ],
      },
      {
        titulo: 'De decimales a entero',
        parrafos: [
          '[Se corta](caso:un-tres-con-nueve), sin redondear. Un 3.9 da 3 y un −3.9 da −3, siempre hacia el cero. Si lo que queda no cabe en el entero, el comportamiento es indefinido.{cpp23 §7.3.11, párr. 1, p. 101}',
        ],
      },
      {
        titulo: 'De un entero a otro más pequeño',
        parrafos: [
          'Se le quita, o se le suma, 256 las veces que haga falta para que quepa en el byte. Si es un byte sin signo, que va de 0 a 255, [un 300 se queda en 44](caso:trescientos-en-un-byte) y un −1, en 255. Si tiene signo y va de −128 a 127, el −1 cabe y no cambia, y el que cambia es un 200, que se queda en −56. Con 32 bits es lo mismo, con 4 294 967 296 en vez de 256.{cpp23 §7.3.9, párr. 3, p. 101}',
        ],
      },
      {
        titulo: 'De un entero a uno con decimales',
        parrafos: [
          'Parece que no puede fallar, y falla con los números grandes. Un `float` guarda 24 bits de cifras. El 16 777 217 necesita 25, así que [sale un 16 777 216](caso:un-float-justo).{cpp23 §7.3.11, párr. 2, p. 101}',
        ],
      },
      {
        titulo: 'A un sí o un no',
        parrafos: [
          'El cero da `false` y todo lo demás da `true`, [también un 0.4](caso:un-bool).{cpp23 §7.3.15, p. 103} El mismo 0.4 convertido en `int` habría dado un 0.',
        ],
      },
    ],
  },

  propia: {
    apartados: [
      {
        parrafos: [
          'Los [cuatro pasos](estandar) son para los tipos que ya trae el lenguaje. De tus clases el compilador no sabe nada, así que le tienes que decir tú cómo se llega a ellas o cómo se sale.',
          'Lo que escribas se puede combinar con lo que él ya sabe: una secuencia estándar [antes](propia/antes), [la tuya](propia/tuya) y otra estándar [después](propia/despues).{cpp23 §12.2.4.2.3, párr. 1, p. 348}',
        ],
      },
      {
        titulo: 'En los dos sentidos',
        parrafos: [
          'Con una clase que guarda grados, [un 21 se convierte en un `Celsius`](caso:un-numero) pasando antes por `double`. Y [un `Celsius` se convierte en un `float`](caso:de-vuelta) pasando después por `double`.',
        ],
      },
      {
        titulo: 'Por qué solo una tuya',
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
          'Lleva lo que tienes a lo que pide tu función. `Celsius(double)` pide un `double` y tú le das un `21`, que es un `int`. [El 21 pasa a 21.0](caso:un-numero) y ya puede entrar en [tu constructor](propia/tuya).',
        ],
      },
      {
        titulo: 'Qué puede hacer',
        parrafos: [
          'Todo lo que cabe en los [cuatro pasos](estandar). También lo malo: si el constructor pidiera un `int` y le dieras un 21.7, entraría un 21.',
        ],
      },
      {
        titulo: 'Cuándo se queda vacía',
        parrafos: [
          'Cuando lo que hay ya es lo que se pide. Para [salir de un `Celsius`](caso:de-vuelta), lo que recibe tu función es el propio `Celsius`.',
        ],
      },
    ],
  },

  'propia/tuya': {
    apartados: [
      {
        parrafos: [
          'La que has escrito tú. Puede ser de dos maneras. Un constructor que se puede llamar con un solo argumento lleva [hacia la clase](caso:un-numero), y una función como `operator double()` lleva [desde la clase](caso:de-vuelta) a otro tipo.',
        ],
      },
      {
        titulo: 'Por qué también cuentan las que no son tuyas',
        parrafos: [
          'Detrás de la tuya solo cabe [una estándar](propia/despues), y para el compilador `std::string` es una clase como otra cualquiera. Hacer uno con un texto entre comillas es llamar a un constructor. Por eso [`saludar("Carla")` no compila](caso:dos-tuyas): el del `std::string` ya ha gastado la única que se admite.',
          'Se arregla escribiendo una de las dos, `saludar(Nombre{"Carla"})`. El compilador solo tiene que poner la otra.',
        ],
      },
      {
        titulo: 'Cómo se le prohíbe usarla sola',
        parrafos: [
          'Con `explicit` delante. [El constructor sigue ahí](caso:con-explicit) y hay que escribir su nombre, `Celsius t{21};`. Conviene ponerlo casi siempre. Sin él, una función que espera un `Vector` acepta un 7 y crea un vector de siete elementos.',
        ],
      },
    ],
  },

  'propia/despues': {
    apartados: [
      {
        parrafos: [
          'Lleva lo que da [tu función](propia/tuya) a lo que se pide. `operator double` da un `double`, y si hacía falta un `float`, [se convierte](caso:de-vuelta).',
        ],
      },
      {
        titulo: 'Qué no cabe aquí',
        parrafos: ['[Otra tuya](caso:dos-tuyas). Aquí solo entran los [cuatro pasos](estandar).'],
      },
      {
        titulo: 'Lo que se cuela por este hueco',
        parrafos: [
          'Pon que una clase `Caja` tiene un `operator bool` que dice si hay monedas. De `bool` a `int` hay una promoción, y la promoción cabe aquí detrás. Así que `roja == azul` compila y compara dos unos, y `roja + azul` da 2. Para que no pase, `explicit operator bool`.',
        ],
      },
    ],
  },

  rangos: {
    apartados: [
      {
        parrafos: [
          'Puede haber varias funciones con el mismo nombre. Escribes `f(letra)` y hay una `f(int)` y una `f(double)`, y a las dos se puede llegar. El compilador mira cuánto hay que cambiar el argumento para cada una y se queda con la que [menos cambia](caso:gana-la-promocion).',
          'La escalera va de mejor a peor. Un peldaño más alto gana siempre, sin mirar nada más.',
        ],
      },
      {
        titulo: 'Qué peldaño le toca a cada una',
        parrafos: [
          'El del peor de sus pasos.{cpp23 §12.2.4.2.2, párr. 3, p. 348} De [`Perro*` a `Animal const*`](puntero) se leen, se convierten y se califican cosas. Leer y calificar no bajan de peldaño, y convertir sí. Es una [conversión](rangos/conversion).',
        ],
      },
      {
        titulo: 'Si hay dos en el mismo peldaño',
        parrafos: [
          'Se mira si una hace todo lo que hace la otra y algo más. En ese caso [gana la que hace menos](caso:dos-exactas).{cpp23 §12.2.4.3, párr. 3, p. 353}',
          'Si cada una hace algo distinto, casi siempre [no gana ninguna](caso:un-empate) y la llamada no compila. Es mejor que elegir una sin decir cuál.',
        ],
      },
      {
        titulo: 'Lo que no mira',
        parrafos: [
          'Si se pierde algo. En [`anotar("comprar pan")`](caso:un-texto) gana la función que recibe un `bool`, y del texto solo queda un `true`. La otra lo habría guardado entero, y está un peldaño más abajo.',
        ],
      },
    ],
  },

  'rangos/exacta': {
    apartados: [
      {
        parrafos: [
          'Lo que se da es justo lo que se pide. `f(int)` con un `int`. [Gana a todas](caso:una-exacta).',
        ],
      },
      {
        titulo: 'Qué pasos no bajan de aquí',
        parrafos: [
          'Los tres que no cambian el valor: la [categoría](estandar/categoria), las [excepciones](estandar/excepciones) y la [calificación](estandar/calificacion).{cpp23 §12.2.4.2.2, tabla 19, p. 348} Para `f(int)` con una variable hay que leerla, y sigue siendo exacta.',
          'Un texto entre comillas con una `f(char const*)` también lo es. Cambiar el array por un puntero es del primer paso. Así se arregla el lío de [`anotar`](caso:un-texto): se añade una versión que reciba `char const*`.',
        ],
      },
      {
        titulo: 'Si hay dos exactas',
        parrafos: [
          '[Con un `int*`](caso:dos-exactas) se llega igual de bien a `f(int*)` y a `f(int const*)`, y no hay empate. La segunda necesita lo mismo que la primera y además un `const`, así que gana la primera. Leer la variable no se tiene en cuenta en esta comparación, y los otros dos pasos sí.{cpp23 §12.2.4.3, párr. 3, p. 353}',
          '[Entre `f(int const*)` y `f(int volatile*)`](caso:const-o-volatile) cada una añade una cosa. Ninguna hace menos que la otra, y no compila.',
        ],
      },
    ],
  },

  'rangos/promocion': {
    apartados: [
      {
        parrafos: [
          'El paso de un tipo pequeño a `int`, o de `float` a `double`.{cpp23 §7.3.7 y §7.3.8, pp. 100-101} El valor cabe entero en el nuevo tipo, así que no se puede perder nada. A cambio, tiene su propio peldaño, por encima de las demás conversiones.',
        ],
      },
      {
        titulo: 'Para qué hace falta el peldaño',
        parrafos: [
          'Un `char` se puede convertir en `int` y se puede convertir en `double`. Si las dos valieran lo mismo, `f(letra)` sería un empate. Con la promoción por delante, [gana `f(int)`](caso:gana-la-promocion).',
        ],
      },
      {
        titulo: 'Las que parecen promociones',
        parrafos: [
          'De `int` a `long` no se pierde nada, y no es una promoción. Tampoco de `char` a `short`. Cuentan las que llevan un tipo pequeño a `int`, o a `unsigned` si en `int` no cabe, y la de `float` a `double`. Las otras son [conversiones](rangos/conversion) corrientes, y por eso [`f(largo)`](caso:un-empate) empata.',
          'Hay una excepción para las enumeraciones. Una que tenga un valor de cinco mil millones no cabe en ninguno de los dos, y se promociona a `long`.{cpp23 §7.3.7, párr. 3, p. 101}',
        ],
      },
    ],
  },

  'rangos/conversion': {
    apartados: [
      {
        parrafos: [
          'Todos los demás cambios de [valor](estandar/valor). De `int` a `double`, de `double` a `int`, de un puntero a su base, de cualquier cosa a `bool`. Están todos en el mismo peldaño, pierdan mucho, poco o nada.',
        ],
      },
      {
        titulo: 'De ahí salen los empates',
        parrafos: [
          'De `long` a `int` se puede perder la mitad del número. De `long` a `double` se conservan casi todas las cifras. Para elegir función [valen lo mismo](caso:un-empate), y la llamada no compila.',
        ],
      },
      {
        titulo: 'Y las sorpresas',
        parrafos: [
          'Un puntero convertido en `bool` está en este peldaño, por encima de [cualquier conversión de una clase](rangos/usuario). Eso es lo que le pasa a [`anotar`](caso:un-texto).',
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
        titulo: 'Por qué van tan abajo',
        parrafos: [
          'Porque una conversión de una clase puede hacer cualquier cosa: pedir memoria, abrir un archivo, fallar. Ante la duda se prefiere lo que ya sabe hacer el lenguaje.',
          'El precio es que [a veces gana la que menos te interesa](caso:un-texto).',
        ],
      },
      {
        titulo: 'Entre dos de aquí',
        parrafos: [
          'Si una función pide un `Celsius` y otra un `Kelvin`, y las dos clases se hacen con un `double`, un 21 vale para las dos por caminos que no se pueden comparar. Es un empate, y hay que escribir cuál quieres.',
        ],
      },
    ],
  },

  'rangos/puntos': {
    apartados: [
      {
        parrafos: [
          'Una función `f(...)` acepta cualquier cosa, y las que quieras. Viene de C. `printf` está declarada así. Solo se elige [cuando no queda otra](caso:solo-los-puntos).{cpp23 §12.2.4.3, párr. 2, p. 352}',
        ],
      },
      {
        titulo: 'Por qué es la peor',
        parrafos: [
          'Porque la función no se entera de qué le han dado. Tiene que adivinarlo o leerlo en otro argumento, como hace `printf` con el `%d`. Si se equivoca, el compilador no puede ayudarla.',
        ],
      },
      {
        titulo: 'Para qué se usó',
        parrafos: [
          'Para preguntar cosas al compilador. Se escribía una `f(int)` y una `f(...)`, y según cuál se eligiera se sabía si un tipo se podía convertir en [`int`](rangos/conversion). Con los conceptos de C++20 ya no hace falta.',
        ],
      },
    ],
  },
};
