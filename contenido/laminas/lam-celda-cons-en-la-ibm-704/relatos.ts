/**
 * Lo que se lee de cada pieza. Las direcciones son las del dibujo, y las cuentas de los ciclos salen de sus ocho celdas:
 * las que se marcan más las que se recorren, entre las que vuelven.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  articulo: '05-1960-mccarthy-recursive-functions-symbolic-expressions',
  historia: '05-1979-mccarthy-hopl1-history-of-lisp',
  fortran: '05-1957-backus-fortran-automatic-coding-system',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  palabra: {
    apartados: [
      {
        parrafos: [
          'La memoria de la IBM 704 es una fila de palabras de 36 bits, y cada una tiene un número, que es su dirección.{historia p. 4} La de arriba es una de las ocho de abajo vista de cerca, con un vaso por bit. Los llenos son los unos, y cada tres bits se leen como una cifra.',
          'Una dirección mide 15 bits, así que en una palabra caben dos y sobran seis, y todo lo que se ve aquí sale de esa cuenta.',
        ],
      },
      {
        titulo: 'Para qué se quieren dos direcciones',
        parrafos: [
          'Un array de FORTRAN está en palabras seguidas, y su tamaño se decide al escribir el programa. Con frases o con fórmulas no se puede hacer eso, porque no se sabe de antemano cuánto mide cada una ni cuántas habrá.{articulo §4.a, p. 25}',
          'La solución es no ponerlas seguidas. En una palabra se escribe dónde está [un elemento](direccion) y dónde está [lo que viene detrás](decremento), que así puede caer en cualquier sitio de la memoria. A una palabra que se usa de esta manera se le llama celda.',
        ],
      },
      {
        titulo: 'Ir derecho a uno ya no se puede',
        parrafos: [
          'Tres elementos son tres palabras, las mismas que en un array con uno en cada palabra. Pero la C está en la última celda, y como para saber cuál es hay que haber leído las dos de antes, sacarla cuesta [tres lecturas](caso:llegar-a-la-c). Para el elemento mil, mil.',
        ],
      },
      {
        titulo: 'Con una sola dirección en cada palabra',
        parrafos: [
          'La celda ocuparía dos, una para el elemento y otra para lo que viene detrás. Sacar el elemento y pasar al siguiente costaría entonces dos lecturas, y así es una.',
        ],
      },
    ],
  },

  direccion: {
    apartados: [
      {
        parrafos: [
          'Los quince bits de la derecha dicen dónde está el primer elemento de la lista. En la palabra de arriba pone 01427, que es la [ficha](atomos) de la D.',
          'Es lo que da `CAR`. El nombre son las siglas de «contenido de la parte de dirección del registro número tal», en inglés *Contents of the Address part of Register number*, porque McCarthy llama registro a cualquier palabra de la memoria.{historia p. 4}',
        ],
      },
      {
        titulo: 'Una instrucción lo deja en su sitio',
        parrafos: [
          'Si la dirección de la celda está en el registro índice `i`, basta con `CLA 0,i`. La palabra entera viene al acumulador, y el elemento queda en el trozo de la derecha, que es donde lo va a buscar quien lo ha pedido.{articulo §4.d, p. 28}',
        ],
      },
      {
        titulo: 'Una lista dentro de otra',
        parrafos: [
          'Aquí cabe la dirección de cualquier palabra, y la de otra celda también vale. [Con `(A B C)` de primer elemento](caso:una-lista-dentro) sale `((A B C))`, que solo tiene uno, y así se mete una frase dentro de otra tantas veces como haga falta.',
          'Para saber si lo que hay es un átomo o una lista se mira a dónde lleva. La primera palabra de la ficha de un átomo tiene en este mismo trozo una constante que no es la dirección de nada, y `ATOM` comprueba si está.{articulo §4.a y §4.d, pp. 23, 27 y 28}',
        ],
      },
      {
        titulo: 'Sin elementos, solo se puede contar',
        parrafos: [
          'Quita de las celdas este trozo y seguirán enganchadas una detrás de otra, pero ninguna dirá qué guarda. De `(A B C)` se sabría que son tres, y nada más.',
        ],
      },
    ],
  },

  decremento: {
    apartados: [
      {
        parrafos: [
          'La otra dirección que cabe en la palabra es la de la celda siguiente. En la de arriba pone 77662, que es la [celda de B](celda-b).',
          'Es lo que da `CDR`, la lista sin su primer elemento. El `CDR` de `(D B C)` es `(B C)`, que no hay que construir porque ya estaba, y lo que se obtiene es la dirección de su primera celda.',
        ],
      },
      {
        titulo: 'Un nombre raro para el resto de una lista',
        parrafos: [
          'Es el que tenía este trozo en las instrucciones de la 704. Cuando una cambiaba un registro índice, para dar otra vuelta a un bucle, el decremento era cuánto lo cambiaba.{fortran p. 194} Por eso había órdenes que llevaban estos quince bits a un registro índice y los traían, y otras iguales para la [dirección](direccion).{historia p. 4}',
          'Con esas órdenes los dos trozos se leían sin tener que separarlos antes del resto, y McCarthy reconoce que un hecho tan vulgar como ese animó a tener `CAR` y `CDR` como dos operaciones distintas.{historia p. 4}',
        ],
      },
      {
        titulo: 'Al tercero se llega por el segundo',
        parrafos: [
          '`(CAR (CDR (CDR X)))` es el tercer elemento. [Cada `CDR` avanza una celda](caso:llegar-a-la-c), y no hay manera de saltarse ninguna, porque la dirección de la tercera solo está escrita en la segunda.',
        ],
      },
      {
        titulo: 'Si detrás no hay otra celda',
        parrafos: [
          'Lo normal es que ponga `NIL`, y entonces [no hay más](celda-c). Pero puede haber también un átomo cualquiera. Una celda con la A en una mitad y la B en la otra es una pareja, y se escribe `(A . B)`, con un punto en medio.{articulo §3.a, p. 9}',
        ],
      },
    ],
  },

  'celda-a': {
    apartados: [
      {
        parrafos: [
          '`(A B C)` empieza en la palabra 77660, y ese número es todo lo que hace falta para tener la lista. No hay otra cabecera, ni está apuntado en ninguna parte cuántos elementos son.',
          'En la mitad derecha lleva la [ficha](atomos) de la A y en la izquierda 77662, que es la [celda de B](celda-b). La que está justo al lado en la memoria es la de la C, pero eso da igual, porque el orden de la lista es el de los hilos.',
        ],
      },
      {
        titulo: 'Cada celda es el principio de una lista',
        parrafos: [
          '77660 es `(A B C)`, 77662 es `(B C)` y 77661 es `(C)`. Quien tenga cualquiera de esos tres números tiene una lista completa, y no puede saber si delante hay algo.',
          'Para poner la lista entera dentro de otra [basta también con el número de esta](caso:una-lista-dentro).',
        ],
      },
      {
        titulo: 'Una celda abandonada no cambia',
        parrafos: [
          'Sobra cuando no la señala nadie. A esta solo la señala un [registro base](registros-base), así que sobra en cuanto [en ese registro se escribe otra cosa](caso:un-ciclo), y ella no se entera. Sigue con su A y con su 77662 hasta que alguien vuelva a cogerla.',
        ],
      },
    ],
  },

  'celda-b': {
    apartados: [
      {
        parrafos: [
          'La B es la segunda de `(A B C)` y también la segunda de `(D B C)`, y por eso a su celda le llegan dos hilos, uno desde la [de A](celda-a) y otro desde la [de D](celda-d).',
        ],
      },
      {
        titulo: 'Compartir no se nota',
        parrafos: [
          'Quien usa una de las dos listas no puede saber que la otra existe. Si la B y la C estuvieran repetidas, el programa imprimiría lo mismo, y solo cambiarían el tiempo y el sitio.{articulo §4.a, p. 24} Aquí hay dos listas de tres elementos en cuatro celdas, y sin compartir serían seis.',
        ],
      },
      {
        titulo: 'Hasta que alguien borra',
        parrafos: [
          'Pon que el programa ya no quiere `(A B C)` y [devuelve sus tres celdas](caso:a-mano) para volver a usarlas. Como esta era una de ellas, en cuanto se escriba algo encima `(D B C)` pasará a ser otra lista, y nadie habrá tocado la celda de D.',
          'Quien borra no puede evitarlo mirando la celda, porque en ella no pone cuántos la usan. En IPL y en la biblioteca de listas de IBM, los dos sistemas de entonces, borrar era cosa de quien programaba.{historia pp. 5 y 8}',
        ],
      },
      {
        titulo: 'Contar quién la usa, o no borrar nunca',
        parrafos: [
          'Se puede apuntar en cada celda [cuántas la señalan](caso:llevar-la-cuenta), y no soltarla hasta que no quede ninguna. También se puede prohibir que nadie borre, y de vez en cuando [buscar a cuáles ya no se llega](caso:un-ciclo). Lisp se quedó con esto último.',
        ],
      },
    ],
  },

  'celda-c': {
    apartados: [
      {
        parrafos: [
          'La lista acaba en esta. Su elemento es la C, y en el [decremento](decremento), donde tendría que estar la celda siguiente, pone `NIL`, que quiere decir que no hay más.{articulo §4.a, p. 24}',
          '`NIL` por sí solo es la lista vacía, que no ocupa ninguna celda y es lo que da el `CDR` de esta.',
        ],
      },
      {
        titulo: 'Un cero con dos trabajos',
        parrafos: [
          'En la 704, `NIL` era la dirección 0, y ese mismo cero servía además para decir «falso». McCarthy contó en 1979 que se decidió a la ligera, y que darle un significado especial a la dirección 0 trajo problemas en todas las versiones que siguieron.{historia p. 10}',
        ],
      },
      {
        titulo: 'Morderse la cola',
        parrafos: [
          'Pon aquí la dirección de la [celda de A](celda-a) y [detrás de la C vendrá otra vez la A](caso:la-ultima-a-la-primera). Imprimir esa lista sería no parar nunca, y es una de las razones por las que el artículo la prohíbe.{articulo §4.a, pp. 23 a 25}',
          'Con `CONS` no hay peligro, porque solo escribe en la celda que acaba de coger, y lo que escribe son direcciones de cosas que ya existían, así que ninguna puede llevar a la nueva. Para cerrar el círculo hay que cambiar una celda vieja, y Lisp acabó teniendo una operación que lo hace, `RPLACD`.{historia p. 10}',
        ],
      },
    ],
  },

  atomos: {
    apartados: [
      {
        parrafos: [
          'Un átomo es una palabra del programa, como `A`, `PLUS` o `MANZANA`, y cada una tiene su ficha, que es a donde van los hilos de delante. Aquí la ficha es una placa con la letra y su dirección. En la máquina es otra lista, con una señal en la primera palabra para que se sepa que es un átomo.{articulo §4.a, p. 23}',
        ],
      },
      {
        titulo: 'Qué se apunta en la ficha',
        parrafos: [
          'Está su nombre escrito letra a letra, y puede estar también el número que vale, o dónde empieza la rutina si es el nombre de una función.{articulo §4.b, p. 25} Como cada letra son seis bits, en una palabra de la memoria caben seis letras. `DIFFERENTIATE` tiene trece y gasta tres palabras: `DIFFER`, `ENTIAT` y `E`.{articulo §4.b, p. 26}',
        ],
      },
      {
        titulo: 'Dos veces la misma B',
        parrafos: [
          'Cuando el programa lee una B, busca si ya tiene su ficha, y si la tiene usa esa en lugar de hacer otra. [En `(B B C)`](caso:otra-b-delante) hay por eso dos celdas que llevan a la misma placa.',
          'Con esto se ahorra sitio y sale muy barata una pregunta. Para saber si dos átomos son iguales, `EQ` compara dos direcciones, y tarda lo mismo con `B` que con `DIFFERENTIATE`.{articulo §4.d, p. 28}',
        ],
      },
      {
        titulo: 'Con las listas no vale',
        parrafos: [
          'Si `(A B)` se construye dos veces, hay cuatro celdas, y aunque las dos listas digan lo mismo sus direcciones no coinciden. Para compararlas hay que recorrerlas enteras. En el artículo, `EQ` solo está definida para átomos.{articulo §3.c, p. 10}',
        ],
      },
    ],
  },

  'celda-d': {
    apartados: [
      {
        parrafos: ['Es la que está ampliada al fondo, y la que pone la D delante de `(B C)`.'],
      },
      {
        titulo: 'El número que devuelve `CONS` ya es la lista',
        parrafos: [
          '[Coge una celda libre](caso:un-cons), escribe en la [dirección](direccion) la ficha de la D y en el [decremento](decremento), la [celda de B](celda-b), y devuelve dónde está la celda nueva. Con ese número, 77663, ya se tiene `(D B C)`.{articulo §4.d, p. 28}',
          'Al principio no devolvía nada, porque McCarthy lo pensó como una subrutina que rellenaba una palabra. En IBM, Gelernter y Gerberich vieron que tenía que dar la dirección, para poder escribir un `CONS` dentro de otro.{historia pp. 4 y 5}',
        ],
      },
      {
        titulo: 'Poner algo delante cuesta una celda',
        parrafos: [
          'Habría costado lo mismo si detrás hubiera tres mil elementos, porque `CONS` no lee ni copia nada de lo que señala. Tampoco mira si en algún sitio hay ya una celda igual. Podría haberla, pero buscarla llevaría mucho más que hacer otra.{articulo §4.d, p. 28}',
        ],
      },
      {
        titulo: 'Ponerlo detrás, copiar la lista entera',
        parrafos: [
          'Prueba a poner una E al final de `(A B C)`. Habría que cambiar el `NIL` de la [celda de C](celda-c), y como esa celda es también de la lista de la D, en ella aparecería una E que nadie le ha puesto. Para no estropearla se copian las tres y se hace una más. Son cuatro celdas, y con tres mil elementos, tres mil una.',
        ],
      },
    ],
  },

  free: {
    apartados: [
      {
        parrafos: [
          'En un sitio fijo del programa pone dónde está la primera celda que no usa nadie. En el dibujo es la 77664.{articulo §4.c, p. 26}',
          'De aquí ha salido la [celda de D](celda-d). [`CONS` lee FREE, se lleva esa celda](caso:un-cons) y escribe en FREE la que venía detrás, que está en el decremento de la que se ha llevado. Como no busca nada, le cuesta lo mismo con ocho celdas que con quince mil.',
        ],
      },
      {
        titulo: 'Cuando hay un cero',
        parrafos: [
          'Quiere decir que no quedan. En vez de dar un error, `CONS` [pone en marcha la recuperación](caso:un-ciclo), que busca celdas que ya no use nadie, y después sigue con lo suyo.{articulo §4.c y §4.d, pp. 27 y 28} Quien lo ha llamado solo nota la espera, que en 1960 era de varios segundos.{articulo §4.c, p. 27}',
          'Si la recuperación [encuentra una sola](caso:casi-todo-en-uso), el `CONS` siguiente vuelve a encontrarse un cero. Si no encuentra ninguna, el programa no puede seguir.',
        ],
      },
      {
        titulo: 'Una celda libre no se conoce a simple vista',
        parrafos: [
          'La de A tiene el mismo aspecto cuando la usan que cuando [la han abandonado](celda-a). Por eso hace falta tener apuntado en algún sitio dónde están las que sobran, o habría que averiguarlo en cada `CONS`.',
        ],
      },
    ],
  },

  'registros-base': {
    apartados: [
      {
        parrafos: [
          'El programa tiene en unos cuantos sitios fijos las direcciones de las listas que está usando.{articulo §4.c, p. 26} En el dibujo son dos, uno con `(A B C)` y otro con `(D B C)`.',
        ],
      },
      {
        titulo: 'Lo que no cuelga de aquí ya no existe',
        parrafos: [
          'Nadie puede leer una celda sin saber dónde está, y las direcciones que conoce un programa son estas y las que vaya encontrando con `CAR` y `CDR` a partir de ellas. Si a una celda no se llega por ningún camino, da igual lo que tenga dentro.{articulo §4.c, pp. 26 y 27}',
          'Esa es la idea de la recuperación. En vez de preguntar en cada momento si una celda sobra, espera a que [FREE](free) se quede a cero y entonces [parte de aquí](caso:un-ciclo). Lo que encuentra se está usando, y todo lo demás se puede volver a dar.',
        ],
      },
      {
        titulo: 'Soltar una lista es escribir otra cosa',
        parrafos: [
          'Para dejar `(A B C)` basta con cambiar el primero. No se devuelve ninguna celda ni se apunta que hay tres menos en uso, que además no serían tres, porque a la de B y a la de C [se llega todavía desde la D](celda-b).',
        ],
      },
      {
        titulo: 'Si la recuperación no sabe de uno',
        parrafos: [
          'Pon que el programa guarda la dirección de una lista en un sitio que la recuperación no mira. Las celdas de esa lista no se encontrarían, volverían a darse y se escribiría encima de ellas mientras se están usando, igual que [al borrar a mano](caso:a-mano).',
        ],
      },
    ],
  },

  prefijo: {
    apartados: [
      {
        parrafos: [
          'De los tres primeros bits de la palabra, el de más a la izquierda es el signo. Para la lista no hacen falta, y Lisp dejó de contar con ellos. Hubo una operación `CPR` que los sacaba, y se abandonó.{historia pp. 4 y 8}',
          'Uno de los tres sirvió para otra cosa. Cuando la recuperación llega a una celda desde los [registros base](registros-base) tiene que dejar dicho que esa se está usando, y para eso [le cambia el signo](caso:un-ciclo).{articulo §4.c, p. 27} En las celdas pequeñas es el vaso redondo. En la grande se lee un 4, que es el signo a uno y los otros dos bits a cero.',
        ],
      },
      {
        titulo: 'También dice por dónde se ha pasado ya',
        parrafos: [
          'Si al seguir un camino se llega a una celda marcada, no se sigue, porque lo que hay detrás ya se ha visto desde otro sitio. Con dos listas que comparten el final se ahorra andarlo dos veces, y con una que [se muerde la cola](caso:la-ultima-a-la-primera) es lo que hace que se acabe.',
        ],
      },
      {
        titulo: 'Un bit que nadie usaba',
        parrafos: [
          'Marcar aquí no gasta memoria. En una tabla aparte, con un bit para cada una de las 15 000 celdas que tenía el primer Lisp,{articulo §4.c, p. 26} habrían sido 417 palabras menos para listas.',
        ],
      },
    ],
  },

  libres: {
    apartados: [
      {
        parrafos: [
          'Las celdas que sobran están enganchadas una a otra por el decremento, y la última lleva `NIL`, como en cualquier lista. No hace falta un sitio aparte para saber cuáles son, porque está escrito en ellas.',
        ],
      },
      {
        titulo: 'Vale cualquiera',
        parrafos: [
          'Todas miden una palabra, así que `CONS` coge la primera sin pensar cuál le conviene. Si las listas se guardaran en palabras seguidas, al soltarlas quedarían huecos de todos los tamaños, y para la siguiente habría que buscar uno en el que cupiera.{articulo §4.a, p. 25}',
        ],
      },
      {
        titulo: 'De dónde salen cuando se acaban',
        parrafos: [
          'Las 15 000 del principio se gastarían una vez, y ahí acabaría el programa, si no volviera [lo que no lleva la marca](prefijo). Después de marcar [se recorre la memoria entera](caso:un-ciclo), y a las celdas marcadas se les quita la marca mientras las demás se van enganchando aquí. Con tres en uso son 3 visitas para marcar y 8 para recorrer. Vuelven cinco, y cada una ha costado algo más de dos.',
          '[Con siete en uso](caso:casi-todo-en-uso) son 7 y 8, y la única que vuelve ha costado quince. Cuantas más hay en uso, más hay que marcar y menos vuelven, y por eso el artículo avisa de que cada ciclo tiene que devolver varios miles de celdas, o la máquina se pasará casi todo el tiempo recuperando.{articulo §4.c, p. 27}',
        ],
      },
    ],
  },

  etiqueta: {
    apartados: [
      {
        parrafos: [
          'Quedan tres bits entre las dos direcciones. En una instrucción decían qué registro índice había que usar,{fortran pp. 192 y 193} pero en una celda no dicen nada, y Lisp los dejó sin usar.',
        ],
      },
      {
        titulo: 'Lo que pudo haber aquí',
        parrafos: [
          'Marcar y recorrer no fue lo primero que se pensó. La otra idea es que cada celda lleve [la cuenta de cuántas la señalan](caso:llevar-la-cuenta). Al soltar `(A B C)`, la de A se queda a cero y vuelve en ese momento, mientras que la de B pasa de 2 a 1 y se queda. No hace falta esperar a que se acaben todas, ni parar varios segundos.',
        ],
      },
      {
        titulo: 'Con tres bits se cuenta hasta 7',
        parrafos: [
          'Con los del [prefijo](prefijo) serían seis y se llegaría a 63, pero están al otro lado del decremento, y juntarlos en cada cuenta era demasiado trabajo.{historia pp. 4 y 8} Además, a la ficha de una palabra corriente la pueden señalar muchas más de 63 celdas. En 1960, Collins publicó un sistema que sí contaba, para un ordenador de CDC con palabras de 48 bits.{historia p. 8}',
        ],
      },
      {
        titulo: 'En un círculo, ninguna cuenta llega a cero',
        parrafos: [
          'Si [la última celda señala a la primera](caso:la-ultima-a-la-primera), cada una tiene siempre a otra que la señala, así que cuando el programa las suelta ninguna baja de 1 y no volverían nunca. A quien parte de los [registros base](registros-base) le da igual, porque no llega a ninguna de las tres.',
        ],
      },
    ],
  },
};
