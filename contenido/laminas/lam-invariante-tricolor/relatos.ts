/**
 * Lo que se lee de cada pieza. Cuántos órdenes hay y en cuántos se pierde `c` lo imprime `recoleccion-concurrente/ordenes`, y
 * los tiempos son los de `recoleccion-concurrente/pausas`. Las demás cuentas se pueden rehacer con lápiz.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  dijkstra: '09-1975-dijkstra-et-al-ewd520-on-the-fly-gc',
  wilson: '09-1992-wilson-uniprocessor-garbage-collection-techniques',
  hotspot: '09-2026-hotspot-gc-tuning-guide-se25',
  zgc: '09-2023-jep-439-generational-zgc',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  monton: {
    apartados: [
      {
        parrafos: [
          'Tres objetos del montón, que es la parte de la memoria de donde sale lo que se crea con `new`. El recolector está buscando cuáles se usan todavía. Lleva la búsqueda a medias, y el programa, que no se ha parado, acaba de cambiar una flecha.',
        ],
      },
      {
        titulo: 'Qué hay que averiguar',
        parrafos: [
          'Un objeto que sobra y uno que hace falta son iguales por dentro, así que mirándolos no se distinguen. Lo que cuenta es si el programa puede llegar a ellos. Se empieza por sus variables y se siguen las flechas, que son los campos en los que un objeto guarda dónde está otro. Lo que se alcanza así está en uso. A lo demás no puede llegar nadie, y su memoria se devuelve. Hacer ese recorrido se llama marcar.',
        ],
      },
      {
        titulo: 'Cómo se lee el dibujo',
        parrafos: [
          'El color dice por dónde va la búsqueda y la altura dice lo mismo. A [`c`](blanco), en blanco y casi en el suelo, todavía no se ha llegado. A [`a`](gris), en gris, se ha llegado, y falta mirar adónde lleva. [`b`](negro), en negro y arriba del todo, ya está mirado. A `a` y a `b` se llega desde dos variables que no salen en el dibujo y que no van a cambiar.',
        ],
      },
      {
        titulo: 'Con el programa parado',
        parrafos: [
          '[Si nadie toca las flechas](caso:con-el-programa-quieto), el recolector llega a los tres y no hay manera de que se equivoque. Lo malo es lo que dura. Con 450 000 páginas guardadas en una tabla, uno de los recolectores de Java tuvo el programa parado 339 ms de una vez. Un juego que dibuja 60 imágenes por segundo se habría saltado veinte.',
        ],
      },
      {
        titulo: 'Con el programa en marcha',
        parrafos: [
          'Mientras el recolector mira un objeto, el programa puede cambiar los otros. Aquí el recolector tiene que mirar dos o tres y el programa hace dos escrituras. Esos pasos se pueden mezclar de 33 maneras, y [en una de ellas](caso:como-se-pierde) se libera un objeto que el programa está usando.',
          'Una de 33 parece poco. Un servidor puede cambiar millones de flechas en cada búsqueda, y con que salga mal una sola vez el programa se queda con un objeto roto.',
        ],
      },
      {
        titulo: 'De dónde viene este ejemplo',
        parrafos: [
          'De 1975. Edsger Dijkstra y otros cuatro querían que un segundo procesador recogiera la basura mientras el primero seguía con sus cuentas. Con tres objetos como estos vieron que el que hace las cuentas tendría que ayudar en algo.{dijkstra EWD520-3}',
        ],
      },
      {
        titulo: 'Lo que falta aquí',
        parrafos: [
          'Los objetos que se crean con la búsqueda empezada. Cada recolector decide de qué color nacen, y se cuenta en [la barrera de borrado](de-borrado). Se empieza por [el que hace la búsqueda](recolector).',
        ],
      },
    ],
  },

  recolector: {
    apartados: [
      {
        parrafos: [
          'El que hace la búsqueda. Viene con el lenguaje y trabaja en sus propios hilos, al lado de los del programa. En el dibujo es el puente que se pone encima del objeto que está mirando.',
        ],
      },
      {
        titulo: 'Lo que hace con cada objeto',
        parrafos: [
          'Coge uno de [los pendientes](pendientes) y lee los campos que llevan a otros objetos. A los que encuentra en blanco los pinta de gris y los apunta. Después pinta de negro el que tenía entre manos y coge el siguiente. A [`a`](gris) solo le cabe una flecha, así que con él hay un campo que leer. Un objeto con diez daría diez.',
        ],
      },
      {
        titulo: 'Solo mira uno cada vez',
        parrafos: [
          'Mientras lee `a` no ve lo que pasa en `b`. Para ver los dos a la vez tendría que impedir que el programa escribiera en ellos, y si lo hiciera a cada momento sería como pararlo. Dijkstra y los demás lo descartaron antes de empezar.{dijkstra EWD520-3} Todo lo que sale mal en esta lámina se cuela entre una mirada y la siguiente.',
        ],
      },
      {
        titulo: 'En qué orden',
        parrafos: [
          'En el que quiera, y de eso depende lo que ocurre. [Si empieza por `a`](caso:si-empieza-por-a), las dos escrituras del programa no hacen ningún daño, porque `c` está ya apuntado cuando le quitan la flecha. Si [empieza por `b`](caso:como-se-pierde), sí. Un recolector no puede depender de la suerte. Tiene que salir bien en todos los órdenes.',
        ],
      },
      {
        titulo: 'Cuánto tarda',
        parrafos: [
          'Depende de lo que esté en uso. La basura no le lleva tiempo, porque nunca llega a ella. En el programa de las páginas, el primer marcado de ZGC, otro de los recolectores de Java, duró 84 ms, y el programa siguió trabajando todo ese rato.',
        ],
      },
      {
        titulo: 'Lo que no hace',
        parrafos: [
          'Marcar no libera nada. Al quedarse sin pendientes, lo que siga en blanco se da por sobrante, y devolver esa memoria es otro trabajo que viene después. Una equivocación en la búsqueda no se nota hasta entonces, y a veces hasta mucho más tarde.',
        ],
      },
    ],
  },

  pendientes: {
    apartados: [
      {
        parrafos: [
          'Los objetos a los que ya se ha llegado y que [el recolector](recolector) no ha mirado todavía. En el dibujo hay una ficha por cada uno en la bandeja del fondo.',
        ],
      },
      {
        titulo: 'Para qué se apuntan',
        parrafos: [
          'De un objeto pueden salir muchas flechas, y solo se puede seguir una. Las demás hay que recordarlas para después. [Con el programa quieto](caso:con-el-programa-quieto), la bandeja empieza con `a` y `b`. Al mirar `a` sale él y entra `c`. Al mirar `b` queda solo `c`, y al mirar `c` no queda ninguno.',
        ],
      },
      {
        titulo: 'Estar aquí es estar gris',
        parrafos: [
          'El color [gris](gris) no hace falta escribirlo en ninguna parte. En un recolector sencillo cada objeto lleva un bit, que dice si se ha llegado a él. Lo demás se sabe por la lista. Si el objeto está en ella, es gris, y si ha estado y ya no, negro.{wilson §3.2, pp. 18 y 19}',
        ],
      },
      {
        titulo: 'Quién sale primero',
        parrafos: [
          'Si se coge el último que entró, la búsqueda baja por una rama hasta el final antes de empezar otra. Si se coge el que más tiempo lleva, va por capas, como una mancha. Al acabar, los objetos marcados son los mismos.{wilson §3.2, p. 19}',
        ],
      },
      {
        titulo: 'Cuando se vacía',
        parrafos: [
          'Es la señal de que se ha terminado, y el recolector no tiene otra. Si todo ha ido bien, lo que se usa está en negro y lo que sigue en blanco sobra. Pero la bandeja [se puede vaciar antes de tiempo](caso:como-se-pierde), si el programa guarda un objeto detrás de uno que ya se ha mirado.',
        ],
      },
      {
        titulo: 'Lo que puede llegar a ocupar',
        parrafos: [
          'Un array con un millón de referencias a objetos sin marcar, apuntadas todas de golpe, mete en la lista un millón de direcciones. A 8 bytes cada una son 8 MB, y se necesitan justo cuando va quedando poca memoria.',
          'La versión de 1975 se ahorraba la lista. El recolector daba vueltas a la memoria buscando grises, y acababa cuando había mirado todos los sitios seguidos sin encontrar ninguno.{dijkstra EWD520-7}',
        ],
      },
    ],
  },

  gris: {
    apartados: [
      {
        parrafos: [
          'El objeto `a`. Se ha llegado a él, así que se va a conservar. Falta leer adónde lleva, y mientras tanto tiene su ficha en [los pendientes](pendientes).',
        ],
      },
      {
        titulo: 'Por qué no bastan dos colores',
        parrafos: [
          'Con «marcado» y «sin marcar» no habría dónde anotar que algo está a medias. El recolector dejaría un objeto sin terminar, el programa seguiría, y a la vuelta habría que repasarlo todo para saber qué faltaba. El gris guarda ese dato. En el artículo lo explican como una obligación de marcar que está sin cumplir.{dijkstra EWD520-5}',
        ],
      },
      {
        titulo: 'Lo que cuelga de él',
        parrafos: [
          'De `a` cuelga [`c`](blanco), y es el único camino que el recolector tiene para encontrarlo. Mientras `a` siga gris y conserve la flecha, a `c` no le puede pasar nada, [aunque un negro también lleve a él](caso:solo-se-pone).',
        ],
      },
      {
        titulo: 'Lee lo que haya en ese momento',
        parrafos: [
          'Si le toca [antes de que el programa escriba](caso:si-empieza-por-a), el recolector ve la flecha y apunta `c`. Si le toca [cuando ya se la han quitado](caso:como-se-pierde), encuentra el campo vacío. No tiene forma de saber si ese campo ha estado vacío siempre o lo vaciaron hace un momento.',
        ],
      },
      {
        titulo: 'Un gris también puede sobrar',
        parrafos: [
          'Si el programa suelta `a` ahora mismo, `a` pasa a ser basura, y aun así se mirará. Si fuera la cabeza de una lista de mil elementos, se marcarían los mil.{wilson §3.3.2, p. 21} Se recogerán en la búsqueda siguiente, que empieza con todos en blanco.',
        ],
      },
    ],
  },

  negro: {
    apartados: [
      {
        parrafos: [
          'El objeto `b`. El recolector ya ha leído su campo, que estaba vacío, y no piensa volver a mirarlo.',
        ],
      },
      {
        titulo: 'Por qué no se vuelve',
        parrafos: [
          'Para poder acabar. Durante la búsqueda los objetos solo se oscurecen, de blanco a gris y de gris a negro.{dijkstra EWD520-4} Con tres objetos hay seis cambios como mucho, y con un millón, dos millones. Cada mirada gasta uno, así que tarde o temprano se termina, haga lo que haga el programa.',
        ],
      },
      {
        titulo: 'Lo que promete el color',
        parrafos: [
          'Si un objeto está en negro, todos los que cuelgan de él están apuntados. Dicho de otra manera, de un negro no sale ninguna flecha hacia un blanco. Dijkstra y los demás escribieron esta regla con el nombre de P1.{dijkstra EWD520-4} Con el programa quieto se cumple sola, porque un objeto se pinta de negro después de apuntar lo que cuelga de él.',
        ],
      },
      {
        titulo: 'Cuándo deja de ser verdad',
        parrafos: [
          'El programa puede escribir en `b` cuando quiera. [En cuanto le pone la flecha a `c`](caso:como-se-pierde), el color dice algo que ya es falso, y el recolector no se entera porque no va a volver a pasar.',
        ],
      },
      {
        titulo: 'Pintar uno o pintar el otro',
        parrafos: [
          'Se arregla de dos maneras. Una es dejar `b` como está y [pintar `c` de gris](caso:avisa-la-de-insercion). La otra es [devolver `b` a gris](caso:vuelve-a-gris) y mirarlo otra vez. La primera la propuso Dijkstra y la segunda, Guy Steele.{wilson §3.2.1, p. 20} Con la segunda, la cuenta de los seis cambios ya no sirve, y para asegurar que se acaba hay que buscar otra razón.',
        ],
      },
      {
        titulo: 'Lo que ocupa saberlo',
        parrafos: [
          'Un bit por objeto, que puede ir en una tabla aparte. Si puede empezar uno cada 8 bytes, en un montón de 256 MiB hay 33 554 432 sitios, y con un bit para cada sitio la tabla mide 4 MiB.',
        ],
      },
    ],
  },

  blanco: {
    apartados: [
      {
        parrafos: [
          'El objeto `c`. El recolector no ha llegado a él. Al empezar a marcar están todos así, y el que siga en blanco cuando se vacíe [la bandeja](pendientes) se libera sin preguntar nada más.',
        ],
      },
      {
        titulo: 'Qué quiere decir el blanco',
        parrafos: [
          'Que no se sabe nada de él. Puede ser basura o puede que no le haya llegado el turno. Este está en uso, con dos flechas que llevan a él, y falta ver si el recolector encuentra alguna a tiempo.',
        ],
      },
      {
        titulo: 'Cuando se libera y está bien',
        parrafos: [
          '[Si el programa lo suelta y no lo guarda en ningún otro sitio](caso:solo-se-quita), `c` es basura. El recolector se queda sin pendientes, lo ve en blanco y devuelve su memoria.',
        ],
      },
      {
        titulo: 'Cuando se libera y está mal',
        parrafos: [
          '[Si el programa lo ha pasado a `b`](caso:como-se-pierde), que ya estaba mirado, el recolector ve exactamente lo mismo que antes, un blanco y ningún pendiente. También lo libera, y `b` se queda con la dirección de un sitio que ya no es de `c`.',
        ],
      },
      {
        titulo: 'Lo que viene después',
        parrafos: [
          'Al principio no se nota. Liberar es apuntar que ese sitio está libre, los bytes siguen ahí, y el programa los lee como si nada. Un rato después se crea otro objeto y le toca ese sitio. Desde entonces, quien lee `c` encuentra los datos de otra cosa, y si escribe en él, la estropea. El fallo aparece lejos de aquí, en un trozo de programa que está bien, y al repetirlo puede que no salga.',
        ],
      },
      {
        titulo: 'Quién lo salva',
        parrafos: [
          'Cualquiera de [las dos barreras](avisos). La de inserción lo pinta de gris [cuando lo cuelgan de `b`](caso:avisa-la-de-insercion), y la de borrado, [cuando lo descuelgan de `a`](caso:avisa-la-de-borrado).',
        ],
      },
    ],
  },

  programa: {
    apartados: [
      {
        parrafos: [
          'Tu programa, el que usa los objetos, que sigue en marcha mientras el recolector busca. De todo lo que hace, a la búsqueda solo le importa cuándo cambia una flecha. Por eso en inglés se le llama *mutator*, el que cambia las cosas.{dijkstra EWD520-3}',
        ],
      },
      {
        titulo: 'Las dos escrituras',
        parrafos: [
          'En Java son dos líneas, `b.siguiente = a.siguiente` y `a.siguiente = null`. Con la primera [cuelga `c` de `b`](la-que-se-pone) y con la segunda [lo descuelga de `a`](la-que-se-quita). Es lo que se hace al pasar un elemento de una lista a otra, y el programa está bien escrito.',
        ],
      },
      {
        titulo: 'Con una sola no pasa nada',
        parrafos: [
          'Si solo hace [la primera](caso:solo-se-pone), el recolector encuentra `c` por el camino de siempre. Si solo hace [la segunda](caso:solo-se-quita), `c` ha dejado de usarse y se puede liberar. Hacen falta las dos, y además que el recolector mire `b` antes de la primera y `a` después de la segunda.',
        ],
      },
      {
        titulo: 'Sin su ayuda no se puede',
        parrafos: [
          'Los autores de 1975 querían que el programa no tuviera que hacer nada de más, y este ejemplo les enseñó que era imposible. Si va pasando `c` de una mano a otra, `a` lo tiene mientras el recolector mira `b`, y `b` lo tiene mientras mira `a`. Puede estar así para siempre, y el recolector no lo verá nunca.{dijkstra EWD520-3}',
        ],
      },
      {
        titulo: 'Quién pone los avisos',
        parrafos: [
          'El compilador, que añade unas instrucciones a cada escritura de una referencia.{wilson §3.2.1, p. 20} En el código de Java no se ven. Donde pone `a.siguiente = null` se ejecuta eso y un poco más, que es de lo que tratan [las barreras](avisos).',
        ],
      },
      {
        titulo: 'Las escrituras que no avisan',
        parrafos: [
          'Las de números, letras y verdaderos o falsos, porque con ellos no se llega a ningún objeto. Tampoco avisan los cambios de [las variables locales](variable), y con esos sí que hay un problema.',
        ],
      },
    ],
  },

  'la-que-se-pone': {
    apartados: [
      {
        parrafos: [
          'La flecha nueva. El campo de `b` estaba vacío y el programa acaba de guardar en él la dirección de `c`.',
        ],
      },
      {
        titulo: 'Por qué es la mala',
        parrafos: [
          'Sale de [un negro](negro) y llega a [un blanco](blanco). El recolector ya ha pasado por `b`, así que nadie va a venir a buscar a `c` por aquí.',
        ],
      },
      {
        titulo: 'Las nueve parejas',
        parrafos: [
          'Una flecha puede salir de tres colores y llegar a tres, y son nueve parejas. Si sale de un blanco o de un gris, el recolector la verá cuando mire ese objeto, si es que llega a él. Si llega a un gris o a un negro, el destino ya está apuntado. De las nueve, la que hace daño es la que va de negro a blanco.',
        ],
      },
      {
        titulo: 'Ella sola no pierde nada',
        parrafos: [
          '[Si `a` conserva la suya](caso:solo-se-pone), `c` cuelga de los dos, y el recolector llega a él por `a`. Durante un rato hay un negro que lleva a un blanco, y al final no ha pasado nada.',
        ],
      },
      {
        titulo: 'Quién se entera de ella',
        parrafos: [
          '[La barrera de inserción](de-insercion), que se ejecuta cada vez que se pone una flecha. Pinta de gris el objeto al que llega, y [`c` entra en la bandeja](caso:avisa-la-de-insercion) antes de que le quiten la otra.',
        ],
      },
    ],
  },

  'la-que-se-quita': {
    apartados: [
      {
        parrafos: ['La flecha vieja, la que iba de `a` a `c`. Por ella iba a llegar el recolector hasta él.'],
      },
      {
        titulo: 'Escribir otra cosa también la quita',
        parrafos: [
          'Para quitarla no hace falta escribir `null`. En un campo cabe una dirección, y al guardar otra desaparece la que había. Poner, quitar y cambiar una flecha son la misma operación{dijkstra EWD520-2}, y solo cambia si antes o después el campo está vacío.',
        ],
      },
      {
        titulo: 'Ella sola deja basura',
        parrafos: [
          '[Si nadie más tenía a `c`](caso:solo-se-quita), quitarla lo convierte en basura, y el recolector hace bien en liberarlo. Es lo que pasa cuando un programa termina con un objeto.',
        ],
      },
      {
        titulo: 'La segunda condición',
        parrafos: [
          'Para perder un objeto en uso, el programa tiene que guardar su dirección en un negro y además romper el camino de antes sin que el recolector lo haya visto.{wilson §3.2.1, p. 19} Esta escritura es la que rompe el camino. Si queda cualquier otro que salga de un gris y llegue a `c`, el recolector irá por él.{dijkstra EWD520-5}',
        ],
      },
      {
        titulo: 'Quién guarda lo que había',
        parrafos: [
          '[La barrera de borrado](de-borrado), que lee lo que hay en el campo antes de pisarlo y [lo apunta](caso:avisa-la-de-borrado). No averigua si alguien más lo tiene. Para saberlo haría falta otra búsqueda como la que está en marcha.',
        ],
      },
    ],
  },

  variable: {
    apartados: [
      {
        parrafos: [
          'Una variable local de una función. Puede guardar la dirección de un objeto, igual que un campo, pero está en la pila o en un registro del procesador, fuera del montón.',
        ],
      },
      {
        titulo: 'Por qué no avisa',
        parrafos: [
          'Las variables cambian a cada momento. Para recorrer una lista con `nodo = nodo.siguiente` hay que cambiar `nodo` una vez por elemento, y en el montón no se escribe nada. Con un aviso en cada cambio, recorrerla costaría bastante más. Los recolectores prefieren no enterarse y arreglarlo de otra manera.',
        ],
      },
      {
        titulo: 'Lo que se puede esconder en ella',
        parrafos: [
          'Un objeto en uso. [El programa copia en `x` la flecha de `a`](caso:por-una-variable) y después la quita de `a`. No ha escrito en ningún negro, así que [la barrera de inserción](de-insercion) no tiene de qué avisar. Los pendientes se acaban con `c` en blanco, y el programa lo tiene en la mano.',
        ],
      },
      {
        titulo: 'Hay que mirarlas otra vez',
        parrafos: [
          'Antes de dar el marcado por terminado se para el programa y se leen todas sus variables. Lo que aparezca en blanco se apunta, y la búsqueda sigue desde ahí.{wilson §3.3.2, p. 21}',
        ],
      },
      {
        titulo: 'Cuánto puede durar esa parada',
        parrafos: [
          'Un servidor con 200 hilos, con 50 funciones a medias en cada uno y 10 referencias en cada función, tiene 100 000 sitios que leer. Si cada uno cuesta 2 ns, son 0,2 ms. Lo que no se puede calcular es lo que venga detrás. Si de una de esas variables cuelga una lista larga que nadie había visto, hay que marcarla entera.',
        ],
      },
      {
        titulo: 'Con la otra barrera',
        parrafos: [
          'No hay que repetir nada. [La de borrado](de-borrado) avisa al quitar la flecha de `a`, y para entonces da igual en qué variable esté `c`.',
        ],
      },
    ],
  },

  avisos: {
    apartados: [
      {
        parrafos: [
          'El aviso que da [el programa](programa) cada vez que cambia una flecha. Se puede dar de dos maneras, y un recolector elige una. En el dibujo son los dos cubos de pintura gris, y el tubo llega hasta el objeto que pinta.',
        ],
      },
      {
        titulo: 'Se llama barrera y no para a nadie',
        parrafos: [
          'Son unas instrucciones pegadas a la escritura. El programa pinta un objeto de gris, lo apunta en [los pendientes](pendientes) y sigue. En los capítulos de hilos hay otras barreras, que ponen orden en lo que ven los núcleos, y no tienen que ver con estas.',
        ],
      },
      {
        titulo: 'La misma línea, vista por las dos',
        parrafos: [
          'Cada escritura tiene un antes y un después. En `b.siguiente = c`, antes no había nada y después está `c`. En `a.siguiente = null`, antes estaba `c` y después no hay nada. [La de inserción](de-insercion) pinta el después y [la de borrado](de-borrado) pinta el antes. A cada una le toca avisar de `c` en una de las dos líneas.',
        ],
      },
      {
        titulo: 'Por qué basta con una',
        parrafos: [
          'Porque para perder `c` hacen falta [las dos escrituras](caso:como-se-pierde). [Vigilando la primera](caso:avisa-la-de-insercion), queda apuntado al colgarlo de `b`. [Vigilando la segunda](caso:avisa-la-de-borrado), al descolgarlo de `a`. Al probar todos los órdenes salen 45 con la de inserción y 37 con la de borrado, y `c` no se pierde en ninguno.',
        ],
      },
      {
        titulo: 'Lo que cuestan',
        parrafos: [
          'Fuera del marcado basta con preguntar si se está marcando, que es leer un dato y no hacer nada. Durante el marcado hay que pintar y apuntar. Se paga en cada escritura de una referencia del montón, y las escrituras son varias veces menos que las lecturas.{wilson §3.3, p. 20}',
        ],
      },
      {
        titulo: 'Cuál se elige',
        parrafos: [
          'La de inserción recoge más basura en el momento y obliga a parar al final para leer las variables. La de borrado deja más para la vez siguiente, y a las variables no tiene que volver. G1 usa la de borrado{hotspot cap. 7, PDF p. 38}, y ZGC, desde que separa los objetos jóvenes de los viejos, también.{zgc «SATB marking barriers»}',
        ],
      },
    ],
  },

  'de-insercion': {
    apartados: [
      {
        parrafos: [
          'Al poner una flecha, pinta de gris el objeto al que llega. [Cuando el programa cuelga `c` de `b`](caso:avisa-la-de-insercion), `c` entra en la bandeja, y ya no importa lo que se haga después con la flecha de `a`.',
        ],
      },
      {
        titulo: 'Lo que se ejecuta',
        parrafos: [
          'Donde pone `b.siguiente = c` se ejecuta también `pinta(c)`. Si `c` ya estaba en gris o en negro, pintarlo no lo cambia.{dijkstra EWD520-4} El color de `b` no se mira.',
        ],
      },
      {
        titulo: 'Por qué gris',
        parrafos: [
          'Dejarlo en blanco es lo que hacía daño. En negro querría decir que lo que cuelga de `c` está apuntado, y no lo ha mirado nadie. Queda el gris, y en el artículo cuentan que lo añadieron por eso.{dijkstra EWD520-4}',
        ],
      },
      {
        titulo: 'Entre escribir y pintar',
        parrafos: [
          'Son dos instrucciones, y el recolector puede colarse en medio. Durante un instante hay un negro que lleva a un blanco, y la regla P1 no se cumple. Los autores no encontraron forma de evitarlo y la cambiaron por otra, en la que se permite una flecha así, la última que se ha puesto.{dijkstra EWD520-4 y EWD520-5}',
        ],
      },
      {
        titulo: 'Pintar el otro extremo',
        parrafos: [
          'Guy Steele propuso [devolver `b` a gris](caso:vuelve-a-gris) para que se mire otra vez. Si mientras tanto el programa quita la flecha, `c` no se guarda sin motivo. A cambio, `b` se mira dos veces, y si el programa escribe mucho en él, más.{wilson §3.3.2, pp. 21 y 22}',
        ],
      },
      {
        titulo: 'Lo que se le escapa',
        parrafos: [
          '[Las variables](variable), que cambian sin ejecutar nada de esto. Con esta barrera, el marcado acaba siempre con [el programa parado un momento](caso:por-una-variable) y sus variables leídas de nuevo.',
        ],
      },
      {
        titulo: 'Lo que guarda sin motivo',
        parrafos: [
          'Si el programa cuelga `c` de `b` y un momento después lo quita de los dos sitios, `c` es basura y ya está pintado. Se queda hasta la búsqueda siguiente.',
        ],
      },
    ],
  },

  'de-borrado': {
    apartados: [
      {
        parrafos: [
          'Antes de pisar un campo, pinta de gris lo que había en él. [Cuando el programa descuelga `c` de `a`](caso:avisa-la-de-borrado), `c` entra en la bandeja. Que ya cuelgue también de `b` no lo mira nadie.',
        ],
      },
      {
        titulo: 'Una foto del principio',
        parrafos: [
          'Con esta barrera no se rompe ningún camino sin que el recolector se entere. Por eso acaba llegando a todo lo que se alcanzaba cuando empezó, aunque mientras tanto el programa haya cambiado todas las flechas. Es como si trabajara sobre una foto hecha en ese momento, y de ahí el nombre en inglés, *snapshot at the beginning*.{wilson §3.3.1, p. 20}',
        ],
      },
      {
        titulo: 'Los que nacen después',
        parrafos: [
          'Un objeto creado con la búsqueda empezada no sale en la foto. Nace en negro, y el recolector no lo mira.{wilson §3.3.1, p. 20} Si naciera en blanco, el programa podría colgarlo de un negro, y esta barrera no avisa de lo que se pone. En negro, además, no dan trabajo, y la búsqueda no se alarga por muchos que se creen.',
        ],
      },
      {
        titulo: 'La basura que deja',
        parrafos: [
          '[Si el programa suelta `c` y nadie más lo tiene](caso:basura-hasta-el-siguiente), se guarda igual, porque en la foto estaba en uso. Se recogerá en la búsqueda siguiente. A eso se le llama basura flotante.{wilson §3, p. 18}',
          'Un programa que suelta 200 MB por segundo, con una búsqueda de 84 ms, se queda con unos 17 MB de más hasta la próxima.',
        ],
      },
      {
        titulo: 'Las variables se leen una vez',
        parrafos: [
          'Al hacer la foto. Si después [una variable](variable) se queda con un objeto, para quitarlo del campo en el que estaba ha habido que avisar, y ya está apuntado. No hay que volver a leerlas al final.',
        ],
      },
      {
        titulo: 'Lo que cuesta',
        parrafos: [
          'Antes de escribir hay que leer lo que había, y esa lectura el programa no la había pedido. ZGC avisa solo la primera vez que se escribe en cada campo durante una búsqueda.{zgc «SATB marking barriers»} Lo que se pise después en ese campo se puso con la búsqueda empezada. O estaba en la foto, y se llega a él por otro lado, o acaba de nacer.',
        ],
      },
    ],
  },
};
