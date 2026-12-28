/**
 * Lo que se lee de cada documento de la cinta. Las fechas y los números salen de las obras citadas. Lo que hace un compilador
 * con cada programa pequeño se ha probado con GCC 15.2 y Clang 21.1.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  ritchie: '05-1993-ritchie-hopl2-development-of-c-language-pdf',
  razones: '04-especificacion-2003-wg14-c99-rationale',
  proyectos: '07-spec-2026-wg14-projects',
  n1256: '07-spec-2007-wg14-c99-n1256',
  n1570: '04-especificacion-2011-wg14-c11-n1570',
  n2310: '07-spec-2018-wg14-c17-n2310',
  n3220: '04-especificacion-2024-wg14-c23-n3220',
  n3998: '07-spec-2026-wg14-c2y-n3998',
  ts6010: '04-especificacion-2024-wg14-ts6010-n3231',
  ts25755: '04-especificacion-2026-wg14-defer-n3928',
  gcc: '07-spec-2026-gcc-c-status',
  clang: '07-spec-2026-clang-c-status',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  normas: {
    apartados: [
      {
        parrafos: [
          'Cada tomo de tapas oscuras es una edición de la norma de C, el documento que dice qué programas son C y qué tiene que hacer con ellos un compilador.{n1256 §1, párr. 1}',
          'Al principio no había ninguna, y en 1985 ya se vendían muchos compiladores, hechos por gente distinta. Si uno aceptaba tu programa y otro no, no tenías a quién preguntar cuál de los dos se equivocaba.{ritchie p. 10}',
        ],
      },
      {
        titulo: 'Cada edición deja sin efecto la anterior',
        parrafos: [
          'Ha habido cinco, [una detrás de otra](caso:de-una-edicion-a-otra). La de 2011 dice en su prólogo que anula y sustituye a la de 1999{n1570 prólogo, párr. 6}, pero los compiladores las llevan todas dentro, porque quedan programas escritos para cada una. Con `gcc -std=c99` le pides al tuyo que siga la de 1999.',
        ],
      },
      {
        titulo: 'Un programa correcto puede dejar de serlo',
        parrafos: [
          'El comité procura que los programas que ya existen sigan valiendo{razones §0, p. 2}, aunque alguna vez no puede. Una llamada con dos argumentos de más [se dejó compilar durante 35 años](caso:dos-argumentos-de-mas) y hoy es un error, y hay una línea que es correcta en las dos primeras ediciones y [da 4 en una y 13 en la otra](caso:una-linea-y-dos-cuentas).',
          'También se nota al revés, porque un programa de ahora puede llevar palabras que [en una edición de antes no existen](caso:con-una-edicion-de-antes). Para no llevarte sorpresas, haz que el programa [pregunte con cuál lo están compilando](caso:que-numero-contesta).',
        ],
      },
      {
        titulo: 'Las votan los países',
        parrafos: [
          'Las escribe un comité de ISO, el WG14, pero para publicar una hace falta el sí de al menos tres de cada cuatro de los países que votan.{n1570 prólogo, párr. 3} Hasta llegar a esa votación el texto pasa por muchos [borradores](borradores), que cualquiera puede leer.',
        ],
      },
    ],
  },

  'normas/kr': {
    apartados: [
      {
        parrafos: [
          'Es un libro de 1978, *The C Programming Language*, y se le llama K&R por quienes lo firman, Brian Kernighan y Dennis Ritchie. Kernighan escribió casi todas las explicaciones, y Ritchie, que había inventado el lenguaje, el manual de referencia del final.{ritchie p. 9}',
          'Lleva otras tapas porque nadie lo votó, pero durante más de diez años se acudió a él para saber qué era C y qué no.{ritchie p. 9} Cuando un comité se puso a escribir [la primera norma](normas/c89), casi todo el lenguaje salió de aquel manual.{razones §0, p. 1}',
        ],
      },
      {
        titulo: 'En cuatro años se quedó atrás',
        parrafos: [
          'Los compiladores de 1982 ya entendían `void` y `enum`, que en el libro no salían, y como otros detalles se podían entender de dos maneras, cada compilador elegía la suya.{ritchie p. 10}',
        ],
      },
      {
        titulo: 'Una declaración que se calla algo',
        parrafos: [
          'Un programa grande se reparte en varios archivos, y el compilador los ve de uno en uno, así que para llamar a una función que está en otro hay que contarle antes cómo es. A eso se le llama declararla.',
          'En el libro, `double sin();` dice que `sin` devuelve un número con decimales, pero de lo que recibe no dice nada{ritchie p. 10}, y el compilador no puede avisarte de que le pasas algo que no es. Por eso [`area(3, 4)` se da por buena](caso:dos-argumentos-de-mas) aunque `area` no espere ningún número.',
        ],
      },
    ],
  },

  'normas/c89': {
    apartados: [
      {
        parrafos: [
          'La primera norma la escribió un comité de Estados Unidos, el X3J11, entre el verano de 1983 y el final de 1989, y al año siguiente la adoptó ISO.{ritchie p. 10} De ahí salen sus dos nombres, C89 y C90, aunque de una a otra solo cambia cómo van numerados los apartados.{razones §0, p. 1}',
          'El encargo era poner por escrito el C que ya se usaba, sin dejar huecos, para que un mismo programa valiera en máquinas distintas.{ritchie p. 10}',
        ],
      },
      {
        titulo: 'La novedad que vino de C++',
        parrafos: [
          'Donde [el libro](normas/kr) escribía `int area();`, la norma deja escribir `int area(int lado);`, con lo que la función recibe. A esa declaración se le llama prototipo, y la manera de escribirla se tomó de C++.{ritchie p. 10}',
          'Pon que `area` calcula `lado * lado` y que en otro archivo alguien escribe `area(2.0)`. Con el prototipo delante, el compilador sabe que hace falta un entero, convierte el 2,0 en 2 y salen 4.',
          'Con `int area();` manda el 2,0 como número con decimales, que en un PC viaja en otro registro, y la función coge el entero que hubiera en el suyo. Al probarlo sale 1, y si el programa se arranca con tres palabras detrás de su nombre sale 16, porque lo que había en ese registro era el número de palabras de la orden, que con el nombre son cuatro.',
        ],
      },
      {
        titulo: 'La puerta que quedó abierta',
        parrafos: [
          'Prohibir de golpe las declaraciones viejas habría dejado sin compilar casi todo lo que había escrito, así que las dos siguieron valiendo. Ritchie lo cuenta como un arreglo que no se podía evitar.{ritchie p. 10} Por esa puerta entraron [los dos argumentos de más](caso:dos-argumentos-de-mas) hasta 2024.',
        ],
      },
      {
        titulo: 'Una biblioteca para todas las máquinas',
        parrafos: [
          'En C no hay ninguna orden para escribir en la pantalla, porque eso lo hacen funciones como `printf`, y el libro daba por hecho que detrás de ellas había un Unix. El comité pasó buena parte de aquellos seis años describiendo unas funciones que tuvieran que estar en cualquier sitio.{ritchie p. 11}',
        ],
      },
      {
        titulo: 'Aún no hay comentarios con dos barras',
        parrafos: [
          'En una línea con `//`, la primera barra divide, y por eso [da otra cuenta](caso:una-linea-y-dos-cuentas) que en C99. Tampoco está el nombre con el que un programa pregunta la edición, que [llegó en 1995](caso:que-numero-contesta).',
        ],
      },
    ],
  },

  'normas/c95': {
    apartados: [
      {
        parrafos: [
          'Este tomo es más fino que los demás porque en vez de la norma entera lleva una enmienda, unas páginas de 1995 que se leen al lado de [las de 1990](normas/c89) y les añaden tres cosas.{n3220 anexo M.6}',
        ],
      },
      {
        titulo: 'Letras que no caben en un byte',
        parrafos: [
          'Un byte distingue 256 valores, y el japonés tiene miles de signos. Por eso la enmienda trae `<wchar.h>` y `<wctype.h>`, con las funciones de texto de siempre para caracteres anchos, que ocupan varios bytes cada uno (cuatro, en Linux).',
        ],
      },
      {
        titulo: 'Escribir C cuando en el teclado no hay llaves',
        parrafos: [
          'En muchos países se usaba un juego de caracteres casi igual que el inglés, pero con letras propias en el sitio de algunos signos, de manera que una `{` podía salir en la pantalla como otra cosa.{razones §5.2.1.1, p. 21}',
          '[C89](normas/c89) lo resolvió con tres signos seguidos. `??<` abría una llave, y aunque se podía escribir en cualquier teclado, casi no se podía leer.{razones §MSE.4, p. 197} Desde 1995, `<%` y `%>` valen por las llaves, y `<:` y `:>`, por los corchetes.{n1256 §6.4.6, párr. 3} La línea `int v<:3:> = <% 4, 5, 6 %>;` sigue compilando hoy.',
        ],
      },
      {
        titulo: 'Un número para saber en qué edición estás',
        parrafos: [
          'La tercera cosa es `__STDC_VERSION__`, un nombre que el compilador cambia por un número. Aquí vale 199409, y desde entonces [cada edición pone el suyo](caso:que-numero-contesta).{n2310 nota 182} Preguntar por él en un compilador de antes no rompe nada, porque en un `#if` un nombre que no existe vale 0, y `#if __STDC_VERSION__ >= 199901L` contesta que no.',
          'En GCC esta edición se pide con `-std=iso9899:199409`, pero no hace falta pedirla por separado, porque [C99](normas/c99) la lleva entera.',
        ],
      },
    ],
  },

  'normas/c99': {
    apartados: [
      {
        parrafos: [
          'En los diez años que pasaron desde [la primera edición](normas/c89), quienes hacían compiladores habían ido añadiendo cosas por su cuenta. La segunda recogió las que habían dado buen resultado.{razones §0, p. 1}',
        ],
      },
      {
        titulo: 'Un entero para discos cada vez más grandes',
        parrafos: [
          'Para decir en qué byte de un archivo estás hace falta un número, y con 32 bits se distinguen 4 294 967 296, así que el archivo no puede pasar de 4 GiB. En los discos, mientras tanto, cabía cuatro veces más cada tres años.{razones §6.2.5, p. 37}',
          'Varios fabricantes habían añadido ya un entero de 64 bits, y el comité se quedó con el nombre que más se repetía, `long long`, reconociendo que era de los menos malos.{razones §6.2.5, p. 38}',
        ],
      },
      {
        titulo: 'Tres cosas que hoy se usan sin pensar',
        parrafos: [
          'Aquí llegan `<stdint.h>`, con enteros que llevan el tamaño en el nombre, como `int32_t`, y el poder declarar una variable en mitad de un bloque, justo donde hace falta.{n3220 anexo M.5}',
          'Se puede declarar hasta entre los paréntesis de un `for`. Antes el contador se declaraba más arriba y seguía existiendo al acabar el bucle, así que era fácil volver a usarlo sin querer para otra cosa.{razones §6.8.5.3, p. 93} Con `-std=c89`, GCC [no deja](caso:con-una-edicion-de-antes) escribirlo así.',
          'También son de aquí los comentarios con `//`, que trajeron una sorpresa, porque hay una línea que era correcta y lo sigue siendo, y [donde daba 4 da 13](caso:una-linea-y-dos-cuentas). El comité lo sabía, y en el documento donde explica sus decisiones lo marcó como un cambio que no se nota.{razones §6.4.9, p. 58} Ni GCC ni Clang avisan.',
        ],
      },
      {
        titulo: 'Lo que no se declara ya no se adivina',
        parrafos: [
          'Antes, si no decías qué devolvía una función, se daba por hecho que un `int`, y se podía llamar a una que nadie hubiera declarado. Las dos cosas se quitaron aquí{n3220 anexo M.5}, pero se quedó `gets`, que puede escribir fuera de su sitio y [tardó doce años en irse](caso:el-final-de-gets).',
        ],
      },
      {
        titulo: 'Se lee con las correcciones puestas',
        parrafos: [
          'Lo que hoy se llama C99 es el texto de 1999 con [tres correcciones](normas/correcciones), y está todo junto en [N1256](borradores/n1256).',
        ],
      },
    ],
  },

  'normas/correcciones': {
    apartados: [
      {
        parrafos: [
          'Son tres documentos cortos, de 2001, 2004 y 2007{proyectos «Milestones»}, y cada uno es una lista de frases de [C99](normas/c99) con lo que hay que poner en su lugar.',
          'Un texto de más de quinientas páginas sale con fallos. Quien hace un compilador se encuentra dos frases que se contradicen, o un caso en el que nadie pensó, y pregunta al comité, que publica las respuestas juntas cuando tiene bastantes.',
        ],
      },
      {
        titulo: 'Cuatro documentos para una norma',
        parrafos: [
          'Las tres valen a la vez, así que en 2007, para saber qué decía C99 de una función, había que leerlo en la norma y mirar después en las tres listas si esa frase había cambiado. El comité acabó por [meterlas en el texto](caso:tres-correcciones), y el resultado es [N1256](borradores/n1256).',
        ],
      },
      {
        titulo: 'Detrás del nombre va el número de la corrección',
        parrafos: [
          '«ISO/IEC 9899:1999/Cor 1:2001» es la primera de las tres.{n1570 prólogo, párr. 6} En inglés se llaman *technical corrigenda*, y de ahí viene el TC3 que lleva N1256 en lo alto de cada página.{n1256 portada}',
        ],
      },
      {
        titulo: 'C90 tuvo dos, y C11, una',
        parrafos: [
          'Las de [C90](normas/c89) son de 1994 y 1996, y la de [C11](normas/c11), de 2012.{proyectos «Milestones»} Esta última no se quedó en una hoja suelta, porque se publicó [una edición nueva](normas/c17) que ya la llevaba dentro.{n2310 prólogo, párr. 7}',
        ],
      },
    ],
  },

  'normas/c11': {
    apartados: [
      {
        parrafos: [
          'La tercera edición es la primera que habla de hilos. Un hilo es una parte del programa que avanza a la vez que las otras y usa la misma memoria, y si el procesador tiene dos núcleos, dos hilos van a la vez de verdad.',
        ],
      },
      {
        titulo: 'Dos hilos que suman en la misma variable',
        parrafos: [
          'Si cada uno le suma 1 un millón de veces, tendría que acabar valiendo 2 000 000, pero al probarlo con un `int` corriente salió 1 021 750, y la segunda vez, 1 671 963. A ratos los dos leen el mismo valor, los dos le suman 1 y los dos guardan lo mismo, y entonces una de las dos sumas se pierde.',
          'C99 no decía nada de esto. C11 trae `<threads.h>` para crear los hilos y `<stdatomic.h>` para declarar variables en las que ninguna suma se pierde{n3220 anexo M.4}, y con una de esas salieron los 2 000 000 todas las veces.',
        ],
      },
      {
        titulo: 'Elegir según el tipo',
        parrafos: [
          'Con `_Generic`, el compilador mira de qué tipo es una expresión y se queda con la rama que le toca, de modo que `_Generic(x, int: 1, double: 2)` vale 1 si `x` es un `int`, y 2 si es un `double`.{n1570 §6.5.1.1, párr. 3}',
        ],
      },
      {
        titulo: '`gets` no se podía usar bien',
        parrafos: [
          'Esa función leía un renglón y lo guardaba donde le dijeras, sin preguntar cuánto cabía. Si has dejado sitio para 8 letras y quien escribe se llama Maximiliano, que tiene 11, las que sobran caen encima de otras variables. [Se fue en dos pasos](caso:el-final-de-gets), y aquí ya no está.{n1570 prólogo, párr. 6}',
        ],
      },
      {
        titulo: 'Hay partes que pueden faltar',
        parrafos: [
          'Un compilador puede venir sin hilos, y entonces define `__STDC_NO_THREADS__` para que el programa lo sepa.{n1570 §6.10.8.3, párr. 1} También es opcional el anexo K, que en [N1570](borradores/n1570), el borrador que se lee en su lugar, está casi al final y trae unas funciones que [se habían publicado antes por separado](caso:por-fuera).',
        ],
      },
    ],
  },

  'normas/c17': {
    apartados: [
      {
        parrafos: [
          'La cuarta edición no trae nada nuevo, solo correcciones técnicas y aclaraciones.{n3220 anexo M.3}',
          'Se publicó para tener un texto limpio, porque C11 llevaba desde 2012 una corrección aparte y desde aquí va dentro.{n2310 prólogo, párr. 7} Es lo que se había hecho con [C99](normas/c99) y [N1256](borradores/n1256), solo que esta vez con una edición de verdad.',
        ],
      },
      {
        titulo: 'Puede que la estés usando sin saberlo',
        parrafos: [
          'Si no le dices ninguna, el compilador elige, y GCC elegía esta desde la versión 8 hasta la 14, con sus propias extensiones añadidas.{gcc «C17 Support in GCC»} Clang 21 la sigue eligiendo.',
        ],
      },
      {
        titulo: 'C17 y C18 son la misma',
        parrafos: [
          'El número que contesta es [201710](caso:que-numero-contesta), de octubre de 2017, pero se publicó en 2018.{proyectos «Milestones»} Clang admite `-std=c17` y `-std=c18`, y con las dos hace lo mismo.{clang «C17 implementation status»}',
        ],
      },
      {
        titulo: 'Dos avisos para la siguiente',
        parrafos: [
          'Lleva una lista de cosas que quizá se quiten más adelante, y en ella están los paréntesis vacíos de `int area();`.{n2310 §6.11.6, párr. 1} [En C23 se cumplió](caso:dos-argumentos-de-mas).',
          'El otro aviso es de `realloc`, que cambia de tamaño un trozo de memoria que ya habías pedido. Con `realloc(p, 100)` pasa a tener 100 bytes, pero si le pedías que tuviera cero, una biblioteca podía devolver el trozo viejo y otra dejarlo como estaba{n2310 §7.22.3.5, párr. 3}, así que eso está también en la lista.{n2310 §7.31.12, párr. 2}',
        ],
      },
    ],
  },

  'normas/c23': {
    apartados: [
      {
        parrafos: [
          'La que está en vigor es la quinta, ISO/IEC 9899:2024. Sus cambios llenan casi tres páginas, cuando los de [C11](normas/c11) no llegan a una.{n3220 anexos M.2 y M.4}',
        ],
      },
      {
        titulo: 'Dos cosas del libro que se fueron',
        parrafos: [
          'Los paréntesis vacíos dejan de callarse, porque `int area()` quiere decir ahora que la función no recibe nada, y [la llamada con dos argumentos ya no compila](caso:dos-argumentos-de-mas).',
          'La otra es la manera en que [el libro](normas/kr) definía las funciones, `int suma(a, b) int a; int b;`, con los tipos detrás del paréntesis.{n3220 anexo M.2}',
        ],
      },
      {
        titulo: 'Constantes y archivos dentro del programa',
        parrafos: [
          'Para tener una constante se escribía `#define LADOS 3`, que cambia una palabra por otra antes de compilar. Ahora se puede escribir `constexpr int LADOS = 3;`, y `LADOS` es un `int` con su nombre, que sirve hasta para el tamaño de un array. Con una edición de antes, esa línea da [un error que no habla de ediciones](caso:con-una-edicion-de-antes).',
          'Con `#embed "logo.png"`, los bytes de un archivo quedan dentro del programa. Antes había que convertirlo en una lista de números y pegarla.{n3220 anexo M.2}',
        ],
      },
      {
        titulo: 'Una parte que ya se había probado',
        parrafos: [
          'La de los números con decimales llevaba años [publicada por separado](caso:por-fuera), en [cinco partes](aparte/ts18661), y C23 metió en la norma tres de ellas y un trozo de otra.',
        ],
      },
      {
        titulo: 'En Clang todavía hay que pedirla',
        parrafos: [
          'GCC la sigue por defecto desde la versión 15{gcc «C23 Support in GCC»}, mientras que Clang la tiene a medias{clang tabla del principio}, y sin un `-std=c23` compila con la anterior. Para leerla sin pagar se abre [N3220](borradores/n3220).',
        ],
      },
    ],
  },

  borradores: {
    apartados: [
      {
        parrafos: [
          'Cada montón de papel es un borrador, la norma entera con todos los cambios que el comité ha aceptado hasta un día. Se leen porque [la norma](normas) hay que comprársela a ISO, y un borrador que dice casi lo mismo es gratis.',
        ],
      },
      {
        titulo: 'Cuál abrir',
        parrafos: [
          'El propio comité dice qué borrador se parece más a cada edición.{proyectos «Revision of the C standard»} C99 se lee en [N1256](borradores/n1256), que [junta cuatro documentos en uno](caso:tres-correcciones), C11 en [N1570](borradores/n1570), C17 en [N2310](borradores/n2310) y C23 en [N3220](borradores/n3220). El último, [N3998](borradores/n3998), es de una edición que todavía no existe, así que lo que dice puede cambiar.',
        ],
      },
      {
        titulo: 'Por el número no se sabe si es un borrador',
        parrafos: [
          'El número es el orden en que se apuntó en la lista del comité, y nada más. En ella van juntos los borradores de setecientas páginas y las propuestas sueltas, como [la que trajo un operador nuevo](countof/n3369).',
        ],
      },
      {
        titulo: 'Con 166 páginas menos y casi las mismas palabras',
        parrafos: [
          'N1570 tiene 701 páginas y N2310, que vino después, 535, porque en cada una caben 49 renglones donde antes cabían 35. Contando palabras son casi iguales, unas 226 000 y unas 224 000. El que crece es N3220, con 316 000, que lleva ya todo lo que trajo C23.',
        ],
      },
    ],
  },

  'borradores/n1256': {
    apartados: [
      {
        parrafos: [
          'Es [C99](normas/c99) con sus [tres correcciones](normas/correcciones) puestas en su sitio, un solo documento de 552 páginas de septiembre de 2007.{n1256 portada}',
          'Sin él, para leer una regla de C99 habría que tener abiertos cuatro documentos y comprobar en tres de ellos si la frase seguía igual. [Aquí ya está hecho](caso:tres-correcciones).',
        ],
      },
      {
        titulo: 'No sirve para saber qué ponía en 1999',
        parrafos: [
          'Como lleva dentro lo que se cambió hasta 2007, enseña C99 como quedó, y no como salió. En su lista de cosas que se piensan retirar está `gets`{n1256 §7.26.9, párr. 2}, que [se retiró cuatro años después](caso:el-final-de-gets).',
        ],
      },
      {
        titulo: 'En la portada hay una errata',
        parrafos: [
          'El mes está mal escrito, «Septermber», y así se quedó.{n1256 portada} Hasta el texto que corrige las erratas tiene la suya.',
        ],
      },
    ],
  },

  'borradores/n1570': {
    apartados: [
      {
        parrafos: [
          'El último borrador de [C11](normas/c11) antes de publicarla es del 12 de abril de 2011.{n1570 portada} Tiene 701 páginas, y es el que el comité señala como más parecido a esa edición.{proyectos «Revision of the C standard»}',
        ],
      },
      {
        titulo: 'Las marcas del margen no señalan lo nuevo de C11',
        parrafos: [
          'A la derecha de algunos renglones hay señales de que algo cambió, pero la comparación es con el borrador anterior, el N1539, de modo que solo enseñan los últimos retoques.{n1570 portada} Para ver qué trajo C11 respecto a [C99](normas/c99) hay que ir al prólogo, que lo da en una lista.{n1570 prólogo, párr. 6}',
        ],
      },
      {
        titulo: 'Un hueco donde irá la fecha',
        parrafos: [
          'En el apartado de `__STDC_VERSION__` pone `201ymmL`, con letras, porque aún no se sabía en qué mes se aprobaría.{n1570 §6.10.8.1, párr. 1} En la norma publicada son 201112, que es lo que [contesta un compilador](caso:que-numero-contesta), y si copias en un programa lo que pone el borrador, no compila.',
        ],
      },
      {
        titulo: 'El anexo que se puede no hacer',
        parrafos: [
          'Es el K, casi al final, con las funciones que [llegaron de un documento aparte](caso:por-fuera). Estar en la norma no obliga a nadie si la propia norma lo llama opcional, y la biblioteca de C de casi todos los Linux no lo trae.',
        ],
      },
    ],
  },

  'borradores/n2310': {
    apartados: [
      {
        parrafos: [
          'Es de noviembre de 2018 y se escribió para la edición siguiente, la que acabó siendo [C23](normas/c23), pero se usa para leer [C17](normas/c17) porque entonces casi no se había cambiado nada.{proyectos «Revision of the C standard»}',
        ],
      },
      {
        titulo: 'Leyendo lo tachado sale C17',
        parrafos: [
          'Lo que se ha quitado sigue ahí, tachado, y lo que se ha añadido va subrayado{n2310 portada}, así que hay que leer lo primero y saltarse lo segundo. En el prólogo se ve bien, porque «cuarta edición» está tachado y al lado pone «quinta».{n2310 prólogo, párr. 7}',
        ],
      },
      {
        titulo: 'La regla que `area(3, 4)` se salta',
        parrafos: [
          'El apartado de las llamadas dice que, si la función se declaró con un prototipo, tiene que haber tantos argumentos como parámetros.{n2310 §6.5.2.2, párr. 2} `int area();` no es un prototipo, así que esa regla no le toca y [el compilador puede callarse](caso:dos-argumentos-de-mas). GCC 15.2 se calla, y Clang 21, sin estar obligado, avisa de que en C23 no valdrá.',
          'La llamada está mal igualmente, porque unos párrafos más abajo se dice que, si los números no coinciden, lo que ocurra ya no lo define nadie.{n2310 §6.5.2.2, párr. 6}',
        ],
      },
    ],
  },

  'borradores/n3220': {
    apartados: [
      {
        parrafos: [
          'Con este se lee [C23](normas/c23) sin pagar. Es el primer borrador de la edición de después, y se hizo cuando de C23 solo se había tocado una cosa, una nota al pie del anexo K, donde ponía «reservado» y pone «posiblemente reservado».{n3220 portada, p. i}',
        ],
      },
      {
        titulo: 'El anexo M cuenta lo que cambió en cada edición',
        parrafos: [
          'De las 759 páginas, el lenguaje va de la 35 a la 190, y la biblioteca, de la 191 a la 459. Lo demás son anexos y el índice. Un buen sitio para empezar es el M, en la 674.',
        ],
      },
      {
        titulo: 'Los apartados cambian de número',
        parrafos: [
          'Las llamadas a funciones están aquí en el §6.5.3.3, y en [N2310](borradores/n2310) estaban en el §6.5.2.2, así que al citar una regla hay que decir de qué documento se ha sacado, o quien la busque acabará leyendo otra.',
        ],
      },
      {
        titulo: 'Los paréntesis vacíos ya dicen algo',
        parrafos: [
          'Una frase nueva dice que una declaración con los paréntesis vacíos vale lo mismo que si entre ellos pusiera `void`.{n3220 anexo M.2} Con eso, [35 años después](caso:dos-argumentos-de-mas), `area(3, 4)` deja de compilar.',
        ],
      },
    ],
  },

  'borradores/n3998': {
    apartados: [
      {
        parrafos: [
          'Así estaba la edición siguiente el 21 de octubre de 2026.{n3998 portada, p. i} Todavía no tiene año, y mientras tanto se la llama C2y.',
        ],
      },
      {
        titulo: 'Las primeras páginas son un diario',
        parrafos: [
          'Van contando qué se aprobó en cada reunión. En la de Minneapolis, del otoño de 2024, entra [un operador para contar los elementos de un array](countof/n3369), y en la de Graz, en febrero de 2025, [le cambian el nombre](countof/n3469).{n3998 portada, pp. ii y iii} A ese operador se le puede [seguir de la propuesta al compilador](caso:un-operador).',
        ],
      },
      {
        titulo: 'Los compiladores trabajan con este texto',
        parrafos: [
          'Sin un texto común, cada equipo programaría la versión de la propuesta que tuviera a mano. GCC y Clang publican cada uno una tabla con lo que ya han hecho de él.{gcc «C2y Support in GCC»}{clang «C2y implementation status»}',
        ],
      },
      {
        titulo: 'Nada de esto está cerrado',
        parrafos: [
          'Lo que hoy pone aquí se puede quitar mañana, y ni siquiera está el número, porque donde irán las cifras pone `202ymmL`.{n3998 §6.10.10.2, párr. 1} Si se lo preguntas a los compiladores, [contesta cada uno una cosa](caso:que-numero-contesta), 202500 GCC 15.2 y 202400 Clang 21, y lo único que quiere decir es «más nuevo que C23».',
        ],
      },
    ],
  },

  aparte: {
    apartados: [
      {
        parrafos: [
          'Las fichas de esta tira son documentos que también publica ISO y que no son ediciones de C. Cada uno explica una sola idea con tanto detalle como la norma, y quien quiera la programa.',
        ],
      },
      {
        titulo: 'Lo que entra en la norma cuesta sacarlo',
        parrafos: [
          'En cuanto algo está en la norma lo tienen que hacer todos los compiladores. Quitar [los paréntesis vacíos](caso:dos-argumentos-de-mas) costó 35 años, así que con lo que casi nadie ha usado todavía conviene probar antes.',
        ],
      },
      {
        titulo: 'Unos entran y otros se quedan esperando',
        parrafos: [
          '[Las funciones que reciben el tamaño del destino](aparte/tr24731) entraron en C11 como algo que se puede no hacer, y [la coma flotante](aparte/ts18661), casi entera en C23, y puedes ver [los dos caminos](caso:por-fuera). De [la procedencia de los punteros](aparte/ts6010) y de [`_Defer`](aparte/ts25755) no se sabe, porque [siguen esperando](caso:los-que-esperan).',
        ],
      },
      {
        titulo: 'TR hasta 2010, y TS desde 2013',
        parrafos: [
          'Los de antes se llaman informes técnicos, *technical report*, y los de ahora, especificaciones técnicas, *technical specification*.{proyectos «Milestones»}',
        ],
      },
    ],
  },

  'aparte/tr24731': {
    apartados: [
      {
        parrafos: [
          'Este informe de 2007 trae otra versión de las funciones que copian texto, que se distinguen por el `_s` del final y reciben un dato más, cuánto cabe en el destino.{proyectos «TR 24731-1»}',
        ],
      },
      {
        titulo: 'Un byte que cae fuera',
        parrafos: [
          '`strcpy(d, "hola")` escribe 5 bytes, las cuatro letras y el cero que marca el final, quepan o no. Si `d` tiene 4, el quinto cae encima de lo que haya detrás.',
          'A `strcpy_s(d, 4, "hola")` se le dice que caben 4, y como la función ve que no bastan, deja `d` como un texto vacío{n1570 §K.3.7.1.3, párr. 3} y devuelve un número distinto de cero para que lo sepas.{n1570 §K.3.7.1.3, párr. 6}',
        ],
      },
      {
        titulo: 'Casi ningún Linux las trae',
        parrafos: [
          'Entraron en [C11](normas/c11) por el anexo K, que es opcional, y [ahí se acabó el viaje](caso:por-fuera), porque la biblioteca de C que llevan casi todos no las tiene. Quien quiera usarlas tiene que preguntar antes si está definido `__STDC_LIB_EXT1__`.{n1570 §6.10.8.3, párr. 1}',
        ],
      },
      {
        titulo: 'Hay otra que avisa de que no ha cabido',
        parrafos: [
          '`snprintf(d, 4, "%s", "hola")`, que está en la norma desde C99{n1570 prólogo, párr. 7}, deja «hol» con su cero y devuelve 4, las letras que habría escrito con sitio de sobra. Como 4 no es menor que lo que cabía, sabes que se ha cortado.',
        ],
      },
    ],
  },

  'aparte/ts18661': {
    apartados: [
      {
        parrafos: [
          'Son cinco partes sobre cómo hace C las cuentas con decimales, publicadas entre 2014 y 2016{proyectos «TS 18661»}, y en el dibujo están apiladas, una por parte.',
        ],
      },
      {
        titulo: 'Dos normas que iban a distinto paso',
        parrafos: [
          'Los números con decimales tienen su propia norma, que escriben otras personas y que también tiene ediciones. C se había quedado atrás, porque [C11](normas/c11), de 2011, remitía todavía a la de 1985.{n1570 §F.1, párr. 1} Estas partes lo pusieron al día, y [C23](normas/c23) remite ya a la de 2020.{n3220 §2, párr. 6}',
        ],
      },
      {
        titulo: 'El 0,1 que sí es 0,1',
        parrafos: [
          'Un `double` se apunta en potencias de 2, y la décima necesitaría así una fila de cifras que no se acaba nunca. Se queda con la más parecida, y por eso `0.1 + 0.2 == 0.3` es falso.',
          'La segunda parte trae tipos que se apuntan en potencias de 10, como `_Decimal64`, en los que 0,1 es exacto y `0.1dd + 0.2dd == 0.3dd` es verdadero.',
        ],
      },
      {
        titulo: 'Un compilador puede venir sin los decimales',
        parrafos: [
          'C23 adoptó tres partes enteras y [un trozo de la cuarta](caso:por-fuera).{proyectos «TS 18661»} Los tipos decimales entraron como opcionales{n3220 §6.2.5, párr. 13}, y se nota, porque GCC 15.2 compila esa suma y Clang 21 dice que no admite el tipo.',
        ],
      },
    ],
  },

  'aparte/ts6010': {
    apartados: [
      {
        parrafos: [
          'Un puntero guarda una dirección, que es un número, y este documento de mayo de 2025 contesta a si con el número basta.{proyectos «TS 6010»} No basta, porque también cuenta de qué variable salió, y a eso lo llama procedencia, *provenance*.{ts6010 §4, párr. 3}',
        ],
      },
      {
        titulo: 'La misma dirección y dos respuestas',
        parrafos: [
          'Pon dos variables seguidas en la memoria, `x` y detrás `y`. El sitio que hay justo después de `x`, `&x + 1`, es entonces la dirección de `y`, y si escribes ahí con ese puntero parece que tendría que cambiar `y`.',
          'No está permitido. El puntero salió de `x` y solo sirve para `x`, aunque el número sea el mismo que el de `&y`.',
        ],
      },
      {
        titulo: 'El compilador se ahorra volver a leer `y`',
        parrafos: [
          'Si con un puntero de `x` nadie puede tocar `y`, su valor puede quedarse en un registro. Varios compiladores ya lo hacían así, y en 2004 el comité había dado por buena la idea al contestar a una consulta, pero en ningún sitio ponía cómo funcionaba.{ts6010 §1, párr. 1}',
        ],
      },
      {
        titulo: 'Se lee con C17 al lado',
        parrafos: [
          'Es una lista de cambios sobre [C17](normas/c17), del estilo de «en este párrafo, cambia esta frase por esta otra».{ts6010 §2, párr. 1} Como [C23](normas/c23) salió unos meses antes, no lo lleva, y [sigue fuera](caso:los-que-esperan).',
        ],
      },
    ],
  },

  'aparte/ts25755': {
    apartados: [
      {
        parrafos: [
          'Propone una palabra nueva, `_Defer`, para dejar escrito al principio lo que hay que hacer al salir. Es de 2026 y todavía es un borrador.{proyectos «TS 25755»}',
        ],
      },
      {
        titulo: 'El `return` que se añadió después',
        parrafos: [
          'Una función abre un archivo y tiene que cerrarlo antes de acabar. Con cinco `return` hay que cerrarlo en cinco sitios, y el que se añade un año después es el que se olvida.',
          'Escribiendo `_Defer fclose(f);` justo detrás de abrirlo, se cierra al salir del bloque, sea por el final, por un `return` o por un `break`.{ts25755 §6.4, párr. 4}',
        ],
      },
      {
        titulo: 'El último `_Defer` se hace primero',
        parrafos: [
          'Si hay varios, se va del último al primero{ts25755 §6.4, párr. 5}, que viene bien cuando lo segundo que abriste necesita lo primero.',
          'Lo que devuelve la función se calcula antes{ts25755 §6.4, párr. 4}, así que con `int r = 4; _Defer { r = 5; } return r;` devuelve 4, aunque justo después `r` pase a valer 5.',
        ],
      },
      {
        titulo: 'Hoy no compila',
        parrafos: [
          'El documento está escrito como un añadido a [C23](normas/c23), y mientras [ninguna edición lo lleve](caso:los-que-esperan), GCC 15.2 y Clang 21 toman `_Defer` por un nombre sin declarar.',
        ],
      },
    ],
  },

  countof: {
    apartados: [
      {
        parrafos: [
          'La tira de abajo es el trozo de la de arriba marcado con el mismo color, los años 2025 y 2026, diez veces más grande. Las cuatro fichas son las paradas de un operador, `_Countof`, desde que se propuso hasta que se pudo usar.',
        ],
      },
      {
        titulo: 'Dividir cuenta mal dentro de una función',
        parrafos: [
          'Un array de 7 enteros ocupa 28 bytes, y como cada entero ocupa 4, siempre se ha contado dividiendo, `sizeof v / sizeof v[0]`, y salen 7.',
          'Dentro de una función que recibe ese array, la misma cuenta da 2, porque allí `v` es un puntero, que ocupa 8 bytes, y 8 entre 4 son 2. El programa compila y cuenta mal. `_Countof(v)` solo admite arrays, y con el puntero no compila.{n3998 §6.5.4.5, párr. 1}',
        ],
      },
      {
        titulo: 'Dos paradas de papel y dos programas',
        parrafos: [
          'El comité [acepta el operador](countof/n3369), meses después [le cambia el nombre](countof/n3469), y luego lo programan [Clang](countof/clang21) y [GCC](countof/gcc16), cada uno cuando puede. [Se ve parada a parada](caso:un-operador).',
          'En una norma publicada todavía no está, así que si lo usas, tu programa necesita un compilador muy reciente.',
        ],
      },
    ],
  },

  'countof/n3369': {
    apartados: [
      {
        parrafos: [
          'Una propuesta le dice al comité qué frases de la norma habría que cambiar, y por qué. Esta añade un operador que cuenta los elementos de un array, y se aceptó en la reunión de Minneapolis, en el otoño de 2024.{n3998 portada, p. ii}',
        ],
      },
      {
        titulo: 'Un nombre raro a propósito',
        parrafos: [
          'Se llamaba `_Lengthof`. Los nombres que empiezan por un guion bajo y una mayúscula están reservados para el lenguaje y los compiladores{n3220 §6.4.2.1, párr. 7}, y como ningún programa bien escrito tiene una variable que se llame así, la palabra nueva no estropea ninguno. Con `lengthof` a secas dejaría de compilar todo el que ya la usara.',
        ],
      },
      {
        titulo: 'Que la acepten no la da por terminada',
        parrafos: [
          'Sus frases entran en el borrador siguiente, y los compiladores pueden empezar a programarla, pero todavía puede cambiar. A los pocos meses, [otra propuesta](countof/n3469) le [cambió el nombre](caso:un-operador).',
        ],
      },
    ],
  },

  'countof/n3469': {
    apartados: [
      {
        parrafos: [
          'Con esta propuesta, aceptada en Graz en febrero de 2025, `_Lengthof` pasó a llamarse `_Countof`.{n3998 portada, p. iii}',
        ],
      },
      {
        titulo: 'Una encuesta para elegir una palabra',
        parrafos: [
          'Se titula «Big Array Size Survey», la gran encuesta del tamaño de los arrays.{n3998 portada, p. iii} En C, longitud ya quería decir otra cosa, porque `strlen` da la de un texto sin contar el cero del final. Con `char s[] = "hola";` contesta 4, mientras que el array tiene 5 elementos y `_Countof(s)` da 5.',
        ],
      },
      {
        titulo: 'La forma corta',
        parrafos: [
          'Si incluyes `<stdcountof.h>` puedes escribir `countof`, sin guion ni mayúscula{n3998 §7.21, párr. 2}, y quien no la incluya puede seguir teniendo una variable con ese nombre. Con `_Bool` y `bool` se había hecho lo mismo en [C99](normas/c99).{n1570 prólogo, párr. 7}',
        ],
      },
      {
        titulo: 'Del nombre viejo no queda nada',
        parrafos: [
          '[Clang 21](countof/clang21) solo conoce el nuevo, y si escribes `_Lengthof` contesta que no está declarado. [Entre los dos nombres](caso:un-operador) pasaron unos meses, y nadie llegó a publicar un compilador con el primero.',
        ],
      },
    ],
  },

  'countof/clang21': {
    apartados: [
      {
        parrafos: [
          'Clang 21 es la primera versión que entiende `_Countof`{clang «C2y implementation status»}, y su ficha es de metal porque, de las paradas de esta tira, es la primera que se puede ejecutar.',
        ],
      },
      {
        titulo: 'Con un puntero se niega',
        parrafos: [
          "Para eso se inventó. En una función que recibe `int notas[7]`, `_Countof(notas)` da el error `requires an argument of array type; 'int *' invalid`. El 7 que hay entre los corchetes no cuenta, porque en C un parámetro escrito como un array es un puntero.",
        ],
      },
      {
        titulo: 'Lo acepta hasta donde no toca',
        parrafos: [
          'Compilando con `-std=c23`, que no tiene este operador, no dice nada, así que no te fíes de que algo compile para saber si está en la edición que has pedido. Con `-pedantic-errors` se pone serio y contesta que es una extensión de C2y.',
        ],
      },
      {
        titulo: 'En los bucles con nombre llegó antes GCC',
        parrafos: [
          'En esto Clang [llegó antes que GCC](caso:un-operador), pero los bucles con nombre los tiene [GCC](countof/gcc16) desde la versión 15, y Clang, desde la 22.{gcc «Named loops»}{clang «Named loops, v3»}',
        ],
      },
    ],
  },

  'countof/gcc16': {
    apartados: [
      {
        parrafos: [
          'El operador llega a GCC en esta versión, ya con [el nombre nuevo](countof/n3469).{gcc «_Countof»} En la 15.2 no está.',
        ],
      },
      {
        titulo: 'Un número que no contesta lo que quieres saber',
        parrafos: [
          'Con `-std=c2y`, GCC 15.2 dice que su edición es la 202500. Suena a que lo tiene todo, y sin embargo le falta `_Countof`, porque ese número solo quiere decir que está siguiendo [el borrador](borradores/n3998). Qué partes ha hecho hay que mirarlo en su tabla.',
        ],
      },
      {
        titulo: 'Preguntar por la cabecera sí funciona',
        parrafos: [
          '`__has_include(<stdcountof.h>)` vale 1 si está, y como [Clang 21](countof/clang21) contesta que sí y GCC 15.2 que no, el programa puede contar dividiendo donde no haya otro remedio.',
        ],
      },
      {
        titulo: 'Solo falta la norma',
        parrafos: [
          'Con los dos compiladores listos, queda [que la lleve una edición](caso:un-operador). En [C23](normas/c23) no está, y la siguiente no tiene fecha.',
        ],
      },
    ],
  },

  programa: {
    apartados: [
      {
        parrafos: [
          'La ficha oscura es un trozo de programa, como se vería en una pantalla. En su esquina está quieta, pero en cuanto eliges un caso se va de edición en edición, y debajo del código pone lo que cada una dice de él.',
        ],
      },
      {
        titulo: 'Nadie ha dicho si `area` quería dos números',
        parrafos: [
          'El primer renglón, `int area();`, dice que hay una función llamada `area` y que devuelve un entero, pero no dice qué recibe. El segundo, `area(3, 4)`, la llama y le da un 3 y un 4.',
        ],
      },
      {
        titulo: 'Con una edición más nueva puede dejar de valer',
        parrafos: [
          'Puede que algo que se dejaba pasar [sea ahora un error](caso:dos-argumentos-de-mas), como en este, o que use [una función que ya no está](caso:el-final-de-gets). Lo peor es que siga siendo correcto y [dé otro resultado](caso:una-linea-y-dos-cuentas), porque de eso no avisa nadie.',
        ],
      },
      {
        titulo: 'Con una más vieja, el mensaje despista',
        parrafos: [
          'El programa puede usar algo que allí todavía no existe, y como el compilador no sabe de qué edición viene, toma la palabra nueva por un nombre tuyo. Ante `constexpr int LADOS = 3;` y con `-std=c17`, GCC 15.2 contesta que [falta un punto y coma](caso:con-una-edicion-de-antes), y Clang 21, que no conoce ese tipo.',
          'Si una línea que has copiado no compila y no le ves nada raro, mira primero qué edición llevas puesta.',
        ],
      },
      {
        titulo: 'La edición se escribe en la orden',
        parrafos: [
          'Con `gcc -std=c17 area.c` la eliges tú. Si no la dices manda la que traiga el compilador, y puede cambiar al actualizarlo. GCC 14 seguía [C17](normas/c17) y GCC 15 sigue [C23](normas/c23), así que este mismo archivo compila con el primero y con el segundo no.{gcc «C17 Support in GCC»}',
        ],
      },
    ],
  },
};
