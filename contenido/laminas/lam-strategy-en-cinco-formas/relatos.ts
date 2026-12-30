/**
 * Lo que se lee de cada pieza. Todas cuentan el mismo color, con un fondo de 200, una tinta de 100 y una opacidad de 128.
 * Los tamaños y las instrucciones son los que imprime el programa del capítulo, compilado con GCC 15 en x86-64. Lo que
 * queda al destruir la mezcla se ha probado con GCC y con Clang, en Linux.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  gamma: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop',
  norvig: '16_pap_1996_norvig_design_patterns_in_dynamic_programming',
  abi: '06-2026-itanium-cxx-abi',
  norma: '07-spec-2023-wg21-cpp23-n4950',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  fila: {
    apartados: [
      {
        parrafos: [
          'Dieciséis colores de una fila de un dibujo, repetidos delante de cada uno de los cinco caminos. Un color es un número de 0 a 255, y encima de esta fila se va a pintar otra, la tinta, de manera que de cada dos números, el que había y el que llega, tiene que salir uno.',
          'Cuál sale depende de la mezcla, porque se puede tapar lo de abajo, oscurecerlo o aclararlo, y eso lo elige quien dibuja. El bucle que recorre la fila es siempre el mismo y da una vuelta por color, en la que pregunta qué tiene que hacer. [A quién se lo pregunta](caso:cada-vez-mas-cerca) es lo que cambia de un camino a otro.',
        ],
      },
      {
        titulo: 'Con 21 instrucciones, unos acaban y otros empiezan',
        parrafos: [
          'Cada listón de un camino es una de las instrucciones que se ejecutan por color, así que cuanto más largo es el camino, más caro sale cada uno. [Dándoles las mismas](caso:la-misma-fila) no llegan todos igual de lejos. La [plantilla](plantilla) acaba los dieciséis colores con 21, y con esas 21 [la forma virtual](virtual) ha hecho uno y va por el segundo.',
        ],
      },
      {
        titulo: 'En una foto son cientos de millones',
        parrafos: [
          'Una foto de 4000 por 3000 tiene doce millones de puntos y, como cada punto son tres colores, el bucle da 36 millones de vueltas. A 19 instrucciones por vuelta salen 684 millones, y a 1,3 salen 47.',
        ],
      },
      {
        titulo: 'Si solo hubiera una mezcla',
        parrafos: [
          'Se escribiría [la cuenta](codigo) dentro del bucle y sobrarían los cinco caminos. Hay muchos programas así, y para ellos es lo más rápido y lo más fácil de leer.',
        ],
      },
    ],
  },

  virtual: {
    apartados: [
      {
        parrafos: [
          'La mezcla es aquí un objeto, y lo único que sabe la fila es que se le puede pedir `con(fondo, tinta)` y que devuelve un color. Cuál es no lo sabe ni le hace falta. [Si se sigue la llamada](caso:dos-lecturas), se va del puntero al objeto, del objeto a la tabla de su clase y de la tabla al código, y solo entonces se hace [la cuenta](codigo).',
        ],
      },
      {
        titulo: 'El editor que partía las líneas de varias maneras',
        parrafos: [
          'Es el ejemplo del artículo de 1993 en el que se presenta este patrón. Para partir un texto en líneas se puede decidir cada corte según se llega a él o mirar antes el párrafo entero, como hace TeX. Si todas las maneras se escriben dentro del editor, hay que abrirlo con cada una nueva y el programa se va llenando de preguntas sobre cuál toca. Con un objeto para cada manera, se cambia el objeto.{gamma pp. 17 y 18}',
        ],
      },
      {
        titulo: 'Para poner otra se cambia un puntero',
        parrafos: [
          '[Se escribe en él otra dirección](caso:poner-otra) y en la vuelta siguiente ya se mezcla de otra manera. La fila se queda como estaba, sin volver a compilarla, aunque la mezcla nueva la haya escrito otra persona un año después.',
        ],
      },
      {
        titulo: 'Nueve instrucciones de cuenta y diez de camino',
        parrafos: [
          'De las 19 que se gastan por color, nueve son de la función que mezcla y diez del bucle, y entre esas diez están las dos lecturas y el salto. Pero lo que más pesa es algo que no llega a hacerse. Como desde el bucle no se ve la cuenta, el compilador no puede juntar varios colores en una instrucción, y los mezcla de uno en uno.',
          'Se arregla pidiendo más cada vez. [Con la fila entera](caso:por-filas) es la mezcla la que lleva dentro el bucle, así que las lecturas se hacen una vez por fila y la cuenta vuelve a estar a la vista. En filas de mil colores salen 1,4 instrucciones por color.',
        ],
      },
    ],
  },

  'virtual/puntero': {
    apartados: [
      {
        parrafos: [
          'Todo lo que la capa del dibujo guarda de su mezcla son estos 8 bytes, que dicen dónde está [el objeto](virtual/objeto). Cuando hay que pintar la fila, es también lo único que se le pasa.',
        ],
      },
      {
        titulo: 'Una dirección mide siempre lo mismo',
        parrafos: [
          'La opacidad son 16 bytes, la mezcla que multiplica son 8 y mañana alguien puede hacer una de 300. El hueco de la capa, en cambio, se decide al compilar, cuando todavía no se sabe cuál le va a tocar, y guardando dónde está la mezcla en vez de la mezcla cabe cualquiera.',
        ],
      },
      {
        titulo: 'Al cambiarlo hay que acordarse de la de antes',
        parrafos: [
          '[La fila ya va a otro sitio](caso:poner-otra), pero el objeto anterior sigue ocupando sus 16 bytes hasta que alguien lo destruya. Un `std::unique_ptr`, que es lo que usa el programa, lo hace solo. Con un puntero corriente es fácil olvidarse, y entonces esos bytes se quedan pedidos sin que los use nadie. También es fácil [destruirlo demasiado pronto](caso:se-destruye), y eso se paga antes.',
        ],
      },
      {
        titulo: 'Con un 0 dentro, el programa se para',
        parrafos: [
          'Es lo que hay cuando [nadie ha puesto ninguna mezcla](caso:sin-mezcla), y el bucle no lo comprueba. Va a leer los 8 bytes de la dirección 0, donde no hay memoria de este programa, así que el procesador avisa al sistema, el sistema lo para y en la pantalla sale «violación de segmento». Para evitarlo basta con mirar el puntero una vez, antes de empezar la fila.',
        ],
      },
    ],
  },

  'virtual/objeto': {
    apartados: [
      {
        parrafos: [
          'La mezcla de verdad. Son 16 bytes, la mitad para decir [de qué clase es](virtual/objeto/tabla) y la otra mitad para [su dato](virtual/objeto/dato). Por cada color [se pasa por aquí dos veces](caso:dos-lecturas), la fila para preguntar la clase y la función que mezcla para coger la opacidad.',
        ],
      },
      {
        titulo: 'Está aparte para durar más que quien lo creó',
        parrafos: [
          'Lo crea una función, por ejemplo la del menú, y tiene que seguir ahí cuando esa función haya acabado. Por eso se pide sitio en la memoria que dura hasta que se devuelve, que en el dibujo es la plancha verde. Se pide una sola vez, aunque la fila tenga un millón de colores.',
        ],
      },
      {
        titulo: 'Varias capas pueden compartir uno',
        parrafos: [
          'Mezclar no lo cambia. Se le dan dos colores, devuelve uno y se queda como estaba, así que da igual que lo señale una capa o que lo señalen veinte. En el artículo del 93 recomiendan que una estrategia no se acuerde de nada entre una llamada y la siguiente, precisamente para poder usarla en muchos sitios.{gamma p. 18} Lo que hay que llevar entonces es la cuenta de cuántas capas quedan, para no destruirlo antes de tiempo, y de eso se encarga un `std::shared_ptr`.',
        ],
      },
      {
        titulo: 'Destruirlo no avisa a las capas',
        parrafos: [
          'El puntero de cada una [sigue señalando al mismo sitio](caso:se-destruye), porque es un número que nadie ha tocado. En Linux, `malloc` aprovecha los huecos libres para apuntar cosas suyas, y la fila lee esos 8 bytes como si dijeran dónde está la tabla, con lo que el programa se para. Es el caso bueno. Si entre tanto alguien ha creado otra mezcla puede haber caído en el mismo hueco, y entonces la capa pinta con ella y nada parece roto.',
        ],
      },
    ],
  },

  'virtual/objeto/tabla': {
    apartados: [
      {
        parrafos: [
          'Los 8 primeros bytes del objeto, que escribe el constructor y dicen dónde está [la tabla de su clase](virtual/tabla).{abi §2.5.2} La fila tiene la dirección de una mezcla y no sabe de cuál, y leyendo esto se entera. En la memoria es lo único que distingue a un objeto de `Opacidad` de un número suelto.',
        ],
      },
      {
        titulo: 'Se lee en cada vuelta, aunque sea la misma',
        parrafos: [
          'El objeto no cambia en toda la fila y aun así [la lectura se repite con cada color](caso:dos-lecturas). El compilador no se la puede ahorrar, porque la función a la que se llama está en otro archivo y desde la fila no se sabe si ha tocado algo.',
        ],
      },
      {
        titulo: 'Nadie comprueba que lleve a una tabla',
        parrafos: [
          'Si el objeto se ha destruido, en estos 8 bytes puede haber cualquier cosa, y la fila [los lee igual](caso:se-destruye) y va adonde digan. Lo normal es que ahí no haya nada del programa y que el sistema lo pare. Quien busca el fallo mira la fila, que es donde se ha parado, y la fila está bien.',
        ],
      },
      {
        titulo: 'Ocho bytes por objeto, lleve lo que lleve',
        parrafos: [
          'En las capas de un dibujo no se notan. Pero si se hiciera un objeto para cada uno de los doce millones de puntos de una foto, serían 96 MB con la misma dirección repetida.',
        ],
      },
    ],
  },

  'virtual/objeto/dato': {
    apartados: [
      {
        parrafos: [
          'La opacidad, un número de 0 a 255 que dice cuánto tapa la tinta. Con 0 no se ve, y con 255 no deja ver nada de lo de abajo. Esta es de 128, casi la mitad justa, y en la memoria son los bytes `80 00 00 00`.',
        ],
      },
      {
        titulo: 'La fila no sabe que existe',
        parrafos: [
          'Quien la lee es [la función que mezcla](codigo), [cuando ya se ha llegado a ella](caso:dos-lecturas), porque lo que se le pasa es la dirección del objeto entero. Por eso cada clase puede llevar dentro lo que le haga falta, sea un número, sean tres o sea una imagen.',
        ],
      },
      {
        titulo: 'Por qué se dejan cuatro bytes sin usar',
        parrafos: [
          'El objeto empieza por una dirección, y las direcciones se guardan en múltiplos de 8. Para que al poner varios objetos seguidos todos empiecen en uno, cada objeto tiene que medir también un múltiplo de 8. Con los 8 de la dirección y los 4 de la opacidad son 12, y se rellena hasta 16.',
        ],
      },
      {
        titulo: 'Con una opacidad de 300, el blanco sale casi negro',
        parrafos: [
          'Nada impide ponerla. Con un fondo negro, que es 0, y una tinta blanca, que es 255, la cuenta da 300, y al guardarla en un byte se le quitan 256 y quedan 44. El sitio para comprobarlo es el constructor, que se ejecuta una vez por capa, porque comprobarlo en la cuenta sería hacerlo en cada color.',
        ],
      },
    ],
  },

  'virtual/tabla': {
    apartados: [
      {
        parrafos: [
          'Una lista con las direcciones de las funciones de `Opacidad`, una por cada cosa que se le puede pedir a una mezcla. La escribe el compilador. De las tres casillas que se ven, las dos primeras son del destructor, que está dos veces porque una versión solo destruye el objeto y la otra, además, devuelve su memoria.{abi §2.5.2} La tercera es [la de `con`](virtual/tabla/con).',
        ],
      },
      {
        titulo: 'Mil objetos y una sola tabla',
        parrafos: [
          'Si cada objeto llevara dentro las tres direcciones, gastaría 24 bytes en lugar de 8, y con cincuenta funciones serían 400. Como para toda la clase son las mismas, se escriben una vez y cada objeto guarda solo dónde están.',
        ],
      },
      {
        titulo: 'Otra clase tiene las mismas casillas y otras direcciones',
        parrafos: [
          'La mezcla que multiplica [llega a otra cuenta por el mismo camino](caso:poner-otra), porque en su tabla las casillas van en el mismo orden y lo que está escrito en ellas es distinto. Vista desde la memoria, heredar de `Mezcla` es eso.',
        ],
      },
      {
        titulo: 'Está donde nadie puede escribir',
        parrafos: [
          'Un error que escriba donde no debe puede estropear un objeto, y entonces falla uno. Si estropeara la tabla fallarían a la vez todos los de la clase. No llega a pasar, porque está en una zona de solo lectura y al que lo intenta lo para el sistema.',
        ],
      },
    ],
  },

  'virtual/tabla/con': {
    apartados: [
      {
        parrafos: [
          'Aquí [se acaba el camino](caso:dos-lecturas). En esta casilla está la dirección de `Opacidad::con`, y el `call` del bucle la lee y salta allí en la misma instrucción.',
        ],
      },
      {
        titulo: 'La fila la encuentra por el sitio que ocupa',
        parrafos: [
          'Las casillas van en el orden en que están escritas las funciones en la clase.{abi §2.5.2} Como el destructor va delante y gasta dos, `con` es la tercera y empieza 16 bytes más allá del principio. En cualquier clase que herede de `Mezcla` está en el mismo sitio, así que en las instrucciones de la fila basta con que ponga ese 16.',
        ],
      },
      {
        titulo: 'Una función nueva delante la descoloca',
        parrafos: [
          'Alguien añade a `Mezcla` otra función virtual antes de `con`, compila otra vez sus mezclas y no se acuerda del archivo de la fila, que sigue yendo a los 16 bytes. Allí hay ahora otra función, y la fila la llama sin que nadie avise. Las bibliotecas que la gente ya tiene instaladas añaden las suyas al final por este motivo.',
        ],
      },
      {
        titulo: 'El salto casi siempre se adivina',
        parrafos: [
          'Antes de haber leído la casilla, el procesador ya ha apostado por dónde va a seguir, y acierta casi siempre, porque en toda la fila se va al mismo sitio. Lo caro es que, con un salto en medio, el compilador no puede juntar dieciséis colores en [la misma cuenta](codigo).',
        ],
      },
    ],
  },

  puntero: {
    apartados: [
      {
        parrafos: [
          'Lo mismo que hay en [la casilla de la tabla](virtual/tabla/con), la dirección de una función, pero sin la tabla y sin el objeto. Por eso no se pide memoria ni hay que leer nada por el camino.',
        ],
      },
      {
        titulo: 'De 19 a 17, que es menos de lo que se espera',
        parrafos: [
          'Se ahorran las dos lecturas y poco más. El salto sigue ahí, desde el bucle tampoco se ve [la cuenta](codigo) y los colores se siguen mezclando de uno en uno.',
        ],
      },
      {
        titulo: 'No tiene dónde guardar la opacidad',
        parrafos: [
          'Para multiplicar no hacen falta datos, pero la mezcla con opacidad necesita su 128 y en una dirección no hay sitio para él. En C se resuelve con otro parámetro, un puntero a lo que sea que la fila entrega en cada llamada sin mirar qué es. Entonces ya son dos cosas que hay que guardar juntas, y se va pareciendo a [un objeto](virtual/objeto).',
        ],
      },
      {
        titulo: 'Se fía de la dirección que le den',
        parrafos: [
          'Para [poner otra mezcla](caso:poner-otra) se escribe la de cualquier función que reciba dos colores y devuelva uno. Si es un 0, [se salta a la dirección 0](caso:sin-mezcla) y el programa se para, y si es la de otra cosa, se ejecuta lo que haya allí.',
        ],
      },
    ],
  },

  function: {
    apartados: [
      {
        parrafos: [
          '32 bytes en los que se puede guardar cualquier cosa a la que se le den dos colores y devuelva uno. Puede ser una función, un objeto o una lambda, que es una función sin nombre escrita en el sitio donde hace falta.',
        ],
      },
      {
        titulo: 'Lleva datos, y no hay que escribir una clase',
        parrafos: [
          'Tiene lo bueno [del objeto](virtual) y lo bueno [del puntero](puntero), porque recuerda la opacidad y se cambia sin heredar de nadie. Peter Norvig enseñaba en 1996 que, en los lenguajes en los que una función se puede guardar en una variable, este patrón no se ve. Se queda en eso, en una variable que guarda una función.{norvig p. 16}',
        ],
      },
      {
        titulo: 'Un hueco y dos direcciones',
        parrafos: [
          '[El hueco](function/bufer) son 16 bytes para lo guardado. Las direcciones son las de dos funciones, la que sabe [copiarlo y destruirlo](function/gestor) y la que sabe [llamarlo](function/invocador), y en [cada llamada](caso:por-dentro-de-function) se pasa por las tres cosas.',
        ],
      },
      {
        titulo: 'Es la forma que más instrucciones gasta',
        parrafos: [
          'Son 23 por color. En cada vuelta mira si está vacío, y antes de saltar tiene que dejar los dos colores en la memoria, porque a la otra función le llegan sus direcciones y no los números.',
        ],
      },
      {
        titulo: 'Si está vacío, lo dice',
        parrafos: [
          'Para algo lo miraba en cada vuelta. [Lanza una excepción](caso:sin-mezcla), `std::bad_function_call`,{norma §22.10.17.3.5, párr. 2} que el programa puede recoger. Con el objeto y con el puntero nadie mira nada, y el programa se para.',
        ],
      },
    ],
  },

  'function/bufer': {
    apartados: [
      {
        parrafos: [
          '16 bytes para guardar lo que sea, si cabe. La lambda de la opacidad se ha traído un número de 4 bytes y sobran 12, y [la que multiplica](caso:poner-otra), que no se trae nada, lo deja vacío.',
        ],
      },
      {
        titulo: 'Lo pequeño se guarda sin pedir memoria',
        parrafos: [
          'Sin el hueco, hasta la lambda más corta costaría una petición, y hay programas que crean miles. La norma recomienda no pedirla para las cosas pequeñas, aunque no dice cuánto es pequeño.{norma §22.10.17.3.2, párr. 15} En la biblioteca de GCC son 16 bytes.',
        ],
      },
      {
        titulo: 'Un `std::shared_ptr` mide 16 y tampoco cabe',
        parrafos: [
          'Aquí solo va lo que se puede copiar byte a byte, y al copiar un `std::shared_ptr` hay que sumar uno a su cuenta. Así que se guarda [fuera](function/fuera), igual que todo lo que [pasa de 16 bytes](caso:no-cabe), y lo que queda en el hueco es una dirección.',
        ],
      },
      {
        titulo: 'Un dato más puede costar una petición',
        parrafos: [
          'Desde fuera no se nota nada, porque los 32 bytes son los mismos y se llama igual. Pero una lambda de 16 bytes a la que se le añade un dato pasa a medir 24, y desde ese día cada vez que se guarda se pide memoria sin que haya cambiado nada más en el programa.',
        ],
      },
    ],
  },

  'function/gestor': {
    apartados: [
      {
        parrafos: [
          'Un `std::function` mide lo mismo lleve lo que lleve, y mirándolo no hay manera de saber qué tiene dentro. Lo sabe la función a la que llevan estos 8 bytes, y cuando hay que copiar, mover o destruir lo que hay en [el hueco](function/bufer), se le pide a ella.',
        ],
      },
      {
        titulo: 'Se escribe cuando todavía se sabe qué es',
        parrafos: [
          'Quien lo guarda es el único momento del programa en el que se ve qué es, así que el compilador aprovecha para escribir ahí una función a medida y deja aquí su dirección.',
        ],
      },
      {
        titulo: 'Copiarlo puede ser barato o no',
        parrafos: [
          'Copiar la opacidad son 4 bytes, y [copiar la curva](caso:no-cabe) es pedir otros 256 y llenarlos. Si en vez de copiar se mueve, la curva se queda donde está y solo cambia de dueño.',
          'Hay una manera muy corriente de copiar sin querer, que es recibir el `std::function` tal cual, sin `&`, porque quien lo hace se queda con una copia en cada llamada. La fila lo recibe con `const` y `&`, y no copia nada.',
        ],
      },
      {
        titulo: 'Un 0 aquí quiere decir que está vacío',
        parrafos: [
          '[Se mira antes de cada llamada](caso:por-dentro-de-function), de manera que en una fila de un millón se mira un millón de veces y sale siempre lo mismo.',
        ],
      },
    ],
  },

  'function/invocador': {
    apartados: [
      {
        parrafos: [
          'Es como si [la tabla](virtual/tabla) tuviera una sola casilla y fuera dentro del propio objeto. En estos 8 bytes está la dirección de la función que hace la llamada.',
        ],
      },
      {
        titulo: 'Cada cosa se llama a su manera',
        parrafos: [
          'A una función se le dan los dos colores y ya está, mientras que a una lambda hay que decirle también dónde están sus datos. Quien lo sabe es esta función pequeña, escrita para lo que hay guardado, que [va al hueco](caso:por-dentro-de-function), coge lo que haga falta y hace [la cuenta](codigo).',
        ],
      },
      {
        titulo: 'Un viaje menos que el objeto, y tarda más',
        parrafos: [
          'En [la forma virtual](virtual) hay que ir al objeto para saber dónde está la tabla, y a la tabla para saber adónde saltar. Aquí la dirección está a mano, pero lo que se gana se va en mirar si hay algo guardado y en dejar los colores en la memoria.',
        ],
      },
      {
        titulo: 'Con un puntero a función dentro, se salta dos veces',
        parrafos: [
          'Primero a esta función pequeña y, desde ella, a la dirección que hay en [el hueco](function/bufer). Meter en un `std::function` algo que ya se podía llamar no lo hace nunca más rápido.',
        ],
      },
    ],
  },

  'function/fuera': {
    apartados: [
      {
        parrafos: [
          'Una curva de tonos, que es una lista de 256 bytes con una casilla para cada tinta posible y, en cada casilla, el color que sale. [Con una tinta de 100](caso:no-cabe) se mira la casilla 100, donde pone 39. Cada piso del bloque son 32 bytes, lo que mide el `std::function` entero.',
        ],
      },
      {
        titulo: 'Un hueco mayor lo pagarían todos',
        parrafos: [
          'Para que la curva cupiera dentro, el `std::function` tendría que pasar de 32 bytes a 272, y los gastaría también cuando solo guardase un número de 4.',
        ],
      },
      {
        titulo: '3000 peticiones para guardar la misma curva',
        parrafos: [
          'Cuesta una petición al crearlo, otra cada vez que se copia y una lectura más en cada llamada. Con uno por dibujo no se nota, pero si se crea uno por fila, en una foto de 3000 filas se pide memoria 3000 veces y se guarda en todas lo mismo. La devuelve [el gestor](function/gestor) cuando el `std::function` se destruye o se le guarda otra cosa.',
        ],
      },
      {
        titulo: 'Cómo guardarla sin pedir nada',
        parrafos: [
          'Se deja la curva en otro sitio y la lambda se lleva solo su dirección, que son 8 bytes y [caben](function/bufer). A cambio hay que cuidar de que la curva dure más que la lambda.',
        ],
      },
    ],
  },

  plantilla: {
    apartados: [
      {
        parrafos: [
          'La fila se escribe con un sitio en blanco para la mezcla, `template <class F>`, y el compilador hace una copia de la fila por cada mezcla con la que se use. En esa copia [la cuenta](codigo) está escrita dentro del bucle, y por eso apenas hay camino.',
        ],
      },
      {
        titulo: 'De 17 instrucciones a 9, y de 9 a 1,3',
        parrafos: [
          'Al no llamar a nadie, las 17 [del puntero](puntero) se quedan en 9. Y como el compilador tiene la cuenta delante, usa instrucciones que trabajan con dieciséis colores a la vez, con lo que las 9 se quedan en 1,3. [Con las cinco a la vez](caso:la-misma-fila) se ve la diferencia, porque esta ha acabado cuando la virtual va por el segundo color.',
        ],
      },
      {
        titulo: 'Con doce mezclas hay doce copias del bucle',
        parrafos: [
          'Cuál se usa queda decidido al compilar, y con el programa en marcha [ya no se puede cambiar](caso:poner-otra). Un editor con doce mezclas necesita las doce copias y algo que escoja entre ellas, que suele ser [un `switch`](enum).',
        ],
      },
      {
        titulo: 'Si falta la mezcla, no compila',
        parrafos: [
          '[Se entera quien lo está escribiendo](caso:sin-mezcla). En las otras cuatro formas el sitio de la mezcla se puede quedar vacío, y eso no se sabe hasta que el programa llega a pintar esa fila.',
        ],
      },
    ],
  },

  'plantilla/dato': {
    apartados: [
      {
        parrafos: [
          'Los 4 bytes que se ha traído la lambda, la opacidad. Qué función hay que ejecutar no se guarda en ninguna parte, porque cada lambda es de un tipo distinto y al compilador le basta con el tipo. La que multiplica no necesita ningún número, y [al ponerla](caso:poner-otra) estos 4 bytes desaparecen.',
        ],
      },
      {
        titulo: 'Se lee una vez y no se vuelve a buscar',
        parrafos: [
          'Antes de empezar la fila se pone en un registro, que es memoria del propio procesador. En [la forma virtual](virtual/objeto/dato) se lee con cada color, porque desde allí nadie puede asegurar que siga siendo 128.',
        ],
      },
      {
        titulo: 'Norvig la llamaba un objeto del revés',
        parrafos: [
          'Un objeto son unos datos con lo que se puede hacer con ellos, y una lambda, algo que se puede hacer con los datos que necesita. Es casi lo mismo sin el gasto de escribir una clase.{norvig p. 14}',
        ],
      },
      {
        titulo: 'Copiar el número o señalarlo',
        parrafos: [
          'La lambda puede traerse una copia, `[c = 128]`, o señalar a la variable donde está, `[&c]`. En el segundo caso, si la variable desaparece antes que la lambda, se lee lo que haya quedado en su sitio, y pasa como con [la capa que señala a una mezcla destruida](caso:se-destruye).',
        ],
      },
    ],
  },

  enum: {
    apartados: [
      {
        parrafos: [
          'Un byte que dice cuál de las mezclas conocidas toca. Aquí 0 multiplica, 1 suma y 2 resta, y dentro de la fila hay un `switch` que lo mira y hace la cuenta de ese número.',
        ],
      },
      {
        titulo: 'El compilador escribe tres bucles',
        parrafos: [
          'Tal como está escrito, se pregunta en cada color. Con `-O3`, GCC ve que el byte no cambia mientras dura la fila y le da la vuelta. Escribe un bucle para cada mezcla, pregunta una vez y entra en el suyo, y como en cada uno la cuenta está a la vista, va tan deprisa como [la plantilla](plantilla).',
        ],
      },
      {
        titulo: 'Cambiar es fácil, y añadir, según qué',
        parrafos: [
          '[Para cambiar](caso:poner-otra) se escribe otro número. Para añadir una mezcla hay que abrir este `switch` y todos los que haya por el programa con la misma lista. Con [los objetos](virtual) pasa al revés, porque una mezcla nueva no obliga a tocar nada, y pedirles a todas algo nuevo, como un nombre para el menú, obliga a tocarlas todas.',
        ],
      },
      {
        titulo: 'Se puede guardar en un archivo',
        parrafos: [
          'Un 1 significa lo mismo mañana y en otro ordenador. Con una dirección no se puede contar, porque cada vez que arranca el programa las cosas pueden estar en otro sitio.',
        ],
      },
      {
        titulo: 'Un 7 no es de ninguna, y nadie lo dice',
        parrafos: [
          '[El archivo estaba estropeado](caso:sin-mezcla) y trae un 7. En este `enum` caben los 256 valores del byte, tengan nombre o no,{norma §9.7.1, párr. 8} y como el `switch` no tiene nada para el 7, la fila acaba sin haber cambiado ningún color. De las cinco es la peor para darse cuenta, porque el programa ni se para ni dice nada. Se arregla con un `default` que proteste.',
        ],
      },
    ],
  },

  codigo: {
    apartados: [
      {
        parrafos: [
          'Lo que había que hacer desde el principio. En los letreros, `f` es el fondo y `t`, la tinta. Con un fondo de 200 y una tinta de 100, multiplicar da 78, que son 20 000 entre 255 sin los decimales, y sumar da 255, que es el tope.',
          'Con una opacidad de 128, el fondo cuenta 127 veces y la tinta, 128. Son 200 × 127 más 100 × 128, que juntos hacen 38 200, y entre 255 salen 149. Si la opacidad fuera 0 se quedaría el fondo tal cual, y con 255, la tinta.',
        ],
      },
      {
        titulo: 'Se tarda más en llegar que en hacerla',
        parrafos: [
          'La cuenta es la misma en los cinco sitios, y lo que cambia es cuánto hay que andar hasta ella. En [la forma virtual](virtual) son diez instrucciones de camino para una cuenta de nueve.',
        ],
      },
      {
        titulo: 'De uno en uno o de dieciséis en dieciséis',
        parrafos: [
          'Un color es un byte, y en el procesador hay registros de 16 bytes. En los dos caminos de la derecha el compilador tiene la cuenta dentro del bucle y [la hace con dieciséis colores a la vez](caso:la-misma-fila), y por eso en el dibujo sale de ella un peine que llega a todos. En los otros tres, la cuenta es una función que recibe un color y devuelve otro, y no hay manera de darle dieciséis.',
        ],
      },
      {
        titulo: 'Con una cuenta larga da igual el camino',
        parrafos: [
          'Un desenfoque que lee 25 colores para sacar uno hace 25 lecturas, 25 multiplicaciones y 25 sumas. Son ya 75 instrucciones, y al lado de tantas, diez de camino apenas se notan. Aquí se notan porque mezclar cuesta muy poco.',
        ],
      },
    ],
  },
};
