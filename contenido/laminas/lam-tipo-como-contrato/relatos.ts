/**
 * Lo que se lee de cada pieza. Lo que contestan los compiladores y lo que escriben los programas está grabado, con GCC 15.2 y
 * Clang 21.1, en `ejemplos/que-es-un-tipo`, en `edad`, `cuentas`, `mitad` y `distinto-cada-vez`.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  cpp23: '07-spec-2023-wg21-cpp23-n4950',
  cpp26: '07-spec-2026-wg21-cpp26-n5050',
  abi: 'system-v-2025-amd64-psabi',
  ritchie: '05-1993-ritchie-hopl2-development-of-c-language-pdf',
  fog: 'agner-fog-2025-instruction-tables',
  objeto: '09-2026-python-capi-structures',
  gcc: '07-spec-2026-gcc-cxx-status',
  clang: '07-spec-2026-clang-cxx-status',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  declaracion: {
    apartados: [
      {
        parrafos: [
          '`int edad = 25;` crea una variable. Le da [un nombre](nombre) para que el resto del programa pueda hablar de ella, dice con [una palabra](tipo) qué va a guardar, un número entero, y mete dentro [el primero](valor). [De la línea a los cuatro bytes](caso:una-variable) hay cinco pasos, y en los cuatro primeros el programa todavía no ha echado a andar.',
        ],
      },
      {
        titulo: 'Hasta esta línea, `edad` no existe',
        parrafos: [
          'El compilador lee de arriba abajo, y si se encuentra una `edad` antes de que la hayas declarado se para y lo dice, aunque la declaración venga justo después. De paso caza las erratas. Con [`edda = 30;`](caso:una-errata), GCC pregunta si querías decir `edad`, mientras que Python, que no pide declarar nada, crea otra variable y sigue adelante.',
        ],
      },
      {
        titulo: 'Se puede declarar aquí lo que está en otro archivo',
        parrafos: [
          '`extern int edad;` dice que en alguna parte del programa hay una `edad` y que es un `int`. Con eso el compilador ya comprueba [todo lo que hagas con ella](caso:en-otro-archivo), aunque los cuatro bytes estén en otro archivo y sea el enlazador quien los encuentre después.{cpp23 §6.2, párr. 2, p. 33} Las cabeceras están llenas de líneas como esa, y la de [una función](funcion) sin su cuerpo es otra.',
        ],
      },
      {
        titulo: 'Sin el `= 25`, la variable empieza con lo que hubiera en la memoria',
        parrafos: [
          'Dentro de una función, `int edad;` reserva los cuatro bytes y no escribe nada en ellos. Ponerlos a cero costaría una instrucción cada vez que se pasara por ahí, y C++ deja que lo pidas tú. Si la lees así, la norma no dice qué ocurre{cpp23 §6.7.4, párr. 2, p. 67}, y en la práctica puede salir [lo que otra función había dejado en ese sitio](caso:sin-valor).',
          'C++26 lo ha cambiado. Esos bytes tienen que empezar con un valor que ponga el compilador y que no dependa de lo que hubiera antes{cpp26 §6.8.5, párr. 1, p. 72}, así que el 1234 de la otra función ya no puede asomar por ahí. GCC lo hace a partir de la versión 16{gcc «P2795R5»}, y Clang, todavía en ninguna{clang «P2795R5»}.',
        ],
      },
    ],
  },

  tipo: {
    apartados: [
      {
        parrafos: [
          '`int` viene de *integer*, «entero» en inglés, y dice que en `edad` va un número sin decimales. Se escribe una vez, delante del nombre, y vale para todas las líneas que vengan después.',
        ],
      },
      {
        titulo: 'Cambias esa palabra y cambia todo lo que hay detrás',
        parrafos: [
          'Con `short`, [el mismo 25](caso:otro-tipo) pasa a ocupar dos bytes, y un 40 000 ya no cabría. Con `double` son ocho, con unos y ceros que no se parecen a los de antes, y a cambio se puede guardar un 25,5. De esta palabra cuelga [todo lo que pone en el atril](contrato).',
        ],
      },
      {
        titulo: 'Hubo lenguajes con un solo tipo',
        parrafos: [
          'En B, el antecesor de C, todo eran palabras de la máquina, y el `+` sumaba siempre enteros sin saber qué había en ellas.{ritchie p. 4} BCPL, que es de donde salió B, hacía en algunas máquinas las cuentas con decimales con otros signos, y funcionaba porque allí un número de esos cabía en una palabra, pero en el PDP-11, con palabras de 16 bits, dejó de caber.{ritchie p. 6}',
          'Con el tipo apuntado en la declaración basta un `+` para todos, porque el compilador mira qué hay a los lados y elige [la cuenta que toca](operaciones).',
        ],
      },
      {
        titulo: '`auto` te ahorra escribirlo, y el tipo está igual',
        parrafos: [
          'En `auto edad = 25;` el compilador mira el 25, ve [un entero](valor) y pone él el `int`.{cpp23 §9.2.9.6, párr. 4, p. 188} [Con un 70,5 habría puesto `double`](caso:con-auto). Lo que ponga queda decidido en esa línea, y si a la derecha no hay nada no compila, porque no tiene de dónde sacarlo.',
        ],
      },
      {
        titulo: 'Con una edad de 400 no se queja',
        parrafos: [
          'Un 400 es un `int` como otro cualquiera, y un −3 también, así que si sumas la edad de alguien con su número de portal, el compilador ve dos enteros y te da el tercero sin decir nada. Para que distinga una edad de los demás números hace falta un tipo hecho para edades, que compruebe el valor al crearlo.',
        ],
      },
    ],
  },

  nombre: {
    apartados: [
      {
        parrafos: [
          'La palabra la eliges tú, y al compilador le daría igual que fuera `x`. Con ella sabe de qué variable hablas en cada línea, y quien lea el programa sabrá para qué la quieres.',
        ],
      },
      {
        titulo: 'Se puede llamar `año`',
        parrafos: [
          'Un nombre lleva letras, cifras y guiones bajos, y no puede empezar por una cifra. Las letras no tienen por qué ser inglesas{cpp23 §5.10, p. 19}, y `int año = 3;` compila con GCC y con Clang. Las mayúsculas cuentan, así que `Edad` sería otra variable.',
        ],
      },
      {
        titulo: 'En el programa compilado ya no está',
        parrafos: [
          'El procesador no sabe de nombres. Para él, `edad` son los cuatro bytes que hay justo debajo de la dirección que guarda en un registro, y si buscas la palabra en el archivo compilado no sale, salvo que hayas compilado con `-g`, que apunta aparte cómo se llamaba cada sitio para que un depurador te lo pueda enseñar.',
        ],
      },
      {
        titulo: 'La misma palabra puede ser un texto en otra parte',
        parrafos: [
          'El tipo va con la declaración. Otra función puede tener su `edad`, y que sea un texto, y hasta en la misma función [puede haber otra entre llaves](caso:otra-edad) que tape a la de fuera mientras dura.{cpp23 §6.4.2, nota 1, p. 41} A la tapada no le pasa nada, y vuelve en cuanto se cierra la llave.',
          'Muchas veces se tapa sin querer, al copiar un trozo de otro sitio, y GCC y Clang solo lo dicen si compilas con `-Wshadow`, porque con `-Wall` se callan.',
        ],
      },
      {
        titulo: 'En Python, el nombre se engancha a lo que toque',
        parrafos: [
          'Allí `edad = 25` no declara nada. Crea un objeto y deja la palabra apuntando a él, y la línea siguiente puede [llevársela a un texto](caso:en-python) sin que nadie proteste.',
        ],
      },
    ],
  },

  valor: {
    apartados: [
      {
        parrafos: [
          'Es con lo que empieza `edad`. Lo has escrito en decimal, y en la memoria quedará en binario, `11001`, que es 16 más 8 más 1.',
        ],
      },
      {
        titulo: 'Un número escrito en el programa ya trae su tipo',
        parrafos: [
          'Si es un entero sin nada detrás, el compilador le da el primero en el que quepa, empezando por `int`.{cpp23 §5.13.2, párr. 3 y tabla 8, p. 23} El 25 cabe de sobra, y un 3 000 000 000 ya no, así que en Linux sale un `long` aunque no lo hayas pedido. Con unas letras detrás eliges tú, y `25u` es un `unsigned` y `25L`, un `long`.',
        ],
      },
      {
        titulo: '`25`, `25.0`, `\'2\'` y `"25"` son de cuatro tipos',
        parrafos: [
          'El punto basta para que `25.0` sea un `double`, aunque valga lo mismo. Entre comillas simples va una letra, y lo que se guarda es su número en la tabla de caracteres, que para el `2` es el 50. Entre comillas dobles va un texto, que aquí son tres bytes, el `2`, el `5` y un cero que marca el final, y [en un `int` no entra](rechazo). [Aquí están los cuatro](caso:lo-que-trae), con lo que ocupa cada uno.',
        ],
      },
      {
        titulo: 'Al guardarlo, el que se adapta es el número',
        parrafos: [
          'Un 30 entra tal cual, y un 25,9 [entra también](caso:con-decimales), pero pierde los decimales por el camino, porque `edad` ya se había declarado como un `int` y eso no se toca.',
        ],
      },
      {
        titulo: 'Puede cambiar en cada línea, salvo que pongas `const`',
        parrafos: [
          '`edad = 30;` escribe otro número en los mismos cuatro bytes, y ni el tipo ni el sitio se mueven. Con `const int edad = 25;` esa línea ya no compila.',
        ],
      },
    ],
  },

  contrato: {
    apartados: [
      {
        parrafos: [
          'Al leer `int`, el compilador se entera de [qué números guarda](valores), de [qué cuentas admite](operaciones) y de [cuánto ocupa](representacion), y vuelve a mirarlo en cada línea en la que sale `edad`.',
        ],
      },
      {
        titulo: 'Os obliga a los dos, a ti y al compilador',
        parrafos: [
          'Tú te comprometes a guardar en `edad` solo enteros de esa lista, y él, a hacer con ellos las cuentas de los enteros y a pararte si escribes algo que no encaja. Lo que no puede vigilar es el resultado de una suma, que no se conoce hasta que el programa corre, y si [te pasas del mayor](caso:el-mayor) la norma ya no promete nada.{cpp23 §7.1, párr. 4, p. 94}',
          'GCC se toma al pie de la letra tu parte. Como has dicho que no te vas a pasar, da por hecho que `edad + 1` es siempre mayor que `edad`, y ni lo mira.',
        ],
      },
      {
        titulo: 'Con los mismos bytes, otro tipo entiende otra cosa',
        parrafos: [
          'Un `unsigned` ocupa cuatro bytes, como un `int`, y la diferencia está en lo que significan. [Cuatro bytes `ff`](caso:sin-signo) son un −1 para uno y más de cuatro mil millones para el otro.',
        ],
      },
      {
        titulo: 'En ensamblador lo lleva en la cabeza quien programa',
        parrafos: [
          'Allí nadie ha apuntado que en esos bytes hay un entero. Para partir 25 entre 2 hay que elegir la instrucción, y si en lugar de `idiv` se pone `divss`, que es la división de los `float`, [el procesador la hace sin rechistar](caso:la-otra-division) y deja unos bytes que, leídos como un entero, son 1 095 237 632.',
        ],
      },
      {
        titulo: 'Se comprueba antes, y por eso no se paga al ejecutar',
        parrafos: [
          'Cuando el programa corre ya no queda nada que mirar. El compilador ha leído el tipo, ha elegido las instrucciones y no ha dejado en ellas ninguna pregunta, mientras que Python tiene que hacérsela [a cada objeto](objeto) y en cada cuenta.',
        ],
      },
    ],
  },

  valores: {
    apartados: [
      {
        parrafos: [
          'Con 32 bits se forman 4 294 967 296 combinaciones, y en un `int` cada una es un número entero. Van de −2 147 483 648 a 2 147 483 647{cpp23 §6.8.2, párr. 1, p. 76}, y el 25 es una de ellas.',
        ],
      },
      {
        titulo: 'Por qué hay un negativo de más',
        parrafos: [
          'Con tres bits se ve entero. `000`, `001`, `010` y `011` son 0, 1, 2 y 3. Los que empiezan por 1 son los negativos, desde `100`, que es −4, hasta `111`, que es −1. Hay cuatro a cada lado, pero en el de los positivos uno es el cero, y con 32 bits pasa lo mismo.',
        ],
      },
      {
        titulo: 'Para una edad sobra, y para contar segundos se acaba en 2038',
        parrafos: [
          'Muchos programas apuntan la hora contando los segundos que han pasado desde que empezó 1970. El `int` más grande son 68 años y 18 días, así que [el 19 de enero de 2038](caso:el-reloj) no queda número para el segundo siguiente, y contando milisegundos se llena en menos de 25 días.',
        ],
      },
      {
        titulo: 'Detrás del mayor no hay ninguno',
        parrafos: [
          'Si [le sumas uno](caso:el-mayor), el resultado no está en la lista. Esta máquina da la vuelta y sale el menor de todos, pero no puedes contar con ello, porque la norma deja que el compilador haga lo que quiera. Con `unsigned`, que no tiene negativos y llega al doble, sí dice qué ocurre, y es que vuelve a cero.{cpp23 §6.8.2, párr. 2, p. 77}',
        ],
      },
      {
        titulo: 'Lo que no está en la lista se convierte o se rechaza',
        parrafos: [
          'Un 25,9 no es un entero, pero al quitarle los decimales sí, y [se queda en 25](caso:con-decimales). Un 40 000 en un `short` tampoco cabe, y lo que queda es [un −25 536](caso:otro-tipo), que es 40 000 menos 65 536. Con [un texto](caso:no-encaja) no hay por dónde empezar.',
        ],
      },
    ],
  },

  operaciones: {
    apartados: [
      {
        parrafos: [
          'El mismo signo hace cuentas distintas según lo que tenga a los lados. En `25 / 2` hay dos enteros y [sale 12](caso:partir-en-dos), y basta con que uno de los dos lleve decimales para que salga 12,5.',
        ],
      },
      {
        titulo: 'La división de enteros tira lo que sobra, sin redondear',
        parrafos: [
          'Lo que sobra se pide aparte, con `%`, y `25 % 2` es 1, porque 12 por 2 son 24 y falta uno para 25. Con negativos también se corta hacia el cero, así que `-7 / 2` es −3 y su resto, −1.{cpp23 §7.6.5, párr. 4, p. 145}',
        ],
      },
      {
        titulo: 'Partir entre dos es borrar una cifra',
        parrafos: [
          '25 es `11001`, y sin la última cifra queda `1100`, que es 12. Eso hace GCC con `edad / 2` en lugar de dividir, [después de sumarles uno a los negativos](caso:borrar-una-cifra) para que también se corten hacia el cero. Correr los bits un puesto tarda un ciclo, y una división entre dos números que no conoce, de 10 a 13.{fog «Zen 4», p. 127} Con los bytes de un `double` esto no vale, y el compilador lo sabe porque ha mirado el tipo.',
        ],
      },
      {
        titulo: 'Si a los lados hay dos tipos, antes se igualan',
        parrafos: [
          'En `edad / 2.0` hay un `int` y un `double`, así que el compilador pasa el 25 a 25.0 y divide ya con dos `double`{cpp23 §7.4, párr. 1, p. 103}, aunque lo que convierte es la copia que entra en la cuenta y en la memoria `edad` sigue siendo un `int`.',
          'Lo que mide menos que un `int` también se convierte en uno antes de empezar{cpp23 §7.3.7, párr. 1, p. 100}, y por eso dos `short` sumados dan un `int`.',
        ],
      },
      {
        titulo: 'Hay cuentas que un tipo no tiene',
        parrafos: [
          'Si `edad` fuera un `double`, `edad % 2` [no compilaría](caso:partir-en-dos), porque `%` pide dos enteros.{cpp23 §7.6.5, párr. 2, p. 145} Para saber el resto habría que llamar a una función, `std::fmod`, que sí lo calcula con decimales.',
        ],
      },
      {
        titulo: 'También hay dos maneras de comparar',
        parrafos: [
          '`edad < 1` se compila con una instrucción si `edad` es un `int` y con otra si es un `unsigned`. [Delante de los mismos cuatro bytes](caso:sin-signo), una contesta que sí y la otra que no.',
        ],
      },
    ],
  },

  representacion: {
    apartados: [
      {
        parrafos: [
          'Son cuatro bytes, y con un 25 quedan en `19 00 00 00`. Cada pareja es un byte escrito en hexadecimal, y `19` es un dieciséis y nueve unos.',
        ],
      },
      {
        titulo: 'El byte que menos vale va el primero',
        parrafos: [
          'Con un 1000 se ve mejor. Son tres veces 256 y sobran 232, que en hexadecimal es `e8`, y en la memoria queda `e8 03 00 00`, con lo que sobra delante. Así lo guardan los procesadores x86, y hay otros que lo hacen al revés.',
        ],
      },
      {
        titulo: 'Con otro tipo, el mismo número son otros bytes',
        parrafos: [
          'En un `short` el 25 son dos, y en un `double`, ocho, `00 00 00 00 00 00 39 40`. [Aquí se ven cambiar](caso:otro-tipo). El `19` ya no está por ninguna parte, porque lo que guarda un `double` es un 1,5625 y cuántas veces hay que doblarlo, que son cuatro.',
        ],
      },
      {
        titulo: 'Los compiladores se ponen de acuerdo para poder juntar lo que hacen',
        parrafos: [
          'Un programa lleva piezas compiladas en sitios distintos, a veces con años de diferencia, y si una guardara los `int` en cuatro bytes y otra los leyera de dos en dos no se entenderían. El acuerdo de Linux para x86-64 fija cuántos son, y también que empiecen en una dirección múltiplo de cuatro.{abi §3.1.2, figura 3.1, p. 17}',
        ],
      },
      {
        titulo: 'Cuatro bytes pueden ser un número o una palabra',
        parrafos: [
          '«hola» son cuatro letras, una por byte, y [leídas como un `int`](caso:los-mismos-bytes) son 1 634 496 360. También se puede leer el 25 como si fuera un `float`, y sale un número con 43 ceros detrás de la coma. Para pedirlo sin saltarte ninguna regla están `std::bit_cast` y copiar los bytes con `std::memcpy`.',
        ],
      },
    ],
  },

  objeto: {
    apartados: [
      {
        parrafos: [
          'Con el programa en marcha, `edad` son cuatro bytes de la memoria con un 25 dentro. [El nombre](nombre) y [el tipo](tipo) se han quedado en el texto del programa.',
        ],
      },
      {
        titulo: 'Nada en esos bytes dice que sean un `int`',
        parrafos: [
          'Quien lo sabe es el código que los lee, porque el compilador eligió sus instrucciones mirando el tipo. Si otro trozo de programa los lee con un tipo distinto, [sale otro número](caso:los-mismos-bytes) y el procesador no se entera.',
        ],
      },
      {
        titulo: 'Duran hasta que se cierra la llave',
        parrafos: [
          'Una variable declarada dentro de una función vive en la pila, el trozo de memoria que la función usa mientras se ejecuta. Cuando termina, esos cuatro bytes quedan libres, y la siguiente que se llame [se los encuentra como estaban](caso:sin-valor) hasta que escriba encima.',
        ],
      },
      {
        titulo: 'A veces no llegan a existir',
        parrafos: [
          'Con `-O2`, GCC ve que `edad` solo se usa para llamar a [`mitad`](funcion) y pone el 25 directamente en el registro, sin pasar por la memoria, y está en su derecho, porque lo que tiene que respetar es lo que hace el programa, y eso no cambia.',
        ],
      },
      {
        titulo: 'En Python, cada objeto lleva puesto su tipo',
        parrafos: [
          '[Ese 25](caso:en-python) ocupa 28 bytes, porque además del número van la dirección de su tipo y la cuenta de cuántos lo están usando.{objeto «PyObject»} Gracias a eso Python puede mirarlo mientras el programa corre, y saber que un texto no se puede dividir aunque nadie lo hubiera avisado.',
        ],
      },
    ],
  },

  funcion: {
    apartados: [
      {
        parrafos: [
          '`double mitad(int);` avisa de que hay una función llamada `mitad` a la que se le da [un entero](entra) y que devuelve [un número con decimales](sale). Su tipo es lo mismo sin el nombre, `double(int)`.{cpp23 §9.3.4.6, párr. 5, p. 202}',
        ],
      },
      {
        titulo: 'Con una línea se comprueba la llamada',
        parrafos: [
          'El cuerpo puede estar en otro archivo, y a lo mejor está sin escribir, pero para saber [qué hay que darle y qué sale](caso:una-llamada) sobra con esto, que es lo que se pone en las cabeceras.',
        ],
      },
      {
        titulo: 'En los setenta se escribía `double mitad();`',
        parrafos: [
          'Decía lo que devolvía la función y nada de lo que había que darle, así que con un texto también compilaba, y quien quería comprobarlo pasaba `lint`, un programa aparte que leía todos los archivos y comparaba las llamadas con las funciones.{ritchie p. 12} Los tipos de los argumentos entraron con la primera norma de C, copiados de C++.{ritchie p. 10}',
          'Si le pides a GCC que compile como C17, todavía se traga `mitad("veinticinco")` sin un aviso.',
        ],
      },
      {
        titulo: 'Si la línea y la función no dicen lo mismo, en C nadie lo nota',
        parrafos: [
          'El compilador ve los archivos de uno en uno, y en el que llama puede estar apuntado un tipo que no es. [En C se enlaza](caso:otra-firma) y sale un número absurdo. C++ mete los tipos en el nombre que le da al enlazador, y entonces la función no aparece.',
        ],
      },
      {
        titulo: 'Una que hiciera el doble tendría el mismo tipo',
        parrafos: [
          'Se comprueba qué entra y qué sale. Lo que pasa en medio lo tienen que mirar las pruebas.',
        ],
      },
    ],
  },

  entra: {
    apartados: [
      {
        parrafos: [
          'El `int` de entre los paréntesis es lo que hay que darle a `mitad`. `edad` ya lo es, y pasa sin convertir nada.',
        ],
      },
      {
        titulo: 'La función recibe una copia',
        parrafos: [
          'El 25 de [la memoria](objeto) se copia [en un registro del procesador](caso:al-ejecutarla), `edi`, y con esa copia trabaja `mitad`. Aunque la cambie, `edad` sigue valiendo 25.',
        ],
      },
      {
        titulo: 'El tipo decide por qué registro va',
        parrafos: [
          'Quien llama y quien recibe se han compilado por separado y tienen que mirar en el mismo sitio. En Linux los seis primeros enteros van en `edi`, `esi`, `edx`, `ecx`, `r8d` y `r9d`, y los números con decimales, en otros que se llaman `xmm0`, `xmm1` y así hasta `xmm7`.{abi §3.2.3, p. 26} Si cada parte cree que es un tipo, [miran en sitios distintos](caso:otra-firma).',
        ],
      },
      {
        titulo: 'Con otra cosa, prueba a convertirla',
        parrafos: [
          "`mitad(25.9)` [compila](caso:con-decimales), y lo que le llega es un 25. `mitad('2')` da 25, porque el carácter `2` es el número 50, y `mitad(true)`, 0,5, porque `true` vale 1. Con un texto no hay conversión, y la llamada se rechaza.",
        ],
      },
    ],
  },

  sale: {
    apartados: [
      {
        parrafos: [
          'El `double` de delante es lo que devuelve la función. Como se sabe de antemano, `mitad(edad)` se puede poner donde valga un `double`, y por eso `mitad(edad) * 2` compila y `mitad(edad) % 2` no.',
        ],
      },
      {
        titulo: 'El tipo se conoce antes que el número',
        parrafos: [
          '`sizeof(mitad(edad))` vale 8, lo que ocupa un `double`, y para saberlo no se llama a la función.{cpp23 §7.6.2.5, párr. 1, p. 136} Ese programa [compila, se enlaza y funciona](caso:una-llamada) aunque nadie haya escrito el cuerpo de `mitad` en ninguna parte.',
        ],
      },
      {
        titulo: 'Los decimales vuelven por un registro y los enteros, por otro',
        parrafos: [
          'En Linux un `double` se devuelve en `xmm0`, y un `int`, en `eax`.{abi §3.2.3, p. 28} Como con [lo que entra](entra), si quien llama espera otro tipo mirará donde no es.',
        ],
      },
      {
        titulo: 'Si lo guardas en un `int`, el medio se pierde',
        parrafos: [
          '`int entera = mitad(edad);` [deja un 12](caso:al-ejecutarla). La función ha devuelto 12,5, y es al guardarlo cuando se recorta para que quepa en lo que se ha declarado.',
        ],
      },
    ],
  },

  rechazo: {
    apartados: [
      {
        parrafos: [
          '`edad = "veinticinco";` no pasa. A la izquierda hay un `int` y a la derecha un texto, y como el compilador no tiene manera de convertir uno en otro, [se para](caso:no-encaja) y no hay programa que ejecutar.',
        ],
      },
      {
        titulo: 'Primero prueba a convertirlo',
        parrafos: [
          'Un texto entre comillas son letras seguidas en la memoria, doce bytes aquí, con el cero del final. C++ lo convierte en la dirección de la primera{cpp23 §7.3.3, párr. 1, p. 99}, y como de una dirección a un `int` no hay paso, GCC no habla de textos y dice que no puede convertir un `const char*` en un `int`.',
        ],
      },
      {
        titulo: 'Un compilador de 1977 lo habría dejado pasar',
        parrafos: [
          'Los de entonces, y los de bastantes años después, no se quejaban al guardar una dirección en un entero.{ritchie p. 12} En C todavía se puede ver. Con `-fpermissive`, GCC 15 lo deja en un aviso, y en `edad` queda un trozo de la dirección, un número distinto cada vez.',
        ],
      },
      {
        titulo: '`"25"` tampoco entra, aunque sean cifras',
        parrafos: [
          'Sigue siendo un texto, y para sacar de él el número hay que llamar a una función. `std::stoi("25")` devuelve 25. Con `"veinticinco"` no sabe qué hacer y lanza una excepción, ya con el programa en marcha.',
        ],
      },
      {
        titulo: 'Python acepta esa línea y se queja más tarde',
        parrafos: [
          'Allí `edad` [pasa a ser un texto](caso:en-python), y el error sale cuando alguien intenta dividirla, si es que el programa llega a pasar por ahí.',
        ],
      },
    ],
  },
};
