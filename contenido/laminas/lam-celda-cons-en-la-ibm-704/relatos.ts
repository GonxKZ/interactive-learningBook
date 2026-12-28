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
          'La memoria de la IBM 704 es una fila de palabras. Cada una son 36 bits y tiene un número, que es su dirección.{historia p. 4} La de arriba es una de las ocho de abajo, ampliada, con un vaso por bit. Los llenos son los unos, y cada tres bits se leen como una cifra.',
          'Una dirección mide 15 bits, así que en una palabra caben dos y sobran seis. Aquí sale todo de esa cuenta.',
        ],
      },
      {
        titulo: 'Para qué se quieren dos direcciones',
        parrafos: [
          'Un array de FORTRAN está en palabras seguidas, y su tamaño se decide al escribir el programa. Con frases o con fórmulas no se puede. No se sabe de antemano cuánto mide cada una, ni cuántas habrá.{articulo §4.a, p. 25}',
          'La solución es no ponerlas seguidas. En una palabra se escribe dónde está [un elemento](direccion) y dónde está [lo que viene detrás](decremento), que puede caer en cualquier sitio de la memoria. A una palabra que se usa así se le llama celda.',
        ],
      },
      {
        titulo: 'Qué cuesta',
        parrafos: [
          'Tres elementos son tres palabras, las mismas que en un array con uno en cada palabra. Lo que se pierde es ir derecho a uno. La C está en la última celda, y para saber cuál es hay que haber leído las dos de antes: [tres lecturas](caso:llegar-a-la-c). Para el elemento mil, mil.',
        ],
      },
      {
        titulo: 'Si solo cupiera una',
        parrafos: [
          'Cada celda serían dos palabras. Sacar el elemento y pasar al siguiente costaría dos lecturas, y así son una.',
        ],
      },
    ],
  },

  direccion: {
    apartados: [
      {
        parrafos: [
          'Los quince bits de la derecha. En ellos va el primer elemento de la lista, o mejor dicho, dónde está. En la palabra de arriba pone 01427, que es la [ficha](atomos) de la D.',
          'Es lo que da `CAR`. El nombre son las siglas de «contenido de la parte de dirección del registro número tal», en inglés *Contents of the Address part of Register number*, y McCarthy llama registro a cualquier palabra de la memoria.{historia p. 4}',
        ],
      },
      {
        titulo: 'Cómo se saca',
        parrafos: [
          'Con una sola instrucción, `CLA 0,i`. En el registro índice `i` está la dirección de la celda. La palabra viene al acumulador, y el elemento queda en el trozo de la derecha, listo para usarlo.{articulo §4.d, p. 28}',
        ],
      },
      {
        titulo: 'Un elemento puede ser otra lista',
        parrafos: [
          'Aquí cabe la dirección de cualquier palabra, y también la de otra celda. [Con `(A B C)` de primer elemento](caso:una-lista-dentro) sale `((A B C))`, que solo tiene uno. Así se mete una frase en otra frase, tantas veces como haga falta.',
          'Hay que poder distinguirlo. La primera palabra de la ficha de un átomo lleva en este mismo trozo una constante que no es la dirección de nada, y `ATOM` mira si está.{articulo §4.a y §4.d, pp. 23, 27 y 28}',
        ],
      },
      {
        titulo: 'Sin ella',
        parrafos: ['La lista tendría celdas y no tendría elementos. Solo se podría contar cuántas son.'],
      },
    ],
  },

  decremento: {
    apartados: [
      {
        parrafos: [
          'Los otros quince bits que sirven para una dirección. Aquí va dónde está la celda siguiente. En la de arriba pone 77662, que es la [celda de B](celda-b).',
          'Es lo que da `CDR`, la lista sin su primer elemento. El `CDR` de `(D B C)` es `(B C)`, y no hay que construirla. Ya estaba, y lo que se obtiene es la dirección de su primera celda.',
        ],
      },
      {
        titulo: 'Un nombre raro para el resto de una lista',
        parrafos: [
          'Es el que tenía este trozo en las instrucciones de la 704. Cuando una cambiaba un registro índice, para dar otra vuelta a un bucle, el decremento era cuánto lo cambiaba.{fortran p. 194} Por eso había órdenes que llevaban estos quince bits a un registro índice y los traían, y otras iguales para la [dirección](direccion).{historia p. 4}',
          'Con esas órdenes, los dos trozos se leían sin tener que separarlos antes del resto. McCarthy reconoce que un hecho tan vulgar como ese animó a tener `CAR` y `CDR` como dos operaciones distintas.{historia p. 4}',
        ],
      },
      {
        titulo: 'De una en una',
        parrafos: [
          '`(CAR (CDR (CDR X)))` es el tercer elemento. [Cada `CDR` avanza una celda](caso:llegar-a-la-c), y no hay manera de saltarse ninguna, porque la dirección de la tercera solo está escrita en la segunda.',
        ],
      },
      {
        titulo: 'Lo que puede haber',
        parrafos: [
          'La dirección de otra celda, o `NIL` si [no hay más](celda-c). Y puede haber también un átomo cualquiera. Con la A en una mitad y la B en la otra no hay una lista, hay una pareja, y se escribe `(A . B)`.{articulo §3.a, p. 9}',
        ],
      },
    ],
  },

  'celda-a': {
    apartados: [
      {
        parrafos: [
          'La primera de `(A B C)`. Está en la palabra 77660, y ese número es todo lo que hace falta para tener la lista. No hay otra cabecera, ni está apuntado en ninguna parte cuántos elementos tiene.',
          'En la mitad derecha lleva la [ficha](atomos) de la A. En la izquierda, 77662, que es la [celda de B](celda-b). La que está justo al lado en la memoria es la de la C, y no importa. El orden de la lista es el de los hilos.',
        ],
      },
      {
        titulo: 'Cuántas listas empiezan aquí',
        parrafos: [
          'Una, pero desde ella se ven tres. 77660 es `(A B C)`, 77662 es `(B C)` y 77661 es `(C)`. Quien tenga cualquiera de esos tres números tiene una lista completa, y para él no hay nada delante.',
          'Si además quieres ponerla entera dentro de otra, [basta con ese número](caso:una-lista-dentro).',
        ],
      },
      {
        titulo: 'Cuándo sobra',
        parrafos: [
          'Cuando no la señala nadie. Aquí solo la señala un [registro base](registros-base), así que sobra en cuanto [en ese registro se escribe otra cosa](caso:un-ciclo). La celda no se entera. Sigue como estaba, con su A y su 77662, hasta que alguien vuelva a por ella.',
        ],
      },
    ],
  },

  'celda-b': {
    apartados: [
      {
        parrafos: [
          'La segunda de `(A B C)`, y también la segunda de `(D B C)`. Le llegan dos hilos, uno desde la [celda de A](celda-a) y otro desde la [de D](celda-d).',
        ],
      },
      {
        titulo: 'Compartir no se nota',
        parrafos: [
          'Quien usa una de las dos listas no puede saber que la otra existe. Daría lo mismo que la B y la C estuvieran repetidas. El programa imprimiría lo mismo, y solo cambiarían el tiempo y el sitio.{articulo §4.a, p. 24} Aquí hay dos listas de tres elementos en cuatro celdas, y sin compartir serían seis.',
        ],
      },
      {
        titulo: 'Hasta que alguien borra',
        parrafos: [
          'Pon que el programa ya no quiere `(A B C)` y [devuelve sus tres celdas](caso:a-mano) para volver a usarlas. Esta era una de ellas. En cuanto se escriba algo encima, `(D B C)` será otra lista, y nadie habrá tocado la celda de D.',
          'Quien borra no puede evitarlo mirando la celda, porque en ella no pone cuántos la usan. En IPL y en la biblioteca de listas de IBM, los dos sistemas de entonces, borrar era cosa de quien programaba.{historia pp. 5 y 8}',
        ],
      },
      {
        titulo: 'Las dos maneras de evitarlo',
        parrafos: [
          'Una es apuntar en la celda [cuántas la señalan](caso:llevar-la-cuenta), y no soltarla hasta que no quede ninguna. La otra es que nadie borre, y de vez en cuando [buscar a cuáles ya no se llega](caso:un-ciclo). Lisp se quedó con la segunda.',
        ],
      },
    ],
  },

  'celda-c': {
    apartados: [
      {
        parrafos: [
          'La última. Su elemento es la C. En el [decremento](decremento), donde tendría que estar la celda siguiente, pone `NIL`, y eso quiere decir que no hay más.{articulo §4.a, p. 24}',
          '`NIL` por sí solo es la lista vacía. No ocupa ninguna celda, y es lo que da el `CDR` de esta.',
        ],
      },
      {
        titulo: 'Un cero con dos trabajos',
        parrafos: [
          'En la 704, `NIL` era la dirección 0. Ese mismo cero servía además para decir «falso». McCarthy contó en 1979 que se decidió a la ligera, y que darle un significado especial a la dirección 0 trajo problemas en todas las versiones que siguieron.{historia p. 10}',
        ],
      },
      {
        titulo: 'Si no acabara',
        parrafos: [
          'Pon aquí la dirección de la [celda de A](celda-a) y [la lista se muerde la cola](caso:la-ultima-a-la-primera). Imprimirla sería no parar nunca, y es una de las razones por las que el artículo lo prohíbe.{articulo §4.a, pp. 23 a 25}',
          'Con `CONS` no hay peligro. Solo escribe en la celda que acaba de coger, y lo que escribe son direcciones de cosas que ya existían, así que ninguna puede llevar a la nueva. Para cerrar el círculo hay que cambiar una celda vieja. Lisp acabó teniendo una operación para eso, `RPLACD`.{historia p. 10}',
        ],
      },
    ],
  },

  atomos: {
    apartados: [
      {
        parrafos: [
          'Lo que hay al final de los hilos de delante. Un átomo es una palabra del programa, como `A`, `PLUS` o `MANZANA`, y cada una tiene su ficha. Aquí la ficha es una placa con la letra y su dirección. En la máquina es otra lista, con una señal en la primera palabra para que se sepa que es un átomo.{articulo §4.a, p. 23}',
        ],
      },
      {
        titulo: 'Qué pone en la ficha',
        parrafos: [
          'Lo que se sepa de él. Está su nombre escrito letra a letra, y puede estar también el número que vale, o dónde empieza la rutina si es el nombre de una función.{articulo §4.b, p. 25} Cada letra son seis bits, así que en una palabra caben seis letras. `DIFFERENTIATE` tiene trece y gasta tres palabras: `DIFFER`, `ENTIAT` y `E`.{articulo §4.b, p. 26}',
        ],
      },
      {
        titulo: 'Una y no más',
        parrafos: [
          'Cada palabra distinta tiene una sola ficha. Cuando el programa lee una B, busca si ya la tiene, y si la tiene usa esa. [En `(B B C)`](caso:otra-b-delante) hay dos celdas que llevan a la misma placa.',
          'Eso ahorra sitio, y además hace muy barata una pregunta. Para saber si dos átomos son iguales, `EQ` compara dos direcciones, y tarda lo mismo con `B` que con `DIFFERENTIATE`.{articulo §4.d, p. 28}',
        ],
      },
      {
        titulo: 'Con dos listas no vale',
        parrafos: [
          'Dos listas pueden decir lo mismo y estar en celdas distintas. Si `(A B)` se construye dos veces, hay cuatro celdas y las direcciones no coinciden. En el artículo, `EQ` solo está definida para átomos.{articulo §3.c, p. 10} Para comparar dos listas hay que recorrer las dos.',
        ],
      },
    ],
  },

  'celda-d': {
    apartados: [
      {
        parrafos: ['La celda que pone la D delante de `(B C)`. Es la que está ampliada al fondo.'],
      },
      {
        titulo: 'Quién la ha hecho',
        parrafos: [
          'Un `CONS`. [Coge una celda libre](caso:un-cons), escribe en la [dirección](direccion) la ficha de la D y en el [decremento](decremento), la [celda de B](celda-b). Lo que devuelve es dónde está la celda nueva, 77663, y eso ya es la lista `(D B C)`.{articulo §4.d, p. 28}',
          'Al principio no devolvía nada. McCarthy lo pensó como una subrutina que rellenaba una palabra. En IBM, Gelernter y Gerberich vieron que tenía que dar la dirección, porque así se puede escribir un `CONS` dentro de otro.{historia pp. 4 y 5}',
        ],
      },
      {
        titulo: 'Qué ha costado',
        parrafos: [
          'Una celda. Habría costado lo mismo si detrás hubiera tres mil elementos, porque `CONS` no lee ni copia nada de lo que señala. Tampoco mira si ya había una celda igual en algún sitio. Podría haberla, y buscarla llevaría mucho más que hacer otra.{articulo §4.d, p. 28}',
        ],
      },
      {
        titulo: 'Por detrás sale más caro',
        parrafos: [
          'Prueba a poner una E al final de `(A B C)`. Habría que cambiar el `NIL` de la [celda de C](celda-c), y esa celda es también de la lista de la D, que se encontraría con una E que nadie le ha puesto. Para no estropearla se copian las tres y se hace una más. Son cuatro celdas, y con tres mil elementos, tres mil una.',
        ],
      },
    ],
  },

  free: {
    apartados: [
      {
        parrafos: [
          'Un sitio fijo del programa en el que pone dónde está la primera celda que no usa nadie. En el dibujo, 77664.{articulo §4.c, p. 26}',
          'De aquí ha salido la [celda de D](celda-d). [`CONS` lee FREE, se lleva esa celda](caso:un-cons) y escribe en FREE la que venía detrás, que está en el decremento de la que se ha llevado. No busca nada, y le cuesta lo mismo con ocho celdas que con quince mil.',
        ],
      },
      {
        titulo: 'Cuando hay un cero',
        parrafos: [
          'No quedan. `CONS` no da un error. [Pone en marcha la recuperación](caso:un-ciclo), que busca celdas que ya no use nadie, y después sigue con lo suyo.{articulo §4.c y §4.d, pp. 27 y 28} Quien lo ha llamado solo nota la espera, que en 1960 era de varios segundos.{articulo §4.c, p. 27}',
          'Si la recuperación [encuentra una sola](caso:casi-todo-en-uso), el `CONS` siguiente vuelve a encontrarse un cero. Si no encuentra ninguna, el programa no puede seguir.',
        ],
      },
      {
        titulo: 'Sin él',
        parrafos: [
          'Habría que buscar una celda libre en cada `CONS`, y con mirar la celda no se sabe si lo está. La de A tiene el mismo aspecto cuando la usan que cuando [la han abandonado](celda-a).',
        ],
      },
    ],
  },

  'registros-base': {
    apartados: [
      {
        parrafos: [
          'Unos cuantos sitios fijos con las direcciones de las listas que el programa está usando.{articulo §4.c, p. 26} En el dibujo hay dos. En uno está `(A B C)` y en el otro, `(D B C)`.',
        ],
      },
      {
        titulo: 'Lo que no cuelga de aquí ya no existe',
        parrafos: [
          'Un programa no puede leer una celda si no sabe dónde está. Las direcciones que conoce son estas, y las que vaya encontrando con `CAR` y `CDR` a partir de estas. Si a una celda no se llega por ningún camino, no la puede leer nadie, y da igual lo que tenga dentro.{articulo §4.c, pp. 26 y 27}',
          'Esa es la idea de la recuperación. En vez de preguntar en cada momento si una celda sobra, espera a que [FREE](free) se quede a cero y [parte de aquí](caso:un-ciclo). Lo que encuentre se está usando. Lo demás se puede volver a dar.',
        ],
      },
      {
        titulo: 'Al soltar una lista no pasa nada',
        parrafos: [
          'Para soltar `(A B C)` basta con escribir otra cosa en el primero. No se devuelve ninguna celda ni se apunta que hay tres menos en uso. Y no son tres, porque a la de B y a la de C [se llega todavía desde la D](celda-b).',
        ],
      },
      {
        titulo: 'Si se olvidara uno',
        parrafos: [
          'Pon que el programa guarda la dirección de una lista en un sitio que la recuperación no mira. Las celdas de esa lista no se encontrarían, volverían a darse y se escribiría encima de ellas mientras se están usando. Acabaría [igual que al borrar a mano](caso:a-mano).',
        ],
      },
    ],
  },

  prefijo: {
    apartados: [
      {
        parrafos: [
          'Los tres primeros bits de la palabra. El de más a la izquierda es el signo. Para la lista no hacen falta, y Lisp dejó de contar con ellos. Hubo una operación `CPR` que los sacaba, y se abandonó.{historia pp. 4 y 8}',
          'Uno sirvió para otra cosa. Cuando la recuperación llega a una celda desde los [registros base](registros-base), tiene que dejar dicho que esa se está usando, y [le cambia el signo](caso:un-ciclo).{articulo §4.c, p. 27} En las celdas pequeñas es el vaso redondo. En la grande se lee un 4, que es el signo a uno y los otros dos bits a cero.',
        ],
      },
      {
        titulo: 'También dice por dónde se ha pasado ya',
        parrafos: [
          'Si al seguir un camino se llega a una celda marcada, no se sigue, porque lo que hay detrás ya se ha visto desde otro sitio. Con dos listas que comparten el final se ahorra andarlo dos veces. Y con una que [se muerde la cola](caso:la-ultima-a-la-primera) es lo que hace que se acabe.',
        ],
      },
      {
        titulo: 'Qué cuesta',
        parrafos: [
          'Nada, porque el bit ya estaba y no lo usaba nadie. En una tabla aparte, con un bit para cada una de las 15 000 celdas que tenía el primer Lisp,{articulo §4.c, p. 26} habrían sido 417 palabras menos para listas.',
        ],
      },
    ],
  },

  libres: {
    apartados: [
      {
        parrafos: [
          'Las celdas que sobran. Están enganchadas una a otra por el decremento, y la última lleva `NIL`, como en cualquier lista. No hace falta un sitio aparte para saber cuáles son, porque está escrito en ellas.',
        ],
      },
      {
        titulo: 'Vale cualquiera',
        parrafos: [
          'Todas miden una palabra, y `CONS` coge la primera sin pensar cuál le conviene. Si las listas se guardaran en palabras seguidas, al soltarlas quedarían huecos de todos los tamaños, y para la siguiente habría que buscar uno en el que cupiera.{articulo §4.a, p. 25}',
        ],
      },
      {
        titulo: 'Cómo se vuelve a llenar',
        parrafos: [
          'Con lo que [no lleve la marca](prefijo). Después de marcar, [se recorre la memoria entera](caso:un-ciclo). A las celdas marcadas se les quita la marca, y las demás se enganchan aquí. Con tres en uso son 3 visitas para marcar y 8 para recorrer. Vuelven cinco, y cada una ha costado algo más de dos.',
          '[Con siete en uso](caso:casi-todo-en-uso) son 7 y 8, y vuelve una. Ha costado quince. Lo caro de un ciclo es lo que está en uso, y con la memoria casi llena se trabaja mucho para no conseguir nada. El artículo avisa de que cada ciclo tiene que devolver varios miles de celdas, o la máquina se pasará casi todo el tiempo recuperando.{articulo §4.c, p. 27}',
        ],
      },
      {
        titulo: 'Sin ella',
        parrafos: [
          'Lo que se suelta no volvería nunca. Las 15 000 celdas del principio se gastarían una vez, y ahí acabaría el programa.',
        ],
      },
    ],
  },

  etiqueta: {
    apartados: [
      {
        parrafos: [
          'Los tres bits que quedan entre las dos direcciones. En una instrucción decían qué registro índice había que usar.{fortran pp. 192 y 193} En una celda no dicen nada, y Lisp los dejó sin usar.',
        ],
      },
      {
        titulo: 'Lo que pudo haber aquí',
        parrafos: [
          'Marcar y recorrer no fue lo primero que se pensó. La otra idea es que cada celda lleve [la cuenta de cuántas la señalan](caso:llevar-la-cuenta). Al soltar `(A B C)`, la de A se queda a cero y vuelve en ese momento. La de B pasa de 2 a 1 y se queda. No hace falta esperar a que se acaben todas, ni parar varios segundos.',
        ],
      },
      {
        titulo: 'Por qué no se hizo',
        parrafos: [
          'Por sitio. Con tres bits se cuenta hasta 7. Con los del [prefijo](prefijo) serían seis y se llegaría a 63, pero están al otro lado del decremento y juntarlos en cada cuenta era demasiado trabajo.{historia pp. 4 y 8} Y a la ficha de una palabra corriente la pueden señalar muchas más de 63 celdas. En 1960, Collins publicó un sistema que sí contaba, para un ordenador de CDC con palabras de 48 bits.{historia p. 8}',
        ],
      },
      {
        titulo: 'Y lo que la cuenta no ve',
        parrafos: [
          'Si [la última celda señala a la primera](caso:la-ultima-a-la-primera), cada una tiene siempre a otra que la señala. Cuando el programa las suelta, ninguna cuenta baja de 1, y no volverían nunca. A quien parte de los [registros base](registros-base) le da igual, porque no llega a ninguna de las tres.',
        ],
      },
    ],
  },
};
