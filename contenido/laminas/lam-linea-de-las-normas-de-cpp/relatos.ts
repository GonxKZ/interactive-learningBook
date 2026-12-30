/**
 * Lo que se lee de cada cosa de la cinta. Las fechas y los números salen de las obras citadas. Lo que hace un compilador con cada
 * programa pequeño se ha probado con GCC 15.2 y Clang 21.1.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  hopl2: '05-1993-stroustrup-hopl2-history-of-cpp-1979-1991',
  hopl3: '05-2007-stroustrup-hopl3-evolving-cpp-1991-2006',
  hopl4: '05-2020-stroustrup-hopl4-thriving-cpp-2006-2020',
  n1905: '07-spec-2005-wg21-cpp03-n1905',
  n3337: '07-spec-2012-wg21-cpp11-n3337',
  n4296: '07-spec-2014-wg21-cpp14-n4296',
  n4659: '07-spec-2017-wg21-cpp17-n4659',
  n4861: '07-spec-2020-wg21-cpp20-n4861',
  n4950: '07-spec-2023-wg21-cpp23-n4950',
  n5050: '07-spec-2026-wg21-cpp26-n5050',
  n5054: '07-spec-2026-wg21-cpp29-n5054',
  n4775: 'wg21-2018-n4775-coroutines',
  n5051: '07-spec-2026-wg21-n5051-editors-report',
  n5055: '07-spec-2026-wg21-n5055-editors-report',
  gcc: '07-spec-2026-gcc-cxx-status',
  clang: '07-spec-2026-clang-cxx-status',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  ediciones: {
    apartados: [
      {
        parrafos: [
          'Cada tomo es lo que era C++ en ese año. Los tres grises, [un programa](ediciones/con-clases), [un compilador](ediciones/cfront) y [un libro](ediciones/arm), son de cuando no había norma. Los oscuros son ediciones de la norma, el documento que dice qué programas son C++ y qué tiene que hacer con ellos un compilador.{n4950 §1, párr. 1}',
        ],
      },
      {
        titulo: 'Primero una cada mucho, y luego una cada tres años',
        parrafos: [
          'De la de 1998 a la de 2011 pasaron trece años, con una corrección en medio, porque cuando algo importante no llegaba a tiempo alguien pedía retrasar la edición entera. Desde entonces sale una cada tres años con lo que esté listo, y lo demás espera a la siguiente.{hopl4 p. 21} [Se ven una detrás de otra](caso:de-una-edicion-a-otra).',
        ],
      },
      {
        titulo: 'Tu compilador las lleva todas dentro',
        parrafos: [
          'Con `g++ -std=c++11` sigue la de 2011 y con `-std=c++23` la de 2023, y si no le dices ninguna, elige él.',
          'El programa de 1998 del dibujo compila hoy sin tocarlo, y [el de 2011 no compila como C++98](caso:adelante-y-atras). Lo que le puede fallar a uno viejo es que use algo de [lo que se ha ido quitando](caso:lo-retirado).',
        ],
      },
      {
        titulo: 'Alguno cambia sin que nadie avise',
        parrafos: [
          'Al pasar un programa a otra edición casi nunca ocurre nada. Hay cosas que primero [se desaconsejan y años después se quitan](caso:lo-retirado), y eso el compilador lo dice, pero otras líneas compilan con las dos y [no hacen lo mismo](caso:cambio-callado), y hay hasta un bucle que [con la nueva no termina nunca](caso:un-bucle-que-no-acaba). Un programa puede [preguntar con cuál lo están compilando](caso:que-numero-contesta) y hacer una cosa u otra.',
        ],
      },
    ],
  },

  'ediciones/con-clases': {
    apartados: [
      {
        parrafos: [
          'C con clases, *C with Classes*, es como se llamó C++ en sus primeros años. Una clase junta unos datos con las funciones que trabajan con ellos, y permite esconder esos datos para que el resto del programa no los toque por su cuenta.',
          'Bjarne Stroustrup llegó a ella en 1979, haciendo otro trabajo. Quería averiguar si el núcleo de Unix se podía repartir entre varios ordenadores. Para eso le hacía falta escribir de qué partes se componía y cómo se hablaban entre ellas, y en C no encontró con qué.{hopl2 p. 4}',
        ],
      },
      {
        titulo: 'Un programa que escribía C',
        parrafos: [
          'Lo que hizo fue un preprocesador, un programa que pasa antes que el compilador y cambia el texto. Donde habías escrito `c.sumar(3)` dejaba una llamada de C, [con la dirección de `c` como un dato más](caso:una-clase-en-c), y el compilador de C hacía el resto sin enterarse de que allí había habido una clase.',
        ],
      },
      {
        titulo: 'Tenía que costar lo mismo que C',
        parrafos: [
          'En velocidad y en tamaño. Una clase con tres `int` ocupa 12 bytes, los mismos que una `struct`, porque en el objeto no se guarda ningún dato de más.{hopl2 p. 5} En marzo de 1980 ya se usaba en 16 máquinas.{hopl2 p. 4}',
        ],
      },
      {
        titulo: 'Cada función necesitaba su nombre',
        parrafos: [
          'Dos [no podían llamarse igual](caso:dos-con-el-mismo-nombre), aunque una escribiera números y la otra textos. Además, todas se elegían al compilar, así que un programa de dibujo tenía que mirar en cada operación si la figura era un círculo o un cuadrado.{hopl2 p. 22} Las dos cosas se arreglaron en [Cfront](ediciones/cfront).',
        ],
      },
    ],
  },

  'ediciones/cfront': {
    apartados: [
      {
        parrafos: [
          'Con este compilador el lenguaje pasó a llamarse C++. Stroustrup lo escribió entre la primavera de 1982 y el verano de 1983{hopl2 p. 18}, y salió a la venta en octubre de 1985.{hopl2 p. 1}',
          '[C con clases](ediciones/con-clases) había tenido un éxito mediano, pero añadía poco a C y con un preprocesador no se podía ir mucho más lejos.{hopl2 p. 17} Así que empezó de nuevo, con un lenguaje más grande y un compilador de verdad.',
        ],
      },
      {
        titulo: 'Un compilador que acaba en C',
        parrafos: [
          'Cfront lee el programa, comprueba la sintaxis y los tipos, y si hay un error lo da él. En lugar de las instrucciones de la máquina escribe C, y el compilador de C de cada ordenador termina el trabajo{hopl2 p. 19}, de modo que servía en sistemas de los que Stroustrup ni había oído hablar.{hopl2 p. 18}',
          'Pasar por C añadía entre un 25 % y un 100 % al tiempo de compilar.{hopl2 p. 19} Lo que se habría hecho en 10 segundos tardaba entre 12,5 y 20.',
        ],
      },
      {
        titulo: 'Dos `print`, según lo que les des',
        parrafos: [
          'Con un número llama a una, y con un texto, [a la otra](caso:dos-con-el-mismo-nombre). Programarlo le llevó dos horas y 18 líneas.{hopl2 p. 24}',
          'Quedaba el enlazador, el programa que junta los trozos ya compilados y que solo entiende de nombres. Por eso Cfront metía los tipos dentro del nombre, aunque muchos enlazadores de entonces cortaban en la octava letra.{hopl2 p. 20}',
        ],
      },
      {
        titulo: 'Cuando C++ era lo que aceptara Cfront',
        parrafos: [
          'Las versiones del lenguaje se llamaban por las de Cfront. La 2.0, de 1989, dejó hacer una clase a partir de dos, que es la herencia múltiple, y la 3.0, de 1991, trajo [las plantillas](caso:solo-en-el-manual), con las que se escribe una función sin decir todavía de qué tipo son sus datos.{hopl2 p. 20} Pero en 1988 ya había otros compiladores, y hacía falta [un texto que no dependiera de ninguno](ediciones/arm).{hopl2 p. 42}',
        ],
      },
    ],
  },

  'ediciones/arm': {
    apartados: [
      {
        parrafos: [
          'ARM son las iniciales de un libro de 1990, *The Annotated C++ Reference Manual*, de Margaret Ellis y Stroustrup.',
          'Un manual de referencia da las reglas y nada más. Este intercala notas que cuentan por qué se decidió cada una, qué se quedó fuera y cómo se podría programar.{hopl2 p. 42}',
        ],
      },
      {
        titulo: 'Escribir lo que aún no hacía nadie',
        parrafos: [
          'Una plantilla es una función o una clase con un hueco en el sitio del tipo. `template<class T> T mayor(T a, T b)` vale para enteros y para decimales, porque el compilador saca una copia con cada tipo que uses.',
          'En 1990 eso solo estaba escrito. Quienes vendían [Cfront](ediciones/cfront) habrían preferido un manual de lo que Cfront hacía, pero al final se contó el lenguaje entero, con las plantillas y las excepciones{hopl2 p. 42}, aunque las primeras [tardaron hasta septiembre de 1991 en poder usarse](caso:solo-en-el-manual).{hopl2 p. 20}',
        ],
      },
      {
        titulo: 'De libro a punto de partida',
        parrafos: [
          'Lo revisaron unas cien personas de dos docenas de organizaciones, y en marzo de 1990 el comité que iba a escribir [la norma](ediciones/cpp98) lo tomó como base.{hopl2 p. 42}',
        ],
      },
      {
        titulo: 'Dos cosas suyas que han dado que hablar',
        parrafos: [
          'Aquí se pueden escribir por primera vez por separado el `++` de delante y el de detrás{hopl2 p. 43}, que en 2026 [todavía se retocan](caso:que-documento-abro). Peor salió `throw(int)`, con el que una función prometía qué excepciones podían salir de ella{hopl2 p. 45}, y que [acabó quitándose](caso:lo-retirado).',
        ],
      },
    ],
  },

  'ediciones/cpp98': {
    apartados: [
      {
        parrafos: [
          'La primera norma se votó en 1997 y se publicó en 1998.{hopl3 p. 8} Desde ese día, si dos compiladores no se ponen de acuerdo, hay un texto que dice cuál de los dos se equivoca.',
        ],
      },
      {
        titulo: 'De una página de biblioteca a 366',
        parrafos: [
          'El manual del que se partió dedicaba 154 páginas al lenguaje y una a la biblioteca, y la norma, 310 y 366.{hopl3 p. 9} Ahí están `vector`, `map`, `string` y `sort`, que antes traía cada biblioteca a su manera.',
        ],
      },
      {
        titulo: 'Guardar un número sin pedirle nada',
        parrafos: [
          'En aquellas bibliotecas solo entraba en una lista lo que derivara de una clase hecha para eso. Derivar es hacer una clase a partir de otra, con todo lo que esa otra lleva dentro, y como un `int` no es una clase, no puede derivar de nada y no cabía.{hopl3 p. 9} La biblioteca de 1998 está hecha con plantillas. En un `vector<int>` los números van uno detrás de otro, a 4 bytes cada uno, y a `sort` le bastan dos posiciones y una manera de comparar.',
        ],
      },
      {
        titulo: 'Un programa de entonces, hoy',
        parrafos: [
          'El del dibujo compila [como C++26 y sin avisos](caso:adelante-y-atras), aunque si llevara un [`throw(int)`](caso:lo-retirado) o le hiciera `++` a un `bool`, no compilaría. Al revés también hay sorpresas, porque al compilar como C++98 algo que has escrito hoy tropiezas con reglas olvidadas. Un conjunto de conjuntos, `set<set<int>>`, [no valía si se juntaban los dos ángulos](caso:dos-angulos).',
        ],
      },
      {
        titulo: 'Sin tablas hash y sin hilos',
        parrafos: [
          'Las tablas hash no entraron porque no dio tiempo a escribirlas bien{hopl3 p. 32}, y [se publicaron aparte en 2004](caso:probar-antes). De los hilos no dice ni una palabra, y tuvieron que esperar a [C++11](ediciones/cpp11).',
        ],
      },
    ],
  },

  'ediciones/cpp03': {
    apartados: [
      {
        parrafos: [
          'La segunda edición es [C++98](ediciones/cpp98) con el texto corregido, y no trae nada que aprender. Las correcciones se publicaron juntas en 2003, con el título de *Technical Corrigendum 1*.{hopl3 p. 29}',
        ],
      },
      {
        titulo: 'Faltaba decir que un `vector` va seguido',
        parrafos: [
          'Un texto de 718 páginas tiene párrafos que se contradicen, y también cosas que todo el mundo sabe y nadie ha escrito.{hopl3 p. 29} Que los elementos de un `vector` van seguidos en la memoria parece evidente, pero si no lo pone en ningún sitio, dárselo a una función de C que espera un array es confiar en la suerte. El texto corregido ya lo dice, y con una igualdad: `&v[n]` es `&v[0] + n`.{n1905 §23.2.4, párr. 1}',
        ],
      },
      {
        titulo: 'Preguntas sin fin',
        parrafos: [
          'Entre 1998 y 2006 llegaron unas 600 consultas sobre el lenguaje y otras tantas sobre la biblioteca. Muchas resultaron no ser un fallo, pero para saberlo hubo que mirarlas igual.{hopl3 p. 29} Quien más las necesita es quien hace un compilador, porque tiene que decidir algo con cada frase.',
        ],
      },
      {
        titulo: 'Un programa no la distingue de C++98',
        parrafos: [
          'Las dos contestan [el mismo número](caso:que-numero-contesta), y GCC no las separa, porque con `-std=c++98` sigue ya el texto corregido.{gcc «C++98 Support in GCC»} Lo que no valía [siguió sin valer](caso:dos-angulos).',
        ],
      },
    ],
  },

  'ediciones/cpp11': {
    apartados: [
      {
        parrafos: [
          'Trece años de ideas en una sola edición. Casi todas caben en tres montones: copiar menos, hacer varias cosas a la vez y escribir menos.',
        ],
      },
      {
        titulo: 'Entregar en vez de copiar',
        parrafos: [
          'Un `vector` con un millón de `int` es una ficha de 24 bytes, que dice dónde están los números y cuántos hay, y 4 000 000 de bytes en otra parte. Copiarlo es copiar las dos cosas, pero si el original ya no hace falta, `std::move` deja pasar solo la ficha. El vector nuevo se queda con los números donde estaban, y el viejo, vacío.',
        ],
      },
      {
        titulo: 'Dos hilos y la misma variable',
        parrafos: [
          'Un hilo es una parte del programa que avanza a la vez que las demás, y hasta 2011 la norma no decía qué pasa si dos tocan la misma variable. Ahora dice que, si uno de los dos escribe y nadie los ha puesto en orden, el programa pierde todas las garantías.{n3337 §1.10, párr. 21} Para ordenarlos trae `std::mutex`, que deja pasar a uno solo, y `std::atomic`, para variables en las que dos sumas a la vez no se pisan.',
        ],
      },
      {
        titulo: 'Escribir menos',
        parrafos: [
          'Con `auto`, el tipo lo pone el compilador, y con una lambda se escribe una función sin nombre en el mismo sitio en que se usa. Hasta `set<set<int>>` se puede poner [sin separar los ángulos](caso:dos-angulos). El programa que use algo de esto [ya no compila como C++98](caso:adelante-y-atras).',
        ],
      },
      {
        titulo: 'Lo que ya venía rodado y lo que empezó a irse',
        parrafos: [
          'Las tablas hash y los punteros que se liberan solos [llevaban siete años probándose](caso:probar-antes) en [un documento aparte](aparte/tr1). `throw(int)`, en cambio, queda desaconsejado{n3337 §D.4, párr. 1}, y [GCC empieza a avisar](caso:lo-retirado).',
          'Con tanto que hacer, hasta 2013 [no hubo quien la tuviera entera](caso:cuanto-se-espera).{hopl4 p. 31} El primero fue [GCC](compiladores/gcc481).',
        ],
      },
    ],
  },

  'ediciones/cpp14': {
    apartados: [
      {
        parrafos: [
          'Salió tres años después de [C++11](ediciones/cpp11) y es pequeña a propósito. Recoge lo que no había llegado a tiempo y arregla lo que molestaba al usarla.{hopl4 p. 64}',
        ],
      },
      {
        titulo: 'Una lambda para cualquier tipo',
        parrafos: [
          'En C++11 se escribía `[](int a, int b) { return a < b; }`, y como esa trabaja con enteros, un 2,5 le llega hecho un 2, así que para los decimales hacía falta otra. Ahora basta con `[](auto a, auto b) { return a < b; }`{hopl4 p. 66}, que con 4 y 7 dice que sí y con 2,5 y 1,5, que no.',
        ],
      },
      {
        titulo: 'Cuántos ceros tiene 100000000',
        parrafos: [
          "Cuesta contarlos, y por eso en C++14 se puede escribir `100'000'000`, que [el compilador lee saltándose los apóstrofos](caso:un-apostrofo). Muchos querían el guion bajo, como en otros lenguajes, pero chocaba con los sufijos que cada programa puede inventarse, del estilo de `5_km`. El apóstrofo lo propuso David Vandevoorde, porque así se escriben las cuentas en Suiza.{hopl4 pp. 64 y 65}",
          "Alguna línea cambió de sentido. En `1'2,3'4`, C++11 toma lo que hay entre los apóstrofos por una letra, así que una macro que lo reciba cuenta un solo argumento, y C++14 ve dos números, 12 y 34, y cuenta dos. El programa compila con las dos ediciones y da otro resultado.{n4296 §C.3.1}",
        ],
      },
      {
        titulo: 'Los compiladores llegaron a la vez',
        parrafos: [
          'Antes de acabar 2014 la tenían GCC, Clang y Microsoft{hopl4 p. 64}, cuando con C++11 [habían hecho falta dos años](caso:cuanto-se-espera).',
        ],
      },
      {
        titulo: 'Un problema que deja como estaba',
        parrafos: [
          'Si un objeto no se deja copiar, una función [no puede devolverlo](caso:sin-copiar). Lo arregla [la edición siguiente](ediciones/cpp17).',
        ],
      },
    ],
  },

  'ediciones/cpp17': {
    apartados: [
      {
        parrafos: [
          'Si compilas con GCC 15 o con Clang 21 y no eliges ninguna, estás usando esta.{gcc «C++17 Support in GCC»}{clang «C++17 implementation status»}',
        ],
      },
      {
        titulo: 'Devolver lo que no se puede copiar',
        parrafos: [
          'Un `Cerrojo` representa una puerta cerrada, y como no tiene sentido que haya dos iguales, copiarlo está prohibido. Hasta aquí, devolver un objeto era copiarlo, de modo que tampoco se podía devolver. C++17 lee `Cerrojo(3)` como las instrucciones para hacer uno, y [lo hace en la variable que lo está esperando](caso:sin-copiar).{n4659 §11.6, párr. 17.6.1}',
        ],
      },
      {
        titulo: 'Decir «no está» sin inventarse un número',
        parrafos: [
          'Una función que buscaba algo y no lo encontraba devolvía un −1, y quien la llamaba tenía que acordarse de mirarlo. Un `std::optional<int>` lleva el número y, al lado, si lo hay o no, así que en lugar de 4 bytes ocupa 8, con 1 para el sí o el no y 3 de relleno.',
        ],
      },
      {
        titulo: 'Dos cosas que dejan de compilar',
        parrafos: [
          '`throw(int)` llevaba seis años desaconsejado y [aquí deja de compilar](caso:lo-retirado){n4659 §C.4.7}, y tampoco vale ya `++` con un `bool`.{n4659 §C.4.2}',
        ],
      },
      {
        titulo: 'Muchas cosas y ninguna grande',
        parrafos: [
          'Son unas 21 novedades en el lenguaje y 13 en la biblioteca.{hopl4 p. 96} Falta la que más se esperaba, los conceptos, que perdió la votación de 2016 por 31 a 25{hopl4 p. 87} y se quedó para [C++20](ediciones/cpp20). Antes de pasarte a esa conviene saber que alguna línea [cambia de sentido](caso:cambio-callado).',
        ],
      },
    ],
  },

  'ediciones/cpp20': {
    apartados: [
      {
        parrafos: [
          'Se votó en Praga en febrero de 2020, con 79 votos a favor, ninguno en contra y una abstención{hopl4 p. 112}, y trae a la vez cuatro cosas grandes: conceptos, rangos, módulos y corutinas.',
        ],
      },
      {
        titulo: 'Un error que se entiende',
        parrafos: [
          'A `std::sort` no le sirve una lista, porque necesita saltar de un elemento a cualquier otro. Si se la das, GCC 15.2 protesta por una resta que hay en la línea 1907 de un archivo suyo, porque la condición existía pero en el código no estaba escrita en ninguna parte. Un concepto es una condición como esa con un nombre. Cuando a `std::ranges::sort` le das la misma lista, Clang contesta que no cumple `random_access_range`.',
        ],
      },
      {
        titulo: 'Dejar de leer un millón de letras',
        parrafos: [
          '`#include <iostream>` mete en tu programa un archivo entero, que a su vez mete otros, y un saludo de 63 caracteres le llega a GCC 15.2 convertido en más de un millón. Eso se repite en cada archivo que lo pida, mientras que un módulo se lee una vez y se guarda ya entendido. En las pruebas de Gabriel Dos Reis, compilar iba unas diez veces más rápido.{hopl4 p. 114}',
        ],
      },
      {
        titulo: 'Funciones que se paran a medias',
        parrafos: [
          'Eso es una corutina. Antes de entrar en la norma tuvo [su propio documento](aparte/corutinas), y al entrar [cambió de nombre](caso:probar-antes).',
        ],
      },
      {
        titulo: 'Dos palabras menos para tus variables',
        parrafos: [
          '`concept` y `requires` son desde aquí palabras del lenguaje, y una variable no puede llamarse así.{n4861 §C.1.1, párr. 3} De eso avisa el compilador, pero de que una línea [llame a otra función](caso:cambio-callado), no.',
          '[GCC 16](compiladores/gcc16), de 2026, es el primero que la usa [sin que se la pidas](caso:cuanto-se-espera).{gcc «C++20 Support in GCC»}',
        ],
      },
    ],
  },

  'ediciones/cpp23': {
    apartados: [
      {
        parrafos: [
          'Se cerró en 2023, pero ISO la publicó al año siguiente, y por eso su nombre oficial es ISO/IEC 14882:2024, aunque todo el mundo diga C++23.',
        ],
      },
      {
        titulo: 'Un resultado, o por qué no lo hay',
        parrafos: [
          '`std::expected<int, std::string>` lleva dentro una de las dos cosas, un número o un texto, de modo que si `dividir(7, 2)` devuelve un 3, `dividir(7, 0)` puede devolver «entre cero». Con [el `optional` de C++17](ediciones/cpp17) solo sabrías que falta.',
        ],
      },
      {
        titulo: 'Una función donde había dos',
        parrafos: [
          'Mirar una nota y cambiarla pedía dos funciones con el mismo cuerpo, una para objetos `const` y otra para los demás. Si el objeto es un parámetro con nombre, el compilador deduce cómo es y [basta con una](caso:nombrar-el-objeto).{n4950 §9.3.4.6, párr. 6}',
        ],
      },
      {
        titulo: 'Un arreglo que deja colgado a algún programa',
        parrafos: [
          'En la cabecera de un `for` se crean a veces objetos sin nombre, que hasta C++20 se destruían antes de la primera vuelta, y si el bucle los necesitaba, recorría algo que ya no existía. Desde C++23 duran hasta la última.{n4950 §6.7.7, párr. 7}',
          'Pon que ese objeto es un candado y que dentro del bucle se cierra la misma puerta. Con C++20 el programa escribe sus tres notas, pero con C++23, como el primer candado sigue echado, [se queda esperando para siempre](caso:un-bucle-que-no-acaba). El anexo de los cambios lo avisa con un ejemplo casi igual.{n4950 §C.1.4, párr. 1}',
        ],
      },
      {
        titulo: 'La última en la que se comparan dos arrays',
        parrafos: [
          '`a == b` con dos arrays todavía compila, aunque [no compara lo que llevan dentro](caso:dos-arrays).',
        ],
      },
    ],
  },

  'ediciones/cpp26': {
    apartados: [
      {
        parrafos: [
          '[El texto](borradores/n5050) de la última edición es del 1 de junio de 2026, y va camino de que lo voten los países.{n5051 «New papers»}',
        ],
      },
      {
        titulo: 'Leer una variable a la que nadie ha dado un valor',
        parrafos: [
          'Con `int x;` y un `printf` que la escriba, un programa de C++23 perdía todas las garantías. En C++26, `x` nace con un valor que pone el compilador, el que quiera.{n5050 §6.8.5, párr. 1} Leerlo sigue siendo un error tuyo, y el compilador te puede avisar o parar el programa{n5050 §4.1.2, párr. 6}, pero lo demás hace lo que está escrito.',
        ],
      },
      {
        titulo: 'Una comparación que ya no compila',
        parrafos: [
          'Dos arrays con los mismos números salían distintos, porque se comparaban sus direcciones y no lo que llevan dentro. [Ahora es un error](caso:dos-arrays).{n5050 §C.1.3, párr. 2}',
        ],
      },
      {
        titulo: 'Un programa que se pregunta por sí mismo',
        parrafos: [
          'Lo más grande que trae es la reflexión, con la que el programa puede pedir, mientras se compila, la lista de los miembros de una clase con sus nombres, y escribir código con ella. GCC la tiene desde la versión 16, con una opción aparte, y Clang todavía no.{gcc «Reflection»}{clang «Reflection»}',
        ],
      },
      {
        titulo: 'Los compiladores van detrás',
        parrafos: [
          'El número que le toca es 202603{n5050 §15.12, párr. 1}, y GCC 15.2 y Clang 21 contestan [otro más bajo](caso:que-numero-contesta), porque la tienen a medias. Para el programa de 1998 del dibujo es bastante, y [ya compila con ella](caso:adelante-y-atras).',
          'Si lees que algo se votó en junio de 2026, no quiere decir que sea de aquí. Hay que [mirar en qué documento está](caso:que-documento-abro).',
        ],
      },
    ],
  },

  borradores: {
    apartados: [
      {
        parrafos: [
          'Cada montón es un documento, y cada paquete, quinientas páginas. Un borrador es el texto completo de la norma con todo lo que el comité ha votado hasta un día.',
          '[La norma](ediciones) la vende ISO, y antes de 2003, en papel, costaba unos 200 dólares.{hopl3 p. 29} Los borradores los deja el comité en su web, gratis.{hopl4 p. 21}',
        ],
      },
      {
        titulo: 'Cada edición tiene el suyo',
        parrafos: [
          'C++11 se lee en [N3337](borradores/n3337), C++14 en [N4296](borradores/n4296) y C++17 en [N4659](borradores/n4659), y las tres siguientes, C++20, C++23 y C++26, en [N4861](borradores/n4861), [N4950](borradores/n4950) y [N5050](borradores/n5050). Si buscas una novedad en uno y en el siguiente, [sabes de qué edición es](caso:que-documento-abro).',
        ],
      },
      {
        titulo: 'Se parecen a la edición sin ser iguales',
        parrafos: [
          'Unos se escribieron un poco antes y otros, un poco después, y por eso en dos de ellos [hay cosas de la edición siguiente](caso:lo-que-trae-de-mas). Quien no lo sabe se las atribuye a la que está leyendo.',
        ],
      },
      {
        titulo: 'En veintiún años ha engordado la biblioteca',
        parrafos: [
          'En [N1905](borradores/n1905), el lenguaje ocupa 370 páginas y la biblioteca, 410{n1905 índice}, y en [N5054](borradores/n5054) son 546 y 1839.{n5054 índice} Como el lenguaje ha crecido en 176 y la biblioteca en 1429, de cada diez páginas nuevas casi nueve son de biblioteca.',
        ],
      },
    ],
  },

  'borradores/n1905': {
    apartados: [
      {
        parrafos: [
          'El texto exacto de [C++03](ediciones/cpp03) no está abierto en ninguna parte. Lo más cerca que se puede llegar es a este borrador, del 19 de octubre de 2005{n1905 portada}, que es dos años posterior.',
        ],
      },
      {
        titulo: 'Dos años de votaciones de más',
        parrafos: [
          'Cuando se escribió, el comité ya había aprobado cosas para la edición siguiente, y están mezcladas con lo demás. Una es `static_assert`{n1905 §7, párr. 4}, que comprueba algo mientras se compila, de modo que `static_assert(sizeof(int) == 4, "…")` no deja compilar en una máquina donde un `int` no mida 4 bytes. Lo lees aquí, lo escribes, y [con `-std=c++03` no compila](caso:lo-que-trae-de-mas).',
        ],
      },
      {
        titulo: 'Hay una lista de lo que es de C++11',
        parrafos: [
          'El anexo C de [N3337](borradores/n3337) repasa lo que cambió de C++03 a C++11.{n3337 §C.2} Ahí está `static_assert` entre las palabras nuevas, y también la regla de [los dos ángulos](caso:dos-angulos), que en N1905 todavía no ha entrado.',
        ],
      },
    ],
  },

  'borradores/n3337': {
    apartados: [
      {
        parrafos: [
          'Con este borrador, del 16 de enero de 2012{n3337 portada}, se lee sin pagar [C++11](ediciones/cpp11), que se había publicado unos meses antes.',
        ],
      },
      {
        titulo: 'La frase que cierra dos listas de una vez',
        parrafos: [
          'Está en el §14.2, y dice que si hay abierta una lista de argumentos de plantilla, un `>>` se toma por dos `>` seguidos, y el primero la cierra.{n3337 §14.2, párr. 3} Con eso basta para que [`set<set<int>>` compile](caso:dos-angulos).',
          'El precio lo pagó quien hubiera escrito `Y<1 >> 2>`. Era `Y<0>`, porque ahí el `>>` desplazaba bits, y ahora la lista se cierra antes de llegar al 2, así que hay que poner paréntesis, `Y<(1 >> 2)>`.{n3337 §C.2.6}',
        ],
      },
      {
        titulo: 'Un sitio donde mirar antes de cambiar de edición',
        parrafos: [
          'El anexo C apunta todo lo que valía en C++03 y en C++11 no vale, o vale otra cosa. Uno de sus renglones habla de dividir enteros. −7 / 2 son −3,5, que C++03 dejaba redondear a −3 o a −4, según el compilador, y desde C++11 es siempre −3.{n3337 §C.2.2}',
        ],
      },
    ],
  },

  'borradores/n4296': {
    apartados: [
      {
        parrafos: [
          'Con este se lee [C++14](ediciones/cpp14), aunque lleva dentro una cosa que es de 2017. La fecha de la portada es el 19 de noviembre de 2014.{n4296 portada}',
        ],
      },
      {
        titulo: '`(n + ...)` todavía no valía en C++14',
        parrafos: [
          'En el §5.1.3 cuenta qué hace `(n + ...)`.{n4296 §5.1.3} Con 7, 4 y 9 escribe las dos sumas que faltan y da 20, cuando antes había que hacerlo con una función que sumara el primero al resultado de llamarse a sí misma con los demás.',
          '[No llegó hasta C++17](caso:lo-que-trae-de-mas), aunque GCC lo compila con `-std=c++14`, y avisa.',
        ],
      },
      {
        titulo: 'Cerrada una edición, se sigue votando',
        parrafos: [
          'El comité trabaja siempre sobre el mismo texto, y al borrador que sale después de cerrar una edición ya le ha caído algo de la que viene. Este contesta 201402 a `__cplusplus`{n4296 §16.8}, el número de C++14, así que [mirar el número](caso:que-numero-contesta) no te saca de dudas.',
        ],
      },
    ],
  },

  'borradores/n4659': {
    apartados: [
      {
        parrafos: [
          'Es del 21 de marzo de 2017{n4659 portada} y lleva ya puesto el número de [C++17](ediciones/cpp17), 201703.{n4659 §19.8}',
        ],
      },
      {
        titulo: 'La frase que quitó las copias',
        parrafos: [
          'Dice qué pasa si creas un objeto a partir de otro del mismo tipo recién hecho, y trae un ejemplo exagerado, `T x = T(T(T()));`.{n4659 §11.6, párr. 17.6.1}',
          'Con la regla vieja hay tres objetos de paso y el definitivo, y `T` se tiene que poder copiar aunque el compilador se ahorre las copias. Con esta hay uno, `x`, y por el mismo camino [el cerrojo que no se copia](caso:sin-copiar) se puede devolver.',
        ],
      },
      {
        titulo: '`throw(int)` ya no sale',
        parrafos: [
          'En el capítulo de las excepciones no está, porque [se quitó](caso:lo-retirado), y donde se cuenta es en el anexo C, con el motivo.{n4659 §C.4.7} Que algo no aparezca en un borrador puede querer decir que todavía no ha llegado o que ya se ha ido.',
        ],
      },
    ],
  },

  'borradores/n4861': {
    apartados: [
      {
        parrafos: [
          'Con este se lee [C++20](ediciones/cpp20), que se había votado dos meses antes. Es del 1 de abril de 2020.{n4861 portada}',
        ],
      },
      {
        titulo: 'Donde avisa del cambio que no se nota',
        parrafos: [
          'Al principio del anexo C cuenta que los textos con `u8` pasan de `char` a `char8_t`, y que un programa que contara con lo de antes «no es válido».{n4861 §C.1.1, párr. 5} Lo normal es que el compilador lo rechace, pero [el de `apuntar` tenía otra función a la que agarrarse](caso:cambio-callado), así que sigue siendo válido y hace otra cosa.',
        ],
      },
      {
        titulo: 'Palabras que dejan de estar libres',
        parrafos: [
          'Cada edición se queda con alguna, y esta, con ocho, entre ellas `concept`, `requires` y las tres de [las corutinas](aparte/corutinas).{n4861 §C.1.1, párr. 3} Si un programa tenía una variable llamada `requires`, ya no compila, y cuanto más corriente es la palabra, a más gente le pasa.',
        ],
      },
      {
        titulo: 'Sus números no son para siempre',
        parrafos: [
          'Las funciones se explican aquí en el §9.3.3.5, y tres años después, en [N4950](borradores/n4950), en el §9.3.4.6. Lo que no cambia es el nombre que va siempre al lado del número, entre corchetes, `[dcl.fct]`, así que si quieres volver a encontrar una regla, apunta el nombre.',
        ],
      },
    ],
  },

  'borradores/n4950': {
    apartados: [
      {
        parrafos: ['Para leer [C++23](ediciones/cpp23) se usa este, del 10 de mayo de 2023.{n4950 portada}'],
      },
      {
        titulo: 'Se entra por el anexo C',
        parrafos: [
          'Sus 2134 páginas no las lee nadie seguidas. El lenguaje va hasta la 477 y la biblioteca, de la 478 a la 1880{n4950 índice}, y detrás hay un índice de palabras y un anexo con lo que ha cambiado de una edición a otra.',
          'Ese anexo, el C, merece media hora antes de pasar un proyecto a C++23, porque ahí está el aviso de [un bucle que deja de terminar](caso:un-bucle-que-no-acaba).{n4950 §C.1.4, párr. 1}',
        ],
      },
      {
        titulo: 'No encontrar algo también contesta',
        parrafos: [
          'Si buscas `cosas...[0]`, [no está](caso:que-documento-abro). El programa puede compilar igual con `-std=c++23`, porque los dos compiladores lo aceptan como añadido suyo, pero de C++23 no es.',
        ],
      },
      {
        titulo: 'Una palabra nueva en un sitio viejo',
        parrafos: [
          'El §9.3.4.6 explica cómo son los parámetros de una función. Desde esta edición, el primero puede llevar delante `this`, y entonces [es el objeto](caso:nombrar-el-objeto){n4950 §9.3.4.6, párr. 6}, pero a cambio la función no puede ser `static`, ni virtual, ni llevar un `const` detrás.',
        ],
      },
    ],
  },

  'borradores/n5050': {
    apartados: [
      {
        parrafos: [
          'Hace de dos cosas a la vez, de último borrador de [C++26](ediciones/cpp26) y de primero de C++29.{n5051 «New papers»} Es del 1 de junio de 2026.',
        ],
      },
      {
        titulo: 'El número definitivo llegó con las erratas',
        parrafos: [
          'Desde el borrador anterior no se había votado nada, así que los editores solo corrigieron las erratas que habían señalado quienes lo repasaban antes de mandarlo a los países, y pusieron el número definitivo, [202603](caso:que-numero-contesta).{n5051 «Editorial changes»} Lo que se apruebe después va al [siguiente](borradores/n5054).',
        ],
      },
      {
        titulo: 'Una noticia que era verdad',
        parrafos: [
          'En el verano de 2026 podías leer en un blog que `cosas...[0]`, el primero de una lista de argumentos, «ya está en C++26». [Está, en el §7.5.5.4](caso:que-documento-abro).{n5050 §7.5.5.4} Lo que hay entre los corchetes tiene que ser una constante, porque el compilador necesita saber cuál es para saber de qué tipo es.',
        ],
      },
      {
        titulo: 'Dos arrays ya no se pueden comparar',
        parrafos: [
          '[Compararlos](caso:dos-arrays) es uno de los cambios que apunta el anexo C.{n5050 §C.1.3, párr. 2} Otro es liberar con `delete` un objeto de una clase que en ese punto del programa solo está anunciada, que deja de valer porque no hay manera de saber qué hay que limpiar.{n5050 §C.1.3, párr. 3}',
        ],
      },
    ],
  },

  'borradores/n5054': {
    apartados: [
      {
        parrafos: [
          'El primer borrador que lleva algo de C++29 es del 16 de julio de 2026{n5054 portada}, y lo que lleva se votó en la reunión de junio.{n5055 «Motions incorporated into working draft»}',
        ],
      },
      {
        titulo: 'Lo que escribe el compilador en `turno++`',
        parrafos: [
          'El `++` de detrás se escribe casi siempre igual. Se guarda una copia, se suma uno con el de delante y se devuelve la copia, y como es siempre lo mismo, con `= default` lo escribe el compilador.{n5054 §12.4.7.2, párr. 3} Si `turno` vale 7, `turno++` da 7 y lo deja en 8.',
        ],
      },
      {
        titulo: 'Estar aquí no quiere decir ser de C++29',
        parrafos: [
          'El documento lleva la norma entera, con lo de 1998 también, así que para saber si algo es nuevo hay que buscarlo en [N5050](borradores/n5050) y [no encontrarlo](caso:que-documento-abro).',
        ],
      },
      {
        titulo: 'Una lista que no existía',
        parrafos: [
          'Uno de sus anexos nuevos, el F, reúne todo lo que deja a un programa sin garantías, cada caso con su ejemplo{n5054 §F.1}, que antes había que ir encontrando por dos mil páginas.',
        ],
      },
      {
        titulo: 'Nada de lo que trae es seguro',
        parrafos: [
          'Los conceptos estaban en el borrador en 2006 y casi todo el mundo los daba por hechos, pero en 2009 el comité votó quitarlos, y no volvieron hasta [C++20](ediciones/cpp20).{hopl4 p. 70}',
        ],
      },
    ],
  },

  aparte: {
    apartados: [
      {
        parrafos: [
          'ISO publica también documentos que no son ediciones de C++. Cada uno cuenta una cosa entera, tan en serio como la norma, y la programa quien quiere.',
        ],
      },
      {
        titulo: 'De la norma cuesta mucho salir',
        parrafos: [
          '`throw(int)` entró en 1998 y [no se quitó hasta 2017](caso:lo-retirado). Aparte se puede probar una idea en compiladores de verdad, y cambiarla o dejarla si sale mal, aunque a cambio nadie promete que vaya a durar.{hopl4 p. 20}',
        ],
      },
      {
        titulo: 'Un nombre provisional',
        parrafos: [
          'Lo que está a prueba no usa todavía el nombre bueno, y por eso las cabeceras del informe de 2004 empiezan por `tr1/` y la de las corutinas, por `experimental/`. Cuando entran en la norma [lo pierden](caso:probar-antes), y hay que cambiar esa línea en cada programa que las usara.',
        ],
      },
      {
        titulo: 'No todo lo que se prueba entra',
        parrafos: [
          'Los conceptos y los módulos tuvieron también su documento y llegaron a [C++20](ediciones/cpp20){hopl4 pp. 87 y 113}, pero la biblioteca para trabajar en red, que tiene el suyo desde 2018, se quedó fuera.{hopl4 p. 112}',
        ],
      },
      {
        titulo: 'TR y TS los hay también en C',
        parrafos: [
          'TR viene de *technical report*, informe técnico, y TS, de *technical specification*, especificación técnica. Los dos comités usan las mismas siglas, así que al buscar uno hay que fijarse en de qué lenguaje es.',
        ],
      },
    ],
  },

  'aparte/tr1': {
    apartados: [
      {
        parrafos: [
          'Este informe reúne las piezas que más se habían echado en falta en la biblioteca de [C++98](ediciones/cpp98), y se aprobó por unanimidad en 2004.{hopl3 p. 32}',
        ],
      },
      {
        titulo: 'Encontrar un nombre entre un millón',
        parrafos: [
          'Un `std::map` tiene sus claves en orden. Para buscar una entre un millón hace unas 20 comparaciones, porque con cada una descarta la mitad, y 20 doses multiplicados entre sí pasan del millón. Una tabla hash hace una cuenta con la clave, le sale la casilla en la que tiene que estar y casi siempre la encuentra a la primera.',
          'El nombre natural era `hash_map`, pero ya había media docena distintos, que no se entendían entre sí, y se quedó en `unordered_map`.{hopl3 p. 32}',
        ],
      },
      {
        titulo: 'Un puntero que cuenta sus dueños',
        parrafos: [
          '`shared_ptr` lleva la cuenta de cuántos punteros comparten un objeto, y cuando se va el último lo libera. Su antecesor no entró en C++98 por miedo a que saliera caro y se usara de más, y en 2007 Stroustrup seguía avisando de que, con varios hilos, llevar esa cuenta cuesta tiempo.{hopl3 p. 32}',
        ],
      },
      {
        titulo: 'Unas piezas entraron en 2011 y otras en 2017',
        parrafos: [
          'Las tablas hash, las expresiones regulares y estos punteros [pasaron a C++11](caso:probar-antes), mientras que las funciones matemáticas, como los polinomios de Legendre, esperaron a [C++17](ediciones/cpp17).{hopl4 p. 96} Las cabeceras viejas no han desaparecido, y GCC 15.2 compila `#include <tr1/memory>` hasta con `-std=c++26`.',
        ],
      },
    ],
  },

  'aparte/corutinas': {
    apartados: [
      {
        parrafos: [
          'Cuando llamas a una función corriente, no te devuelve el control hasta que acaba. Una corutina puede pararse a la mitad, dejarte seguir con lo tuyo y continuar después donde estaba, con sus variables como las dejó.',
          'Este documento propuso una manera de tenerlas en C++. El borrador que hay en el dibujo, N4775, es de octubre de 2018.{n4775 portada}',
        ],
      },
      {
        titulo: 'Un hilo por cliente ocupa demasiado',
        parrafos: [
          'Un servidor con miles de clientes que pone un hilo para cada uno tiene miles de pilas ocupando memoria, aunque casi siempre estén esperando. A una corutina de estas, como solo se para en su propio cuerpo, le basta con guardar sus variables.{hopl4 p. 116}',
        ],
      },
      {
        titulo: 'Dos propuestas que no se pudieron juntar',
        parrafos: [
          'La primera propuesta es de 2012, y al año siguiente había otra que lo hacía de otra forma. Se intentó sacar una con lo mejor de las dos, pero después de años no salió nada claro, y en 2017 se publicó la que en las pruebas iba más deprisa.{hopl4 p. 116}',
        ],
      },
      {
        titulo: 'Tres palabras feas',
        parrafos: [
          'Son `co_await`, `co_yield` y `co_return`. Lo natural habría sido `yield`, pero en inglés es también lo que rinde una cosecha o una inversión, y mucha gente tenía ya una variable con ese nombre.{hopl4 p. 117}',
        ],
      },
      {
        titulo: 'A C++20 llegaron sin biblioteca',
        parrafos: [
          'Al entrar en [C++20](ediciones/cpp20), `<experimental/coroutine>`{n4775 §21.11} [pasó a ser `<coroutine>`](caso:probar-antes). Como esa edición no traía nada en la biblioteca que las usara{hopl4 p. 112}, quien quería un generador, que va dando valores de uno en uno, se lo tenía que hacer, hasta que [C++23](ediciones/cpp23) trajo uno en `<generator>`.{n4950 §C.1.7, párr. 1}',
        ],
      },
    ],
  },

  compiladores: {
    apartados: [
      {
        parrafos: [
          'Cada ficha es la versión en la que un compilador terminó una edición, o empezó a usarla sin que se la pidieran. El hilo que sale de ella lleva hasta esa edición, y cuanto más se estira hacia la izquierda, más hubo que esperar.',
        ],
      },
      {
        titulo: 'C++20 va más despacio que las dos anteriores',
        parrafos: [
          'Con C++11 [hicieron falta dos años](caso:cuanto-se-espera), y con C++14 y C++17, ni uno. De C++20, que es mucho más grande, GCC decía todavía en 2026 que la tenía «casi» entera{gcc «C++20 Support in GCC»}, y Clang la daba por «parcial».{clang tabla del principio}',
        ],
      },
      {
        titulo: 'Tenerla y usarla son dos cosas',
        parrafos: [
          'Un compilador puede saber hacer una edición y seguir con la de antes mientras no se la pidas, y a [Clang 5](compiladores/clang5) le pasó durante años. Por eso la edición se escribe siempre en la orden, con `-std=`.',
        ],
      },
      {
        titulo: 'Cada novedad tiene su renglón en una tabla',
        parrafos: [
          'Los dos proyectos publican una con todas, y al lado, la versión desde la que están.{gcc «C++26 Language Features»}{clang «C++2c implementation status»} Conviene mirarla, porque muchas llegan sueltas, años antes de que la edición esté completa.',
        ],
      },
      {
        titulo: 'Aquí solo hay dos de los cuatro',
        parrafos: [
          'Faltan el compilador de Microsoft y el de EDG{hopl4 p. 18}, y un programa que tenga que valer para todos solo puede usar lo que ya esté en los cuatro.',
        ],
      },
    ],
  },

  'compiladores/gcc481': {
    apartados: [
      {
        parrafos: [
          'Fue el primer compilador con todo el lenguaje de [C++11](ediciones/cpp11), según su propio equipo{gcc «C++11 Support in GCC»}, y salió [en 2013](caso:cuanto-se-espera).{hopl4 p. 31}',
        ],
      },
      {
        titulo: 'Con la 4.8 a secas no basta',
        parrafos: [
          'A la 4.8 le faltaban dos detalles, y uno era poder escribir una función que solo valga para un objeto que está a punto de desaparecer.{gcc «Rvalue references for *this»}',
        ],
      },
      {
        titulo: 'Llegó a trozos',
        parrafos: [
          'Lo que permite [entregar en vez de copiar](ediciones/cpp11) estaba desde la 4.3, y lo de darle un valor a un miembro en el mismo sitio en que se declara, desde la 4.7.{gcc «C++11 Support in GCC»} Cada versión tenía su lista de lo que faltaba, y a quien compilara con varias le tocaba quedarse con lo que estuviera en todas.',
        ],
      },
      {
        titulo: 'La edición que GCC se saltó',
        parrafos: [
          'Hasta la versión 6.1, si no le decías nada compilaba como C++98{gcc «C++98 Support in GCC»}, y desde ella, como C++14.{gcc «C++14 Support in GCC»} C++11 no ha sido nunca la que usa por su cuenta, así que quien la quería tenía que pedirla.',
        ],
      },
    ],
  },

  'compiladores/clang34': {
    apartados: [
      {
        parrafos: [
          'Desde esta versión, Clang tiene todo [C++14](ediciones/cpp14).{clang «C++14 implementation status»}',
        ],
      },
      {
        titulo: 'Meses donde antes hubo años',
        parrafos: [
          'La edición era corta, y el comité y quienes hacen los compiladores trabajaban ya casi a la vez{hopl4 p. 64}, así que no hubo que esperar [los dos años de C++11](caso:cuanto-se-espera).',
        ],
      },
      {
        titulo: 'Un nombre con una letra dentro',
        parrafos: [
          'En Clang 3.4 no se podía escribir `-std=c++14`, y había que poner `-std=c++1y`, un nombre de cuando no se sabía aún en qué año saldría.{clang «C++14 implementation status»} Con todas pasa lo mismo, y la que viene detrás de C++26 se pide hoy con `-std=c++2d`.{clang «C++2d implementation status»}',
        ],
      },
      {
        titulo: 'El lenguaje es la mitad',
        parrafos: [
          'La tabla habla del lenguaje. `vector`, `string` y todo lo demás los pone una biblioteca, que en Clang puede ser la suya o la de GCC.{clang «C++11 implementation status»} En Ubuntu usa la de GCC, así que lo que falte en ella les falta a los dos.',
        ],
      },
    ],
  },

  'compiladores/clang5': {
    apartados: [
      {
        parrafos: [
          'Salió [el mismo año](caso:cuanto-se-espera) que [C++17](ediciones/cpp17), y ya la tenía entera.{clang «C++17 implementation status»}',
        ],
      },
      {
        titulo: 'Once versiones sabiéndola y sin usarla',
        parrafos: [
          'Siguió compilando con otra más vieja hasta la 16{clang «C++17 implementation status»}, y entretanto una función que devolviera [un objeto que no se copia](caso:sin-copiar) daba error en un compilador que sabía hacerlo. Lo que faltaba era `-std=c++17` en la orden.',
        ],
      },
      {
        titulo: 'Completa y casi completa',
        parrafos: [
          'GCC dice de la suya que es «casi completa».{gcc «C++17 Support in GCC»} Cada proyecto decide cuándo se da por satisfecho, así que esas palabras no sirven para comparar dos compiladores. Si te importa una novedad, busca su renglón en las dos tablas.',
        ],
      },
    ],
  },

  'compiladores/gcc16': {
    apartados: [
      {
        parrafos: [
          'Es el primer GCC que compila como [C++20](ediciones/cpp20) si no le dices nada{gcc «C++20 Support in GCC»}, porque hasta la 15 usaba C++17.{gcc «C++17 Support in GCC»}',
        ],
      },
      {
        titulo: 'Con la misma orden, el programa hace otra cosa',
        parrafos: [
          'El archivo es el mismo y la orden también, `g++ apuntar.cpp`, pero con la 15 se compila como C++17 y escribe «un texto: año», y con la 16 pasa a ser C++20 y [llama a la otra función](caso:cambio-callado). Con la edición escrita en la orden no habría cambiado nada.',
        ],
      },
      {
        titulo: 'Un archivo con cada edición',
        parrafos: [
          'Se pueden juntar. Con GCC 15.2, un archivo compilado con `-std=c++98`, donde está `doble`, y otro con `-std=c++23`, que llama a `doble(21)`, acaban en un programa que escribe 42, porque [el enlazador](ediciones/cfront) busca `doble` por su nombre y no pregunta con qué edición se compiló.',
        ],
      },
      {
        titulo: 'Hasta la 16 podía cambiar',
        parrafos: [
          'Tenía partes de C++20 desde la versión 8, pero a prueba, y mientras lo están GCC puede cambiar cómo se colocan las cosas en la memoria, de modo que dos trozos de un programa compilados con versiones distintas pueden no entenderse. Con la 16 lo dio por fijo.{gcc «C++20 Support in GCC»}',
        ],
      },
      {
        titulo: 'Lo que todavía hay que pedir',
        parrafos: [
          'Los módulos, con `-fmodules`{gcc «C++20 Support in GCC»}, porque [seis años después](caso:cuanto-se-espera) de votarse la edición siguen siendo experimentales.',
        ],
      },
    ],
  },

  programa: {
    apartados: [
      {
        parrafos: [
          'En esta ficha oscura hay un trozo de programa. Cuando eliges un caso se pone al lado de una edición o de un borrador, y debajo del código dice qué pasa con él ahí.',
        ],
      },
      {
        titulo: 'Dos novedades de dos ediciones',
        parrafos: [
          'De las dos se hablaba en el verano de 2026. `cosas...[0]` pide el primero de una lista de argumentos que puede ser de cualquier largo, y `turno++` es el `++` de detrás cuando se le pide al compilador que lo escriba él. [Una es de C++26 y la otra, de C++29](caso:que-documento-abro).',
        ],
      },
      {
        titulo: 'El peor es el que sigue compilando',
        parrafos: [
          'Con una [edición](ediciones) nueva, un programa puede empezar a compilar, como [un número con apóstrofos](caso:un-apostrofo) en 2014, o dejar de hacerlo, como [`throw(int)`](caso:lo-retirado) en 2017. También puede compilar en las dos y [hacer otra cosa](caso:cambio-callado), y a ese hay que ir a buscarlo, porque no da la cara.',
        ],
      },
      {
        titulo: 'Pruébalo con dos órdenes',
        parrafos: [
          'Deja el archivo quieto y cambia la edición, primero `g++ -std=c++14 cerrojo.cpp` y luego `-std=c++17`. [El cerrojo](caso:sin-copiar) da dos errores con la primera y ninguno con la segunda.',
        ],
      },
    ],
  },
};
