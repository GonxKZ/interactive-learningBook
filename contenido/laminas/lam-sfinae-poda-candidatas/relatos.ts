/**
 * Lo que se lee de cada pieza. A quién se llama en cada situación, y qué contesta el compilador cuando no puede, está
 * grabado en `ejemplos/traits-y-sfinae/sfinae`. Lo que se cuenta aparte está en `ejemplos/traits-y-sfinae/al-sustituir`.
 * Todo se ha compilado con GCC y con Clang.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  norma: '07-spec-2023-wg21-cpp23-n4950',
  hopl: '05-2020-stroustrup-hopl4-thriving-cpp-2006-2020',
  idioms: '07-book-2016-wikibooks-more-cpp-idioms',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  llamada: {
    apartados: [
      {
        parrafos: [
          'Hay dos, `medir(7)` atrás y `envolver(7)` delante, y se parecen mucho. Las dos dan un 7 a una plantilla que con un 7 falla, y las dos tienen al lado [otra función](otra) con el mismo nombre que serviría. Sin embargo [la primera](caso:un-siete) compila y [la segunda](caso:uno-de-mas-adentro) no, porque el fallo está en un sitio distinto.',
        ],
      },
      {
        titulo: 'Una plantilla es una función con un hueco',
        parrafos: [
          'Donde una función corriente dice de qué tipo es cada cosa, una plantilla pone `T`, y así vale lo mismo para un vector que para cualquier otra clase que tenga lo que ella usa. A cambio, cuando se escribe la llamada la función todavía no está hecha. El compilador tiene que [averiguar el tipo](deduce), [ponerlo en la declaración](sustituye) y ver si lo que queda tiene sentido, y con algunos tipos no lo tiene.',
        ],
      },
      {
        titulo: 'Con otro argumento acaba de otra manera',
        parrafos: [
          '`medir` pide algo que lleve dentro un `value_type`, que es como los contenedores de la biblioteca llaman al tipo de sus elementos.{norma §24.2.2.2, párr. 2} [Un vector](caso:un-vector) lo lleva, y la plantilla se usa. Una clase que lo tiene pero lo guarda [como privado](caso:privado) acaba igual que el 7, y con [un 7 y un 2.5](caso:dos-tipos) ni siquiera se llega a saber qué es `T`.',
          'A `envolver` le importa otra cosa, el tamaño, y basta con darle [un 7.0](caso:de-ocho-bytes) para que compile.',
        ],
      },
      {
        titulo: 'Se decide antes de que haya programa',
        parrafos: [
          'Todas estas pruebas las hace el compilador en cada llamada. En el ejecutable queda la función que ha ganado y nada de las que se han retirado, que por eso no ocupan sitio ni gastan tiempo al ejecutar.',
        ],
      },
    ],
  },

  deduce: {
    apartados: [
      {
        parrafos: [
          'Nadie ha escrito que `T` sea `int`. El compilador lo averigua comparando lo que pide cada parámetro con lo que se le da.{norma §13.10.3.2, párr. 1} `medir` pide un `T const&`, una referencia por la que no se puede cambiar nada, y como lo que se le da es un 7, que es un `int`, las dos cosas casan si `T` es `int`.',
        ],
      },
      {
        titulo: 'Todas las `T` son la misma',
        parrafos: [
          'El tipo se averigua una vez y vale para la plantilla entera, así que los tacos salen de un solo montón y son iguales. Si hay dos parámetros con una `T`, los dos argumentos tienen que llevar al mismo tipo.{norma §13.10.3.6, párr. 2}',
          'Con [`medir(7, 2.5)`](caso:dos-tipos) no hay manera, porque del 7 sale `int` y del 2.5 sale `double`. Una función corriente convertiría el 7 en 7.0 y seguiría adelante, pero aquí todavía se está averiguando el tipo, y ningún argumento se convierte para que cuadre con el otro. Quien llama puede ahorrarle el trabajo al compilador escribiendo `medir<double>(7, 2.5)`. Entonces no queda nada que averiguar, y el 7 sí se convierte.{norma §13.10.2, párr. 7}',
        ],
      },
      {
        titulo: 'Lo que va a la izquierda de `::` no ayuda',
        parrafos: [
          'En el último parámetro de `medir` también hay una `T`, la de `T::value_type`, y de ahí el compilador no saca nada.{norma §13.10.3.6, párr. 5.1} Saber que dentro de una clase hay un `int` no dice qué clase es, porque con un `int` dentro hay muchísimas. Por eso `T` sale del primer parámetro, y el último solo se puede [rellenar](sustituye/parametros) con lo que haya salido.',
        ],
      },
    ],
  },

  sustituye: {
    apartados: [
      {
        parrafos: [
          'Es lo que una función dice de sí misma antes de la llave, o sea, qué recibe y qué devuelve. Con eso ya se sabe si se la puede llamar, así que el compilador pone aquí un `int` en cada hueco y deja [el cuerpo](cuerpo) para más tarde. Va de arriba abajo, en el orden en que está escrito, y se para en el primer renglón que no tiene sentido.{norma §13.10.3.1, párr. 7} El `T x` de `envolver` se ha quedado sin rellenar porque ha fallado el de encima.',
        ],
      },
      {
        titulo: 'El mismo requisito, en cinco sitios',
        parrafos: [
          'Que el tipo lleve algo dentro, un `value_type` o un `cuantos`, se puede pedir en cinco sitios de la función, y parece que da igual en cuál. Prueba a moverlo sin cambiar el 7. [En la lista](caso:en-la-lista), [en lo que devuelve](caso:en-lo-que-devuelve) y [en un parámetro](caso:un-siete), la plantilla se retira y se llama a la otra. En [el valor por defecto](caso:en-el-valor-por-defecto) de un parámetro y en [el cuerpo](caso:en-el-cuerpo), el programa no compila.',
          'Los tres primeros se rellenan mientras se está buscando a quién llamar, y si fallan se puede seguir buscando. Los otros dos no se miran hasta que la plantilla ha ganado, porque un cuerpo o un valor por defecto pueden no hacer falta nunca{norma §13.9.2, párrs. 5 y 12}, y para entonces las demás ya están descartadas.',
        ],
      },
      {
        titulo: 'El `noexcept` va antes de la llave y no cuenta',
        parrafos: [
          'Con `noexcept` una función promete que no va a lanzar excepciones, y entre paréntesis puede llevar una condición que dependa de `T`. Aunque se escribe con lo demás, no se rellena en esta vuelta, y si con el tipo que toca no significa nada, la compilación se para.{norma §13.10.3.1, nota 4}',
        ],
      },
    ],
  },

  'sustituye/plantilla': {
    apartados: [
      {
        parrafos: [
          'En casi todas las plantillas solo pone `typename T`, y ahí no hay nada que pueda fallar. Pero la lista es lo primero que se rellena, y en ella cabe un parámetro que no sirve más que [para fallar](caso:en-la-lista). Es el `typename T::value_type = 0`, que ni siquiera tiene nombre, porque nadie lo va a usar. Con un vector de `int` queda un `int` que vale 0, y con un 7 no queda nada que se pueda leer.',
        ],
      },
      {
        titulo: 'Desde C++20, la condición se escribe',
        parrafos: [
          'Quien se encuentre ese parámetro sin conocer el truco no tiene por qué adivinar que es una condición. Con `requires` se dice tal cual, detrás de la lista. [La plantilla que pide 8 bytes](caso:la-condicion-antes) lo lleva escrito en su segundo renglón, y con un 7 se retira por no cumplirlo.',
          'La condición se comprueba en cuanto se sabe el tipo, antes de ponerlo en lo que la función devuelve y en lo que recibe.{norma §13.10.3.1, párr. 5} En `envolver` eso salva la compilación, porque a [la caja que no se podía hacer](dentro) ya no se llega. Lo que se puede pedir así, y cómo ponerle nombre, está en el capítulo «Conceptos».',
        ],
      },
    ],
  },

  'sustituye/fuera': {
    apartados: [
      {
        parrafos: [
          'Las dos llamadas se separan en este renglón. El de `medir` dice `void`, que es no devolver nada, y no hay hueco que rellenar. El de `envolver` dice `Envoltorio<T>::tipo`, y para saber qué es eso hay que ir a [otra plantilla](dentro) y volver. [Con un 7.0](caso:de-ocho-bytes) se vuelve sabiendo que es un `double`. [Con un 7](caso:uno-de-mas-adentro) no se vuelve.',
        ],
      },
      {
        titulo: 'El tipo de una cuenta que no se hace',
        parrafos: [
          'A veces no se sabe qué tipo va a salir, pero sí de qué cuenta. Para eso está `decltype(…)`, que es el tipo que tendría lo que va entre los paréntesis, y el compilador lo averigua sin ejecutar nada.{norma §9.2.9.5, párr. 1} [Con `decltype(T().size())`](caso:una-expresion), la función devuelve lo mismo que devuelva el `size()` de un `T`. Un `int` no tiene métodos, así que con un 7 la plantilla se retira, y de paso se ha averiguado que a un `int` no se le puede pedir el tamaño.',
        ],
      },
      {
        titulo: 'Detrás de una flecha se rellena lo último',
        parrafos: [
          'Lo que se devuelve también se puede escribir al final, `auto f(T) -> typename T::value_type`, y casi nunca se nota la diferencia. Se nota cuando hay dos fallos. En una función que además reciba un `Envoltorio<T>::tipo*`, si el `T::value_type` va delante, un 7 falla ahí y la plantilla se retira. Si va detrás de la flecha, primero se rellenan los parámetros, hay que hacer `Envoltorio<int>` y el programa no compila.{norma §13.10.3.1, párr. 7}',
        ],
      },
      {
        titulo: 'Un `auto` a secas obliga a compilar el cuerpo',
        parrafos: [
          'Si solo pone `auto`, el tipo que se devuelve hay que sacarlo del `return`, y para eso se compila [el cuerpo](cuerpo). Basta con que otra plantilla pregunte, con un `decltype`, si a esa función se la puede llamar con un 7. Al compilarla para contestar, lo que falle dentro ya no se perdona.{norma §9.2.9.6.1, nota 3}',
        ],
      },
    ],
  },

  'sustituye/parametros': {
    apartados: [
      {
        parrafos: [
          'El primero ha servido para [averiguar el tipo](deduce), y al rellenarlo queda `int const&`, que no tiene nada de malo. El segundo es raro, porque quien llama no lo da y la función no lo usa. En el programa lleva detrás un `= nullptr`, un puntero que no apunta a nada, para que no haga falta darlo. Está ahí nada más que para nombrar `T::value_type` y [fallar](vista) si el tipo no lo tiene.',
        ],
      },
      {
        titulo: 'Con un vector queda un puntero que nadie mira',
        parrafos: [
          'El `value_type` de [un `std::vector<int>`](caso:un-vector) es `int`, y el renglón se queda en `int const*`. La función recibe entonces las notas y un puntero vacío, del que no hace caso.',
        ],
      },
      {
        titulo: 'Lo que va detrás del `=` se mira más tarde',
        parrafos: [
          'Cuando el segundo parámetro es [un `int = T::cuantos`](caso:en-el-valor-por-defecto), se da por bueno sin haberle puesto el tipo, porque ese valor solo hace falta si quien llama no da el segundo argumento. Con [`medir(7, 3)`](caso:con-el-segundo) no hace falta, y la plantilla compila aunque un `int` no tenga ningún `cuantos`. Con `medir(7)` sí, y el fallo aparece cuando la plantilla ya está elegida.{norma §13.9.2, párr. 12}',
        ],
      },
    ],
  },

  vista: {
    apartados: [
      {
        parrafos: [
          'Con el tipo puesto, el renglón dice `int::value_type`, que sería el `value_type` de dentro de un `int`. Pero un `int` no es una clase y no lleva nombres dentro, así que eso no se refiere a nada{norma §13.10.3.1, párr. 11.3}, y el trozo que lo dice se suelta.',
        ],
      },
      {
        titulo: 'La misma prueba se puede hacer a mano',
        parrafos: [
          'Un renglón falla si el compilador lo rechazaría escrito con el tipo ya puesto.{norma §13.10.3.1, párr. 8} Para probarlo se quita la plantilla y se escribe `void medir(int const&, int::value_type const*)`, que no compila. Con `std::vector<int>` en los dos sitios del `int`, sí.',
        ],
      },
      {
        titulo: 'Que el nombre exista no basta',
        parrafos: [
          'Una [`Hucha`](caso:privado) tiene su `value_type`, pero es privado, y al poner el tipo se mira también si desde ahí se puede usar.{norma §13.10.3.1, nota 5} Cuenta igual que si no lo tuviera, y a quien escribió la clase nadie le avisa.',
        ],
      },
      {
        titulo: 'Un array de menos un elemento',
        parrafos: [
          'Tampoco puede haber un array con un número negativo de elementos, y con eso se puede escribir una condición. Un parámetro `int (*)[sizeof(T) >= 8 ? 1 : -1]` pide un puntero a un array de un elemento si el tipo ocupa 8 bytes o más, y a uno de menos uno si ocupa menos, de modo que con un 7.0 está bien y con un 7 la plantilla se retira.{norma §13.10.3.1, párr. 11.2} Un `requires` hace lo mismo y [se entiende al leerlo](sustituye/plantilla).',
        ],
      },
    ],
  },

  retirada: {
    apartados: [
      {
        parrafos: [
          'El tablero se da la vuelta, y la plantilla deja de contar para esta llamada como si no se hubiera escrito.{hopl §4.5.1, pág. 70:61} No hay error ni aviso, y se sigue con [las demás que se llaman igual](otra).',
        ],
      },
      {
        titulo: 'Para que una plantilla ajena no estropee tu programa',
        parrafos: [
          'Supón que tienes una función `multiplicar(int, int)` y que en un archivo que has incluido para otra cosa hay una plantilla con el mismo nombre, que multiplica matrices y devuelve un `T::resultado`. `multiplicar(4, 5)` es para la primera, pero el compilador mira las dos antes de decidir, y en la segunda le sale `int::resultado`. Si eso parara la compilación, multiplicar dos enteros sería un error por culpa de unas matrices que aquí no usa nadie. Como la plantilla se retira, el programa escribe 20.{idioms págs. 215 y 216}',
        ],
      },
      {
        titulo: 'A esto se le llama SFINAE',
        parrafos: [
          'Son las siglas de *substitution failure is not an error*, que quiere decir que un fallo al sustituir no es un error.{hopl §4.5.1, pág. 70:60} Las reglas exactas son muy sutiles. Mientras se preparaba C++11 se hicieron más sencillas y más generales, porque quienes las usaban no dejaron de pedirlo, y los compiladores tuvieron que aprender a dar marcha atrás desde una plantilla a medio rellenar sin dejar rastro.{hopl §4.5.1, pág. 70:61}',
        ],
      },
      {
        titulo: 'Quitar la otra función para saber el motivo',
        parrafos: [
          'Como nadie avisa, si se retira una plantilla que esperabas que se usara, lo único que se nota es que se ha llamado a otra, que a lo mejor no hace lo mismo. El motivo solo lo cuenta el compilador cuando se queda sin alternativa. [Borrando la otra función](caso:sin-otra), aunque sea un momento, la misma retirada acaba en un error que dice qué le faltaba al tipo.',
        ],
      },
    ],
  },

  otra: {
    apartados: [
      {
        parrafos: [
          'Los tres puntos de `medir(...)` se escriben así en el programa y no abrevian nada. Quieren decir que la función acepta lo que le den, cuantos argumentos sean y del tipo que sean. Recibirlos de esa manera es lo último que prefiere el compilador{norma §12.2.4.3, párr. 2}, y por eso [con un vector](caso:un-vector) la descarta, y con un 7 solo la llama porque [la plantilla se ha retirado](retirada).',
        ],
      },
      {
        titulo: 'Entre las dos contestan una pregunta',
        parrafos: [
          'La plantilla puede con los tipos que llevan dentro un `value_type`, y esta se queda con todos los demás. Mirando a cuál de las dos se llama se sabe si un tipo lo lleva, y hay parejas que se escriben nada más que para eso.',
        ],
      },
      {
        titulo: 'Dentro no se sabe qué ha llegado',
        parrafos: [
          'La función no puede averiguar cuántos argumentos le han dado ni de qué tipo eran, y en C++23 ni siquiera puede ir a buscarlos si delante de los puntos no hay un parámetro con nombre.{norma §17.13.2, párr. 1.2} De ahí que esta haga algo que no depende de lo que recibe, escribir «la otra».',
          'Además hay tipos que no se le pueden dar en todas partes. Si se le pasa una clase con un `std::string` dentro, que no se copia byte a byte, cada compilador decide si lo admite{norma §7.6.1.3, párr. 11}, y con la misma línea GCC 15 compila y Clang 21 da un error.',
        ],
      },
    ],
  },

  cuerpo: {
    apartados: [
      {
        parrafos: [
          'Mientras se decide a quién llamar, este cajón no lo abre nadie. Dentro está lo que la función hace, y [con un vector](caso:un-vector) se abre al final, cuando ya se sabe que la plantilla ha ganado, y se compila con el tipo puesto.{norma §13.9.2, párr. 5}',
        ],
      },
      {
        titulo: 'Mirarlo antes saldría caro',
        parrafos: [
          'Un cuerpo puede tener cien líneas que llaman a otras plantillas, y esas a otras. Para tenerlo en cuenta al elegir habría que compilarlo todo y, si algo fallara al final, deshacerlo sin dejar rastro. A los compiladores no se les quiso exigir eso, y por el mismo motivo tampoco se perdona lo que falle dentro de una lambda, aunque la lambda esté escrita en la declaración.{norma §13.10.3.1, párr. 9 y nota 7}',
        ],
      },
      {
        titulo: 'Lo que falla aquí llega tarde',
        parrafos: [
          'Con [el `value_type` en el cuerpo](caso:en-el-cuerpo), la declaración promete más de lo que la función puede cumplir. Dice que vale para cualquier tipo, así que el 7 encaja y la plantilla gana a [la otra](otra), y al abrir el cajón aparece `int::value_type`. Para entonces la otra está descartada y no se vuelve a por ella. Si lo que una función necesita de un tipo tiene que contar al elegir, hay que escribirlo [antes de la llave](sustituye).',
        ],
      },
      {
        titulo: 'El de una plantilla que pierde no se compila',
        parrafos: [
          'Si al lado hay una función corriente que pide un `int`, con un 7 gana ella, y el cuerpo de la plantilla no se compila nunca para `int`. Puede estar lleno de cosas que un `int` no tiene, y el programa compila igual.',
        ],
      },
    ],
  },

  dentro: {
    apartados: [
      {
        parrafos: [
          '`Envoltorio` es una plantilla de clase con dos líneas dentro. Una pide que el tipo ocupe 8 bytes o más, y la otra le da un segundo nombre, `tipo`. Para saber qué es `Envoltorio<int>::tipo` hace falta tener la clase `Envoltorio<int>`, y como nadie la ha hecho todavía, el compilador deja a medias [el renglón que estaba rellenando](sustituye/fuera) y la hace entera.{norma §13.9.2, párr. 2}',
        ],
      },
      {
        titulo: 'Solo se perdona lo que falla en la declaración',
        parrafos: [
          'El 7 de [`envolver(7)`](caso:uno-de-mas-adentro) no encaja, igual que no encajaba el de `medir(7)`. Pero ahora lo que falla es una clase que se estaba haciendo para poder leer la declaración, y eso queda fuera de la declaración misma, que es lo que la norma llama contexto inmediato.{norma §13.10.3.1, párr. 8 y nota 6}',
          'Además, una clase hecha se queda hecha. Si se llama a `envolver` con un 7, con un 8 y con un 9, `Envoltorio<int>` se hace una vez, y el compilador se queja una vez.',
        ],
      },
      {
        titulo: 'Según dónde se pidan los 8 bytes, compila o no',
        parrafos: [
          'La condición se puede cambiar de sitio, y con el mismo 7 no acaba igual. Con un `static_assert` [dentro de la clase](caso:uno-de-mas-adentro), el programa no compila. Si la clase [sale vacía](caso:la-caja-vacia) con los tipos pequeños, hacerla no da ningún problema, y lo que falla es pedirle después un `tipo` que no tiene, que ya es cosa de la declaración, así que la plantilla se retira. Y con la condición [antes de lo que devuelve](caso:la-condicion-antes), la clase ni se toca.',
          'La segunda la trae hecha la biblioteca desde C++11. Es `std::enable_if`, que lleva dentro un `type` cuando la condición es cierta y está vacía cuando es falsa.{hopl §4.5.1, pág. 70:61}',
        ],
      },
    ],
  },

  'dentro/pide': {
    apartados: [
      {
        parrafos: [
          '`sizeof(T)` es lo que ocupa en memoria un valor de ese tipo, en bytes. En el ordenador en el que se ha probado, un `int` ocupa 4 y [un `double`](caso:de-ocho-bytes), 8, así que con el 7 queda `4 >= 8`, que es falso.',
        ],
      },
      {
        titulo: 'Un `static_assert` prohíbe sin dejar salida',
        parrafos: [
          'Si lo que lleva es falso, la compilación se para y se lee el texto que se haya escrito detrás, aquí «solo tipos grandes». Conviene cuando no hay nada razonable que hacer con ese tipo, porque quien se equivoque lo lee con todas las letras. A cambio, ninguna plantilla puede probar a usar la clase para ver si sirve, porque la prueba misma ya para la compilación.',
        ],
      },
      {
        titulo: 'La biblioteca prefiere salir vacía',
        parrafos: [
          '`std::iterator_traits` dice qué hay al otro lado de un iterador. Se le puede dar un `int`, que no apunta a nada, y no protesta. Sale una clase sin nada dentro{norma §25.3.2.3, párr. 3.4}, y la plantilla que le pida el `value_type` se retira, igual que con [la caja vacía](caso:la-caja-vacia).',
        ],
      },
    ],
  },

  error: {
    apartados: [
      {
        parrafos: [
          "Se llega aquí por tres caminos, y el mensaje del compilador dice por cuál. Si [se estaba haciendo una clase](caso:uno-de-mas-adentro), Clang escribe `in instantiation of template class 'Envoltorio<int>' requested here`, y debajo, lo que se había quedado a medias, hasta llegar a la llamada. Si la plantilla [ya había ganado](caso:en-el-cuerpo), pone `in instantiation of function template specialization 'medir<int>' requested here`. Y si [no queda a quién llamar](caso:sin-otra), empieza con `no matching function for call to 'medir'`.",
        ],
      },
      {
        titulo: 'Sin nadie a quien llamar, se cuenta todo',
        parrafos: [
          "Debajo de ese último mensaje va una línea por cada plantilla que se ha retirado, con el tipo que se le ha puesto y lo que ha fallado. La de `medir` dice `candidate template ignored: substitution failure [with T = int]: type 'int' cannot be used prior to '::' because it has no members`. Es lo mismo que pasa con [el 7 de siempre](caso:un-siete), donde no se dice nada porque hay otra función.",
        ],
      },
      {
        titulo: 'Se arregla subiendo el requisito',
        parrafos: [
          'En los dos primeros caminos, lo que se le pide al tipo está donde no se perdona, dentro de [una clase](dentro) o de [un cuerpo](cuerpo). Llevándolo [a la declaración](sustituye/plantilla), la plantilla dice de antemano con qué tipos puede, y los demás quedan para la otra función. En el tercero no hay nada que subir. O falta una función que sirva para ese tipo, o el tipo que se ha dado no era el que se quería dar.',
        ],
      },
    ],
  },
};
