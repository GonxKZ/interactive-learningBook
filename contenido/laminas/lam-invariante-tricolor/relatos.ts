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
          'Tres objetos del montón, la parte de la memoria de la que sale todo lo que se crea con `new`, en mitad de una búsqueda. El recolector quiere saber cuáles se usan todavía, y el programa, que no se ha parado a esperarlo, acaba de cambiar una flecha.',
        ],
      },
      {
        titulo: 'Se busca desde las variables',
        parrafos: [
          'Un objeto que sobra y otro que hace falta son iguales por dentro, así que mirándolos no hay forma de distinguirlos. Lo que cuenta es si el programa puede llegar a ellos. Para averiguarlo se empieza por sus variables y se van siguiendo las flechas, que son los campos en los que un objeto guarda dónde está otro. A ese recorrido se le llama marcar. Todo lo que se alcanza está en uso, y la memoria de lo demás se puede devolver, porque ya no hay manera de que el programa la pida.',
        ],
      },
      {
        titulo: 'El color y la altura dicen lo mismo',
        parrafos: [
          'A [`c`](blanco), en blanco y casi en el suelo, no se ha llegado todavía. A [`a`](gris) sí, y está en gris y a media altura porque falta mirar adónde lleva. [`b`](negro), en negro y arriba del todo, ya está mirado. A los dos últimos se llega desde un par de variables que no salen en el dibujo, porque no van a cambiar en ningún momento.',
        ],
      },
      {
        titulo: 'Con el programa parado sale bien',
        parrafos: [
          '[Si nadie toca las flechas](caso:con-el-programa-quieto), el recolector llega a los tres y no hay manera de que se equivoque. El problema es cuánto dura. Con 450 000 páginas guardadas en una tabla, uno de los recolectores de Java tuvo parado el programa 339 ms de una sola vez, y un juego que dibuje sesenta imágenes por segundo se habría saltado veinte.',
        ],
      },
      {
        titulo: 'Treinta y tres maneras de mezclarse',
        parrafos: [
          'Con el programa en marcha, mientras el recolector mira un objeto los otros pueden cambiar. Aquí hay dos escrituras del programa y dos o tres miradas del recolector, que se pueden mezclar de 33 maneras, y [en una de ellas](caso:como-se-pierde) se libera un objeto que el programa está usando.',
          'Una de 33 parece poco hasta que se piensa en un servidor, que cambia millones de flechas en cada búsqueda y al que le basta con que salga mal una vez para quedarse con un objeto roto.',
        ],
      },
      {
        titulo: 'El ejemplo es de 1975',
        parrafos: [
          'Edsger Dijkstra y otros cuatro querían que un segundo procesador recogiera la basura mientras el primero seguía con sus cuentas sin enterarse de nada. Con tres objetos como estos vieron que era imposible, y que el que hace las cuentas tendría que ayudar en algo.{dijkstra EWD520-3} Esa ayuda son [los dos cubos de pintura](avisos) del fondo. Para entender qué pintan hay que ver antes cómo trabaja [el recolector](recolector).',
        ],
      },
    ],
  },

  recolector: {
    apartados: [
      {
        parrafos: [
          'Viene con el lenguaje y trabaja en sus propios hilos, al lado de los del programa. En el dibujo es el puente de cobre, que se pone encima del objeto que está mirando y va pasando de uno a otro.',
        ],
      },
      {
        titulo: 'Una mirada, paso a paso',
        parrafos: [
          'Coge uno de [los pendientes](pendientes), lee los campos en los que guarda direcciones y, cuando alguna lleva a un objeto en blanco, lo pinta de gris y lo apunta. Al quedarse sin campos pinta de negro el que tenía entre manos y va a por el siguiente. En [`a`](gris) solo hay un campo que leer. En un objeto con diez direcciones habría diez.',
        ],
      },
      {
        titulo: 'Los ve de uno en uno',
        parrafos: [
          'Mientras lee `a` no sabe lo que está pasando en `b`. Para ver los dos a la vez tendría que impedir que el programa escribiera en ellos, y hacer eso a cada momento sería casi como pararlo, así que Dijkstra y los demás lo descartaron antes de empezar.{dijkstra EWD520-3} Todo lo que sale mal en esta lámina ocurre entre una mirada y la siguiente.',
        ],
      },
      {
        titulo: 'Por cuál empieza',
        parrafos: [
          'Por el que quiera, y de eso depende lo que ocurre. [Si empieza por `a`](caso:si-empieza-por-a), las dos escrituras del programa no hacen ningún daño, porque `c` está ya apuntado cuando le quitan la flecha. Si [empieza por `b`](caso:como-se-pierde), lo pierde. Y como no puede saber qué va a hacer el programa, tampoco puede elegir el orden bueno, de modo que hace falta algo que salga bien con todos.',
        ],
      },
      {
        titulo: 'La basura no le lleva tiempo',
        parrafos: [
          'Nunca llega a ella, así que tarda lo que pida lo que esté en uso. En el programa de las páginas, el primer marcado de ZGC, otro de los recolectores de Java, duró 84 ms, y el programa siguió trabajando todo ese rato.',
        ],
      },
      {
        titulo: 'Un error suyo tarda en verse',
        parrafos: [
          'Marcar no libera nada. Cuando el recolector se queda sin pendientes, lo que siga en blanco se da por sobrante, y devolver esa memoria es otro trabajo que viene después. Si se ha equivocado con un objeto no se nota hasta entonces, y a veces hasta mucho más tarde, cuando el programa vuelve a leerlo.',
        ],
      },
    ],
  },

  pendientes: {
    apartados: [
      {
        parrafos: [
          'De un objeto pueden salir muchas flechas y [el recolector](recolector) solo puede seguir una, así que las demás tiene que dejarlas apuntadas para volver. Las apunta en la bandeja del fondo, donde hay una ficha por cada objeto al que ya ha llegado y que le falta por mirar.',
        ],
      },
      {
        titulo: 'Entra uno y sale otro',
        parrafos: [
          '[Con el programa quieto](caso:con-el-programa-quieto), empieza con `a` y `b`, que es adonde llevan las variables. Al mirar `a` sale su ficha y entra la de `c`, al mirar `b` solo queda `c`, y cuando se mira `c`, que no lleva a nadie, la bandeja se vacía.',
        ],
      },
      {
        titulo: 'Estar aquí es estar gris',
        parrafos: [
          'El color [gris](gris) no hace falta escribirlo en ninguna parte. A un recolector sencillo le basta con un bit por objeto, que dice si se ha llegado a él, y lo demás lo sabe por la lista. El que tiene el bit puesto y sigue apuntado es gris, y el que lo tiene puesto y ya ha salido es negro.{wilson §3.2, pp. 18 y 19}',
        ],
      },
      {
        titulo: 'Por ramas o por capas',
        parrafos: [
          'Si se coge siempre el último que entró, la búsqueda baja por una rama hasta el final antes de empezar con otra. Si se coge el que más tiempo lleva esperando, va por capas, como una mancha. El camino cambia, pero al acabar están marcados los mismos.{wilson §3.2, p. 19}',
        ],
      },
      {
        titulo: 'Se puede vaciar antes de tiempo',
        parrafos: [
          'La bandeja vacía es la única señal que tiene el recolector de que ha terminado. Si todo ha ido bien, lo que se usa está en negro y lo que sigue en blanco sobra. Pero [también se vacía](caso:como-se-pierde) cuando el programa ha guardado un objeto detrás de uno que ya se había mirado, y el recolector no puede distinguir un final del otro.',
        ],
      },
      {
        titulo: 'Un array la llena de golpe',
        parrafos: [
          'Con un millón de referencias a objetos sin marcar, si se apuntan todas a la vez, entran en la lista un millón de direcciones. A 8 bytes cada una son 8 MB, y hacen falta justo cuando va quedando poca memoria, que es cuando se recoge.',
          'La versión de 1975 no tenía lista y lo pagaba en tiempo. El recolector daba vueltas a la memoria buscando grises, y no paraba hasta haber pasado por todos los sitios seguidos sin encontrar ninguno.{dijkstra EWD520-7}',
        ],
      },
    ],
  },

  gris: {
    apartados: [
      {
        parrafos: [
          'A `a` ya se ha llegado, así que se va a conservar. Está en gris porque el recolector no ha leído todavía adónde lleva, y mientras tanto tiene su ficha en [los pendientes](pendientes).',
        ],
      },
      {
        titulo: 'Con dos colores no bastaba',
        parrafos: [
          'Si solo hubiera «marcado» y «sin marcar», no habría dónde anotar que un objeto está a medio hacer. El recolector lo dejaría para que siguiera el programa, y a la vuelta tendría que repasarlos todos para saber cuál le faltaba. En el artículo de 1975 describen el gris como una obligación de marcar que está sin cumplir.{dijkstra EWD520-5}',
        ],
      },
      {
        titulo: '`c` depende de él',
        parrafos: [
          'El único camino que tiene el recolector para encontrar a [`c`](blanco) es la flecha que sale de aquí. Mientras `a` siga en gris y la conserve, a `c` no le puede pasar nada, [aunque también lo tenga un negro](caso:solo-se-pone).',
        ],
      },
      {
        titulo: 'Un campo vacío no dice desde cuándo',
        parrafos: [
          'El recolector ve lo que haya en el momento de mirar. Si le toca [antes de que el programa escriba](caso:si-empieza-por-a), encuentra la flecha y apunta `c`. Si le toca [cuando ya se la han quitado](caso:como-se-pierde), encuentra un campo vacío, y como no tiene forma de saber si lo ha estado siempre o lo vaciaron hace un momento, da `a` por terminado y sigue.',
        ],
      },
      {
        titulo: 'También los hay que sobran',
        parrafos: [
          'Si el programa soltara `a` ahora mismo, `a` sería basura, pero el recolector lo miraría igual, porque ya está apuntado. Y si fuera la cabeza de una lista de mil elementos, marcaría los mil.{wilson §3.3.2, p. 21} Se recogerán en la búsqueda siguiente, que empieza otra vez con todos en blanco.',
        ],
      },
    ],
  },

  negro: {
    apartados: [
      {
        parrafos: [
          'Con `b` el recolector ha terminado. Ha leído su campo, que estaba vacío, y no piensa volver a mirarlo.',
        ],
      },
      {
        titulo: 'Si volviera, no acabaría nunca',
        parrafos: [
          'Durante una búsqueda los objetos solo se oscurecen, de blanco a gris y de gris a negro.{dijkstra EWD520-4} Con tres objetos hay seis cambios como mucho y con un millón hay dos millones, y como cada mirada gasta uno, tarde o temprano se termina, haga lo que haga el programa mientras tanto.',
        ],
      },
      {
        titulo: 'Ningún negro lleva a un blanco',
        parrafos: [
          'Dijkstra y los demás escribieron esta regla con el nombre de P1.{dijkstra EWD520-4} Quiere decir que, si un objeto está en negro, todos los que cuelgan de él ya están apuntados. Con el programa quieto se cumple sola, porque el recolector no pinta de negro un objeto hasta haber apuntado lo que lleva dentro.',
        ],
      },
      {
        titulo: 'Hasta que el programa escribe en él',
        parrafos: [
          'Puede hacerlo cuando quiera. [En cuanto le pone la flecha a `c`](caso:como-se-pierde), el color de `b` dice algo que ya es falso, y el recolector no se entera porque no va a volver a pasar por aquí.',
        ],
      },
      {
        titulo: 'Pintar uno o pintar el otro',
        parrafos: [
          'Hay dos arreglos. Dijkstra dejaba `b` como está y [pintaba `c` de gris](caso:avisa-la-de-insercion), y Guy Steele [devolvía `b` a gris](caso:vuelve-a-gris) para mirarlo otra vez.{wilson §3.2.1, p. 20} Con el de Steele un objeto ya no se limita a oscurecerse, así que la cuenta de los seis cambios deja de valer y hay que buscar otra razón para estar seguros de que se acaba.',
        ],
      },
      {
        titulo: 'Cuatro megas para recordarlo',
        parrafos: [
          'Quién está marcado se guarda en un bit por objeto, que puede ir en una tabla aparte. Si en cada 8 bytes puede empezar uno, en un montón de 256 MiB hay 33 554 432 sitios, y con un bit para cada sitio la tabla mide 4 MiB.',
        ],
      },
    ],
  },

  blanco: {
    apartados: [
      {
        parrafos: [
          'Al empezar a marcar están todos en blanco, y el que siga así cuando se vacíe [la bandeja](pendientes) se libera sin más preguntas. Al objeto `c` el recolector no ha llegado todavía.',
        ],
      },
      {
        titulo: 'Puede ser basura y puede que no',
        parrafos: [
          'El color solo dice que no se sabe nada de él. A lo mejor sobra, y a lo mejor es que no le ha tocado el turno. Este está en uso, con dos flechas que llevan a él, y falta ver si el recolector encuentra alguna a tiempo.',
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
          '[Si el programa lo ha pasado a `b`](caso:como-se-pierde), que ya estaba mirado, el recolector ve exactamente lo mismo que en el caso anterior, un blanco y ningún pendiente, y por eso hace lo mismo. Pero ahora `b` se queda con la dirección de un sitio que ya no es de `c`.',
        ],
      },
      {
        titulo: 'El fallo aparece en otra parte',
        parrafos: [
          'Al principio no se nota. Liberar es apuntar que ese sitio está libre, y como los bytes siguen ahí, el programa los lee como si nada. Un rato después se crea otro objeto y le toca ese sitio. Desde entonces, quien lee `c` encuentra los datos de otra cosa, y si escribe en él, la estropea. El error acaba saltando lejos de aquí, en un trozo de programa que está bien, y al repetirlo puede que no salga, porque depende de cómo se mezclaran los pasos.',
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
          'Es el tuyo, el que crea los objetos y los usa, y sigue en marcha mientras el recolector busca. De todo lo que hace, a la búsqueda solo le importa cuándo cambia una flecha, y por eso en inglés se le llama *mutator*, el que cambia las cosas.{dijkstra EWD520-3}',
        ],
      },
      {
        titulo: 'Dos líneas de Java',
        parrafos: [
          '`b.siguiente = a.siguiente` [cuelga `c` de `b`](la-que-se-pone), y `a.siguiente = null` [lo descuelga de `a`](la-que-se-quita). Es lo que se hace para pasar un elemento de una lista a otra, y está bien escrito, así que no se arregla nada pidiéndole al programa que tenga más cuidado.',
        ],
      },
      {
        titulo: 'Con una sola no pasa nada',
        parrafos: [
          'Si solo hace [la primera](caso:solo-se-pone), el recolector encuentra `c` por el camino de siempre. Si solo hace [la segunda](caso:solo-se-quita), `c` ha dejado de usarse y se puede liberar. Para perderlo hacen falta las dos, y además que el recolector mire `b` antes de la primera y `a` después de la segunda.',
        ],
      },
      {
        titulo: 'De una mano a otra para siempre',
        parrafos: [
          'Los autores de 1975 querían que el programa no tuviera que hacer nada de más, y este ejemplo les enseñó que no se puede. Si va pasando `c` de una mano a otra, puede tenerlo en `a` mientras el recolector mira `b` y en `b` mientras mira `a`, y seguir así sin que el recolector llegue a verlo nunca.{dijkstra EWD520-3}',
        ],
      },
      {
        titulo: 'Los avisos los pone el compilador',
        parrafos: [
          'A cada escritura de una referencia le añade unas instrucciones que en el código de Java no se ven.{wilson §3.2.1, p. 20} Donde pone `a.siguiente = null` se ejecuta eso y un poco más, que es de lo que tratan [las barreras](avisos). Escribir un número, una letra o un verdadero no lleva nada, porque con ellos no se llega a ningún objeto. Tampoco avisan los cambios de [las variables locales](variable), y con esos sí que hay un problema.',
        ],
      },
      {
        titulo: 'Y no deja de crear objetos',
        parrafos: [
          'De qué color nacen depende de la barrera. Con la de borrado [nacen en negro](caso:nace-en-negro) y con la de inserción, [en blanco](caso:nace-en-blanco).',
        ],
      },
    ],
  },

  'la-que-se-pone': {
    apartados: [
      {
        parrafos: [
          'El campo de `b` estaba vacío y el programa acaba de guardar en él la dirección de `c`. La flecha sale de [un negro](negro) y llega a [un blanco](blanco), y como el recolector ya ha pasado por `b`, nadie va a venir a buscar a `c` por aquí.',
        ],
      },
      {
        titulo: 'La peor de nueve parejas',
        parrafos: [
          'Una flecha puede salir de tres colores y llegar a tres, y eso son nueve parejas. Las que salen de un blanco o de un gris no preocupan, porque el recolector las verá cuando mire ese objeto, si es que llega a él. Las que llegan a un gris o a un negro tampoco, porque el destino ya está apuntado. Queda una sola que hace daño, la que va de negro a blanco.',
        ],
      },
      {
        titulo: 'Un rato con la regla rota',
        parrafos: [
          '[Si `a` conserva la suya](caso:solo-se-pone), `c` cuelga de los dos y el recolector llega a él por `a`. Entre medias ha habido un negro que llevaba a un blanco, y aun así no se ha perdido nada.',
        ],
      },
      {
        titulo: 'Quién se entera de ella',
        parrafos: [
          '[La barrera de inserción](de-insercion), que se ejecuta cada vez que se pone una flecha y pinta de gris el objeto al que llega. Gracias a eso [`c` entra en la bandeja](caso:avisa-la-de-insercion) antes de que le quiten la otra.',
        ],
      },
    ],
  },

  'la-que-se-quita': {
    apartados: [
      {
        parrafos: [
          'Por esta flecha, la que iba de `a` a `c`, tenía que llegar el recolector hasta él. Cuando mire `a` ya no estará.',
        ],
      },
      {
        titulo: 'Escribir otra cosa también la quita',
        parrafos: [
          'En un campo cabe una dirección, y al guardar otra desaparece la que había, así que para quitar una flecha no hace falta escribir `null`. Poner, quitar y cambiar son la misma operación{dijkstra EWD520-2}, y lo único que varía es si el campo estaba vacío antes o se queda vacío después.',
        ],
      },
      {
        titulo: 'La mayoría de las veces está bien',
        parrafos: [
          '[Si nadie más tenía a `c`](caso:solo-se-quita), quitarla lo convierte en basura, y el recolector hace bien en liberarlo. Es lo que pasa siempre que un programa termina con un objeto.',
        ],
      },
      {
        titulo: 'Solo sirve un camino de blancos',
        parrafos: [
          'Para perder un objeto en uso, el programa tiene que guardar su dirección en un negro y además romper el camino de antes sin que el recolector lo haya visto.{wilson §3.2.1, p. 19} Esta escritura es la que lo rompe. Si quedara otro que saliera de un gris y llegara a `c` pasando solo por blancos, no habría peligro, porque el recolector acabaría recorriéndolo.{dijkstra EWD520-5}',
          'Lo de los blancos importa. Con un gris que llevara a `b`, y `b` a `c`, el recolector miraría el gris, vería que `b` ya está en negro y no volvería a entrar en él.',
        ],
      },
      {
        titulo: 'Guardarla antes de pisarla',
        parrafos: [
          'De eso se ocupa [la barrera de borrado](de-borrado), que lee lo que hay en el campo antes de que se pierda y [lo apunta](caso:avisa-la-de-borrado). Si alguien más tiene a `c` no lo averigua, porque para saberlo haría falta otra búsqueda como la que está en marcha.',
        ],
      },
    ],
  },

  variable: {
    apartados: [
      {
        parrafos: [
          'Una variable local de una función puede guardar la dirección de un objeto igual que un campo. Pero está en la pila o en un registro del procesador, fuera del montón, y cuando cambia no se entera nadie.',
        ],
      },
      {
        titulo: 'Un aviso por cada elemento',
        parrafos: [
          'Para recorrer una lista con `nodo = nodo.siguiente` hay que cambiar `nodo` una vez por elemento, y en el montón no se escribe nada. Si cada cambio llevara su aviso, recorrerla costaría bastante más, así que los recolectores prefieren no enterarse y arreglarlo de otra manera.',
        ],
      },
      {
        titulo: 'Un sitio donde esconder un objeto',
        parrafos: [
          '[El programa copia en `x` la flecha de `a`](caso:por-una-variable) y después la quita de `a`. Como no ha escrito en ningún negro, [la barrera de inserción](de-insercion) no tiene de qué avisar, y los pendientes se acaban con `c` en blanco mientras el programa lo tiene en la mano.',
        ],
      },
      {
        titulo: 'Hay que mirarlas otra vez',
        parrafos: [
          'Antes de dar el marcado por terminado se para el programa y se leen todas sus variables. Si aparece un objeto en blanco se apunta, y la búsqueda sigue desde él.{wilson §3.3.2, p. 21}',
          'Un servidor con 200 hilos, con 50 funciones a medias en cada uno y 10 referencias en cada función, tiene 100 000 sitios que leer, y a 2 ns cada uno son 0,2 ms. Hasta ahí se puede calcular. Lo que no se sabe es qué habrá detrás, porque si de una de esas variables cuelga una lista larga que nadie había visto, hay que marcarla entera con el programa parado.',
        ],
      },
      {
        titulo: 'Con la otra barrera no hace falta',
        parrafos: [
          '[La de borrado](de-borrado) avisa al quitar la flecha de `a`, y para entonces da igual en qué variable esté `c`.',
        ],
      },
    ],
  },

  avisos: {
    apartados: [
      {
        parrafos: [
          'Cada vez que cambia una flecha, [el programa](programa) puede avisar en dos momentos, y un recolector elige uno de ellos. En el dibujo son los dos cubos de pintura gris, con un tubo que llega hasta el objeto que pintan.',
        ],
      },
      {
        titulo: 'Se llaman barreras y no paran a nadie',
        parrafos: [
          'Son unas instrucciones pegadas a la escritura, con las que el programa pinta un objeto de gris, lo apunta en [los pendientes](pendientes) y sigue. En los capítulos de hilos hay otras barreras, que ponen orden en lo que ven los núcleos, y con estas no comparten más que el nombre.',
        ],
      },
      {
        titulo: 'Una mira qué entra y la otra, qué sale',
        parrafos: [
          'En `b.siguiente = c`, el campo estaba vacío y pasa a tener a `c`. En `a.siguiente = null`, tenía a `c` y se queda vacío. [La de inserción](de-insercion) pinta lo que se escribe y [la de borrado](de-borrado), lo que se pisa, así que a cada una le toca avisar de `c` en una de las dos líneas.',
        ],
      },
      {
        titulo: 'Por qué basta con una',
        parrafos: [
          'Para perder `c` hacen falta [las dos escrituras](caso:como-se-pierde), y con vigilar cualquiera de ellas es suficiente. [Vigilando la primera](caso:avisa-la-de-insercion) queda apuntado al colgarlo de `b`, y [vigilando la segunda](caso:avisa-la-de-borrado), al descolgarlo de `a`. Al probar todos los órdenes salen 45 con la de inserción y 37 con la de borrado, y `c` no se pierde en ninguno.',
        ],
      },
      {
        titulo: 'Casi todo el tiempo es una pregunta',
        parrafos: [
          'Fuera del marcado, la barrera mira si se está marcando, ve que no y ahí se acaba. Durante el marcado hay que pintar y apuntar. Se paga en cada escritura de una referencia del montón, que son varias veces menos que las lecturas.{wilson §3.3, p. 20}',
        ],
      },
      {
        titulo: 'Cuál se elige',
        parrafos: [
          'La de inserción recoge más basura en el momento, pero obliga a parar al final para leer las variables. La de borrado deja más para la vez siguiente y se ahorra ese repaso. G1 usa la de borrado{hotspot cap. 7, PDF p. 38}, y ZGC, desde que separa los objetos jóvenes de los viejos, también.{zgc «SATB marking barriers»}',
        ],
      },
    ],
  },

  'de-insercion': {
    apartados: [
      {
        parrafos: [
          'Pinta de gris el objeto al que llega una flecha nueva. [Cuando el programa cuelga `c` de `b`](caso:avisa-la-de-insercion), `c` entra en la bandeja, y ya no importa lo que se haga después con la flecha de `a`.',
        ],
      },
      {
        titulo: 'Donde ponía una cosa se hacen dos',
        parrafos: [
          'Junto a `b.siguiente = c` se ejecuta `pinta(c)`. Si `c` ya estaba en gris o en negro se queda como estaba{dijkstra EWD520-4}, y el color de `b` no se mira.',
          'Tiene que ser gris. Dejar `c` en blanco es lo que hacía daño, y en negro parecería que lo que cuelga de él está apuntado, cuando no lo ha mirado nadie. En el artículo cuentan que añadieron ese color por eso.{dijkstra EWD520-4}',
        ],
      },
      {
        titulo: 'El recolector se puede colar en medio',
        parrafos: [
          'Entre escribir y pintar pasa un instante, y [nada impide que el recolector mire justo entonces](caso:se-cuela). Hay un negro que lleva a un blanco y la regla P1 no se cumple, aunque no se pierde nada, porque la flecha de `a` sigue puesta. Los autores no encontraron forma de evitarlo y cambiaron la regla por otra que permite una flecha así, la última que se ha puesto.{dijkstra EWD520-4 y EWD520-5}',
        ],
      },
      {
        titulo: 'Pintar el otro extremo',
        parrafos: [
          'Guy Steele propuso [devolver `b` a gris](caso:vuelve-a-gris) para que se mire otra vez. Si mientras tanto el programa quita la flecha, `c` no se guarda sin motivo. A cambio, `b` se mira dos veces, y si el programa escribe mucho en él, más.{wilson §3.3.2, pp. 21 y 22}',
        ],
      },
      {
        titulo: 'Las variables se le escapan',
        parrafos: [
          'Como [cambian sin ejecutar nada de esto](variable), con esta barrera el marcado acaba siempre con [el programa parado un momento](caso:por-una-variable) y sus variables leídas de nuevo.',
        ],
      },
      {
        titulo: 'Guarda alguno que ya sobra',
        parrafos: [
          'Si el programa cuelga `c` de `b` y un momento después lo quita de los dos sitios, `c` es basura, pero ya está pintado, así que se queda hasta la búsqueda siguiente.',
        ],
      },
      {
        titulo: 'Los nuevos nacen en blanco',
        parrafos: [
          'La mayoría de los objetos duran poco, y Dijkstra y los demás contaban con eso. [Si el programa suelta uno enseguida](caso:nace-en-blanco), se libera en esa misma vuelta. Los que sigan en uso al final aparecerán al repasar las variables, y habrá que mirarlos entonces.{wilson §3.3.2, p. 21}',
        ],
      },
    ],
  },

  'de-borrado': {
    apartados: [
      {
        parrafos: [
          'Antes de que se pise un campo, pinta de gris lo que había en él. [Cuando el programa descuelga `c` de `a`](caso:avisa-la-de-borrado), `c` entra en la bandeja, y nadie se para a comprobar si cuelga también de otro sitio.',
        ],
      },
      {
        titulo: 'Una foto del principio',
        parrafos: [
          'Con esta barrera no se rompe ningún camino sin que el recolector se entere, y por eso acaba llegando a todo lo que se alcanzaba cuando empezó, aunque mientras tanto el programa haya cambiado todas las flechas. Es como si trabajara sobre una foto hecha en ese momento, y de ahí el nombre en inglés, *snapshot at the beginning*.{wilson §3.3.1, p. 20}',
        ],
      },
      {
        titulo: 'Los nuevos nacen en negro',
        parrafos: [
          'Un objeto creado con la búsqueda empezada no sale en la foto, y el recolector no lo mira.{wilson §3.3.1, p. 20} Si naciera en blanco, el programa podría colgarlo de un negro sin que se enterara nadie, porque esta barrera no avisa de lo que se pone. En negro, además, no dan trabajo, y la búsqueda no se alarga por muchos que se creen.',
          'Se paga con los que duran poco. [Uno que nace y se suelta enseguida](caso:nace-en-negro) se queda ocupando sitio hasta el ciclo siguiente.',
        ],
      },
      {
        titulo: 'Basura flotante',
        parrafos: [
          '[Si el programa suelta `c` y nadie más lo tiene](caso:basura-hasta-el-siguiente), se guarda igual, porque en la foto estaba en uso, y habrá que recogerlo en la búsqueda siguiente.{wilson §3, p. 18} Un programa que suelte 200 MB por segundo, con una búsqueda de 84 ms, se queda con unos 17 MB de más hasta la próxima.',
        ],
      },
      {
        titulo: 'Las variables, una sola vez',
        parrafos: [
          'Se leen al hacer la foto, y al final no hay que volver a ellas. Si después [una variable](variable) se queda con un objeto, para quitarlo del campo en el que estaba ha habido que avisar, y ya está apuntado.',
        ],
      },
      {
        titulo: 'Una lectura de más',
        parrafos: [
          'Para avisar de lo que se va a pisar hay que leerlo, y esa lectura el programa no la había pedido. ZGC avisa solo la primera vez que se escribe en cada campo durante una búsqueda{zgc «SATB marking barriers»}, y le basta con eso, porque lo que se pise después en ese campo se puso con la búsqueda ya empezada. O estaba en la foto, y se llega a él por otro lado, o acaba de nacer.',
        ],
      },
    ],
  },
};
