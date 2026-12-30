/**
 * Lo que se lee de cada pieza. Lo que queda en cada etapa, los bytes, los mensajes y las cuentas los ha escrito CPython 3.14.4
 * al ejecutar `cpython-en-marcha/compilar`.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  compilador: '09-2026-cpython-compiler',
  codigo: '09-2026-cpython-code-objects',
  interprete: '09-2026-cpython-interpreter',
  gramatica: '06-2026-python-full-grammar-specification',
  letras: 'python-2026-lexical-analysis-3-14-4',
  instruccion: 'python-2026-dis-3-14-4',
  importar: 'python-2026-import-3-14-4',
  arreglos: 'cpython-2026-flowgraph-c-3-14-4',
  ejecuta: 'cpython-2026-bytecodes-c-3-14-4',
  optimizador: 'cpython-2026-optimizer-c-3-14-4',
  ejecucion: '09-2026-python-executionmodel',
};

const delTextoAlArbol: Readonly<Record<string, Relato>> = {
  texto: {
    apartados: [
      {
        parrafos: [
          '`mitad.py` son cuatro renglones y 66 letras, contando los espacios y los finales de línea, con una función que devuelve la mitad de un número si es mayor que 6 y un 0 si no lo es. Para poder ejecutarla, CPython [la pasa por cinco etapas](caso:todas), y lo que sale de la última son 38 bytes y unas tablas.{compilador «Abstract»}',
        ],
      },
      {
        titulo: 'Cuándo se compila',
        parrafos: [
          'Basta con importarlo o con lanzarlo, y se compila el archivo entero antes de ejecutar su primera línea. A la función no la llama nadie todavía, porque el `def` solo guarda su código con el nombre `mitad`, y hasta que alguien escriba `mitad(7)` no se compara nada. Por eso hay errores que salen enseguida, como [unos dos puntos que faltan](caso:dos-puntos), y otros que esperan a la primera llamada, como [un nombre mal escrito](caso:otro-nombre).',
        ],
      },
      {
        titulo: 'Un renglón que solo es para quien lee',
        parrafos: [
          '[Un comentario](caso:un-comentario) no pasa de la primera etapa, porque quien corta el texto se lo salta y a partir de ahí nadie sabe que existía. Los 38 bytes son los mismos, y la función tarda lo mismo por muchos que se le pongan. Lo único que cambia es un byte de [la tabla de líneas](lineas), que era `d8` y ahora es `e0`, porque el `if` ha bajado de la línea 2 a la 3.',
        ],
      },
      {
        titulo: 'También se compila un archivo vacío',
        parrafos: [
          'Sin una sola letra salen tres instrucciones, que son seis bytes. Empiezan, ponen un `None` y lo devuelven, y las escribe [el compilador por su cuenta](bloque-muerto), igual que las dos últimas de `mitad`.',
        ],
      },
    ],
  },

  'cuenta-escrita': {
    apartados: [
      {
        parrafos: [
          'Cinco letras, contando los dos espacios, que van de la columna 11 a la 16. Para comprobarlo con la regla de arriba hay que conocer dos costumbres de Python, que la primera columna es la 0 y que la del final es la primera que ya se queda fuera.',
        ],
      },
      {
        titulo: 'En qué se va convirtiendo',
        parrafos: [
          '[Seguir solo este trozo](caso:dos-por-tres) es la manera más corta de ver qué hace cada etapa. Al cortar son [tres piezas](piezas), en el árbol, [un asterisco con dos números debajo](multiplicacion-en-el-arbol), y en la secuencia, [tres instrucciones](multiplicacion-en-la-secuencia). Al arreglarla se quedan en [una sola, que pone un 6](cuenta-hecha), y esa se escribe en [dos bytes](seis).',
        ],
      },
      {
        titulo: 'Escribir el 6 no ahorra nada',
        parrafos: [
          '[Con el resultado puesto a mano](caso:un-seis-a-mano) salen las mismas doce instrucciones, en los mismos 38 bytes, y solo cambian [la constante que sobra](constantes), un 6 donde había un 2, y las columnas que hay apuntadas [al lado](lineas). Por eso se puede escribir `24 * 60 * 60` en lugar de 86400 sin que el programa lo note, y quien lo lea verá de dónde sale.',
        ],
      },
      {
        titulo: 'Dividir entre cero también compila',
        parrafos: [
          '[Con `2 / 0`](caso:entre-cero) el compilador prueba, le da un error y deja las tres instrucciones como estaban. No dice nada porque dividir entre cero es algo que le pasa a un programa mientras se ejecuta, y quien lo escribió puede haberlo metido en un `try` precisamente para recogerlo. El mensaje, `ZeroDivisionError: division by zero`, sale la primera vez que se llama a la función.',
        ],
      },
    ],
  },

  piezas: {
    apartados: [
      {
        parrafos: [
          'Son veintiocho, en el mismo orden que en el texto. Cada una es el trozo más corto que significa algo por sí solo, y por eso `return` es una pieza aunque tenga seis letras, y [un `100`](caso:cien-por-tres) también.',
        ],
      },
      {
        titulo: 'Las que no se ven en el archivo',
        parrafos: [
          'Detrás de cada renglón hay un `↵`, que dice que la línea se ha acabado, y en Python hace falta porque una instrucción termina donde termina su línea. El `∎` es el final del archivo, y las flechas que van hacia los lados son [del sangrado](sangrado). Con ellas, del primer renglón salen siete piezas, del segundo nueve, y seis de cada uno de los otros dos.',
        ],
      },
      {
        titulo: 'Por dónde se corta',
        parrafos: [
          'Se lee letra a letra, y mientras la siguiente pueda alargar la pieza, se sigue. Un `>` podría ser el principio de un `>=`, así que antes de darlo por acabado se mira la letra de detrás. Los espacios solo hacen falta entre dos piezas que pegadas se leerían como otra.{letras «Whitespace between tokens»} De `x>2*3` salen las mismas que de `x > 2 * 3`, y `returnx`, en cambio, sería un nombre.',
        ],
      },
      {
        titulo: 'Si falta la segunda comilla',
        parrafos: [
          '[Con una comilla de más](caso:una-comilla) delante del 2 empieza un texto, y los textos duran hasta la comilla siguiente. Como en ese renglón no hay otra, se llega al final con once piezas cortadas y ahí se deja, con el mensaje `unterminated string literal (detected at line 2)`, que quiere decir que hay un texto sin cerrar.',
        ],
      },
      {
        titulo: 'Lo que pone le da igual',
        parrafos: [
          '[Sin los dos puntos](caso:dos-puntos) salen 27 piezas y ninguna queja. Tampoco la habría con `3 > if`, que no quiere decir nada y se corta igual de bien. De mirar si van en un orden que valga se encarga [quien hace el árbol](arbol).',
        ],
      },
    ],
  },

  sangrado: {
    apartados: [
      {
        parrafos: [
          'En C o en Java, lo que va dentro de un `if` se mete entre llaves, y en Python se escribe más a la derecha. Quien corta el texto convierte esos espacios en dos marcas, `→` donde se entra y `←` donde se sale. En `mitad` se entra dos veces, una por la función y otra por el `if`, y se sale otras dos.',
        ],
      },
      {
        titulo: 'Una lista de columnas abiertas',
        parrafos: [
          'Para saber cuándo toca poner cada una se lleva una lista, que empieza con un 0. El `if` está en la columna 4, que es más, así que se apunta el 4 y se pone una `→`, y con el `return` de dentro pasa lo mismo, de modo que en la lista ya hay 0, 4 y 8. El otro `return` vuelve a la 4. Se borra el 8, se pone una `←` y, como lo último que queda es justo un 4, se sigue. Al acabarse el archivo se borra también el 4, y de ahí sale la flecha que hay antes del final.{letras «Indentation»}',
        ],
      },
      {
        titulo: 'Dos fallos que saltan en dos etapas',
        parrafos: [
          '[Sin sangrar el `return` de dentro](caso:sin-sangrar) el texto se corta bien, porque la columna 4 ya estaba abierta, y quien protesta es [el árbol](arbol), que detrás de los dos puntos esperaba una `→`. [Con dos espacios delante del último](caso:a-medio-sangrar) no se llega al árbol, porque al cortar se borran el 8 y el 4 buscando un 2, y lo que queda en la lista es un 0.',
        ],
      },
      {
        titulo: 'Los cuatro espacios son una costumbre',
        parrafos: [
          'Con uno, con dos o con ocho por nivel salen los mismos 38 bytes. Lo que no se admite es mezclar tabuladores y espacios de forma que no se sepa qué renglón está más adentro, y para eso hay un error aparte, `TabError`.{letras «Indentation»}',
        ],
      },
    ],
  },

  arbol: {
    apartados: [
      {
        parrafos: [
          'En la fila de piezas, `x > 2 * 3` son cinco seguidas, y no se ve cuáles van juntas. Aquí el `*` cuelga del `>`, porque para comparar hace falta antes lo que salga de multiplicar. Lo que está más abajo se calcula primero, y arriba del todo queda la función entera.',
        ],
      },
      {
        titulo: 'De dónde sale la forma',
        parrafos: [
          'Python tiene una gramática, que es una lista de reglas con lo que puede ir en cada sitio. La de la comparación pide una cuenta entera a cada lado del `>`. A la izquierda la cuenta es la `x` sola, y a la derecha, `2 * 3`, así que esas tres piezas se juntan antes de que la comparación esté completa.{gramatica reglas `comparison` y `term`}',
        ],
      },
      {
        titulo: 'Con los mismos números, otra respuesta',
        parrafos: [
          '[Con `(x > 2) * 3`](caso:parentesis) el árbol se da la vuelta y la comparación queda debajo. `mitad(5)`, que daba 0, da entonces 2.5, y para entender por qué se puede mirar [la pila](tamano-de-pila). [Los paréntesis de `x > (2 * 3)`](caso:parentesis-de-mas), en cambio, no mueven nada, porque juntan lo que ya iba junto.',
        ],
      },
      {
        titulo: 'De 28 piezas, 13 nodos',
        parrafos: [
          'Los paréntesis, los dos puntos, los finales de línea y las flechas no suben, porque servían para saber qué va dentro de qué, y eso ahora lo dicen las ramas. Los dos `return` cuelgan de sitios distintos, uno del `if` y otro de la función, y ya no importa con cuántos espacios estuvieran escritos.',
        ],
      },
      {
        titulo: 'Cuando una pieza no encaja',
        parrafos: [
          "Si lo que viene no cabe en ninguna regla, el mensaje dice lo que se esperaba. [Sin los dos puntos](caso:dos-puntos) es `expected ':'`, y [con el `return` sin sangrar](caso:sin-sangrar), que falta un bloque detrás del `if` de la línea 2. En el primer fallo se deja de leer, así que más abajo puede haber otros que no salen hasta que se arregle ese.",
        ],
      },
    ],
  },

  'multiplicacion-en-el-arbol': {
    apartados: [
      {
        parrafos: [
          'Un asterisco con dos hojas, y las dos son números. [El `>`](arbol) espera lo que salga de aquí, y al otro lado tiene la `x`, que no se sabe cuánto vale hasta que alguien llame a la función.',
        ],
      },
      {
        titulo: 'En `x * 2 * 3` no hay ninguno así',
        parrafos: [
          '[Las multiplicaciones seguidas se agrupan de izquierda a derecha](caso:la-x-delante). El primer asterisco junta la `x` con el 2, y el segundo, lo que haya salido con el 3, así que en ningún nodo hay dos números solos, cada llamada multiplica dos veces y la función ocupa 68 bytes. Escrito `2 * 3 * x`, el 2 y el 3 quedan juntos, su cuenta se puede hacer al compilar, y son 54.',
        ],
      },
      {
        titulo: 'Por qué no los cambia de sitio',
        parrafos: [
          'Multiplicar por 3 y después por 5 tendría que dar lo mismo que multiplicar por 15, y con números enteros lo da. Si `x` es 0.1, `x * 3 * 5` es 1.5000000000000002 y `x * 15` es 1.5, porque en cada cuenta con decimales se redondea. Además, `x` puede ser de una clase que tenga su propio `*`, y habría que llamarlo dos veces y no una. El compilador no sabe qué le van a dar, y respeta el orden en que está escrito.',
        ],
      },
    ],
  },

  nombres: {
    apartados: [
      {
        parrafos: [
          'Antes de escribir la primera instrucción se recorre el árbol apuntando los nombres que salen.{compilador «AST to CFG to bytecode»} En `mitad` solo hay uno, la `x`, y es suya porque es su parámetro.',
        ],
      },
      {
        titulo: 'Basta un igual en cualquier línea',
        parrafos: [
          "Un nombre es de la función si ella le da un valor en algún sitio, aunque sea en su último renglón.{ejecucion §4.2.2} De ahí sale un error que desconcierta la primera vez. Con un `total = 0` fuera, cualquier función puede leer `total`, pero si dentro pone `total = total + n`, ese igual lo hace suyo, y al ir a leerlo todavía no tiene nada. El mensaje es `cannot access local variable 'total' where it is not associated with a value`.",
        ],
      },
      {
        titulo: 'Una `y` que no es de nadie',
        parrafos: [
          "[Si donde iba la `x` pone `y`](caso:otro-nombre), no hay ningún parámetro ni ningún igual con ese nombre, y se apunta como de fuera. El compilador no avisa, porque otra línea del archivo puede crearla antes de la primera llamada. Si no la crea nadie, el error sale al llamar, `name 'y' is not defined`.",
        ],
      },
      {
        titulo: 'Lo que cambia después',
        parrafos: [
          'Las variables de la función [van por número](variables), y para leer una bastan dos bytes. Los nombres de fuera [se buscan](de-fuera), y detrás de la instrucción se dejan cuatro parejas de bytes para que el intérprete apunte dónde encontró el suyo. Con la `y`, la función pasa de 38 bytes a 46.',
        ],
      },
    ],
  },
};

const deLaFilaAlGrafo: Readonly<Record<string, Relato>> = {
  secuencia: {
    apartados: [
      {
        parrafos: [
          'Diecisiete instrucciones, que se escriben mientras se recorre el árbol. De cada nodo va primero lo que cuelga de él y después lo suyo, y así, cuando le toca al `>`, ya están puestos sus dos lados. [Aquí se ve cómo van saliendo](caso:del-arbol-a-la-fila).',
        ],
      },
      {
        titulo: 'Los números, antes que el signo',
        parrafos: [
          'El intérprete hace las cuentas con [una pila](tamano-de-pila), y cada instrucción coge de ella los valores de encima.{interprete «The evaluation stack»} `LOAD_FAST x` y `LOAD_CONST 2` dejan uno. `BINARY_OP` se lleva dos y deja el resultado, y por eso va siempre detrás de sus números, aunque en el archivo estuviera en medio.',
        ],
      },
      {
        titulo: 'Escrita sin ahorrar',
        parrafos: [
          'Pone un 2, pone un 3 y multiplica, aunque vaya a dar siempre 6. Después de comparar pregunta si lo que ha salido es verdad, y delante del `return 0` deja un `NOP`, que es una instrucción que no hace nada. Para no escribir lo que sobra habría que estar pensando en todo a la vez, y es más fácil escribirlo así y dejar que [la etapa siguiente](grafo) quite lo que no haga falta.',
        ],
      },
      {
        titulo: 'Las que no salen del archivo',
        parrafos: [
          '`RESUME` está al principio de todas las funciones y no toca ningún dato, porque es donde el intérprete hace sus comprobaciones antes de empezar.{instruccion `RESUME`} Las dos del final [devuelven `None`](bloque-muerto), por si la función se acaba sin haber llegado a un `return`.',
        ],
      },
    ],
  },

  'multiplicacion-en-la-secuencia': {
    apartados: [
      {
        parrafos: [
          'La primera deja un 2 en la pila y la segunda le pone encima un 3. La tercera se lleva los dos y deja lo que salga. `BINARY_OP` vale para todas las cuentas entre dos valores, y lo que lleva detrás dice cuál es.',
        ],
      },
      {
        titulo: 'Lo que costaría dejarlas así',
        parrafos: [
          '[Con `2 / 0`](caso:entre-cero) se puede medir, porque tiene la misma forma y esa cuenta no se puede adelantar. La función se queda en 14 instrucciones y 52 bytes, en lugar de 12 y 38. También necesita sitio para un valor más en [la pila](tamano-de-pila), ya que mientras se ponen los dos números la `x` está esperando debajo.',
        ],
      },
      {
        titulo: 'Un 2 que se va a quedar',
        parrafos: [
          'Al escribir `LOAD_CONST 2` se apunta el 2 en [la tabla de constantes](constantes), y es el primero que entra. Cuando las tres instrucciones se queden en [una que pone un 6](cuenta-hecha), nadie lo va a necesitar, y aun así seguirá en su casilla.',
        ],
      },
    ],
  },

  'salto-a-una-fila': {
    apartados: [
      {
        parrafos: [
          '`POP_JUMP_IF_FALSE` coge de la pila la respuesta de la comparación. Si es que no, se sigue por la fila a la que lleva la flecha, que es la 12 contando desde 0, y si es que sí, por la de debajo.',
        ],
      },
      {
        titulo: 'Salta cuando no',
        parrafos: [
          'En el archivo pone «si es mayor, haz esto», y aquí, «si no lo es, sáltatelo». Lo de dentro del `if` va escrito justo detrás, y dándole la vuelta a la pregunta se llega a él sin saltar.',
        ],
      },
      {
        titulo: 'Una fila, porque todavía no hay bytes',
        parrafos: [
          'Entre el salto y su destino hay instrucciones que aún pueden cambiar de tamaño o desaparecer, y además [detrás de él va a salir una](bloque-condicion) que ahora no está. Apuntando la fila, da igual lo que se mueva por el camino. [La distancia](salto-contado) se cuenta al final, con todo ya en su sitio.{compilador «AST to CFG to bytecode»}',
        ],
      },
      {
        titulo: 'Siempre hay adonde ir',
        parrafos: [
          '[Sin el último `return`](caso:sin-el-ultimo-return) no queda ningún renglón detrás del `if`, y la flecha acaba en las dos instrucciones que pone el compilador. Si no estuvieran, se saltaría fuera de la función, y el intérprete tomaría por instrucciones lo que hubiera detrás en la memoria.',
        ],
      },
    ],
  },

  grafo: {
    apartados: [
      {
        parrafos: [
          'Un bloque es un trozo de la secuencia por el que se pasa siempre entero. Se entra por su primera instrucción y se sale por la última, y a las de en medio no se puede llegar desde otro sitio.{compilador «Control flow graphs»} Se corta detrás de cada salto y de cada `return`, y delante de la fila a la que se salta. En `mitad` salen cuatro, de 8, 4, 3 y 2 instrucciones.',
        ],
      },
      {
        titulo: 'Para qué se corta',
        parrafos: [
          'Para juntar dos instrucciones seguidas hace falta que quien llega a la segunda haya pasado siempre por la primera, y dentro de un bloque es así. Si a la segunda se pudiera llegar con un salto, a quien viniera por ahí le faltaría lo que hacía la otra.',
        ],
      },
      {
        titulo: 'De 17 a 12',
        parrafos: [
          '[Se hace por pasadas](caso:arreglar). Primero se quita el bloque al que no se llega, con sus dos instrucciones. Después, `2 * 3` [se queda en una](cuenta-hecha) y sobran dos, y al juntarse la comparación [con la pregunta de detrás](bloque-condicion) sobra otra. Las que sobran se van cambiando por un `NOP`, sin mover las demás, y al final se quitan todas de una vez, junto con el `NOP` que ya traía el `return 0`. Son 17 − 2 − 2 − 1 − 1, y detrás del salto sale una nueva, así que quedan 12.{arreglos `optimize_cfg` y `normalize_jumps_in_block`}',
        ],
      },
      {
        titulo: 'Si la condición ya se sabe',
        parrafos: [
          '[Con `if 0:`](caso:si-nunca) hay un valor fijo delante de un salto, y el compilador ya sabe por dónde se sigue. Al bloque del `return x / 2` no llega nadie y se quita entero, con lo que quedan 4 instrucciones en 8 bytes. Con `if False:`, que se usa a veces para apagar un trozo de programa, pasa lo mismo.',
        ],
      },
    ],
  },

  'bloque-condicion': {
    apartados: [
      {
        parrafos: [
          'Todas las llamadas empiezan aquí. Se pone la `x`, se pone el 6, se comparan y se salta si no es mayor. En la secuencia eran ocho instrucciones y han quedado seis, contando una que no estaba.',
        ],
      },
      {
        titulo: 'Dos preguntas en una',
        parrafos: [
          'Detrás de la comparación había un `TO_BOOL`, que mira si un valor cuenta como verdad. En un `if x:` hace falta, porque la `x` puede ser un número o una lista, y al escribir la secuencia se pone en todos. Aquí la comparación puede contestar ella con un sí o un no, así que [las dos se juntan](caso:arreglar). En los bytes se nota en que a su dato, que era 132, se le suma 16. Son 148, y en hexadecimal, `94`.{instruccion `COMPARE_OP`}',
        ],
      },
      {
        titulo: 'La `x`, prestada',
        parrafos: [
          '`LOAD_FAST x` ha pasado a ser `LOAD_FAST_BORROW x`. Cada objeto de Python lleva la cuenta de cuántos sitios lo usan, y con la primera habría que sumarle uno al dejarlo en la pila y restárselo al quitarlo. El compilador ha comprobado que la variable no va a cambiar mientras su valor esté ahí, y con eso basta para dejarlo sin apuntar.{arreglos `optimize_load_fast`}',
        ],
      },
      {
        titulo: 'Una marca para los depuradores',
        parrafos: [
          '`NOT_TAKEN` no calcula nada. Está en el camino de quien no salta, para que un programa que vigile a este, como un depurador, se entere de por cuál de los dos lados se ha ido.{instruccion `NOT_TAKEN`} Mientras no vigile nadie, el salto pasa por encima de ella y no se ejecuta.{ejecuta `_POP_JUMP_IF_FALSE`}',
        ],
      },
    ],
  },

  'cuenta-hecha': {
    apartados: [
      {
        parrafos: [
          'En esta etapa, que es la cuarta, aparece el 6, porque el compilador ha encontrado dos instrucciones que ponen un número y, justo detrás, una que los multiplica, y ha hecho él la cuenta.',
        ],
      },
      {
        titulo: 'Con la misma multiplicación',
        parrafos: [
          'Llama a la función de CPython que se usaría al ejecutar el programa, de modo que no puede salir otra cosa. El 6 se escribe en la instrucción de la multiplicación, y las otras dos [se cambian por un `NOP`](caso:arreglar).{arreglos `fold_const_binop`}',
        ],
      },
      {
        titulo: 'Cuándo no la hace',
        parrafos: [
          "Si le da un error, como [con `2 / 0`](caso:entre-cero), se olvida y deja las tres. Y si el resultado fuera a ser muy grande, no lo intenta. Un texto repetido puede llegar a 4096 letras, y con 4097 la multiplicación se queda para cuando se ejecute.{arreglos `const_folding_safe_multiply`} Sin ese tope, un archivo con un solo renglón, `'=' * 1_000_000_000`, ocuparía un gigabyte después de compilarlo.",
        ],
      },
      {
        titulo: 'Un nombre no entra en la cuenta',
        parrafos: [
          'Con `LIMITE = 6` fuera de la función y `if x > LIMITE:` dentro, no se pone un 6. Que esté en mayúsculas es una señal para quien lee el programa, y otra línea puede cambiarlo cuando quiera, así que cada llamada va [a buscarlo](de-fuera).',
        ],
      },
      {
        titulo: 'El 300 no cabe en un byte',
        parrafos: [
          '[De `100 * 3`](caso:cien-por-tres) sale 300, y en un byte solo se llega a 255. El número va a [las constantes](constantes), y la instrucción es otra, `LOAD_CONST`, que en lugar del número lleva su casilla.',
        ],
      },
    ],
  },

  'bloque-mitad': {
    apartados: [
      {
        parrafos: [
          'Se llega sin saltar, porque va justo detrás de la condición. Pone la `x`, pone un 2, divide y devuelve lo que haya salido. Son cuatro instrucciones y 18 bytes, y diez de ellos son [los huecos de la división](huecos).',
        ],
      },
      {
        titulo: 'La mitad de 8 es 4.0',
        parrafos: [
          'La barra divide siempre con decimales, aunque los dos números sean enteros y la cuenta salga exacta. `mitad(7)` da 3.5, y `mitad(8)`, 4.0. Para tener un entero hay que escribir `//`, y en los 38 bytes solo cambiaría uno, el dato de la división, que pasaría de `0b` a `02`.',
        ],
      },
      {
        titulo: 'Aquí no había nada que adelantar',
        parrafos: [
          'También hay un 2, pero al otro lado está la `x`, y lo único que se arregla es la manera de ponerlos. La `x` se toma [prestada](bloque-condicion), y el 2, que se cogía de una tabla, va [dentro de su instrucción](seis).',
        ],
      },
      {
        titulo: 'No siempre llega a los bytes',
        parrafos: [
          '[Con un `if 0:`](caso:si-nunca) desaparece entero. El intérprete no tiene que saltárselo en cada llamada, porque sus instrucciones no llegan a escribirse, y el `return x / 2` queda solo en el archivo.',
        ],
      },
    ],
  },

  'bloque-cero': {
    apartados: [
      {
        parrafos: [
          'Aquí llega quien salta, y lo único que se hace es poner un 0 y devolverlo. Con un 5 se ejecutan siete de las doce instrucciones, y con un 7, nueve, porque [el salto se deja atrás `NOT_TAKEN`](bloque-condicion).',
        ],
      },
      {
        titulo: 'El 6 también salta',
        parrafos: [
          'Se pregunta si la `x` es mayor, y 6 no es mayor que 6, así que `mitad(6)` da 0, mientras que `mitad(6.5)` da 3.25. Para que el 6 entrara habría que haber escrito `>=`.',
        ],
      },
      {
        titulo: 'El `NOP` que traía',
        parrafos: [
          'En la secuencia eran tres, y la primera no hacía nada. El compilador la pone cuando se devuelve un valor fijo, para que el renglón tenga por lo menos una instrucción suya y un depurador pueda pararse en él.{instruccion `NOP`} Aquí las otras dos ya son de la línea 4, y se quita. [Con un `if 0:`](caso:si-nunca) hay un `NOP` que se queda, porque de la línea 2 no ha sobrevivido ninguna otra.',
        ],
      },
      {
        titulo: 'El 0 tampoco está en la tabla',
        parrafos: [
          'Como el 6 y el 2, el 0 va [dentro de la instrucción](seis). La función usa tres números y [ninguno](constantes) sale de sus constantes.',
        ],
      },
    ],
  },

  'bloque-muerto': {
    apartados: [
      {
        parrafos: [
          'Una función de Python devuelve siempre algo, y la que se acaba sin llegar a un `return` devuelve `None`. De eso se encargan estas dos instrucciones, que el compilador pone al final de todas sin mirar si harán falta.{compilador «AST to CFG to bytecode»}',
        ],
      },
      {
        titulo: 'Por qué está apartado',
        parrafos: [
          'Encima hay un `return 0`, que ya se ha ido de la función, y ningún salto trae hasta aquí, de modo que [al empezar a arreglar](caso:arreglar) es lo primero que se quita. A las instrucciones a las que no se puede llegar se las llama código muerto.',
        ],
      },
      {
        titulo: 'Cuándo está vivo',
        parrafos: [
          "[Sin el último `return`](caso:sin-el-ultimo-return), el salto del `if` viene a parar a este bloque, y se queda. `mitad(5)` devuelve entonces `None` sin que nadie avise. El error sale más tarde y en otro sitio, cuando alguien quiera sumarle 1, y dice `unsupported operand type(s) for +: 'NoneType' and 'int'`.",
        ],
      },
      {
        titulo: 'Se mira el camino y no la condición',
        parrafos: [
          'En un `if x > 6 and x < 3:` no entra ningún número, y aun así lo de dentro se compila igual que lo demás, porque el compilador solo sabe por dónde se va cuando delante del salto hay un valor fijo, como en [el `if 0:`](caso:si-nunca).',
        ],
      },
    ],
  },
};

const loQueSeGuarda: Readonly<Record<string, Relato>> = {
  objeto: {
    apartados: [
      {
        parrafos: [
          'Las piezas, el árbol y los bloques se tiran al acabar, y lo que queda es este objeto, con los bytes y las tablas que hacen falta para entenderlos.{codigo introducción} El `def` lo mete dentro de la función, y desde un programa se llega a él con `mitad.__code__`.',
        ],
      },
      {
        titulo: 'El archivo ya no hace falta',
        parrafos: [
          'Con el objeto basta para llamar a `mitad`, y por eso [la segunda vez que se importa](caso:dos-veces) se puede coger del disco sin compilar nada. El texto solo se vuelve a abrir cuando algo falla, para enseñar el renglón en el mensaje. Si `mitad.py` ya no está, sale el número de la línea, que viene de [la tabla](lineas), y debajo no se ve nada.',
        ],
      },
      {
        titulo: 'Uno solo para todas las llamadas',
        parrafos: [
          'Mil llamadas usan el mismo objeto de código, y lo que es de cada una, como lo que vale su `x` o lo que tiene en la pila, va en otro sitio, que se hace al llamar y se deshace al volver.',
        ],
      },
      {
        titulo: 'No se puede cambiar, pero cambia',
        parrafos: [
          'Python no da ninguna manera de cambiarle los bytes desde un programa, pero el intérprete sí escribe en ellos. Mientras los ejecuta va apuntando cosas en [los huecos](huecos) y poniendo unas instrucciones más rápidas en lugar de otras, y esos cambios no cuentan cuando se comparan dos objetos de código.{codigo introducción}',
        ],
      },
    ],
  },

  bytecode: {
    apartados: [
      {
        parrafos: [
          'Doce instrucciones de dos bytes son 24. Los otros 14 son [parejas vacías](huecos) que llevan algunas detrás, y con ellas se llega a los 38. La columna de la izquierda dice en qué byte empieza cada una.',
        ],
      },
      {
        titulo: 'Qué dice cada byte',
        parrafos: [
          'El primero es la instrucción y el segundo, su dato. En `56 00`, `56` es «pon una variable» y `00` dice cuál, [la número 0](variables), que es la `x`. Las que no necesitan ningún dato llevan el segundo byte igual, aunque no se mire. Van siempre en ese orden para que lo guardado en un ordenador valga en otro.{interprete «Instruction decoding»}',
        ],
      },
      {
        titulo: 'Cómo se leen',
        parrafos: [
          'El intérprete coge dos bytes, hace lo que digan y pasa a los dos siguientes, sin tener que buscar dónde acaba cada una. Del 20 pasa al 32, porque detrás de la división hay diez bytes vacíos, y si no se cumple la condición [salta del 10 al 34](caso:contar-el-salto).',
        ],
      },
      {
        titulo: 'Un dato de más de un byte',
        parrafos: [
          'Con un byte se llega a 255, y si hace falta un número mayor, delante se pone otra instrucción, `EXTENDED_ARG`, que lleva los bits que faltan. Puede haber hasta tres seguidas, y entonces el dato son cuatro bytes.{interprete «Instruction decoding»} Donde antes se nota es en [los saltos largos](salto-contado).',
        ],
      },
    ],
  },

  seis: {
    apartados: [
      {
        parrafos: [
          '`5e` es «pon este número», y `06` es el número. Esto es lo que ha quedado de [las cinco letras del archivo](caso:dos-por-tres).',
        ],
      },
      {
        titulo: 'Va dentro de la instrucción',
        parrafos: [
          'Los números del 0 al 255 caben en el byte del dato, y para esos no hace falta ninguna tabla.{instruccion `LOAD_SMALL_INT`} Al ejecutarla tampoco se fabrica nada, porque CPython tiene hechos de antemano los objetos de los números pequeños y la instrucción pone en la pila el 6 que ya existe.{ejecuta `LOAD_SMALL_INT`}',
        ],
      },
      {
        titulo: 'Los que se quedan fuera',
        parrafos: [
          '[El 300 de `100 * 3`](caso:cien-por-tres) tiene que ir a [la tabla](constantes), y también los negativos, aunque sean pequeños, porque el byte empieza a contar en 0. Con `x > -6` la instrucción es `LOAD_CONST`.',
        ],
      },
      {
        titulo: 'Un 6 que ya no está en el archivo',
        parrafos: [
          'Si alguien cambia el 3 por un 4 y [CPython no se da cuenta](caso:en-el-mismo-segundo), aquí sigue habiendo un 6, y con él se compara. Lo que se ejecuta son los bytes, y el archivo solo cuenta cuando se compila.',
        ],
      },
    ],
  },

  huecos: {
    apartados: [
      {
        parrafos: [
          'Siete parejas de bytes a cero, detrás de tres instrucciones. La comparación y el salto llevan una cada uno, y la división, cinco. Son 14 de los 38 bytes.',
        ],
      },
      {
        titulo: 'Sitio para apuntar',
        parrafos: [
          'Las reserva el compilador y las usa el intérprete.{interprete «Inline cache entries»} En la comparación y en la división, la primera es un contador que baja cada vez que se pasa por ahí. Cuando llega a cero, el intérprete mira de qué tipo son los valores que están pasando y, si tiene una versión de la instrucción hecha para ellos, la cambia. En las demás parejas apunta lo que esa versión necesite.{interprete «Specialization»}',
        ],
      },
      {
        titulo: 'Por qué cinco',
        parrafos: [
          'La división gasta una en el contador, y las otras cuatro son ocho bytes, lo que mide una dirección de memoria. Hay una versión especial que guarda en ellas la dirección de una ficha, y en la ficha está la función que hace esa cuenta.{ejecuta `BINARY_OP_EXTEND`} Como los huecos tienen que medir lo mismo en todas las versiones de una instrucción, los llevan todas, los usen o no.{interprete «Inline cache entries»}',
        ],
      },
      {
        titulo: 'Por qué lado se ha ido',
        parrafos: [
          'En la del salto no hay ningún contador. Cada vez que se pasa se apunta un 1 si se ha saltado y un 0 si no, y caben las dieciséis últimas.{ejecuta `_POP_JUMP_IF_FALSE`} Después de llamar a la función con 7, 5, 7 y 7, las cuatro del final son 0, 1, 0 y 0. Le sirve al compilador a código máquina, que en Python 3.14 viene apagado, para saber por qué lado se va más a menudo.{optimizador `translate_bytecode_to_trace`}',
        ],
      },
      {
        titulo: 'En el disco, a cero',
        parrafos: [
          'En el archivo [se guardan](guardado) vacíos, porque un número de 16 bits se escribe con sus dos bytes en un orden o en el otro según el procesador, y el archivo tiene que valer para todos. Los contadores se ponen al leerlo.{codigo introducción}',
        ],
      },
      {
        titulo: 'También cuentan al saltar',
        parrafos: [
          'Al ejecutar se pasan por alto, pero ocupan sitio. De [las diez parejas del salto](caso:contar-el-salto), cinco son estas de la división.',
        ],
      },
    ],
  },

  'salto-contado': {
    apartados: [
      {
        parrafos: [
          '`64` es «salta si no», y `0a`, un 10. La flecha a una fila se ha convertido en una cuenta de parejas de bytes, las que hay que dejar atrás.',
        ],
      },
      {
        titulo: 'Las diez, a mano',
        parrafos: [
          '[Se empieza a contar](caso:contar-el-salto) detrás del salto y de su hueco, en el byte 14. La 1 es `NOT_TAKEN`, la 2 y la 3 ponen la `x` y el 2, la 4 es la división, de la 5 a la 9 van sus huecos y la 10 es el `return`. Diez parejas son 20 bytes, y 14 + 20 son 34, que es donde empieza el `return 0`.',
        ],
      },
      {
        titulo: 'Cuánto falta, y no adónde se va',
        parrafos: [
          'Hasta Python 3.10, el dato decía a qué instrucción se iba, contando desde el principio de la función. Desde la 3.11 dice cuánto falta para llegar,{instruccion `POP_JUMP_IF_FALSE`} que es un número más pequeño, y así es más fácil que quepa en un byte.',
        ],
      },
      {
        titulo: 'Cuando no cabe',
        parrafos: [
          'Si dentro del `if` hubiera 28 renglones con una división cada uno, habría que saltar 253 parejas, y cabría justo. Con 29 son 262. Entonces delante del salto va otra instrucción, y juntas son `45 01 64 06`, que se lee 1 × 256 + 6. Al compilador le toca volver a contar, porque un salto que se alarga puede dejar cortos a los que pasan por encima de él.',
        ],
      },
    ],
  },

  constantes: {
    apartados: [
      {
        parrafos: [
          'Aquí hay un 2 que no usa ninguna instrucción. Es el de `2 * 3`, el primer número que salió al [escribir la secuencia](multiplicacion-en-la-secuencia).',
        ],
      },
      {
        titulo: 'Por qué no se tira',
        parrafos: [
          'Al acabar los arreglos se quitan de la lista las constantes que han dejado de hacer falta, menos la primera. Una función puede empezar con un texto que explique qué hace, y ese texto, que es su primera constante, se tiene que conservar para la ayuda aunque no lo lea ninguna instrucción. El compilador no mira si lo que hay en esa casilla es un texto o un 2.{arreglos `remove_unused_consts`}',
        ],
      },
      {
        titulo: 'El otro 2',
        parrafos: [
          'El de `x / 2` no sale de aquí, porque va [dentro de su instrucción](seis). Se puede comprobar haciendo una copia del objeto con la lista vacía, `mitad.__code__.replace(co_consts=())`, y poniéndosela a la función. `mitad(7)` sigue dando 3.5.',
        ],
      },
      {
        titulo: 'Qué va aquí cuando hace falta',
        parrafos: [
          'Los textos, los números con decimales, `None` y los enteros que no caben en un byte. [Con `100 * 3`](caso:cien-por-tres) hay dos, el 100, por ser el primero, y el 300, y la instrucción dice `52 01`, que es «pon la constante de la casilla 1». Si un mismo texto sale en diez sitios, se guarda una vez.',
        ],
      },
    ],
  },

  variables: {
    apartados: [
      {
        parrafos: [
          'Los nombres de las variables de la función, con los parámetros delante. La `x` es la 0, y ese es el `00` que hay en [`56 00`](bytecode).',
        ],
      },
      {
        titulo: 'Para ejecutar no hace falta el nombre',
        parrafos: [
          'En cada llamada se aparta una fila de casillas, una por variable, y la instrucción dice cuál, así que nadie va buscando la letra `x`. Con `distancia_recorrida_en_metros` en su lugar salen los mismos 38 bytes, y la función no es más lenta por usar un nombre largo.',
        ],
      },
      {
        titulo: 'Quién los lee, entonces',
        parrafos: [
          'Los depuradores, y Python cuando tiene que decir en un mensaje a qué variable le falta el valor. [Con una `y`](caso:otro-nombre) en lugar de la `x` del `if`, esta lista no cambia, porque la `y` no es de la función.',
        ],
      },
      {
        titulo: 'Las que sobran también están',
        parrafos: [
          'Una variable a la que se le da valor y que no se lee nunca tiene aquí su nombre, y entre las instrucciones, la que escribe en su casilla, porque el compilador no quita ni una cosa ni la otra.',
        ],
      },
    ],
  },

  'de-fuera': {
    apartados: [
      {
        parrafos: [
          'No hay ninguno, porque `mitad` no usa nada que no sea suyo. Si llamara a `print`, aquí pondría `print`.',
        ],
      },
      {
        titulo: 'Con una `y`',
        parrafos: [
          '[Si pone `y` en lugar de `x`](caso:otro-nombre), el nombre viene a esta lista y la instrucción es `LOAD_GLOBAL`, que lleva el número de su casilla. Al ejecutarla se busca primero entre los nombres del archivo y después entre los que trae Python, que es donde está `print`.{ejecucion §4.2.2} Si no aparece en ninguno de los dos sitios, el nombre que sale en el mensaje de error se coge de aquí.',
        ],
      },
      {
        titulo: 'Por qué no se apunta el valor',
        parrafos: [
          'Entre una llamada y la siguiente, cualquier otra línea del programa puede haber puesto otra cosa en ese nombre. El intérprete se ahorra casi todas las búsquedas apuntando en [los huecos](huecos) dónde lo encontró la última vez, y mira antes si algo ha cambiado.',
        ],
      },
      {
        titulo: 'Los campos también vienen aquí',
        parrafos: [
          'En `p.x`, la `x` es el nombre de un campo de `p`, y se apunta aquí porque hasta que se ejecute no se sabe si `p` lo tiene.',
        ],
      },
    ],
  },

  'tamano-de-pila': {
    apartados: [
      {
        parrafos: [
          '[Con un 7](caso:contar-la-pila), en la pila hay primero un 7 y un 6, después la respuesta de la comparación y después nada. Luego se ponen un 7 y un 2, y queda un 3.5. Nunca hay más de dos valores a la vez, y eso es lo que dice este número.',
        ],
      },
      {
        titulo: 'Se sabe sin ejecutar nada',
        parrafos: [
          'De cada instrucción se sabe cuántos valores pone y cuántos quita, sean los que sean. El compilador va por los bloques sumando y restando, sigue las dos salidas del salto y se queda con el máximo.{arreglos `calculate_stackdepth`}',
        ],
      },
      {
        titulo: 'Para qué quiere saberlo',
        parrafos: [
          'Al llamar a la función se aparta de una vez el sitio de la pila, y ninguna instrucción mira después si queda.{interprete «The evaluation stack»} Con un número demasiado pequeño se escribiría encima de lo que hubiera al lado en la memoria.',
        ],
      },
      {
        titulo: 'Cuando hacen falta tres',
        parrafos: [
          '[Con `2 / 0`](caso:entre-cero), la `x` espera debajo mientras se ponen el 2 y el 0. Cuantas más cuentas haya unas dentro de otras, más valores se quedan esperando.',
        ],
      },
      {
        titulo: 'Un `True` que vale 1',
        parrafos: [
          '[Con `(x > 2) * 3` y un 5](caso:parentesis), la comparación deja un `True`, y en Python `True * 3` son 3. Un 3 en un `if` cuenta como sí, y la función devuelve 2.5. Si la `x` no es mayor que 2, sale `False * 3`, que es 0 y cuenta como no, de modo que ese `if` acaba preguntando lo mismo que un `if x > 2:`.',
        ],
      },
    ],
  },

  lineas: {
    apartados: [
      {
        parrafos: [
          'Cada instrucción lleva apuntado al lado el trozo del que salió. La del 6 es de la línea 2, de la columna 11 a la 16, que es donde pone `2 * 3`, aunque en ella ya no quede ni el 2 ni el 3.',
        ],
      },
      {
        titulo: 'Para subrayar el trozo',
        parrafos: [
          "[Con `mitad('a')`](caso:un-texto), la comparación se encuentra con un texto y un número. El intérprete sabe en qué byte iba, lo busca aquí y ve que es de la línea 2, de la 7 a la 16. Por eso en el mensaje puede subrayar `x > 2 * 3`. Donde más falta hace es en un renglón con dos sitios que puedan dar el mismo error. En `a / b + c / d`, `division by zero` no dice cuál de las dos divisiones ha sido, y el subrayado sí.",
        ],
      },
      {
        titulo: 'Veintiún bytes',
        parrafos: [
          'En el dibujo están escritas enteras, y en el objeto van apretadas. [El apunte del 6](caso:leer-un-apunte) es `88 35`. El `88` en bits es 1 0001 000. El primer 1 avisa de que empieza un apunte, el `0001` se multiplica por 8, y el `000` quiere decir que vale para una sola pareja de bytes, porque se guarda una menos. Del `35`, el 3 se suma al 8 y da la columna 11, y el 5 es lo que mide el trozo. La línea no aparece, porque es la misma que la del apunte de antes.{codigo «Format of the locations table» y «The short forms»}',
        ],
      },
      {
        titulo: 'Nueve apuntes para doce',
        parrafos: [
          'Cuando varias seguidas salen del mismo trozo comparten apunte. El `84 79` vale para cinco parejas de bytes, que son la comparación, el salto, el hueco de cada uno y `NOT_TAKEN`.',
        ],
      },
      {
        titulo: 'Una línea que no es la suya',
        parrafos: [
          '[Sin el último `return`](caso:sin-el-ultimo-return), el `return None` no sale de ningún renglón, y aun así hay que apuntarle alguno. Se le pone el del `if`, que es desde donde se salta hasta él.',
        ],
      },
    ],
  },

  guardado: {
    apartados: [
      {
        parrafos: [
          'La primera vez que se importa `mitad`, su objeto de código se guarda en `__pycache__`, en un archivo que se llama `mitad.cpython-314.pyc`. Delante van cuatro números que ocupan 16 bytes, y son los que hay escritos aquí.',
        ],
      },
      {
        titulo: 'La segunda vez',
        parrafos: [
          '[Otro programa la importa](caso:dos-veces). CPython mira la hora y el tamaño de `mitad.py`, los compara con los que hay apuntados y, si son los mismos, lee el objeto del disco y se ahorra las cinco etapas.{importar «Cached bytecode invalidation»}',
        ],
      },
      {
        titulo: 'Dos versiones en un mismo segundo',
        parrafos: [
          'La hora se apunta en segundos. [Si se cambia el 3 por un 4 en el mismo segundo](caso:en-el-mismo-segundo) en que se había guardado, el archivo sigue midiendo 66 bytes, la hora es la misma, y se da por bueno lo de antes. En el archivo pone `2 * 4`, y `mitad(7)` da 3.5, como con un 6. A una persona no le da tiempo, pero a un programa que escribe archivos y los importa enseguida, sí. Se arregla guardándolo otra vez, porque la hora ya será distinta.',
        ],
      },
      {
        titulo: 'Las marcas',
        parrafos: [
          'Un 0 quiere decir que se compara la hora y el tamaño. Hay otra manera de guardarlo que en su lugar lleva un resumen del contenido, y a esa no se la engaña así. A cambio, para comprobarlo hay que leerse `mitad.py` entero cada vez.{importar «Cached bytecode invalidation»}',
        ],
      },
      {
        titulo: 'La versión',
        parrafos: [
          '3627 es el número del bytecode de Python 3.14. Si lo abre un Python con otro número, no lee lo que hay detrás y vuelve a compilar, porque en el suyo el mismo byte puede ser otra instrucción.',
        ],
      },
    ],
  },
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  ...delTextoAlArbol,
  ...deLaFilaAlGrafo,
  ...loQueSeGuarda,
};
