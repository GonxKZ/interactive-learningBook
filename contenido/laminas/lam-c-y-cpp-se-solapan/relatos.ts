/**
 * Lo que se lee de cada programa del tablero. Lo que contestan los compiladores se ha probado con GCC 15.2 y Clang 21.1, como C23 y
 * como C++23, y los programas están grabados en `ejemplos/c-frente-a-cpp`.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  cpp23: '07-spec-2023-wg21-cpp23-n4950',
  c23: '04-especificacion-2024-wg14-c23-n3220',
  rival: '07-paper-2002-stroustrup-sibling-rivalry',
  razones: '04-especificacion-2003-wg14-c99-rationale',
  c17: '07-spec-2018-wg14-c17-n2310',
  ritchie: '05-1993-ritchie-hopl2-development-of-c-language-pdf',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  'solo-c': {
    apartados: [
      {
        parrafos: [
          'Lo que hay sobre el cobre es C correcto que la norma de C++ no admite. Son cinco líneas de las que salen en cualquier proyecto de C, y las cinco hay que cambiarlas el día que a su archivo se le pone la terminación `.cpp`.',
        ],
      },
      {
        titulo: 'Dos son de los años ochenta y las otras tres, de C99',
        parrafos: [
          'A mediados de los ochenta C++ ya quería saber de qué tipo es cada cosa, y por eso no deja que [un `void*`](solo-c/malloc) se convierta solo en otro puntero ni que [un `enum`](solo-c/color) guarde un número cualquiera.',
          '[Los miembros con nombre](solo-c/orden), [`restrict`](solo-c/restrict) y [el array de tamaño variable](solo-c/variable) son de C99, y la primera norma de C++ se había cerrado el año antes. Los primeros han acabado entrando en C++20, con una condición, y los otros dos siguen fuera.',
        ],
      },
      {
        titulo: 'La norma de C++ lleva la lista, con lo que cuesta cada una',
        parrafos: [
          'Está en su anexo C y tiene 34 cambios.{cpp23 §C.6, pp. 1926 a 1934} En cada uno pone por qué se hizo, qué le pasa a un programa de C y cómo se arregla. De unos dice que basta con cambiar unas letras y de otros que hay que pensar, y del [`void*`](solo-c/malloc), que lo puede arreglar un programa.{cpp23 §C.6.4, párr. 1, p. 1928} No están todos. [`restrict`](solo-c/restrict) y [el array de tamaño variable](solo-c/variable), por ejemplo, no salen.',
        ],
      },
      {
        titulo: 'Que un compilador trague una línea no la hace C++',
        parrafos: [
          'GCC compila [el array de tamaño variable](solo-c/variable) como C++ y no dice nada, y Clang acepta [los miembros desordenados](solo-c/orden) con un aviso. Son añadidos de cada uno, y el día que cambies de compilador puede que no estén. Con `-pedantic-errors` los dos siguen la norma, y así se ha preguntado lo que contesta C++ en esta lámina.',
        ],
      },
    ],
  },

  'solo-c/malloc': {
    apartados: [
      {
        parrafos: [
          '`malloc(8)` pide 8 bytes y te da la dirección donde empiezan, pero como no sabe para qué los quieres te la da como un `void*`, una dirección sin decir de qué. En C esa dirección se convierte sola en la de un `int`, o en la de lo que haya a la izquierda del igual.{c23 §6.3.2.3, párr. 1, p. 50} C++ se para en esa línea y contesta *invalid conversion*, conversión no permitida, hasta que [se escribe el molde](comun/molde).',
        ],
      },
      {
        titulo: 'Un `int` escrito encima de un `char`',
        parrafos: [
          'Con `malloc` no hace daño, porque la memoria está recién pedida. Donde lo hace es en las funciones que reciben un `void*`. Dale a una la dirección de un `char`, que es un byte, y si dentro la guarda en un `int*` [escribirá cuatro](caso:cuatro-bytes). Los otros tres son de lo que haya al lado.',
          'Compilando como C, ni GCC ni Clang avisan, aunque se lo pidas con `-Wall -Wextra -Wpedantic`, porque los dos pasos están permitidos, el de `char*` a `void*` y el de `void*` a `int*`.',
        ],
      },
      {
        titulo: 'C++ tenía `new`, y C no',
        parrafos: [
          '`new int` ya sabe de qué tipo es lo que crea, así que devuelve un `int*` y tampoco hay que decirle cuántos bytes ocupa.{rival p. 6} En C todo pasa por `malloc`, y habría hecho falta un molde en cada llamada. Stroustrup dice que C dejó un agujero en los tipos para que `malloc` fuera cómodo, y que C++ no lo necesitaba.{rival p. 7}',
        ],
      },
      {
        titulo: 'El `void*` tiene más de un inventor',
        parrafos: [
          'El comité de C dejó escrito que era un invento suyo.{razones §6.3.2.3, p. 48} Stroustrup recuerda vagamente haberlo hecho él con Larry Rosler y Steve Johnson, a mediados de 1982 como muy tarde. Dave Prosser recuerda haberlo propuesto antes, a partir de algo que se usaba «en algún lugar de Australia».{rival p. 5}',
        ],
      },
    ],
  },

  'solo-c/color': {
    apartados: [
      {
        parrafos: [
          'Un `enum` les pone nombre a unos cuantos números. En `enum color { rojo, verde, azul }`, `rojo` es 0, `verde` es 1 y `azul` es 2. En C esos nombres son de tipo `int`{c23 §6.7.3.3, párr. 12, p. 110}, y una variable `enum color` admite cualquier entero, de modo que [le das un 5 y se lo queda](caso:un-seis) aunque no haya ningún color con ese número.',
          'En C++ el `enum` es un tipo aparte, y solo se le pueden dar valores suyos.{cpp23 §C.6.6, párr. 11, p. 1932}',
        ],
      },
      {
        titulo: 'Así puede haber una función para los colores',
        parrafos: [
          'Si un color fuera un `int` corriente, C++ no podría elegir entre [dos funciones que se llaman igual](solo-cpp/dos), una que pinta con un color y otra que escribe un número, mientras que en C no hay nada que elegir y no estorba.{rival p. 8}',
        ],
      },
      {
        titulo: 'Sumarle uno a un color',
        parrafos: [
          '`c++` tampoco compila en C++. Al sumar, el color se convierte en un `int`, y ese `int` no vuelve a ser un color si no lo escribes con `c = static_cast<color>(c + 1);`.',
          'Con el molde nadie mira si ese color existe. En un `enum` con estos tres caben los números del 0 al 3, los que se escriben con dos bits{cpp23 §9.7.1, párr. 8, p. 234}, y con un 5 la norma ya no dice qué ocurre.{cpp23 §7.6.1.9, párr. 10, p. 129}',
        ],
      },
      {
        titulo: 'Desde C23 se elige cuánto ocupa',
        parrafos: [
          'Con `enum color : unsigned char` es un solo byte, en C y en C++, y entonces sus nombres dejan de ser `int` también en C. Si con un molde le metes un 300 [se queda en 44](caso:un-seis), porque en un byte se cuenta hasta 255 y al pasarse se empieza otra vez por el 0.',
        ],
      },
    ],
  },

  'solo-c/orden': {
    apartados: [
      {
        parrafos: [
          '`{.x = 1, .y = 2}` dice a qué miembro va cada valor, y los que no nombres se quedan a cero.{c23 §6.7.11, párr. 20, p. 138} Se llaman *designated initializers*, inicializadores con nombre. C los tiene desde 1999 y deja escribirlos en el orden que quieras, mientras que C++20 los copió y pide que vayan como están declarados.{cpp23 §C.6.6, párr. 9, p. 1931}',
        ],
      },
      {
        titulo: 'Lees un orden y ocurre otro',
        parrafos: [
          'Si los valores son números da igual cómo los escribas. Cuando salen de llamar a funciones, C no dice a cuál se llama antes.{c23 §6.7.11, párr. 24, p. 139} En `{.y = dos(), .x = uno()}`, GCC y Clang [llaman primero a `uno`](caso:escrito-al-reves), que está escrita la segunda.',
        ],
      },
      {
        titulo: 'C++ promete dos órdenes, y tienen que coincidir',
        parrafos: [
          'Un miembro puede tener un constructor y un destructor que hagan algo. C++ crea los miembros como están declarados y [los destruye al revés](caso:escrito-al-reves), y también promete que lo que va entre llaves se ejecuta de izquierda a derecha.{cpp23 §9.4.5, párr. 4, p. 224} Escribiéndolos en su orden se cumplen las dos cosas, y de otra manera no se podría.',
        ],
      },
      {
        titulo: 'Para que nadie de Fortran los echara de menos',
        parrafos: [
          'Al comité de C le interesaban sobre todo para los arrays con casi todo a cero, que en cálculo numérico salen mucho. Con `{[3] = 90}` rellenas una posición y las demás se quedan a cero, como ya se podía en Fortran. El primer compilador de C que los entendió lo escribió Ken Thompson en los Bell Labs.{razones §6.7.8, p. 89}',
          'La forma de los arrays no ha entrado en C++, donde unos corchetes en ese sitio son el principio de una lambda.{cpp23 §C.6.6, párr. 9, p. 1931}',
        ],
      },
    ],
  },

  'solo-c/restrict': {
    apartados: [
      {
        parrafos: [
          '`restrict` se escribe detrás del asterisco de un puntero, y es una promesa que haces tú. Mientras dure la función, si algo cambia lo que señala `p`, lo hace a través de `p`.{c23 §6.7.4.2, párr. 4, p. 122} El compilador se la cree. No está obligado a comprobarla ni a decirte que la has roto.',
        ],
      },
      {
        titulo: 'Una lectura que se ahorra',
        parrafos: [
          '`poner` escribe un 1 en `*p` y un 2 en `*q`, y devuelve lo que haya en `*p`. Sin la promesa hay que volver a leerlo, porque `q` puede ser la misma dirección y haberlo cambiado. Con ella, GCC devuelve un 1 sin leer nada.',
          'Llámala con la misma variable las dos veces, `poner(&a, &a)`, y verás [salir un 2 sin optimizar y un 1 con `-O2`](caso:la-promesa). En `a` hay un 2 en los dos casos.',
        ],
      },
      {
        titulo: 'Con arrays largos no es una lectura, son todas',
        parrafos: [
          'Al sumar dos arrays, el compilador querría cargar varios números a la vez, pero si no sabe que el del resultado está aparte, cada suma puede haber cambiado el dato de la siguiente y tiene que ir de una en una. El comité de C contaba que en una máquina vectorial un programa con arrays podía ir diez veces más rápido, o más, que el mismo con punteros, y que cada compilador se había inventado ya su manera de decirlo.{razones §6.7.3.1, p. 77}',
        ],
      },
      {
        titulo: '`memcpy` la lleva puesta y `memmove` no',
        parrafos: [
          'Por eso `memcpy` no sirve para correr un trozo dentro del mismo array cuando el sitio de donde sale y el de donde cae se pisan. `memmove` no promete nada, y ahí es la que hay que usar.{razones §6.7.3.1, p. 78}',
        ],
      },
      {
        titulo: 'En C++ se escribe `__restrict`',
        parrafos: [
          'La norma de C++ no la ha adoptado. En C es la segunda versión de otra palabra, `noalias`, que se había llevado muchas críticas.{rival p. 11} GCC y Clang la tienen en C++ con dos guiones bajos delante, y en [una cabecera para los dos](comun) se esconde detrás de una macro que vale una cosa en cada lenguaje.',
        ],
      },
    ],
  },

  'solo-c/variable': {
    apartados: [
      {
        parrafos: [
          'En `int fila[n];` el tamaño se decide cuando el programa llega a esa línea, con lo que valga `n`. Con un 3 son 12 bytes. Se llama array de tamaño variable, *variable length array* o VLA, y una vez creado ya no crece ni encoge aunque `n` cambie.{c23 §6.7.7.3, párr. 5, p. 128}',
        ],
      },
      {
        titulo: 'Era lo que más faltaba para calcular en C',
        parrafos: [
          'Antes había que decidir el tamaño al escribir el programa, o pedir la memoria con [`malloc`](solo-c/malloc) y acordarse de soltarla. Para el comité era una de las primeras razones por las que no se usaba C en cálculo numérico, y C99 los añadió.{razones §6.7.5.2, p. 82}',
        ],
      },
      {
        titulo: 'Salen de la pila, y la pila tiene un fondo',
        parrafos: [
          'En la pila viven las variables de las funciones, y en el Linux donde se ha probado esto mide 8 MiB. [Dos millones de `int` caben y con tres millones el programa muere](caso:tres-millones), y la norma de C no da ninguna manera de preguntar antes si va a caber. En Linux, `getrlimit` dice cuánto puede medir la pila, pero no cuánto llevas gastado. `malloc`, si no puede, al menos devuelve un puntero nulo.',
          'Si `n` llega de un archivo o de la red, quien lo manda decide cuánta pila gastas. Con un cero o con un número negativo la norma ya no dice qué pasa.{c23 §6.7.7.3, párr. 5, p. 128}',
        ],
      },
      {
        titulo: 'C++ ya tenía `std::vector`',
        parrafos: [
          'Pide la memoria en otro sitio, la suelta solo y, si no la hay, lanza una excepción. GCC compila el array variable también como C++ sin una palabra, y es fácil usarlo sin saber que no es C++ hasta que un día se compila con `-pedantic-errors` y aparece el error.',
        ],
      },
      {
        titulo: 'Desde C11 un compilador puede no tenerlos',
        parrafos: [
          'Entonces lo dice con una macro, `__STDC_NO_VLA__`.{c17 §6.10.8.3, párr. 1, p. 130} C23 ha vuelto a exigir una parte, que el tamaño pueda ir en un parámetro, como en `int mapa[filas][columnas]`, porque ahí no se reserva nada y lo que llega es una dirección.{c23 §6.10.10.4, párr. 1, p. 189}',
        ],
      },
    ],
  },

  'solo-cpp': {
    apartados: [
      {
        parrafos: [
          'Sobre el aluminio hay tres líneas que parecen de C y no lo son. No se han puesto ni clases ni plantillas, porque con esas nadie se equivoca de lenguaje. Estas se escriben sin pensar en cuanto alguien que viene de C++ abre un archivo `.c`.',
        ],
      },
      {
        titulo: 'Donde más estorban es en una cabecera',
        parrafos: [
          'Una biblioteca escrita en C++ se puede usar desde C si su cabecera se queda en [lo común](comun) y todo lo demás va en los archivos que compila ella. En cuanto se cuela [un `punto p;`](solo-cpp/punto) o [dos funciones con el mismo nombre](solo-cpp/dos), quien la incluye desde C se encuentra los errores en un archivo que no ha escrito.',
        ],
      },
      {
        titulo: 'C lleva desde 1989 cogiendo cosas de aquí',
        parrafos: [
          'Los tipos de los parámetros y `const` pasaron de C++ a la primera norma de C.{rival p. 6} Los comentarios con `//` y poder declarar una variable en medio de una función llegaron en 1999{rival p. 12}, y [con C23](caso:lo-que-movio-c23) han entrado `constexpr`, `nullptr`, `auto` y [los paréntesis vacíos](comun/vacio).{c23 §M.2, pp. 674 a 676}',
          'Casi siempre con algún cambio, y por eso [`const`](distinto/const) e [`inline`](distinto/inline), que se escriben igual en los dos lenguajes, están en el tablero oscuro.',
        ],
      },
    ],
  },

  'solo-cpp/punto': {
    apartados: [
      {
        parrafos: [
          'Antes de esta línea se ha escrito `struct punto { int x, y; };`. Para C++, a partir de ahí hay un tipo que se llama `punto` y se usa como se usaría `int`, mientras que para C el tipo se llama `struct punto`, con las dos palabras, y `punto` a secas no es nada. GCC contesta *unknown type name*, nombre de tipo desconocido.',
        ],
      },
      {
        titulo: 'C guarda en otra lista lo que va detrás de `struct`',
        parrafos: [
          'Lo que se escribe detrás de `struct`, `union` o `enum` es una etiqueta, y C no mezcla las etiquetas con los demás nombres.{c23 §6.2.3, párr. 1, p. 37} En C++ hay una sola lista. [Con las dos delante](caso:dos-listas) se entiende por qué falla esta línea y por qué [`sizeof(mesa)`](distinto/mesa) da dos números.',
        ],
      },
      {
        titulo: 'Por eso se escribe `struct stat s;` también en C++',
        parrafos: [
          'En Linux hay una función `stat` que averigua lo que ocupa un archivo y cuándo se cambió, y lo deja apuntado en una `struct stat`. Con dos listas no se estorban. En C++, para no romper los programas de C que hacían esto, se decidió que una función y una `struct` pudieran llamarse igual, y que el nombre a secas fuera el de la función.{rival p. 8}',
        ],
      },
      {
        titulo: 'En C se arregla con un alias',
        parrafos: [
          'Con [`typedef`](comun/typedef) se apunta también en la lista de los nombres corrientes, y desde ese momento `punto p;` compila en los dos. Quien prefiere tener a la vista que es una `struct` escribe `struct punto p;`, que también vale en ambos.',
        ],
      },
    ],
  },

  'solo-cpp/dos': {
    apartados: [
      {
        parrafos: [
          'Dos funciones que se llaman `f`, una para enteros y otra para números con decimales. Eso es la sobrecarga, *overloading*. Al llamarla, C++ mira de qué tipo es lo que le pasas y elige, de modo que [`f(2)` va a la primera y `f(0.75)` a la segunda](caso:dos-funciones). En C un nombre es de una sola función, y la segunda línea choca con la primera.',
        ],
      },
      {
        titulo: 'En el archivo objeto tienen nombres distintos',
        parrafos: [
          'Los archivos objeto los junta el enlazador, que solo entiende de nombres, así que el compilador de C++ mete los tipos en el nombre para que no las confunda. Salen `_Z1fi`, con la `i` de `int`, y `_Z1fd`, con la `d` de `double`. El de C lo deja como lo has escrito. De ahí viene que un programa en C++ [no encuentre una función de C](caso:una-cabecera) si nadie le avisa de que lo es.',
        ],
      },
      {
        titulo: 'Con un `long` no sabe cuál quieres',
        parrafos: [
          'En `f(3L)` hay que convertir el `long`, y para la norma es igual de bueno convertirlo en `int` que en `double`. Cuando hay empate no se elige ninguna, y [la llamada no compila](caso:dos-funciones).{cpp23 §12.2.4.1, párr. 3, p. 345}',
        ],
      },
      {
        titulo: 'En C se cambia de nombre o se elige con `_Generic`',
        parrafos: [
          'Lo normal es que haya un nombre para cada tipo, y así la biblioteca tiene `abs`, `labs` y `llabs`.{c23 §7.24.6.1, p. 371} Desde C11 se puede también escribir una lista de tipos con una función al lado de cada uno. `_Generic` mira el tipo al compilar y se queda con la suya. Si el tipo no está en la lista [no prueba con otro](caso:dos-funciones){c23 §6.5.2.1, párr. 2, p. 74}, y para añadirlo hay que ir a ella y tocarla, mientras que en C++ basta con declarar otra función.',
        ],
      },
    ],
  },

  'solo-cpp/const': {
    apartados: [
      {
        parrafos: [
          'Se le pone nombre a un cuatro y se usa como tamaño de un array que está fuera de las funciones. C++ ve que `N` nace valiendo 4 y que no puede cambiar, así que la lee como si hubieras escrito el número. Para C es una variable en la que no se puede escribir, y [el tamaño de ese array](caso:una-constante) tiene que salir de una cuenta que se pueda hacer sin ejecutar nada.{c23 §6.6, párr. 8, p. 95} GCC rechaza la línea, y Clang la deja pasar como añadido suyo, con un aviso.',
        ],
      },
      {
        titulo: 'La palabra era de C++, y hacía de `#define`',
        parrafos: [
          'En C con clases, el lenguaje del que salió C++, se llamó primero `readonly`. Servía para ponerle nombre a un valor sin recurrir a una macro, y también para marcar una zona de la memoria en la que no se escribe.{rival p. 5} La primera norma de C cogió la palabra y se quedó con lo segundo.{rival p. 6}',
        ],
      },
      {
        titulo: 'Dentro de una función, C la deja pasar y hace otra cosa',
        parrafos: [
          '`int t[N];` dentro de `main` compila en los dos. En C++ es un array corriente de cuatro, y en C es [uno de tamaño variable](solo-c/variable), porque su tamaño está en una variable. Casi no se nota hasta que le das valores: `int t[N] = {1, 2};` vale en C++, y GCC lo rechaza como C.',
        ],
      },
      {
        titulo: 'Tampoco sirve detrás de un `case`',
        parrafos: [
          'Es otro de los sitios donde C pide un número que se sepa al compilar. Se arregla con `#define N 4`, con `enum { N = 4 };` o, desde C23, con [`constexpr int N = 4;`](comun/constexpr).',
        ],
      },
    ],
  },

  comun: {
    apartados: [
      {
        parrafos: [
          'Las dos chapas encajan por los dientes, y [lo que se apoya aquí](caso:las-cuatro-zonas) pisa las dos, así que compila en C y en C++. Lo que está fuera del tablero oscuro hace además lo mismo. Casi todo lo que se escribe al empezar cae en esta zona, los `if`, los `for`, los punteros, las `struct` y las llamadas a `printf`.',
        ],
      },
      {
        titulo: 'Una cabecera de C tiene que caber entera',
        parrafos: [
          'Las bibliotecas escritas en C se usan desde C++ sin traducir nada, porque se compilan como C y lo único que lee el compilador de C++ es la cabecera, que por eso no puede salirse de aquí. [Con una línea que solo ve C++](comun/cabecera) se ponen además de acuerdo en los nombres.',
        ],
      },
      {
        titulo: 'Muchas líneas se pueden traer aquí cambiando unas letras',
        parrafos: [
          'Las flechas doradas salen de tres líneas que valen en un solo lenguaje y llegan a la misma línea escrita para los dos. Se consigue [con un molde](comun/molde), [con un alias](comun/typedef) y [con `constexpr` en vez de `const`](comun/constexpr), y aquí las tienes [una detrás de otra](caso:llevar-a-lo-comun).',
        ],
      },
      {
        titulo: 'Para saber si algo es de aquí hay que ejecutarlo dos veces',
        parrafos: [
          'Primero se compila con `gcc -std=c23` y con `g++ -std=c++23 -x c++`. Si los dos lo aceptan, todavía puede ser de [los que hacen otra cosa](distinto), así que falta ejecutar los dos programas y comparar lo que sale.',
        ],
      },
    ],
  },

  'comun/molde': {
    apartados: [
      {
        parrafos: [
          'Un molde es el tipo que quieres, escrito entre paréntesis delante de un valor. Este dice que la dirección que da `malloc` es la de un `int`. C lo admite aunque no le hace falta, y C++ lo exige.{cpp23 §C.6.4, párr. 1, p. 1928} Cuando el programa está compilado no queda nada de él, porque la dirección es la misma, y GCC escribe exactamente las mismas instrucciones con molde y sin él.',
        ],
      },
      {
        titulo: 'No mira si es verdad',
        parrafos: [
          'Con un `(int *)` delante de la dirección de un `char`, el programa compila en los dos lenguajes y [sigue borrando tres bytes que no son suyos](caso:cuatro-bytes). Lo que se gana es que el paso peligroso queda escrito, y quien busque el fallo tiene dónde mirar.',
        ],
      },
      {
        titulo: 'En C++ hay otro que se atreve a menos',
        parrafos: [
          '`static_cast<int *>(malloc(8))` hace lo mismo, pero se niega a convertir un `char *` en un `int *`, y el de los paréntesis lo hace sin rechistar. Para un archivo que solo vaya a ser de C++ es preferible. C no lo tiene, y por eso en los que leen los dos se usan los paréntesis.',
        ],
      },
      {
        titulo: 'Quien solo escribe C prefiere no ponerlo',
        parrafos: [
          'Sobra, y si algún día cambia el tipo de `p` hay un sitio más que corregir. La única razón para escribirlo en un archivo de C es que también lo vaya a leer un compilador de C++.',
        ],
      },
    ],
  },

  'comun/typedef': {
    apartados: [
      {
        parrafos: [
          'En una línea hay dos declaraciones. `struct punto {…}` crea la etiqueta, y el `typedef` que la envuelve le pone un alias que también se llama `punto`. En C [cada nombre va a su lista](caso:dos-listas) y no se estorban. En C++ los dos nombran lo mismo, así que se admite, aunque el alias sobra.',
        ],
      },
      {
        titulo: 'Dentro de las llaves todavía no hay alias',
        parrafos: [
          'Un nodo de una lista lleva dentro un puntero a otro nodo, y ahí es donde se tropieza. En `typedef struct nodo { nodo *siguiente; } nodo;` el alias aparece al final, después de haberlo usado, y [C no sabe qué es `nodo`](caso:dos-listas). Con `struct nodo *siguiente;` se arregla en los dos.',
        ],
      },
      {
        titulo: 'Si quitas el primer nombre pierdes dos cosas',
        parrafos: [
          'Se ve mucho `typedef struct { int x, y; } punto;`, sin nombre detrás de `struct`. Compila en los dos, pero esa `struct` no puede llevar dentro un puntero a otra como ella, y en otra cabecera no puedes escribir `struct punto;` para decir que existe sin contar lo que lleva.',
        ],
      },
      {
        titulo: 'El alias tiene que ser de esa misma `struct`',
        parrafos: [
          'En C se puede tener una `struct punto` y un `typedef int punto;` a la vez, porque están en listas distintas. En C++ chocan.{cpp23 §C.6.6, párr. 3, p. 1930}',
        ],
      },
    ],
  },

  'comun/constexpr': {
    apartados: [
      {
        parrafos: [
          '`constexpr` promete que el valor se sabe al compilar, así que `N` vale donde haga falta un número escrito, en el tamaño de un array o detrás de un `case`. C++ la tiene desde C++11, y C, desde C23.',
        ],
      },
      {
        titulo: 'Se lleva por delante las dos rarezas de `const`',
        parrafos: [
          'Una `const` de C [no valía como tamaño](solo-cpp/const), y puesta en una cabecera [chocaba consigo misma](caso:dos-archivos). Una `constexpr` de fuera de las funciones sí vale, y además se queda en su archivo también en C{c23 §6.2.2, párr. 3, p. 36}, de manera que cada uno que incluya la cabecera tiene la suya.',
        ],
      },
      {
        titulo: 'C no acepta un valor que haya que redondear',
        parrafos: [
          'El 0,1 no se puede guardar exacto en un `float`. C++ lo redondea y sigue, y C se niega, porque [el valor tiene que caber tal cual](caso:una-constante).{c23 §6.7.2, párr. 5, p. 99} Con `0.1f` ya viene redondeado y vale en los dos.',
        ],
      },
      {
        titulo: 'Las funciones se han quedado en C++',
        parrafos: [
          'Allí se pone también delante de una función para que se pueda ejecutar mientras se compila. C la ha cogido solo para objetos, y delante de una función es un error.',
        ],
      },
    ],
  },

  'comun/vacio': {
    apartados: [
      {
        parrafos: [
          '`f` no recibe nada y devuelve un `int`. En C++ siempre se ha leído así, y en C solo desde C23.{c23 §6.7.7.4, párr. 13, p. 130}',
        ],
      },
      {
        titulo: 'Antes quería decir «no digo qué recibe»',
        parrafos: [
          'Con esa declaración, un compilador de C17 no tiene con qué comparar las llamadas. Si `area` espera dos `double` y se le pasan un 3 y un 4, [nadie los convierte y sale un 0](caso:area), porque los enteros y los números con decimales se dejan en sitios distintos del procesador y la función va a buscarlos donde no están.',
        ],
      },
      {
        titulo: 'Acertar con los tipos era cosa tuya',
        parrafos: [
          'En el C del libro de Kernighan y Ritchie ningún compilador comprobaba los argumentos, y Ritchie dice que arreglarlo fue lo más atrevido y lo más doloroso que hizo el comité. Hasta entonces se pasaba aparte otro programa, `lint`, que leía todos los archivos y comparaba cada llamada con su función.{ritchie p. 12}',
          'La forma vieja se quedó para que siguiera compilando lo que ya estaba escrito, y en C17 aún figuraba en la lista de lo que algún día se quitaría.{c17 §6.11.6, p. 131}',
        ],
      },
      {
        titulo: 'Si lo va a leer un compilador de antes, escribe `void`',
        parrafos: ['`int f(void);` dice que no recibe nada en todas las normas de C y también en C++.'],
      },
    ],
  },

  'comun/cabecera': {
    apartados: [
      {
        parrafos: [
          '`__cplusplus` es un nombre que todos los compiladores de C++ traen puesto{cpp23 §15.11, párr. 1, p. 474} y que los de C tienen prohibido definir.{c23 §6.10.10, párr. 3, p. 187} Con ese `#ifdef` delante, la línea de `extern "C"` solo la ve C++, y la misma cabecera vale para los dos.',
        ],
      },
      {
        titulo: '`extern "C"` deja el nombre como está escrito',
        parrafos: [
          'C++ [mete los tipos en el nombre](solo-cpp/dos) de cada función, y si le dices que existe `int sumar_puntos(int)` va a buscar `_Z12sumar_puntosi`. En la biblioteca, que se compiló como C, se llama `sumar_puntos`, así que [no se encuentran](caso:una-cabecera). Con `extern "C"` delante, la busca con el nombre que le puso C. Cuando hay muchas se meten todas entre unas llaves, `extern "C" { … }`.',
        ],
      },
      {
        titulo: 'Si falta, el error sale al final y lleva una pista',
        parrafos: [
          'Cada archivo compila bien por su cuenta, y quien protesta es el enlazador, con un *undefined reference to `sumar_puntos(int)`*. Si el nombre que no encuentra lleva paréntesis y tipos, lo está buscando un programa de C++, y lo primero que hay que mirar es si a la cabecera le falta esto.',
        ],
      },
      {
        titulo: 'Dentro no caben dos funciones con el mismo nombre',
        parrafos: [
          'Sin los tipos, las dos se llamarían igual en el archivo objeto. Para la norma, dos `f` dentro de un `extern "C"` son la misma función{cpp23 §9.11, párr. 7, p. 246}, y si no reciben lo mismo no compila.',
        ],
      },
    ],
  },

  distinto: {
    apartados: [
      {
        parrafos: [
          'Lo que hay en el tablero oscuro compila en los dos lenguajes y no hace lo mismo. A la izquierda está el programa, y al lado, lo que sale en C, sobre cobre, y lo que sale en C++, sobre aluminio. De los 34 cambios que apunta la norma de C++, a once los llama cambios de significado{cpp23 §C.6, pp. 1926 a 1934}, y con unos cuantos de esos el programa además deja de compilar.',
        ],
      },
      {
        titulo: 'Con `-Wc++-compat` no sale ninguno de los seis',
        parrafos: [
          'Es una opción de GCC y de Clang para los programas de C, y dice lo que C++ no aceptaría. Avisa con [el `void*`](solo-c/malloc) y con [el `enum`](solo-c/color), y con los del tablero se calla, porque C++ los acepta.',
          'De dos te enteras por otro lado, y Clang avisa de ellos sin que se lo pidas. GCC, compilando como C, necesita `-Wextra` para [el `abs`](distinto/abs) y `-Wall` para [la función que no devuelve nada](distinto/return).',
        ],
      },
      {
        titulo: 'Se buscan cuando un archivo cambia de lenguaje',
        parrafos: [
          'Mientras cada archivo lo compile siempre el mismo no molestan, pero el día que a uno le cambias `.c` por `.cpp` hay que ejecutar sus pruebas en los dos y comparar. Las que están en una cabecera, como [`inline`](distinto/inline), se notan desde el primer día, porque la leen los dos a la vez.',
        ],
      },
    ],
  },

  'distinto/letra': {
    apartados: [
      {
        parrafos: [
          "Para C, una letra entre comillas simples es un número entero. `'a'` es el 97, de tipo `int`, y ocupa 4 bytes.{c23 §6.4.4.5, párr. 11, p. 65} Para C++ es un `char` y ocupa uno. [Con los bytes delante](caso:cuanto-ocupa) se ve que el valor es el mismo y que en C lleva tres ceros detrás.",
        ],
      },
      {
        titulo: 'C++ lo cambió para poder elegir',
        parrafos: [
          "Si hay una función que escribe letras y [otra con el mismo nombre](solo-cpp/dos) que escribe números, `escribir('x')` tiene que ir a la de las letras, y con la regla de C iría a la otra y en la pantalla saldría un 120.{cpp23 §C.6.2, párr. 2, p. 1926}",
        ],
      },
      {
        titulo: 'Con las comparaciones pasa igual',
        parrafos: [
          'Lo que da `1 == 1` es un `int` en C{c23 §6.5.10, párr. 4, p. 88} y un `bool` en C++, o sea, [4 bytes y 1 byte](caso:cuanto-ocupa). Un texto como `"a"` ocupa 2 en los dos, la letra y el cero del final.',
        ],
      },
      {
        titulo: 'Al guardarla en un `char` deja de notarse',
        parrafos: [
          "`char c = 'a';` deja el mismo byte en los dos, y al compararla o escribirla sale lo mismo. Solo se ve cuando algo pregunta por el tipo. `sizeof` lo hace, y desde C23 también `auto letra = 'a';`, que en C crea un `int` y en C++ un `char`.",
        ],
      },
    ],
  },

  'distinto/mesa': {
    apartados: [
      {
        parrafos: [
          'Fuera hay un array de 99 `int` que se llama `mesa`, y dentro de la función, una `struct mesa` con un solo `int`. `sizeof(mesa)` da en C los 396 bytes del array, y en C++ los 4 de la `struct`. [Con los nombres en sus listas](caso:dos-listas) se ve de dónde sale cada uno.',
        ],
      },
      {
        titulo: 'En C++, el nombre de dentro tapa al de fuera',
        parrafos: [
          'Eso les pasa a las variables en los dos lenguajes. La diferencia es que en C una `struct` no puede tapar a un array, porque su nombre [está en la otra lista](solo-cpp/punto).',
        ],
      },
      {
        titulo: 'Se arregla diciendo cuál de los dos quieres',
        parrafos: [
          '`sizeof(struct mesa)` da 4 en ambos. Para llegar al array desde dentro, en C basta con el nombre, y en C++ hay que escribir `::mesa`, que es la de fuera del todo.',
        ],
      },
      {
        titulo: 'Casi nadie se lo encuentra',
        parrafos: [
          'Tienen que coincidir dos nombres, uno dentro de otro, y alguien que desde dentro use el de fuera. La norma de C++ dice que se ve rara vez, y que lo que se gana por no escribir `struct` compensa de sobra.{cpp23 §C.6.7, párr. 1, p. 1933}',
        ],
      },
    ],
  },

  'distinto/abs': {
    apartados: [
      {
        parrafos: [
          'La misma línea da 2 en C y 2,5 en C++. En C hay un solo `abs`, el de los enteros{c23 §7.24.6.1, p. 371}, y antes de entrar [el −2,5 pierde los decimales](caso:menos-dos-y-medio). En C++ hay uno para cada tipo de número{cpp23 §28.7.2, p. 1473}, y se elige el que recibe decimales.',
        ],
      },
      {
        titulo: 'GCC se calla con `-Wall`',
        parrafos: [
          'Hace falta `-Wextra` para que diga que a la función de los enteros se le está dando un número con decimales, mientras que Clang avisa sin pedírselo. Tampoco sale en la lista de diferencias de la norma de C++.',
        ],
      },
      {
        titulo: 'Con `fabs` sale 2,5 en los dos',
        parrafos: [
          'Es la que tiene C para los `double`{c23 §7.12.7.3, p. 256}, y C++ también la tiene. Al pasar cuentas de C++ a C es de lo primero que hay que buscar, porque el programa compila y los resultados se parecen a los buenos.',
        ],
      },
    ],
  },

  'distinto/const': {
    apartados: [
      {
        parrafos: [
          'Una `const` escrita fuera de las funciones se ve desde todo el programa en C, como si llevara `extern` delante. En C++ se queda en su archivo, como si llevara `static`.{cpp23 §C.6.3, párr. 3, p. 1928}',
        ],
      },
      {
        titulo: 'En una cabecera, C acaba con dos iguales',
        parrafos: [
          '`#include` copia, así que si dos archivos incluyen `const int LIMITE = 10;` hay una en cada uno. En C las dos se ofrecen al resto del programa con el mismo nombre, y [el enlazador se para](caso:dos-archivos). En C++ son dos `LIMITE` que no se conocen.',
        ],
      },
      {
        titulo: 'Si la pides desde otro archivo, falla C++',
        parrafos: [
          'Con el valor en un archivo y `extern const int LIMITE;` en otro es al revés. C la encuentra, y C++ dice que no está definida, porque [la que hay no se ve desde fuera](caso:dos-archivos).',
        ],
      },
      {
        titulo: 'Cada comité quiso otra cosa',
        parrafos: [
          'En C con clases, que fue de donde salió C++, se quería que una constante pudiera hacer de `#define` e ir en una cabecera. El comité de C prefirió que siguiera la misma regla que las demás variables.{rival p. 6}',
        ],
      },
      {
        titulo: 'Con la palabra escrita se acaba la diferencia',
        parrafos: [
          '`static const int LIMITE = 10;` es de cada archivo en los dos. Para que haya una sola se pone `extern const int LIMITE;` en la cabecera, y el valor, en un archivo que también la incluya.',
        ],
      },
    ],
  },

  'distinto/return': {
    apartados: [
      {
        parrafos: [
          '`f` dice que devuelve un `int` y llega a su última llave sin devolver nada. En C está bien mientras quien la llama no use el resultado.{c23 §6.9.2, párr. 13, p. 160} En C++, llegar a esa llave es comportamiento indefinido aunque nadie mire lo que devuelve.{cpp23 §8.7.4, párr. 4, p. 170}',
        ],
      },
      {
        titulo: 'GCC cuenta con que no vas a llegar ahí',
        parrafos: [
          'Si llegar al final está prohibido, no hace falta escribir lo que habría después, así que sin optimizar GCC pone en ese sitio una instrucción que para el programa en el acto. Con `-O2` no pone ni la de volver, y el procesador [sigue con lo que haya detrás en la memoria](caso:sin-return), que suele ser otra función.',
        ],
      },
      {
        titulo: 'C lo admite porque al principio no había `void`',
        parrafos: [
          'El libro de Kernighan y Ritchie no lo mencionaba en su primera edición.{ritchie p. 10} Una función que no devolvía nada se declaraba igual que las demás, y la norma de C++ dice que esa es la única razón por la que se toleraba.{cpp23 §C.6.5, párr. 2, p. 1929}',
        ],
      },
      {
        titulo: '`main` es la excepción',
        parrafos: [
          'Si llega al final sin `return`, devuelve un 0, y eso vale en C{c23 §5.1.2.3.4, párr. 1, p. 13} y en C++.{cpp23 §6.9.3.1, párr. 5, p. 91}',
        ],
      },
      {
        titulo: 'El aviso, en C, hay que pedirlo',
        parrafos: [
          'Como C++, GCC avisa siempre de que falta el `return`. Como C lo dice solo con `-Wall`. Al pasar un proyecto a C++ conviene convertir ese aviso en error, con `-Werror=return-type`, y arreglar primero todo lo que salga.',
        ],
      },
    ],
  },

  'distinto/inline': {
    apartados: [
      {
        parrafos: [
          '`inline` se pone delante de una función corta para que pueda ir en una cabecera y el compilador la copie donde se usa, en vez de saltar a ella. La palabra es de C++, y C la cogió en 1999.{razones §6.7.4, p. 80} Lo que cambia es dónde queda la función de verdad, la que se puede llamar.',
        ],
      },
      {
        titulo: 'C++ deja una en cada archivo y luego tira las que sobran',
        parrafos: [
          'Cada archivo que incluye la cabecera lleva la suya, con una marca que dice que puede haber más, y [el enlazador se queda con una](caso:inline).{cpp23 §9.2.8, párr. 6, p. 182} A cambio, tienen que ser iguales en todos, palabra por palabra.{cpp23 §6.3, párr. 14.4, p. 37}',
        ],
      },
      {
        titulo: 'En C no la pone nadie si no lo dices',
        parrafos: [
          'Con `inline` a secas, la que hay en la cabecera sirve para copiarla, y la de verdad tiene que estar en otro archivo.{c23 §6.7.5, párr. 7, p. 124} Con `-O2` se copia en todas partes y nadie la echa de menos. Sin optimizar se llama de verdad, y sale *undefined reference to `doble`*. El programa que compilaba ayer hoy falla, y lo único que has cambiado es una opción.',
        ],
      },
      {
        titulo: 'Se hizo así para no tocar los enlazadores',
        parrafos: [
          'Tirar las repetidas es trabajo del enlazador, y como el comité de C quiso que sirvieran los que ya había, pide que un archivo, y solo uno, diga que la pone él.{razones §6.7.4, p. 81}',
        ],
      },
      {
        titulo: 'Con `static inline` da igual el lenguaje',
        parrafos: [
          'Cada archivo tiene la suya y no se la enseña a nadie. La otra salida es escribir `extern inline int doble(int n);` en un solo `.c`, y [ahí es donde la pone C](caso:inline). Para Stroustrup, quien no se sepa muy bien las dos reglas no puede usar `inline` con seguridad en una cabecera compartida.{rival p. 12}',
        ],
      },
    ],
  },
};
