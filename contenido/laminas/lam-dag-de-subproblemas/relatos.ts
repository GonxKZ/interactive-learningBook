/**
 * Lo que se lee de cada pieza. Los números de la tabla, las veces que se pregunta por cada casilla y el camino son los que
 * escribe `programacion-dinamica/edicion`, y lo que ganan las diagonales lo mide `programacion-dinamica/silicio`. Las
 * distancias entre otras palabras salen de ese mismo programa, y lo demás se puede rehacer con lápiz.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  dpv: 'dpv-2006-ch06',
  erickson: 'erickson-algorithms-2019',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  tabla: {
    apartados: [
      {
        parrafos: [
          'Cada casilla es lo mismo que preguntaba el buscador, con palabras más cortas. Su fila dice cuántas letras se toman del principio de «maceta» y su columna, cuántas del de «carpeta», y el número, que es también lo que levanta el relieve, son los cambios que hacen falta para pasar de unas a otras. De una palabra se pueden tomar de cero a seis letras y de la otra, de cero a siete, así que las preguntas son 56.',
        ],
      },
      {
        titulo: 'Casi treinta mil preguntas para 56 respuestas',
        parrafos: [
          'La función recursiva del principio del capítulo pregunta lo mismo que hay aquí, pero [no se acuerda de haberlo preguntado](caso:sin-libreta) y vuelve a calcularlo cada vez. Así llega a los 29\u202f737 cálculos. Apuntando cada respuesta la primera vez que sale, le bastan 56.',
        ],
      },
      {
        titulo: 'Vale cualquier orden en el que nadie se adelante',
        parrafos: [
          'Una casilla se puede escribir cuando ya lo están la de encima, la de la izquierda y la de la diagonal. [Por filas](caso:por-filas) se cumple siempre, y [por columnas](caso:por-columnas), también.{dpv p. 7} Lo que no vale es ir de abajo arriba, porque cada casilla se encontraría en blanco la que tiene encima.',
        ],
      },
      {
        titulo: 'Cada fila solo mira la de arriba',
        parrafos: [
          'Las que están más atrás ya no las va a pedir nadie, y [su sitio se puede volver a usar](caso:solo-dos-filas).{dpv p. 22} Con dos textos de 2000 letras se pasa de 16 MB a 16 KB, que caben en la caché más pequeña del procesador. A cambio, al acabar se sabe la distancia, pero ya no se puede volver por [el camino](camino) para ver qué cambios eran.',
        ],
      },
    ],
  },

  'tabla/salida': {
    apartados: [
      {
        parrafos: [
          'De ninguna letra a ninguna letra hay 0 cambios. Es la única casilla a la que no llega ninguna flecha, y por eso se puede escribir sin haber escrito antes ninguna otra.',
        ],
      },
      {
        titulo: 'Yendo hacia atrás siempre se acaba en ella',
        parrafos: [
          'Ponte en la casilla que quieras y ve pasando a una cualquiera de las que necesita. Como [las flechas no dan vueltas](flechas), no puedes pisar dos veces la misma, y con 56 casillas en algún momento te quedarás sin tener adónde ir. En cualquier dibujo de flechas sin vueltas pasa igual, así que siempre hay por lo menos un punto por el que empezar. En esta tabla solo hay uno.',
        ],
      },
      {
        titulo: 'Una fila y una columna que parecen de más',
        parrafos: [
          'Las palabras miden seis y siete letras, y [la tabla](tabla), siete filas y ocho columnas. Si empezara en la eme y la ce, a las casillas del borde les faltarían vecinas, y el programa tendría que preguntar en cada una si está en el borde o no. Con [una fila](tabla/arriba) y [una columna](tabla/izquierda) para cuando no se ha tomado ninguna letra, las 42 de dentro se calculan todas con la misma cuenta.',
        ],
      },
      {
        titulo: 'La función empieza por la otra punta',
        parrafos: [
          'La recursión pregunta primero por [la última](camino/llegada) y va bajando hasta los bordes, que contestan solos porque basta con contar letras. La tabla empieza aquí y va subiendo, con las mismas casillas y las mismas flechas. A esta la necesitan tres, pero dos son de los bordes y no llegan a pedirla. Por eso, sin libreta, se pregunta por ella [las mismas 3653 veces](caso:sin-libreta) que por la de la eme y la ce.',
        ],
      },
    ],
  },

  'tabla/arriba': {
    apartados: [
      {
        parrafos: [
          'Para tener «car» cuando no hay nada escrito se ponen tres letras, y con menos no se puede. El número de cada casilla es, por tanto, el de su columna. Como encima no hay otra fila, solo le llega [la flecha de la izquierda](flechas/derecha), y [se escribe sin comparar nada](caso:por-filas).',
        ],
      },
      {
        titulo: 'Con ceros se busca una palabra dentro de una frase',
        parrafos: [
          'Si aquí se escriben ceros, la misma tabla encuentra «maceta» en un texto largo aunque esté mal escrita. El texto va arriba, los ceros dejan empezar por cualquiera de sus letras sin pagar las que quedan delante, y al final se coge el número más pequeño de la última fila para no pagar tampoco las de detrás. En «la mazeta azul» sale un 1, el de la zeta. Comparando las dos cosas enteras saldría un 9.',
        ],
      },
      {
        titulo: 'Con un tope de tres sobran cinco',
        parrafos: [
          'En la casilla del 3 se han puesto tres letras. De «maceta» quedan por mirar las seis y de «carpeta» solo cuatro, así que habrá que quitar dos como poco, y ningún camino que pase por ahí baja de cinco cambios. Si solo interesan las palabras que están [a tres o menos](caso:con-un-tope), el programa no escribe ni esa casilla ni las cuatro que le siguen.',
        ],
      },
    ],
  },

  'tabla/izquierda': {
    apartados: [
      {
        parrafos: [
          'Aquí la palabra a la que hay que llegar está vacía, y lo único que se puede hacer es ir quitando letras. Con «mac» son tres y con «maceta», seis. A cada casilla le llega solo [la flecha de la que tiene encima](flechas/abajo).',
        ],
      },
      {
        titulo: 'De «carpeta» a «maceta» también hay 3',
        parrafos: [
          'Al hacer el viaje al revés, poner una letra se convierte en quitarla y la tabla es esta misma con las filas en el sitio de las columnas. El programa puede elegir, entonces, qué palabra va arriba. Si [solo guarda dos filas](caso:solo-dos-filas) le conviene que sea la más corta, porque las filas miden lo que mida esa.{dpv p. 22}',
        ],
      },
      {
        titulo: 'En la memoria están lejos unas de otras',
        parrafos: [
          'Cuando se rellena [por columnas](caso:por-columnas) esta es la primera que se escribe entera. Los números salen iguales, pero la tabla está guardada por filas, y entre una casilla y la de debajo hay una fila de distancia. Con textos de 2000 letras son 8 KB, así que cada casilla que se baja está en otra línea de caché, mientras que yendo hacia la derecha hay dieciséis seguidas en la misma.',
        ],
      },
    ],
  },

  'tabla/dentro': {
    apartados: [
      {
        parrafos: [
          'Aquí ya se ha tomado por lo menos una letra de cada palabra. Cada casilla compara la letra de su fila con la de su columna, lee las tres casillas que tiene encima, a la izquierda y en diagonal, y se queda con lo que menos sume. Son 42, y en todas se hace lo mismo que en [la de «mac» y «carp»](tabla/casilla).',
        ],
      },
      {
        titulo: 'El relieve sube y baja de uno en uno',
        parrafos: [
          'Por mucho que busques, no hay dos casillas que se toquen por un lado y se lleven 2. Con una letra más en una de las palabras, lo peor que puede pasar es que haya que quitarla o ponerla, que es un cambio, y lo mejor, que ahorre uno, como le pasa a «ma», que está a dos cambios de «c» y a uno de «ca». La tabla entera se podría guardar, entonces, apuntando en cada casilla si sube, si baja o si sigue igual, y para eso bastan dos bits en vez de los 32 de un entero.',
        ],
      },
      {
        titulo: 'Las de una misma diagonal no se esperan',
        parrafos: [
          'Fíjate en las que van en diagonal desde abajo a la izquierda hasta arriba a la derecha. Entre ellas no hay ninguna flecha, porque las tres casillas que necesita cada una están en las dos diagonales de antes. [Las siete de la más larga](caso:por-diagonales) se pueden calcular a la vez, y a un procesador que haga ocho sumas de un golpe le caben todas en uno.',
        ],
      },
      {
        titulo: 'Las tres vecinas están a 1, a 8 y a 9',
        parrafos: [
          'En la memoria la tabla suele ser un solo array, con las filas una detrás de otra. La casilla de la fila 3 y la columna 4 es entonces la número 28, contando desde cero, porque en cada fila hay ocho. La de su izquierda es la 27, la de encima, la 20, y la de la diagonal, la 19. El programa solo tiene que restar, y resta lo mismo en las 42.',
        ],
      },
    ],
  },

  'tabla/casilla': {
    apartados: [
      {
        parrafos: [
          'Lo último que se hace para pasar de «mac» a «carp» puede ser [quitar la ce](flechas/abajo), [poner la pe](flechas/derecha) o [cambiar la ce por la pe](flechas/diagonal), y en los tres casos lo que hay que hacer antes ya está contado en una casilla vecina. [Se prueban las tres](caso:tres-maneras) y se queda la que menos suma.',
        ],
      },
      {
        titulo: 'No hay una cuarta manera',
        parrafos: [
          'La ce es la última letra de «mac» y la pe, la última de «carp». Si la ce no acaba en ningún sitio de «carp», es que se ha quitado, y si la pe no viene de ninguna letra de «mac», es que se ha puesto. Cuando las dos tienen pareja solo pueden ser pareja la una de la otra, porque las letras no se adelantan entre ellas y detrás de estas no queda ninguna.',
        ],
      },
      {
        titulo: 'De cada vecina basta con saber un número',
        parrafos: [
          'La de la diagonal dice que de «ma» a «car» hay 2 cambios, y no importa cuáles son. Si hubiera una manera de hacerlo con un solo cambio, después se cambiaría la ce por la pe y se llegaría aquí con 2, así que este 3 estaría mal. La lista de cambios más corta lleva siempre dentro otras que también son las más cortas,{erickson p. 112} y por eso de las demás no hace falta acordarse.',
        ],
      },
      {
        titulo: 'Dos que empatan',
        parrafos: [
          'Viniendo desde la izquierda salen 3 y en diagonal, también. A la distancia le da lo mismo de dónde se venga, pero a la lista de cambios no, y de ahí salen [dos caminos igual de cortos](caso:el-otro-camino). El programa que escribe los cambios mira primero la diagonal, así que enseña siempre el mismo.',
        ],
      },
      {
        titulo: 'Quién la está esperando',
        parrafos: [
          'La necesitan la de debajo, la de la derecha y la que sigue en diagonal. Una vez escrita, solo tienen que leerla. En la recursión la calculan de nuevo cada vez, 25 veces la primera, otras 25 la segunda y 13 la tercera, y así se llega a [las 63 que le tocan](caso:sin-libreta).',
        ],
      },
    ],
  },

  flechas: {
    apartados: [
      {
        parrafos: [
          'Hay 139, y cada una dice que la casilla de la que sale tiene que estar escrita antes que aquella a la que llega.{dpv p. 9} Con un precio puesto en cada una son también las calles de un mapa, todas de un solo sentido, y el número de una casilla es lo que cuesta ir hasta ella desde [la salida](tabla/salida) por el camino más barato.',
        ],
      },
      {
        titulo: 'Ninguna va hacia atrás',
        parrafos: [
          'Todas bajan una fila, pasan a la columna siguiente o hacen las dos cosas, así que siguiéndolas es imposible volver a una casilla en la que ya se ha estado. Con [una más que volviera a una casilla de antes](caso:una-que-vuelve), unas cuantas se esperarían unas a otras, y no habría manera de escribir ni esas ni las que vienen detrás.',
        ],
      },
      {
        titulo: 'Contándolas se sabe cuánto trabajo hay',
        parrafos: [
          'Por cada flecha se hace una suma, y no se vuelve a pasar por ella.{dpv p. 22} En esta tabla son 139. Con dos textos de 2000 letras son doce millones, tres por casilla, y si los dos miden el doble, cuatro veces más.',
        ],
      },
      {
        titulo: 'Más fácil que un mapa de carreteras',
        parrafos: [
          'En una ciudad se puede dar la vuelta a la manzana, y antes de dar por buena la distancia a una esquina hay que asegurarse de que no va a aparecer un atajo. Los programas que buscan rutas llevan para eso una cola con los sitios que todavía podrían mejorar. Aquí no hace falta, porque cuando le toca a una casilla ya se han visto todas las flechas que llegan a ella y el número que se escribe es el definitivo.',
        ],
      },
      {
        titulo: 'Los precios se pueden cambiar',
        parrafos: [
          'Las flechas seguirían en su sitio aunque quitar, poner y cambiar no costaran lo mismo.{dpv p. 9} En el teclado de un móvil es fácil darle a la tecla de al lado, y un corrector puede cobrar menos por cambiar una letra por su vecina que por una de la otra punta. Prueba a poner [un 2 a cada letra cambiada](caso:cambiar-cuesta-dos) y verás que el camino es otro.',
        ],
      },
    ],
  },

  'flechas/abajo': {
    apartados: [
      {
        parrafos: [
          'Al bajar una casilla se toma una letra más de «maceta» y ninguna de «carpeta». Esa letra no va a estar en el resultado, así que se quita, y cuesta 1. Encima de la de «mac» y «carp» hay un 3, y quitando la ce [se llegaría a ella con 4](caso:tres-maneras).',
        ],
      },
      {
        titulo: 'Siempre se ponen más de las que se quitan',
        parrafos: [
          'Se empieza con seis letras y hay que acabar con siete, así que por cada una que se quita hay que poner otra, además de la que ya faltaba. Quitando una sola son ya 3 cambios, y las otras cinco tendrían que estar todas en «carpeta» y en el mismo orden. Se quite la que se quite no lo están, y por eso los dos caminos más cortos no quitan ninguna.',
        ],
      },
      {
        titulo: 'La fila de arriba no hace esperar',
        parrafos: [
          'Cuando se va por filas, al empezar una la de encima está ya entera. El procesador puede leer de ella ocho números seguidos y hacer las ocho sumas a la vez, y lo mismo con los que hacen falta para [las diagonales](flechas/diagonal), que están en esa misma fila. La que obliga a ir casilla a casilla es [la flecha de la izquierda](flechas/derecha).',
        ],
      },
    ],
  },

  'flechas/derecha': {
    apartados: [
      {
        parrafos: [
          'Pasar a la columna siguiente es poner una letra de «carpeta» sin gastar ninguna de «maceta», y cuesta 1. [En el camino que está marcado](caso:el-mas-corto) se hace una vez, para meter la erre detrás de la a, y [«caceta» pasa a ser «carceta»](camino/palabra).',
        ],
      },
      {
        titulo: 'Hay nombres que se descartan contando letras',
        parrafos: [
          'Si un nombre tiene cuatro letras más que otro, habrá que poner cuatro por lo menos, se parezcan lo que se parezcan en lo demás. «maceta» tiene seis, y un buscador que admita hasta tres cambios puede dejar fuera, sin calcular una sola casilla, los nombres de más de nueve letras y los de menos de tres.',
        ],
      },
      {
        titulo: 'La que obliga a ir de una en una',
        parrafos: [
          'Cada casilla necesita la que acaba de salir a su izquierda. Aunque el procesador sepa hacer ocho sumas a la vez, por filas solo puede hacer una, porque las otras siete están esperando cada una a la anterior. [Por diagonales](caso:por-diagonales) no espera nadie, y en el ordenador en el que lo hemos medido cada casilla cuesta unas seis veces menos.',
        ],
      },
    ],
  },

  'flechas/diagonal': {
    apartados: [
      {
        parrafos: [
          'Bajar y pasar de columna a la vez es emparejar dos letras, la de la fila y la de la columna. Si son distintas hay que cambiar una por otra, y cuesta 1. Es lo que pasa en 35 de las 42 diagonales. En las otras siete [las letras coinciden](flechas/gratis).',
        ],
      },
      {
        titulo: 'Hace el trabajo de dos y cobra una vez',
        parrafos: [
          'Quitando la eme y poniendo una ce también se pasa de «maceta» a «caceta», pero serían 2 en lugar de 1. [Si cambiar una letra costara 2](caso:cambiar-cuesta-dos) daría igual hacerlo de una manera o de otra, y la distancia sería la cuenta de las letras que le sobran a «maceta» más las que le faltan para ser «carpeta», que son dos y tres.',
        ],
      },
      {
        titulo: 'Comparando archivos no se usa',
        parrafos: [
          '`git diff` trabaja con líneas en vez de letras, y solo las quita o las pone. Si corriges una tilde, la línea sale dos veces, la vieja con un menos delante y la nueva con un más. Las que salen sin signo están en los dos archivos y en el mismo orden, y quitar y poner lo menos posible es lo mismo que encontrar el mayor grupo de líneas así.{erickson p. 115}',
        ],
      },
      {
        titulo: 'Dos letras cambiadas de sitio',
        parrafos: [
          'Es fácil teclear «maecta» queriendo escribir «maceta». Con estas flechas hay que cambiar las dos letras, y queda tan lejos como «careta», que es otra palabra. Se puede añadir una flecha más, que salte dos filas y dos columnas cuando dos letras seguidas están al revés y que cueste 1. Como tampoco va hacia atrás, la tabla se rellena igual.',
        ],
      },
    ],
  },

  'flechas/gratis': {
    apartados: [
      {
        parrafos: [
          'Cuando las dos letras son la misma no hay nada que hacer, y se avanza en las dos palabras sin pagar. Hay siete flechas así, una por cada pareja de letras iguales. Las aes dan cuatro, porque hay dos en cada palabra, y la ce, la e y la te, una cada una.',
        ],
      },
      {
        titulo: 'No todas pillan de paso',
        parrafos: [
          'Hay una en la fila de la ce, debajo de la ce de «carpeta». Para usarla hay que quitar antes la eme y la a, y después faltan por poner una a, una erre y una pe, así que por ahí salen 5. [El camino más corto](caso:el-mas-corto) pasa por cuatro de las siete, y a las otras tres no le compensa ir.',
        ],
      },
      {
        titulo: 'La que está delante se coge sin mirar más',
        parrafos: [
          'Si las dos letras son iguales, llegar por arriba o por la izquierda nunca sale mejor que por la diagonal. Como [entre casillas que se tocan la diferencia nunca pasa de 1](tabla/dentro), la de arriba y la de la izquierda tienen como mucho uno menos que la de la diagonal, y como desde ellas hay que pagar 1, lo más que pueden hacer es empatar. El programa puede ahorrarse dos de las tres sumas.',
        ],
      },
      {
        titulo: 'Entre «caña» y «cana» puede haber 1 o 2',
        parrafos: [
          'Para el programa las letras son números. Una ce mayúscula y una minúscula son distintas, y una eñe guardada en UTF-8 son dos bytes, así que entre esas dos palabras hay un cambio si se cuentan letras y dos si se cuentan bytes. Hay que decidirlo antes de comparar, y también si las mayúsculas importan.',
        ],
      },
      {
        titulo: 'De una palabra a sí misma',
        parrafos: [
          '[De «maceta» a «maceta»](caso:dos-iguales) se va de esquina a esquina por diagonales gratis y la distancia es 0. Si dejar una letra como está costara lo mismo que cambiarla, «maceta» quedaría a 6 de sí misma, y también de cualquier otra palabra de seis letras.',
        ],
      },
    ],
  },

  camino: {
    apartados: [
      {
        parrafos: [
          'La ficha sale de una esquina y acaba en la otra. Cada flecha por la que pasa es algo que se le hace a [la palabra](camino/palabra), y el número que tiene debajo es lo que lleva pagado. [Por este camino](caso:el-mas-corto) se cambia la eme por una ce, se pone la erre y se cambia la otra ce por una pe.',
        ],
      },
      {
        titulo: 'Hay 19\u202f825 y solo dos cuestan 3',
        parrafos: [
          'Uno de los peores caminos es quitar las seis letras de «maceta» y poner las siete de «carpeta», que son 13. Los mejores son este y [otro que se separa de él en una casilla](caso:el-otro-camino). La tabla no ha recorrido ninguno de principio a fin. En cada casilla se ha quedado solo con lo que costaba el mejor hasta allí, y con eso le ha bastado.',
        ],
      },
      {
        titulo: 'Volver sin haber apuntado nada',
        parrafos: [
          'La tabla dice que son 3, pero no dice cuáles. Para saberlo [se vuelve desde el final](caso:volver) mirando en cada casilla de qué vecina puede salir el número que tiene escrito.{erickson p. 116} En cada paso se retrocede una fila, una columna o las dos cosas, así que con dos textos de 2000 letras son 4000 pasos como mucho, después de haber rellenado cuatro millones de casillas.',
        ],
      },
      {
        titulo: 'Por qué no se puede seguir desde el principio',
        parrafos: [
          'De la casilla de «ma» y «ca» salen tres flechas, y en las tres casillas a las que llevan hay un 2. Por dos de ellas se llega al final con 3 cambios y por la de «mac» y «ca», con 4, y mirando los números no se nota cuál es la mala. Cada número dice lo que se ha pagado hasta ahí y no dice nada de lo que falta. Desde la última casilla sí se puede, porque allí ya está pagado todo.',
        ],
      },
      {
        titulo: 'Encontrarlo cuando solo quedan dos filas',
        parrafos: [
          'Si [se han ido borrando las demás](caso:solo-dos-filas) ya no hay por dónde volver, pero se puede averiguar por dónde pasaba. Se rellena desde el principio hasta la fila de en medio y, por otro lado, desde el final hacia atrás hasta esa misma fila, con dos filas cada vez. En cada casilla de esa fila se suman los dos números, y donde salen 3 pasa uno de los caminos más cortos. Falta saber cómo se llega a esa casilla y cómo se sigue desde ella. Son dos tablas más pequeñas, que entre las dos miden la mitad, y con cada una se hace lo mismo. Como cada vuelta cuesta la mitad que la anterior, en total se trabaja el doble, y la memoria sigue siendo la de unas pocas filas.',
        ],
      },
    ],
  },

  'camino/palabra': {
    apartados: [
      {
        parrafos: [
          'Esto es lo que hay escrito cuando [la ficha](camino) está en una casilla. El principio ya es el de «carpeta» y lo de detrás es todavía de «maceta», así que al avanzar [una se va convirtiendo en la otra](caso:el-mas-corto) y se lee «maceta», «caceta», «carceta» y «carpeta».',
        ],
      },
      {
        titulo: '«carceta» no existe, y da igual',
        parrafos: [
          'Las palabras de en medio no tienen que estar en el diccionario. Hay un juego en el que sí, y consiste en ir de una palabra a otra cambiando cada vez una letra. También se puede dibujar como un mapa, con un punto por palabra, pero en ese mapa se puede volver a la de antes, y no hay ningún orden en el que ir rellenando casillas.',
        ],
      },
      {
        titulo: 'Los tres cambios se pueden hacer en otro orden',
        parrafos: [
          'En la tabla van de izquierda a derecha para que cada casilla se apoye en palabras más cortas, pero ninguno estorba a los otros. Si se empieza por la ce sale «mapeta», cambiando después la eme, «capeta», y al poner la erre, «carpeta».',
        ],
      },
      {
        titulo: 'Lo que falta por pagar',
        parrafos: [
          'Cada casilla tiene su palabra, y en la de la esquina de arriba a la derecha pondría «carpetamaceta», con todo puesto y nada quitado. [Con tres letras puestas y ninguna quitada](caso:con-un-tope) se lee «carmaceta», que está a 3 de «carpeta». Con los 3 que ya se han pagado son 6, y por eso ese camino no puede ser de los buenos. En los más cortos, lo pagado y lo que falta suman 3 en todas las casillas.',
        ],
      },
    ],
  },

  'camino/llegada': {
    apartados: [
      {
        parrafos: [
          'Aquí están las dos palabras enteras. Es lo que preguntaba el buscador y lo último que se contesta. De las otras 55 respuestas no le interesa ninguna, pero esta sale de sus tres vecinas, cada una de ellas sale de otras tres, y así hasta la esquina de arriba.',
        ],
      },
      {
        titulo: 'A cuánto quedan otras palabras',
        parrafos: [
          'De «maceta» a «maleta» o a «gaceta» hay 1, a «careta» y a «receta», 2, y a «camiseta», 4. El número más alto que puede salir es el de las letras de la palabra larga, porque siempre se pueden cambiar todas las de la corta y poner las que falten.',
        ],
      },
      {
        titulo: 'Con un tope no hace falta la tabla entera',
        parrafos: [
          'A quien busca nombres parecidos no le importa si uno está a 8 cambios o a 9. Con [un tope de tres](caso:con-un-tope) se pueden dejar sin escribir las casillas por las que cualquier camino costaría más, y de las 56 hacen falta 26. Con dos textos de 10\u202f000 letras y un tope de 100 sería un millón de casillas en lugar de cien.',
        ],
      },
      {
        titulo: 'Escribir una letra más',
        parrafos: [
          'Mientras escribes, la palabra crece por el final. [Con una ese](caso:una-letra-mas) se añade una columna, y como [las flechas no van hacia atrás](flechas), nada de lo que había cambia. Si la letra se mete por el principio, en cambio, hay que rellenar otra vez la tabla entera.',
        ],
      },
      {
        titulo: 'Por qué se le llama distancia',
        parrafos: [
          'Solo vale 0 entre una palabra y ella misma, de ida es igual que de vuelta y dando un rodeo por otra palabra nunca sale menos. Con eso se pueden descartar nombres sin compararlos. Como de «maceta» a «carpeta» hay 3, cualquiera que esté a 1 de «carpeta» estará por lo menos a 2 de «maceta».',
        ],
      },
      {
        titulo: 'Se ha inventado varias veces',
        parrafos: [
          'Vladimir Levenshtein la propuso en 1965 estudiando códigos, Taras Vintsyuk en 1968 para reconocer la voz y Stanislaw Ulam en 1972 con secuencias biológicas, cada uno por su lado.{erickson p. 111} Con la manera de calcularla en una tabla pasó igual, y aunque la habían encontrado otros antes, suele llevar el nombre de Robert Wagner y Michael Fischer, que la describieron en 1974.{erickson p. 114}',
        ],
      },
    ],
  },
};
