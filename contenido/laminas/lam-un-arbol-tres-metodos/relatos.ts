/**
 * Lo que se lee de cada pieza de la lámina de los tres métodos. Las llamadas, las comparaciones, los apuntes y los errores
 * salen de `ejemplos/analisis-sintactico/de-l`. Una prueba lo compara.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  pratt: '06-1973-pratt-top-down-operator-precedence',
  ford: '06-2004-ford-parsing-expression-grammars',
  mogensen: '06-2010-mogensen-basics-of-compiler-design',
  escalera: '06-2021-nystrom-crafting-interpreters-06-parsing-expressions',
  tabla: '06-2021-nystrom-crafting-interpreters-17-compiling-expressions',
  c23: '04-especificacion-2024-wg14-c23-n3220',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  texto: {
    apartados: [
      {
        parrafos: [
          'Una partícula sube a `p.vy` metros por segundo. La gravedad le quita `G` en cada segundo que pasa y solo ha pasado un trocito, `dt`, así que le ha quitado `G * dt`, y lo que queda es su velocidad nueva. Eso lo ve quien sabe algo de física, porque en la línea solo hay trece caracteres en fila y ninguno dice qué se hace primero.',
          'Las calculadoras sencillas van operando según se teclea,{mogensen §3.4, p. 63} y con 10, 10 y 0,1 darían 0, porque al llegar al asterisco ya han restado. La cuenta buena da 9.',
        ],
      },
      {
        titulo: 'La `G` está entre dos operadores',
        parrafos: [
          'El menos necesita un valor a su derecha y el asterisco necesita otro a su izquierda, así que los dos encuentran la misma `G` y solo se la puede quedar uno. Leer esta línea es decidir eso, porque en lo demás no hay duda: `p.vy` es del menos y `dt` es del asterisco.',
          'Los tres métodos se la dan al asterisco, y cada uno llega por un camino. En [el primero](niveles) depende de qué función llama a cuál, en [el segundo](pratt) se comparan números, y [el tercero](peg) va probando reglas hasta que encajan.',
        ],
      },
      {
        titulo: 'Si se quería la otra cuenta',
        parrafos: [
          'Hay que escribirla, `(p.vy - G) * dt`. [Con los paréntesis puestos](caso:con-parentesis) la `G` se queda dentro, con el menos, y lo que recibe el asterisco es la resta entera.',
        ],
      },
      {
        titulo: 'Un signo que cambia de trabajo',
        parrafos: [
          'En `p.vy - -G` [hay dos menos y solo uno resta](caso:dos-menos-seguidos). El primero tiene un valor delante, mientras que el segundo tiene otro operador, y como ahí no hay nada de lo que restar, lo que hace es cambiarle el signo a la `G`. Son la misma ficha, y lo único que las distingue es el sitio.',
        ],
      },
      {
        titulo: 'Partida en fichas, o letra a letra',
        parrafos: [
          'Los dos primeros métodos no ven los espacios. A ellos la línea les llega ya cortada en siete fichas, `p`, `.`, `vy`, `-`, `G`, `*` y `dt`. La PEG lee el texto como está escrito, y para ella son los números de debajo. El 0 es la `p`, el 7 es la `G`, y el 13 es el sitio que hay detrás de la última letra, donde solo se llega si se ha leído todo.',
        ],
      },
    ],
  },

  niveles: {
    apartados: [
      {
        parrafos: [
          'La gramática de L tiene sus operadores repartidos en una escalera. Arriba del todo está `o`, que es el que menos atrae, y cuanto más se baja, más atraen. El menos está en el sexto escalón, [`suma`](llamada-suma), y el asterisco en el siguiente, [`producto`](llamada-producto). Con este método se escribe una función por escalón, y se le pone el mismo nombre.',
          'Casi todas hacen lo mismo. Le piden un valor a la función de debajo y, cuando lo tienen, miran si lo que viene es un operador de los suyos. Si lo es, lo pasan y piden otro valor, y si no, devuelven lo que tienen a la función que las llamó, para que mire ella.',
        ],
      },
      {
        titulo: 'Acierta sin comparar nada',
        parrafos: [
          'A `suma` le llegan productos ya hechos, porque `producto` no devuelve nada mientras siga viendo asteriscos, y por eso [lo que recibe a la derecha del menos](caso:por-escalones) trae la multiplicación dentro. En ningún sitio pone que el asterisco atraiga más que el menos. Se cumple porque una función está debajo de la otra.',
          'Si [se cambian de sitio](caso:escalones-cambiados), el programa sigue funcionando. Hace las mismas 17 llamadas, no da ningún error y devuelve otra cuenta.',
        ],
      },
      {
        titulo: 'Diez llamadas para leer una letra',
        parrafos: [
          'Al empezar no se sabe qué operador va a venir, así que hay que pasar por todos los escalones. Leer la `p` cuesta diez llamadas, y costaría las mismas si la línea fuera [una `p` y nada más](caso:un-nombre-solo). Después sale más barato, porque ya se está a mitad de la escalera. Para la `G` hacen falta cuatro, de `producto` a `primario`, y para `dt`, tres.',
        ],
      },
      {
        titulo: 'Las que esperan',
        parrafos: [
          'Mientras `primario` lee la `p`, las otras nueve no han acabado. Cada una se ha quedado parada en la línea en la que llamó a la siguiente, y con eso basta para saber qué se estaba leyendo y qué falta, sin apuntarlo en ningún sitio. Lo lleva el propio programa en su pila de llamadas.{escalera §6.3.3}',
          'Con [un paréntesis](caso:con-parentesis) esperan más, porque `primario` vuelve a llamar a `expresion` y se empieza otra vez por arriba. Son diez por cada paréntesis que se abra dentro de otro. La norma de C pide que un compilador aguante por lo menos 63,{c23 §5.2.5.2, p. 22} que aquí serían 640 llamadas a la vez. Con diez mil, el nuestro se queda sin pila.',
        ],
      },
      {
        titulo: 'Quién se da cuenta de que algo falta',
        parrafos: [
          '`primario` es el único que sabe por dónde puede empezar un valor. Si [detrás del menos no hay ninguno](caso:falta-un-lado), la bajada llega hasta él y es él quien da el error, justo en el sitio, porque todavía no se ha pasado ninguna ficha de más.',
          'Cuando [falta el operador](caso:falta-el-operador) no protesta ninguna de las diez, porque todas miran `dt`, ven que no es un operador suyo y vuelven como si la expresión se hubiera acabado. El error lo da quien había pedido la expresión, que esperaba el final de la línea y se encuentra con una ficha de sobra.',
        ],
      },
    ],
  },

  'llamada-suma': {
    apartados: [
      {
        parrafos: [
          'Esta es la que se queda con el menos. Cuando [`producto`](llamada-producto) le devuelve `p.vy`, la ficha que viene es de las suyas, así que la pasa y vuelve a llamar a `producto` para que lea lo que hay a la derecha. Con los dos lados hace [el nodo de la resta](nodo-resta).',
        ],
      },
      {
        titulo: 'Puede haber más de una resta',
        parrafos: [
          'Con el nodo hecho no se va, sino que mira otra vez. [En `a - b - c`](caso:dos-restas) hay otro menos, así que lee la `c` y pone la resta que ya tenía a la izquierda de la nueva. Con 10, 2 y 5 sale primero 8 y después 3.',
          'Por eso es un bucle. Si para leer lo de la derecha se llamara a sí misma, se juntarían antes la `b` y la `c`, y la misma línea daría 13.',
        ],
      },
      {
        titulo: 'La suma no va antes que la resta',
        parrafos: [
          'Los dos signos están en este escalón, y entre ellos manda el orden en el que se han escrito. `10 - 2 + 5` es 13, y a quien se aprendió que primero van las sumas y luego las restas le sale 3, porque hace 10 menos 7.',
          'También se tienen que agrupar hacia el mismo lado. Si la resta fuera por la izquierda y la suma por la derecha, en `2 - 3 + 4` cada operador tiraría hacia su lado, y no habría manera de saber de quién es el 3.{mogensen §3.4, pp. 64 y 65}',
        ],
      },
      {
        titulo: 'Cuándo devuelve lo que tiene',
        parrafos: [
          'En cuanto viene algo que no es suyo. Aquí ya no viene nada. Si detrás hubiera un `<`, lo dejaría donde está para que lo lea `orden`, que está un escalón más arriba y es quien la había llamado.',
        ],
      },
    ],
  },

  'llamada-producto': {
    apartados: [
      {
        parrafos: [
          'A `producto` se la llama dos veces en esta línea. La primera leyó `p.vy`, vio que detrás no había ningún asterisco y lo devolvió como estaba. Esta es la segunda, la que hace [`suma`](llamada-suma) después de pasar el menos, y empieza en la `G`.',
        ],
      },
      {
        titulo: 'Lo que `suma` no llega a ver',
        parrafos: [
          'Leída la `G`, lo que viene es un asterisco, que es de los suyos, y como todavía no ha devuelto nada [lo pasa y pide otro valor](caso:por-escalones). Le llega `dt`, y con los dos hace [el producto](nodo-producto). `suma` recibe ese nodo y nada más. No ha tenido la `G` suelta en ningún momento, y por eso no se la ha podido quedar.',
        ],
      },
      {
        titulo: 'Si `suma` estuviera debajo',
        parrafos: [
          'Con [los dos escalones cambiados](caso:escalones-cambiados), quien ve primero el menos es `suma`, que junta `p.vy` y `G` antes de que nadie haya llegado al asterisco. A `producto` le toca entonces multiplicar esa resta. Con 10, 10 y 0,1 hace 0 por 0,1.',
        ],
      },
      {
        titulo: 'La barra no es una raya de fracción',
        parrafos: [
          'La división y el resto son también de este escalón, y se hacen según van llegando. `12 / 2 * 3` da 18, porque primero se divide y luego se multiplica lo que ha salido. Quien vea en la barra una raya de fracción pondrá debajo el `2 * 3` y esperará un 2.',
        ],
      },
    ],
  },

  pratt: {
    apartados: [
      {
        parrafos: [
          'Las funciones de [la escalera](niveles) se distinguen en poco más que en los operadores que busca cada una. Este método se queda con una sola, `expresion`, y pone los operadores en una tabla, cada uno con un número al lado. Cuanto más alto es, con más fuerza tira el operador de lo que tiene a los lados. El menos lleva un 60 y el asterisco, un 70.',
          'A `expresion` se le dice a partir de qué número puede aceptar. Lee un valor, mira el operador que viene y, si llega a ese mínimo, lo deja entrar. Si no llega, acaba y devuelve lo que lleva leído.',
        ],
      },
      {
        titulo: 'Las barras y la raya',
        parrafos: [
          'Cada barra es tan larga como su número. La raya de cobre está en el mínimo que se ha pedido, y un operador entra cuando su barra llega hasta ella. [Para esta línea](caso:con-fuerzas) hacen falta tres llamadas, con 0, con 61 y con 71, y dos comparaciones.',
        ],
      },
      {
        titulo: 'Se empieza por 0',
        parrafos: [
          'El operador que menos atrae de L es `o`, con un 10, así que a una llamada con 0 le vale cualquiera. Es lo que se pide al principio de una línea y también [detrás de un paréntesis](caso:con-parentesis), porque lo que hay dentro se lee entero sin que importe lo que esté tirando desde fuera.',
        ],
      },
      {
        titulo: 'Lo que cuesta un nombre suelto',
        parrafos: [
          '[Una llamada](caso:un-nombre-solo), en vez de diez. Y no serían más aunque el lenguaje tuviera cincuenta operadores, porque en la tabla solo se busca la ficha que viene. Pratt calculaba en 1973 que a su analizador le bastaban unos cuatro ciclos por ficha, sin contar lo que cuesta cortarla.{pratt §4}',
        ],
      },
      {
        titulo: 'Los que van delante de su valor',
        parrafos: [
          'Un operador se compara porque hay algo a su izquierda que podría llevarse. El segundo menos de [`p.vy - -G`](caso:dos-menos-seguidos) está al principio de lo que tiene que leer `expresion(61)`, y como ahí no hay nada que disputar, se busca en otra tabla, la de los que van delante, y pide su valor con 80.',
          'El asterisco no está en esa segunda tabla. Si aparece [donde tendría que empezar un valor](caso:falta-un-lado), no hay nada previsto para él y se da el error.{pratt §3}',
        ],
      },
    ],
  },

  'minimo-61': {
    apartados: [
      {
        parrafos: [
          'El menos ya ha entrado y le falta el lado derecho. Para leerlo se vuelve a llamar a `expresion`, y lo único que hay que decidir es con qué mínimo. Pide 61, que es su propio número y uno más.',
          'Con eso pueden entrar [el asterisco](compara-por), la `/` y el `%`, que llevan un 70. Se quedan fuera los que atraen menos que un menos y los que atraen lo mismo, que son el `+`, el `++` y otro menos.',
        ],
      },
      {
        titulo: 'Otro menos se queda a las puertas',
        parrafos: [
          'En [`a - b - c`](caso:el-segundo-menos), detrás de la `b` viene un operador con 60 y se le piden 61, así que la llamada acaba y devuelve la `b` sola, con lo que la primera resta queda hecha. El segundo menos entra después, en la llamada de fuera, que acepta desde 0, y se encuentra a su izquierda la resta entera.',
        ],
      },
      {
        titulo: 'Con 60 llegaría justo',
        parrafos: [
          '[Sin ese uno de más](caso:si-pidiera-60), el segundo menos entra en la llamada del primero y se lleva la `b`. Con 10, 2 y 5 se hace antes 2 menos 5, y 10 menos −3 son 13.',
          'Para una resta está mal, pero hay operadores que lo necesitan. En C, `a = b = c` guarda primero la `c` en la `b`,{mogensen §3.4, p. 64} y para conseguirlo se pide el lado derecho con el mismo número.{tabla §17.5}',
        ],
      },
      {
        titulo: 'Por qué 61 y no 65',
        parrafos: [
          'Daría igual. Entre el 60 y el 70 no hay ningún operador, y con cualquier número de ahí en medio entran y se quedan fuera los mismos. Sumando uno se acierta con cualquier tabla, también con una en la que los operadores fueran de uno en uno.',
          'Pratt ni siquiera lo suma. En su artículo un operador entra si su número es mayor que el mínimo, y no le basta con ser igual.{pratt §3} Comparando así, el menos pide 60 y otro menos no pasa.',
        ],
      },
    ],
  },

  'compara-por': {
    apartados: [
      {
        parrafos: [
          'Aquí es donde se decide de quién es la `G`. La acaba de leer la llamada que hizo [el menos](minimo-61), y lo que viene detrás es un asterisco, que lleva un 70. Como se le piden 61, entra, y lo que esa llamada tenía leído pasa a ser su lado izquierdo.',
        ],
      },
      {
        titulo: 'Un 50 en la tabla',
        parrafos: [
          'Con [un número más bajo](caso:un-asterisco-flojo) el asterisco no llegaría al 61. La `G` volvería sola, el menos haría su resta y el asterisco entraría en la llamada de fuera, donde vale cualquiera. Es el árbol de `(p.vy - G) * dt`, sin que nadie haya escrito esos paréntesis.',
          'No saldría ningún aviso, porque la línea se lee de principio a fin sin tropiezos. Un número mal puesto en la tabla solo se nota al mirar el árbol, o al ver que las partículas apenas se mueven.',
        ],
      },
      {
        titulo: 'El menos ya no está cuando llega el asterisco',
        parrafos: [
          'Se compara con el mínimo de la llamada en la que está, que es lo que el menos dejó pedido. Importa con [los paréntesis](caso:con-parentesis), donde los dos operadores van en el mismo orden y el resultado es otro. Al llegar el asterisco, la llamada del menos ha terminado, y la que queda abierta acepta desde 0.',
        ],
      },
      {
        titulo: 'Y ahora le toca pedir a él',
        parrafos: [
          'Llama a `expresion(71)`, que lee `dt` y ve que la línea se ha acabado. El final no es ningún operador, así que esa llamada termina, el asterisco hace [su nodo](nodo-producto), y las otras dos terminan detrás, de dentro afuera.',
        ],
      },
    ],
  },

  peg: {
    apartados: [
      {
        parrafos: [
          'Aquí no hay fichas, y a los operadores nadie les ha puesto un número. Hay trece reglas que dicen qué puede ir detrás de qué, y se van probando sobre las letras. La de `suma` pide un `producto` y después, todas las veces que se pueda, un signo y otro `producto`.',
          'Cada regla contesta hasta qué letra ha llegado. Si no encaja, lo dice y vuelve a donde estaba. [En esta línea](caso:con-apuntes) hay un `producto` de la 0 a la 5, que se queda también con el espacio de detrás, y otro de la 7 a la 13. Entre los dos está el menos, así que hay una `suma` de la 0 a la 13.',
        ],
      },
      {
        titulo: 'Quién se lleva la `G`',
        parrafos: [
          'La regla que la lee, que es `producto`, y no suelta nada mientras encuentre asteriscos. Se parece mucho a [la escalera](niveles), con la diferencia de que allí una función mira la ficha que viene y sabe si es suya, y aquí una regla lo intenta y, si no sale, no ha pasado nada.',
        ],
      },
      {
        titulo: 'En qué se van las reglas',
        parrafos: [
          'La escalera leía esta línea con 17 llamadas, y aquí se empiezan 36 reglas. Parte del trabajo de más es cortar la línea, que a la escalera se lo habían dado hecho. Siete veces se empieza la regla de los espacios y cuatro, la de los nombres.',
          'Otra parte es probar y fallar. Cada vez que hace falta un valor se prueba si hay un menos y si hay un número antes de probar con un nombre, y en esta línea los tres valores son nombres. De las 36, diez acaban sin encajar.',
        ],
      },
      {
        titulo: 'Se conforma con un trozo',
        parrafos: [
          'Si [falta un lado](caso:falta-un-lado), `suma` contesta que llega a la letra 5, donde se acaba `p.vy`, y no hay ningún error. Si lo que no está es [el operador](caso:falta-el-operador) llega a la 9, y tampoco lo hay. Una PEG acierta en cuanto algo encaja, aunque detrás quede medio programa sin leer.{ford §2.4, p. 4}',
          'Para evitarlo se termina la regla de arriba con `!.`, que quiere decir que ahí ya no puede haber ninguna letra. Con eso se sabe que la línea está mal, pero no qué le faltaba.',
        ],
      },
    ],
  },

  'apunte-producto': {
    apartados: [
      {
        parrafos: [
          'Dice que en la letra 7 empieza un `producto` y que acaba en la 13. Cada regla que prueba [la PEG](peg) deja uno así, con su nombre, la letra en la que empezó y la letra a la que ha llegado. Si no encaja también se apunta, porque saber que ahí no hay un número ahorra volver a mirarlo.',
        ],
      },
      {
        titulo: 'Cuándo hacen falta',
        parrafos: [
          'En esta línea, nunca. Se empiezan 36 reglas con apuntes y sin ellos, porque la gramática está escrita con cuidado de no preguntar dos veces lo mismo.',
          'Es distinto si las reglas tienen [dos formas que empiezan igual](caso:la-misma-pregunta). La de comparar pide en la primera una `suma`, un signo y otra `suma`, y en la segunda, una `suma` sola. Aquí la primera falla en la letra 13, al no encontrar el signo, y la segunda empieza otra vez por la 0 pidiendo la `suma` que ya se había leído. Sin apuntes se leería todo de nuevo, y se llegaría a empezar 88 reglas. Con ellos siguen siendo 36.',
        ],
      },
      {
        titulo: 'Por qué se puede uno fiar',
        parrafos: [
          'Lo que contesta una regla depende de la letra en la que empieza y de nada más. El texto no cambia mientras se lee, y lo que se apuntó sigue siendo verdad.',
          'En C no siempre es así. `(a) * b` puede ser un producto, o puede ser que `a` sea un tipo y se esté leyendo lo que hay en la dirección `b`. Para saberlo hay que ir guardando qué nombres se han declarado,{ford §2.4, p. 4} y esa lista sí cambia por el camino.',
        ],
      },
      {
        titulo: 'Lo que ocupan',
        parrafos: [
          'Con trece reglas y catorce sitios, contando el del final, caben 182 apuntes. Se han rellenado 36. En un archivo de cien mil letras cabrían 1,3 millones, y no se puede tirar ninguno mientras quede la posibilidad de volver atrás. A cambio, el trabajo crece igual que el texto y nunca se dispara.{ford p. 2}',
        ],
      },
    ],
  },

  arbol: {
    apartados: [
      {
        parrafos: [
          'Los tres métodos acaban en el mismo sitio, y mirando el árbol no hay manera de saber cuál se ha usado. Son seis nodos. Los valores están abajo, y cada operación encima de lo que necesita.',
          'Que la `G` sea del asterisco se ve en las ramas, así que las etapas siguientes, las que comprueban los tipos y las que hacen la cuenta, no tienen que volver sobre las letras para averiguarlo.',
        ],
      },
      {
        titulo: 'La cuenta sube por las ramas',
        parrafos: [
          '[Con 10, 10 y 0,1](caso:hacer-la-cuenta), [la resta](nodo-resta) no puede empezar porque le falta lo de la derecha, y hay que hacer antes [el producto](nodo-producto), que sí tiene sus dos lados y da 1. Ahora ya se puede restar, y sale 9.',
          'El árbol no dice nada más del orden. Leer `p.vy` hace falta para la resta, y tanto da hacerlo antes que el producto o después.',
        ],
      },
      {
        titulo: 'Los paréntesis que no están',
        parrafos: [
          'El árbol de `(p.vy - G) * dt` [no tiene ninguno](caso:con-parentesis). Tiene el asterisco arriba y la resta debajo, que es lo mismo que decían ellos. Con `(p.vy) - G * dt` sale el árbol de siempre, y desde él no se puede saber que alguien había puesto unos paréntesis de más.',
          'Para compilar da igual, pero un programa que ordene el código y lo vuelva a escribir sí los necesita, y tiene que guardarlos en un nodo suyo o mirarlos en el texto.',
        ],
      },
      {
        titulo: 'Un árbol a medias se tira',
        parrafos: [
          'En [`p.vy - G dt`](caso:falta-el-operador), cuando se descubre que sobra una ficha, la resta de `p.vy` y `G` está hecha. No se aprovecha. Puede que faltara un asterisco, o que `dt` se quedara ahí al borrar otra cosa, y calcular `p.vy - G` sería contestar a algo que nadie ha preguntado.',
        ],
      },
    ],
  },

  'nodo-resta': {
    apartados: [
      {
        parrafos: [
          'Es la raíz del árbol, porque de los operadores de la línea es el que menos atrae. Su menos es el primero que se lee, y aun así este nodo es el último que se hace, porque hasta que no llega [el producto](nodo-producto) le falta un lado.',
        ],
      },
      {
        titulo: 'Quién lo hace en cada método',
        parrafos: [
          '[En la escalera](caso:por-escalones), `suma`, cuando `producto` le devuelve lo de la derecha. [Con los números](caso:con-fuerzas), la llamada que empezó en 0, cuando acaba la del 61. [En la PEG](caso:con-apuntes) es el trozo que va de la letra 0 a la 13, y los dos `producto` que tiene dentro son sus hijos.',
        ],
      },
      {
        titulo: 'A cada lado, el suyo',
        parrafos: [
          'A la izquierda está el número del que se quita, y a la derecha, lo que se le quita. 10 menos 1 son 9, y 1 menos 10, −9. Si al guardar los hijos se cambiaran de sitio, todas las restas del programa saldrían con el signo contrario, y los productos seguirían bien.',
        ],
      },
      {
        titulo: 'Con dos restas, cuál va arriba',
        parrafos: [
          'La última que se tenga que hacer. [En `a - b - c`](caso:dos-restas) es la segunda, con la primera colgando de su lado izquierdo, y con 10, 2 y 5 sale 3. Si [colgara del derecho](caso:si-pidiera-60) saldría 13.',
        ],
      },
    ],
  },

  'nodo-campo': {
    apartados: [
      {
        parrafos: [
          'La `p` es una partícula entera, con su posición y su velocidad, y de una partícula no se puede restar nada. El punto saca de ella un solo número, `vy`, y ese es el lado izquierdo de [la resta](nodo-resta).',
        ],
      },
      {
        titulo: 'Tira más que ningún operador',
        parrafos: [
          'Un punto también atrae lo que tiene delante. En la escalera lo lee `sufijo`, el penúltimo escalón, [antes de que ningún operador haya visto la `p`](caso:por-escalones). En la tabla de L tiene un 90, y el asterisco, un 70.',
          'Si atrajera menos que el menos, habría que restarle `G * dt` a `vy` antes de sacarlo de la partícula, y `vy` por su cuenta no es nada.',
        ],
      },
      {
        titulo: 'Por qué `vy` no cuelga de él',
        parrafos: [
          'Lo lleva escrito dentro. La `p` sí tiene su nodo, porque es una variable y más tarde habrá que averiguar cuál. El campo se busca dentro de la partícula, así que puede haber una variable que también se llame `vy` y no se confunden.',
        ],
      },
      {
        titulo: 'Un punto detrás de otro',
        parrafos: [
          'En `a.b.c`, primero se saca `b` de `a` y de lo que salga se saca `c`. El segundo campo queda encima del primero, como pasa con [dos restas seguidas](caso:dos-restas).',
        ],
      },
    ],
  },

  'nodo-producto': {
    apartados: [
      {
        parrafos: [
          'La `G` ha acabado aquí. [En la escalera](caso:por-escalones), porque la lee `producto` y `suma` no llega a verla. [Con los números](caso:con-fuerzas), porque el asterisco lleva un 70 y se le pedían 61. [En la PEG](caso:con-apuntes), porque desde la letra 7 hasta el final todo es un `producto`.',
        ],
      },
      {
        titulo: 'Se lee el último y se hace el primero',
        parrafos: [
          'El asterisco es el segundo operador de la línea, y este nodo está hecho antes que el de [la resta](nodo-resta), que lo necesita. [Al calcular](caso:hacer-la-cuenta) pasa lo mismo. 10 por 0,1 da 1, que es la velocidad que se pierde en una décima de segundo, y hasta que no se sabe no se puede restar.',
        ],
      },
      {
        titulo: 'Una resta colgando de un producto',
        parrafos: [
          'Es señal de que alguien ha puesto [unos paréntesis](caso:con-parentesis). Sin ellos, lo que atrae menos que el asterisco acaba siempre por encima de él o en otra rama, y no hay manera de que quede debajo.',
        ],
      },
    ],
  },
};
