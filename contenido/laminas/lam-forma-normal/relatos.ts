/**
 * Lo que se lee de cada pieza. Qué función gana en cada situación, y qué dicen los compiladores cuando no gana ninguna, está
 * grabado con GCC y con Clang en `ejemplos/subsuncion-de-restricciones/desmontar`. Los dos arreglos están en `deshacer`, y lo
 * que se tarda en comparar cuando hay muchas maneras, en `maneras`.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  norma: '07-spec-2023-wg21-cpp23-n4950',
  buenos: '08-paper-2017-stroustrup-p0557r1-good-concepts',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  llamada: {
    apartados: [
      {
        parrafos: [
          '`ver(7)` puede ir a cualquiera de [las dos funciones](funciones), porque las dos se llaman `ver` y reciben una cosa. Lo primero que se mira es si ese 7 cumple lo que pide cada una, y para eso basta con saber que es un `int`, un entero de cuatro bytes.',
        ],
      },
      {
        titulo: 'La función que no admite el tipo se retira',
        parrafos: [
          'Un 1.5 ocupa ocho bytes y no es un `Corto`. Si la otra función pide un `Numero`, [solo queda ella](caso:con-un-double) y se la llama sin haber comparado nada.{norma §12.2.3, párr. 3} Con [un texto](caso:con-un-texto) se retiran las dos, y el programa no compila.',
        ],
      },
      {
        titulo: 'Si quedan dos, el 7 ya no ayuda',
        parrafos: [
          'Un `int` cumple las dos condiciones, así que hay que elegir, y para eso se lee lo que pide cada función sin volver a mirar con qué se la ha llamado. Por eso un 7 puede quedarse sin función por culpa de [los números con coma](segunda), que también son `Corto` si caben en cuatro bytes.',
        ],
      },
    ],
  },

  funciones: {
    apartados: [
      {
        parrafos: [
          'La de arriba admite lo que sea un [`Corto`](corto) y la de abajo, lo que sea [un `Entero`](rival). En lo demás no hay ninguna diferencia, porque las dos reciben una sola cosa, del tipo que sea, y la copian.',
        ],
      },
      {
        titulo: 'Las condiciones se comparan cuando todo lo demás empata',
        parrafos: [
          'Antes se han mirado las conversiones que necesita cada una{norma §12.2.4.1, párr. 2} y, como son dos plantillas, cuál tiene los parámetros más concretos.{norma §13.7.7.3, párr. 6} Si la de abajo recibiera un `int` a secas, ganaría ella, pidiera lo que pidiera la de arriba. El orden completo está en «Sobrecargar y especializar».',
        ],
      },
      {
        titulo: 'Basta con cambiar lo que pide la de abajo',
        parrafos: [
          'Cuando pide [`Numero`](caso:contra-numero) en lugar de `Entero`, gana la de arriba, y también cuando [no pide nada](caso:sin-condicion). Con [ocho bytes o menos](caso:ocho-bytes) la llamada vuelve a ser ambigua, y eso que todo lo que es un `Corto` ocupa menos de ocho.',
        ],
      },
      {
        titulo: 'Antes había que decirle a cada una cuándo no valía',
        parrafos: [
          'Con `enable_if`, a la de `Entero` había que añadirle que el tamaño pasara de cuatro, para que nunca sirvieran las dos a la vez, y con una tercera había que volver a tocar las otras. A Stroustrup le contaban que en los programas de verdad era bastante penoso de mantener.{buenos §5, pág. 15} Con los conceptos, cada función dice lo que necesita y es el compilador el que compara.',
        ],
      },
    ],
  },

  corto: {
    apartados: [
      {
        parrafos: [
          'Quien lee `Corto` entiende un número de cuatro bytes como mucho. Al compilador ese nombre no le dice si es pedir más o menos que `Entero`, así que [lo desmonta](caso:desmontar-corto). Pone la definición en el sitio del nombre, hace lo mismo con los nombres que aparezcan y para cuando solo quedan preguntas sueltas.{norma §13.5.4, párr. 1} A lo que queda se le llama forma normal.',
        ],
      },
      {
        titulo: 'Llevar `Entero` dentro no es pedir un entero',
        parrafos: [
          '`Entero` está dentro de `Numero`, y `Numero`, dentro de `Corto`, y aun así un `float` es un `Corto`, porque entre `Corto` y `Entero` hay [un `||`](o), y con eso basta para que ser un entero deje de ser obligatorio.',
        ],
      },
      {
        titulo: 'Al cambiar la línea 11 puede cambiar quién gana',
        parrafos: [
          'Prueba a escribir [`Entero` donde pone `Numero`](caso:solo-enteros). Con un 7 la condición contesta lo mismo que antes, y a las dos funciones no se les ha tocado ni una letra, pero ahora cualquier `Corto` es un entero, y gana la función que pide `Corto`.',
        ],
      },
    ],
  },

  y: {
    apartados: [
      {
        parrafos: [
          'Lo primero que aparece al abrir `Corto` es un `&&` que une dos partes, [`Numero`](numero) y [el tamaño](tamano), y hay que cumplir las dos. En la tabla es la «y» que va entre dos fichas del mismo renglón.',
        ],
      },
      {
        titulo: 'El orden cuenta para preguntar y no para comparar',
        parrafos: [
          'Cuando se le pregunta por un tipo, el compilador empieza por la izquierda, y si ahí sale que no, lo de la derecha ni lo mira.{norma §13.5.2.2, párr. 2} Cuando compara condiciones necesita todas las fichas, estén donde estén, así que con [las dos partes cambiadas de sitio](caso:al-reves) sigue ganando `Corto` a `Numero`.',
        ],
      },
      {
        titulo: 'Un `&&` metido en un `bool(…)` no se separa',
        parrafos: [
          '`bool(Numero<T> && (sizeof(T) <= 4))` admite los mismos tipos que `Corto`, pero [se queda en una sola ficha](caso:encerrado). Dentro va lo que pide `Numero`, pero el compilador no mira ahí, y la llamada sale ambigua. Unos paréntesis sueltos no esconden nada, porque desaparecen al desmontar.{norma §13.5.4, párr. 1}',
        ],
      },
    ],
  },

  numero: {
    apartados: [
      {
        parrafos: [
          'A la izquierda del `&&` hay otro nombre, y se hace con él lo mismo que con `Corto`. `Numero` se cambia por lo que pone en la línea 9, `Entero<T> || ConComa<T>`, y salen [un `||`](o) y dos nombres más.',
        ],
      },
      {
        titulo: 'Con `&&` se pide más, y con `||`, menos',
        parrafos: [
          'Un concepto hecho con otro puede pedir más que él o menos, y eso lo decide el signo. `Corto` es `Numero` y algo más, así que [gana a la función que pida `Numero`](caso:contra-numero). `Numero` es `Entero` u otra cosa, y entre esos dos gana `Entero`, que es el de dentro.',
        ],
      },
      {
        titulo: 'Así quedan ordenados los conceptos de la biblioteca',
        parrafos: [
          '`std::signed_integral` está escrito como `integral<T> && is_signed_v<T>`{norma §18.4.7}, y por eso, con un `int`, una función que lo pida gana a la que pida `std::integral`. Nadie le ha dado al compilador una lista de qué concepto va delante de cuál, porque la saca él al desmontarlos.{buenos §6, pág. 16}',
        ],
      },
    ],
  },

  o: {
    apartados: [
      {
        parrafos: [
          'De las dos partes que une un `||` basta con una. Se puede ser un `Numero` por [ser un entero](entero) o por [tener coma](coma), y de ahí vienen los dos renglones de la tabla, que son las dos maneras de ser un `Corto`.',
        ],
      },
      {
        titulo: 'Lo que está fuera del `||` va en los dos renglones',
        parrafos: [
          'El tamaño lo pide el `&&` de fuera, y hace falta tanto si el número tiene coma como si no. Al [repartir las fichas](caso:desmontar-corto), la suya se pone dos veces.',
        ],
      },
      {
        titulo: 'Hay que ganar en todas las maneras',
        parrafos: [
          'Como al comparar no se mira el tipo, no se sabe por cuál de las dos se va a cumplir `Corto`. Solo se puede decir que pide todo lo que pide la otra si es verdad en [el primer renglón](primera) y también en [el segundo](segunda).{norma §13.5.5, párr. 1}',
        ],
      },
      {
        titulo: 'Cada `||` que se une con `&&` multiplica las maneras por dos',
        parrafos: [
          'Con otra pareja habría cuatro renglones, y con catorce parejas, 16\u202F384. Elegir entre dos funciones que piden todo eso le cuesta a GCC 15 lo mismo que con dos parejas, y a Clang 21, en la máquina en que se ha medido, más de cincuenta veces eso. Si esas alternativas no se van a comparar con las de nadie, metiendo cada pareja en [un `bool(…)`](y) se queda en una ficha y ya no hay nada que multiplicar.',
        ],
      },
    ],
  },

  entero: {
    apartados: [
      {
        parrafos: [
          'Detrás del nombre `Entero` está `std::is_integral_v<T>`, y ahí se acaba, porque no quedan nombres ni signos que separar. A una pregunta que ya no se puede partir se le llama restricción atómica, o átomo. En el dibujo es una ficha, y lleva apuntada la línea en la que está escrita.',
        ],
      },
      {
        titulo: 'Dos fichas son la misma si salen del mismo sitio',
        parrafos: [
          'La función de abajo pide `Entero`, y al desmontarlo se llega también a la línea 5. Por eso la ficha de una llena el hueco de la otra. Si la de abajo [copia la pregunta](caso:escrito-a-mano) en vez de usar el nombre, la suya sale de la línea 16 y ya no vale, aunque ponga lo mismo letra por letra. En una plantilla con dos tipos haría falta, además, que preguntaran por el mismo.{norma §13.5.2.3, párr. 2}',
        ],
      },
      {
        titulo: 'Así el compilador no tiene que entender la pregunta',
        parrafos: [
          '`sizeof(T) <= 4` y `sizeof(T) < 5` admiten los mismos tipos, y para verlo hay que echar una cuenta, que en otra condición podría ser una función entera. Con mirar de dónde sale cada una, el compilador se la ahorra, y el trabajo pasa a quien escribe, que tiene que ponerle un nombre a cualquier pregunta que vayan a compartir dos funciones.',
        ],
      },
    ],
  },

  coma: {
    apartados: [
      {
        parrafos: [
          'La otra parte del `||` es la de `ConComa`, que pregunta `std::is_floating_point_v<T>` en la línea 7. Por ella entra en `Corto` un `float`, que ocupa cuatro bytes y no es un entero.',
        ],
      },
      {
        titulo: 'De esta ficha viene el empate con `Entero`',
        parrafos: [
          'Es la que lleva [el segundo renglón](segunda), donde falta la de los enteros. Cuando [`Corto` se hace con `Entero`](caso:solo-enteros) desaparecen la ficha y el renglón, y la llamada deja de ser ambigua.',
        ],
      },
      {
        titulo: 'Prohibir los números con coma no la quita',
        parrafos: [
          'Con [`Numero<T> && !ConComa<T>`](caso:sin-coma) también se admiten solo los enteros, pero esta ficha sigue ahí. La negación es una pregunta más, escrita en la línea 11{norma §13.5.2.2, párr. 5}, y en el segundo renglón se juntan «con coma» y «sin coma». No hay ningún tipo que cumpla las dos cosas, pero el compilador no lo sabe, y para él es una manera como otra cualquiera de ser un `Corto`, en la que falta la ficha de los enteros. Pedir además que quepa en cuatro bytes tampoco la quitaría.',
        ],
      },
    ],
  },

  tamano: {
    apartados: [
      {
        parrafos: [
          'A la derecha del `&&` va `sizeof(T) <= 4`, escrito allí mismo, en la línea 11. Es una ficha desde el principio, porque no tiene ningún nombre que quitar.',
        ],
      },
      {
        titulo: 'Es lo que les falta a `Entero` y a `Numero`',
        parrafos: [
          'Ninguno de los dos pregunta por el tamaño, así que un `long long`, de ocho bytes, los cumple y no es un `Corto`. Mientras `Corto` lleve esta ficha, ninguna función que pida solo uno de ellos puede ganarle, y [la de `Numero`](caso:contra-numero) pierde por eso.',
        ],
      },
      {
        titulo: 'El compilador no sabe que cuatro es menos que ocho',
        parrafos: [
          'Si la otra función pide [ocho bytes o menos](caso:ocho-bytes), a cualquiera le parecerá que `Corto` pide más, pero el compilador tiene dos fichas de dos líneas distintas y no les busca nada en común. Para que gane `Corto` hay que [ponerle dentro la condición de la otra](caso:mediano-dentro), `Mediano<T> && (sizeof(T) <= 4)`, aunque para saber qué tipos entran esté de más.',
        ],
      },
      {
        titulo: 'La respuesta tiene que ser un `bool`',
        parrafos: [
          'En un `if` se puede poner un número, y vale por un sí mientras no sea cero. En una condición, `requires (sizeof(T))` es un error, y el programa no compila aunque haya otra función que sirva.{norma §13.5.2.3, párr. 3}',
        ],
      },
    ],
  },

  primera: {
    apartados: [
      {
        parrafos: [
          'Un entero que quepa en cuatro bytes es un `Corto`, y en este renglón están las dos fichas que lo dicen, la de la línea 5 y la de la línea 11. A la derecha hay un hueco por cada cosa que pide [la otra función](rival).',
        ],
      },
      {
        titulo: 'Se llenan los huecos, y las fichas que sobren dan igual',
        parrafos: [
          '`Entero` pone un hueco y [la ficha de los enteros](entero) entra en él. La del tamaño se queda en su sitio y no estorba, porque solo se comprueba que no falte nada de lo que pide la otra.',
        ],
      },
      {
        titulo: 'Con este renglón solo, ganaría `Corto`',
        parrafos: [
          'Es lo que pasa cuando [solo admite enteros](caso:solo-enteros), pero con la definición de antes hay [otro debajo](segunda) que también se mira.',
        ],
      },
    ],
  },

  segunda: {
    apartados: [
      {
        parrafos: [
          'Un `float` también es un `Corto`, y lo es por las fichas de las líneas 7 y 11. El hueco de la derecha sigue pidiendo la de la línea 5, que aquí no está, así que se queda vacío.',
        ],
      },
      {
        titulo: 'Con un hueco vacío ya no se gana',
        parrafos: [
          'Decir que `Corto` pide todo lo que pide `Entero` es decir que cualquier `Corto` es un entero, y con `1.5f` se ve que no. Si la otra pide [`Numero`](caso:contra-numero), en ese hueco cabe también la ficha de la línea 7, y el renglón se llena.',
        ],
      },
      {
        titulo: 'Cuenta aunque nadie llame con un número con coma',
        parrafos: [
          'El 7 de la llamada es un `Corto` por [el renglón de arriba](primera), y este no tiene nada que ver con él. Cuenta igual, porque lo que se compara son dos condiciones escritas y el resultado tiene que valer para todas las llamadas. A cambio, para saber cuál pide más basta con leer las dos funciones.',
        ],
      },
    ],
  },

  rival: {
    apartados: [
      {
        parrafos: [
          'Lo que pide la otra función se desmonta igual, y de ahí salen los huecos. `Entero` se queda en una ficha y pone uno solo. `Corto`, visto desde el otro lado, pone dos, el del número y el del tamaño.',
        ],
      },
      {
        titulo: 'Se compara en los dos sentidos',
        parrafos: [
          'Primero se mira si `Entero` pide todo lo que pide `Corto`, y le falta lo del tamaño. Después, si [`Corto`](corto) pide todo lo que pide `Entero`. Para ganar hay que pedirlo todo y que a la otra le falte algo.{norma §13.5.5, párr. 4}',
        ],
      },
      {
        titulo: 'Cuanto más admite, más fácil es ganarle',
        parrafos: [
          '[`Numero`](caso:contra-numero) también pone un solo hueco, pero le vale la ficha de la línea 5 o la de la 7, y con eso `Corto` llena los dos renglones. Si [no pide nada](caso:sin-condicion) no hay ni huecos, y pierde contra cualquiera que pida algo y admita el tipo.{norma §13.5.5, párr. 3} Es una manera cómoda de tener una función que valga para todo y añadir al lado otra mejor para unos pocos tipos, sin tocar la primera.',
        ],
      },
    ],
  },

  resultado: {
    apartados: [
      {
        parrafos: [
          "A cada función [le falta algo de lo que pide la otra](caso:contra-entero), y Clang contesta `call to 'ver' is ambiguous`. GCC dice lo mismo con otras palabras, y los dos enseñan debajo las dos candidatas.",
        ],
      },
      {
        titulo: 'Pedir lo mismo también es empatar',
        parrafos: [
          'Si [`Corto` es otro nombre de `Numero`](caso:piden-lo-mismo), cada una pide todo lo que pide la otra y tampoco gana nadie. El mensaje es el mismo que antes, así que para saber por qué se ha empatado hay que desmontar las dos condiciones a mano.',
        ],
      },
      {
        titulo: 'Una tercera función deshace el empate',
        parrafos: [
          'Los enteros cortos cumplen las dos condiciones, y si se quiere hacer algo especial con ellos se escribe una función que pida `Corto<T> && Entero<T>`. Lleva las fichas de una y de la otra, así que les gana a las dos y se queda con el 7, mientras que `ver(1.5f)` y `ver(7LL)` siguen yendo adonde iban.',
        ],
      },
      {
        titulo: 'Cuando no sirve ninguna, el error es otro',
        parrafos: [
          "Con [un texto](caso:con-un-texto) sale `no matching function for call to 'ver'`, y ahí Clang sí que desmonta las condiciones por escrito. Dice que el texto no cumple `Corto` porque no cumple `Numero`, y va bajando hasta las preguntas de las líneas 5 y 7.",
        ],
      },
    ],
  },
};
