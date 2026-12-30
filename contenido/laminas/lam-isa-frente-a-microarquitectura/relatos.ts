/**
 * Lo que se lee de cada pieza de la lámina. Los números se pueden rehacer con lápiz y papel, y los ciclos de cada programa
 * están comprobados en `pruebas/editorial/isa-frente-a-microarquitectura.prueba.ts`.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  intel: 'intel-2026-sdm-vol1',
  vol2a: 'intel-2025-sdm-vol2a',
  amd: 'amd-2023-sog-zen4-57647',
  fog: 'agner-fog-2026-microarchitecture',
  tablas: 'agner-fog-2025-instruction-tables',
  ditzel: 'patterson-ditzel-1980-case-for-risc',
  eth: 'mutlu-eth-2021-lec15b-ooo',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  isa: {
    apartados: [
      {
        parrafos: [
          'Lo que se compiló en 1978 para los procesadores de Intel de entonces se sigue ejecutando en los de ahora.{intel §2.1, p. 2-1} Quien lo escribió no podía saber cómo iban a ser por dentro, y le bastó con una promesa del fabricante, que dice qué [instrucciones](instrucciones) entiende el procesador y qué queda en los [registros](registros-visibles) después de cada una. A esa promesa se la llama ISA, por las siglas de *instruction set architecture*. En el chip no hay ninguna pieza con ese nombre, porque es un libro de reglas.',
        ],
      },
      {
        titulo: 'Una regla, leída despacio',
        parrafos: [
          '`addq %rcx, %rax` suma a `rax` lo que haya en `rcx`. Con un 3 en `rax` y un 5 en `rcx`, la ISA promete que en `rax` quedará un 8, que `rcx` seguirá con su 5 y que los otros catorce registros estarán como estaban. También dice qué se apunta en las banderas, unos bits que recuerdan si el resultado ha sido cero o negativo y que aquí no están dibujados.',
          'De lo que va a tardar no dice nada, y por eso [las mismas ocho instrucciones](caso:dos-ritmos) pueden acabar en 6 ciclos en un núcleo y en 10 en el otro sin que ninguno haya faltado a lo prometido.',
        ],
      },
      {
        titulo: 'Lo que se promete ya no se quita',
        parrafos: [
          'Siempre hay algún programa que lo está usando, así que a una ISA se le van añadiendo cosas y casi nunca se le retira ninguna.{ditzel «Upward Compatibility», p. 26} Con los años se hace enorme. Y como a un procesador ya fabricado no se le puede añadir nada, a veces le llega [una instrucción que no conoce](caso:no-la-conoce).',
        ],
      },
      {
        titulo: 'x86-64 y Zen 4 nombran cosas distintas',
        parrafos: [
          'En el tablero del programa pone x86-64 porque ese es el nombre de la ISA, y la cumplen procesadores de AMD y de Intel que por dentro se parecen poco. [Zen 4](zen4) es el nombre de uno de esos interiores. Quien dice que su ordenador es un x86 ha contado qué programas le sirven, pero no si es rápido.',
        ],
      },
    ],
  },

  instrucciones: {
    apartados: [
      {
        parrafos: [
          'Una instrucción es una orden pequeña, como copiar un número o sumar dos. Estas ocho se pueden leer porque están en ensamblador. En la memoria son bytes, y la primera, `movq $3, %rax`, son siete, `48 c7 c0 03 00 00 00`, con el 3 en el cuarto. Pone un 3 en el registro `rax`. La quinta, `addq %rcx, %rax`, suma a `rax` lo que haya en `rcx`, y le bastan tres.',
          'El resultado va siempre al de la derecha. El `$` se pone delante de un número, el `%` delante de un registro, y la `q` avisa de que se trabaja con 64 bits.',
        ],
      },
      {
        titulo: 'Con lápiz',
        parrafos: [
          'Las cuatro primeras dejan un 3 en `rax`, un 5 en `rcx`, un 7 en `rdx` y un 9 en `rsi`. La quinta suma el 5 a `rax`, y son 8. La sexta suma el 9 a `rdx`, y son 16. La séptima junta los dos en `rax`, que llega a 24, y la octava se lo suma al 5 que seguía en `rcx`, que acaba en 29. Es [lo que queda en los dos núcleos](caso:dos-ritmos).',
        ],
      },
      {
        titulo: 'Cuáles se pueden adelantar',
        parrafos: [
          'La sexta no usa nada de lo que hace la quinta, así que daría igual hacerlas a la vez. La séptima necesita lo que dejan las dos, y tiene que esperarlas. Nada de eso está escrito en el programa. Lo averigua el procesador mirando qué registros lee cada una y cuál escribe, y de ahí sale casi todo lo que se puede ganar. Con ocho instrucciones [que no se necesitan](caso:sueltas), Zen 4 acaba en 4 ciclos, y con otras ocho [en las que cada una necesita a la anterior](caso:en-cadena) tarda 10, igual que el sencillo.',
        ],
      },
      {
        titulo: 'De arriba abajo, o que lo parezca',
        parrafos: [
          'La ISA promete el resultado de hacerlas de una en una y en el orden en que están escritas. Un procesador puede cambiar ese orden por dentro mientras no se note, y se notaría si [una no se pudiera hacer](caso:no-se-puede) y las de detrás ya hubieran dejado algo en los registros.',
          'Tampoco se pasa siempre por todas. `je otra` salta a la que lleva la etiqueta `otra` si la comparación de antes ha dado iguales, y entonces [las de en medio se quedan sin hacer](caso:salto-acertado).',
        ],
      },
    ],
  },

  fichas: {
    apartados: [
      {
        parrafos: [
          'Cada [instrucción](instrucciones) tiene dos con su número, una en cada núcleo. Dentro de un procesador no se mueve nada parecido, porque lo que va de un sitio a otro son señales eléctricas. La ficha enseña en qué parte del camino está cada instrucción.',
        ],
      },
      {
        titulo: 'Del montón a la pared',
        parrafos: [
          'Las que faltan por entrar están en el montón, delante de su núcleo. De ahí pasan por un decodificador y por la unidad que las hace, y acaban junto a la [pared](pared) cuando su resultado ya cuenta para el programa. En Zen 4 puede tocarles esperar a mitad de camino, y para eso está [la cola](z-cola). El [sencillo](sencillo) no tiene cola, así que la que espera se queda encima del bloque en el que está.',
        ],
      },
      {
        titulo: 'Cuántas hay en marcha',
        parrafos: [
          'Con [ocho que no se necesitan](caso:sueltas), en el ciclo 2 Zen 4 tiene en marcha las ocho, cuatro calculándose y cuatro descifrándose. El sencillo tiene dos, una en cada sitio.',
        ],
      },
      {
        titulo: 'Las que se oscurecen',
        parrafos: [
          'Son instrucciones que al final no cuentan. A veces es porque [había que saltar y se había metido lo de detrás](caso:salto-fallado), y a veces porque [una no se puede hacer](caso:no-se-puede) y se lleva por delante a las siguientes.',
        ],
      },
    ],
  },

  'registros-visibles': {
    apartados: [
      {
        parrafos: [
          'Un registro es un sitio dentro del procesador donde cabe un número de 64 bits. El programa los pide por su nombre, y de `rax` a `r15` hay dieciséis.{intel §7.2, p. 7-1}',
          'En cada casilla del tablero hay dos números porque hay dos núcleos. El de la izquierda lo ha dejado el [sencillo](sencillo) y el de la derecha, [Zen 4](zen4), y se encienden cuando una instrucción los ha escrito.',
        ],
      },
      {
        titulo: 'Dónde se ve si un núcleo está bien hecho',
        parrafos: [
          'Mientras el programa avanza, las dos mitades no coinciden. Con [ocho instrucciones sueltas](caso:sueltas), en el ciclo 4 Zen 4 ya ha llenado ocho registros y el sencillo, dos. Al acabar tienen que ser iguales en las dieciséis casillas, y si en alguna no lo fueran, uno de los dos núcleos estaría mal.',
          'Con acertar cuando todo va bien no basta. En [la lectura que no se puede hacer](caso:no-se-puede) los dos se paran con un 0 en `rdx`, aunque Zen 4 ya le había calculado otro valor.',
        ],
      },
      {
        titulo: 'Por qué no hay más',
        parrafos: [
          'Porque el nombre va escrito en la instrucción y gasta bits. Para elegir uno entre dieciséis hacen falta 4, y una suma nombra dos. Zen 4 tiene dentro [224 casillas](z-registros), pero para elegir una entre 224 harían falta 8 bits, y las instrucciones que ya están escritas solo tienen sitio para 4. Así que el programa sigue nombrando dieciséis, y el procesador lleva apuntado [en cuál de las 224 está cada uno](caso:muchas-casillas).',
        ],
      },
      {
        titulo: 'La flecha de `rsp`',
        parrafos: [
          'Las direcciones de la memoria son números demasiado largos para estos papeles, y en su lugar hay una flecha. `rsp` siempre tiene una, la de la pila, donde las funciones guardan sus cosas. En [el programa que lee de la memoria](caso:tres-lecturas) hay otra en `rdi`, y lleva al primer número de una lista.',
        ],
      },
    ],
  },

  pared: {
    apartados: [
      {
        parrafos: [
          'Este murete de vidrio solo está en el dibujo. En un procesador no hay nada en ese sitio, y lo que separa es un reparto de tareas. Detrás queda lo que un programa puede pedir y comprobar, que es la [ISA](isa). Delante, la manera que ha encontrado cada fabricante de cumplirlo, que se llama microarquitectura.',
        ],
      },
      {
        titulo: 'A los dos lados les conviene',
        parrafos: [
          'Si un programa contara con que hay un solo circuito para sumar, o con que una suma tarda un ciclo, dejaría de funcionar el día que eso cambiase. Contando solo con lo de detrás no le pasa.',
          'Quien fabrica se quita otra preocupación. Puede poner [cuatro de esos circuitos](z-alus), [guardar lo que ya ha descifrado](z-cache) o [hacer la tercera instrucción antes que la segunda](caso:no-se-puede) sin avisar a nadie, mientras detrás quede lo mismo.',
        ],
      },
      {
        titulo: 'Lo que la cruza',
        parrafos: [
          'Hacia delante van las instrucciones y hacia atrás vuelven los resultados, que en [Zen 4](zen4) esperan [su turno](z-cola) para cruzar en el orden del programa.',
          'También se escapa algo que nadie ha prometido, y es el tiempo. Un programa puede mirar un reloj, leer un dato y volver a mirarlo. Si han pasado muy pocos ciclos, el dato estaba en una caché, que es una memoria pequeña y rápida con copias de lo último que se ha usado, así que alguien lo ha usado hace poco. Con esa pista se han llegado a leer datos de otros programas, y en «La huella de lo que nunca ocurrió» se cuenta cómo.',
        ],
      },
      {
        titulo: 'Una diferencia que sí se nota',
        parrafos: [
          'Al procesador le puede faltar [una instrucción que el programa usa](caso:no-la-conoce). Pero eso no viene de cómo está hecho por delante. Es un chip de antes, y la ISA que cumple es más corta.',
        ],
      },
    ],
  },

  ciclos: {
    apartados: [
      {
        parrafos: [
          'Un procesador trabaja a golpes de reloj. De un golpe al siguiente va un ciclo, y en ese rato cada circuito hace su parte y la deja lista para el que viene detrás. A 5 GHz caben cinco mil millones en un segundo, así que cada uno dura 0,2 nanosegundos.',
          'Estos dos papeles cuentan los que lleva cada núcleo con el programa, y se encienden cuando acaba.',
        ],
      },
      {
        titulo: 'De dónde salen el 10 y el 4',
        parrafos: [
          'Aquí una instrucción pasa por tres etapas, una por ciclo. Primero se descifra, que es averiguar qué pide, después se calcula y por último se apunta el resultado. El [sencillo](sencillo) mete una en cada ciclo, de modo que la primera sale en el 3 y las otras siete van saliendo detrás, de una en una, hasta el 10. [Zen 4](zen4) mete cuatro, y [si ninguna tiene que esperar a otra](caso:sueltas) las ocho están dentro en dos ciclos y fuera en el 4.',
          'Un Ryzen de verdad no tardaría 4, porque tiene bastantes más etapas y la primera sale más tarde. En un programa largo eso se nota poco. Unas instrucciones van entrando mientras otras salen, y lo que importa es cuántas acaban en cada ciclo.',
        ],
      },
      {
        titulo: 'En qué se gastan',
        parrafos: [
          'Una suma necesita uno. El resto son esperas, a [un dato de la memoria](caso:tres-lecturas), al [resultado de otra instrucción](caso:en-cadena) o a saber [si hay que saltar](caso:salto-acertado), y cuando se ha seguido [por donde no era](caso:salto-fallado) se pierde además lo que ya estaba hecho.',
        ],
      },
      {
        titulo: 'Un reloj más lento puede ganar',
        parrafos: [
          'Los gigahercios que vienen en la caja dicen cuánto dura un ciclo, y no cuántos van a hacer falta. Pon el sencillo a 5 GHz y Zen 4 a 4. Con el programa del principio el sencillo tarda 10 ciclos de 0,2 ns, que son 2 ns, y [Zen 4 tarda 6](caso:dos-ritmos) de 0,25, que son 1,5. Con [las que van en cadena](caso:en-cadena) les cuesta 10 ciclos a los dos, y entonces gana el sencillo, 2 ns contra 2,5.',
        ],
      },
    ],
  },

  sencillo: {
    apartados: [
      {
        parrafos: [
          'No es de ninguna marca. Hace las instrucciones de una en una y en el orden en que están escritas, con [un decodificador](s-decodificador), [un sitio por registro](s-registros) y [una ALU](s-alu), que es la que calcula. Los procesadores de una lavadora o del mando de un garaje se le parecen.',
        ],
      },
      {
        titulo: 'Una entra mientras otra se calcula',
        parrafos: [
          'De una en una no quiere decir que espere a acabar con una para empezar la siguiente. Cuando la primera está en la ALU, la segunda ya está en el decodificador, igual que se plancha una camisa mientras se lava otra. Haciéndolas del todo por separado, las ocho serían 8 × 3 = 24 [ciclos](ciclos), y así son 10. De eso trata «La cadena de montaje», unos capítulos más adelante.',
        ],
      },
      {
        titulo: 'La que espera para a todas',
        parrafos: [
          'Como van en fila, si una se queda quieta las de detrás también. La que [pide un dato a la memoria](caso:tres-lecturas) se pasa 4 ciclos esperándolo, y con tres que lo pidan son tres esperas seguidas. Detrás de [un salto](caso:salto-acertado) no mete nada hasta saber por dónde se sigue, y si le llega [una instrucción que no conoce](caso:no-la-conoce) se para del todo y avisa.',
        ],
      },
      {
        titulo: 'Se sabe de antemano lo que va a tardar',
        parrafos: [
          'Con ocho instrucciones de copiar y sumar son siempre 10 ciclos, [se necesiten entre sí](caso:en-cadena) o [no se necesiten](caso:sueltas). En un aparato que tiene que contestar siempre a tiempo eso puede valer más que ir deprisa, porque la cuenta se hace con lápiz antes de encenderlo. Además ocupa poco silicio y gasta poca corriente, y para abrir un garaje sobra.',
        ],
      },
    ],
  },

  's-decodificador': {
    apartados: [
      {
        parrafos: [
          'Una suma llega al procesador como tres bytes, `48 01 c8`, que por sí solos no mueven nada. Este circuito averigua qué piden. De ahí saca que hay que sumar, que los dos números están en `rcx` y en `rax` y que el resultado va a `rax`, y con eso abre las [casillas](s-registros) que tocan y le dice a la [ALU](s-alu) qué cuenta hacer. Cómo se reparten los bits entre todo eso se ve un poco más abajo en el capítulo, en «Desmontar una instrucción de x86-64».',
        ],
      },
      {
        titulo: 'Siempre va una por delante',
        parrafos: [
          'Mientras una se calcula, aquí se descifra la que viene. Si la ALU está esperando [un dato de la memoria](caso:tres-lecturas), la de aquí espera también, ya descifrada. Solo se queda vacío detrás de [un salto](caso:salto-acertado), porque hasta que no se haga la comparación no se sabe cuál es la siguiente.',
        ],
      },
      {
        titulo: 'Bytes que no reconoce',
        parrafos: [
          '`popcnt` cuenta cuántos unos hay en un número, y en los procesadores de Intel no apareció hasta el Core i7 965 y varios Xeon de su época.{intel tabla 5-2, p. 5-2} [Este núcleo es de antes](caso:no-la-conoce). Recibe `f3 48 0f b8 c8`, no lo encuentra entre lo suyo, para el programa y avisa al sistema operativo. Linux le manda entonces al programa la señal `SIGILL`, de instrucción ilegal, y lo normal es que termine ahí.',
          'Para no llegar a eso, los programas preguntan antes qué instrucciones hay con otra que se llama `cpuid`.{intel §12.12.3, p. 12-19}',
        ],
      },
      {
        titulo: 'Programar sin él',
        parrafos: [
          'Habría que ir diciendo, ciclo a ciclo, qué casillas se leen y qué hace la ALU con ellas, y un programa escrito así solo valdría para un núcleo con esas mismas casillas y esa misma ALU.',
        ],
      },
    ],
  },

  's-registros': {
    apartados: [
      {
        parrafos: [
          'Dieciséis sitios para números, uno por cada [registro](registros-visibles) del programa, y el de `rax` es siempre el mismo. Con las instrucciones en orden no hace falta más, porque cuando una lee `rax` lo que encuentra es lo que dejó la última que lo escribió.',
        ],
      },
      {
        titulo: 'Dos que no se conocen y se estorban',
        parrafos: [
          'En [estas cuatro parejas](caso:cuatro-veces-rax), la primera pone un 3 en `rax` y se lo suma a `rcx`, y la segunda pone un 5 en `rax` y se lo suma a `rdx`. No tienen nada que ver y se podrían hacer a la vez, pero las dos pasan por la misma casilla, y hasta que no se haya leído el 3 no se puede poner el 5 encima.',
          'Con más ALU no se arreglaría. Lo que falta son casillas, y [Zen 4 tiene 224](z-registros).',
        ],
      },
      {
        titulo: 'Por qué no se dejan en la memoria',
        parrafos: [
          'La memoria está demasiado lejos para eso. Aunque el número estuviera en la caché más cercana, cada viaje serían [4 ciclos](caso:tres-lecturas), y para una suma hacen falta dos números.',
        ],
      },
    ],
  },

  's-alu': {
    apartados: [
      {
        parrafos: [
          'Le llegan dos números y la orden de qué hacer con ellos, y saca otro. Suma, resta y compara, y también [copia](caso:copias), que es dejar salir lo mismo que entra. El nombre son las siglas de *arithmetic logic unit*.',
        ],
      },
      {
        titulo: 'La misma para todo',
        parrafos: [
          'En [Zen 4](zen4) hay quien [calcula las direcciones](z-agus) y quien [comprueba los saltos](z-saltos). Aquí lo hace todo ella, y puede porque una dirección también sale de una suma y un salto solo tiene que mirar cómo ha salido una comparación.',
        ],
      },
      {
        titulo: 'Quince ciclos para trabajar cuatro',
        parrafos: [
          'Es lo que le pasa con [las tres lecturas](caso:tres-lecturas). En el primer ciclo se descifra, en el último se apunta el resultado y en otros nueve se está esperando a la memoria. Con otra ALU al lado tardaría lo mismo, porque la instrucción siguiente no entra hasta que acaba la que espera.',
        ],
      },
    ],
  },

  zen4: {
    apartados: [
      {
        parrafos: [
          'En un Ryzen 7000 hay entre 6 y 16 núcleos como este, que van de 4,5 a 5,7 GHz.{fog §24.1, p. 248} Es también el del ordenador en el que se ejecutan los programas de este libro. Cumple la misma [ISA](isa) que el [sencillo](sencillo), y está dibujada la parte que trabaja con números enteros, con las piezas contadas una a una.',
        ],
      },
      {
        titulo: 'Cómo va más deprisa',
        parrafos: [
          'Haciendo varias cosas a la vez, y sin esperar a quien no hace falta. En cada ciclo mete hasta cuatro instrucciones por sus [decodificadores](z-decodificadores), mira cuáles tienen ya sus datos y las manda a [una unidad](z-alus) libre, aunque haya otra delante esperando.',
          'Para que de ese desorden no se entere nadie hacen falta dos cosas más. Una es poner cada resultado en [una casilla distinta](z-registros), y así no se pisa ninguno que todavía se vaya a leer. La otra es [una cola](z-cola) que recuerda el orden del programa, para que al acabar todo quede como si se hubieran hecho de una en una.',
        ],
      },
      {
        titulo: 'Cuántas por ciclo',
        parrafos: [
          'A un procesador se le suele medir por las instrucciones que acaba en cada ciclo. Con [ocho que no se necesitan](caso:sueltas), 8 entre 4 ciclos son 2. Con [las del principio](caso:dos-ritmos) sale 1,3, y con [ocho en cadena](caso:en-cadena) se queda en 0,8, lo mismo que el sencillo.',
          'Ocho son muy pocas, y en la cuenta pesa demasiado lo que tarda en salir la primera. Con ochocientas sueltas serían casi 4 por ciclo, y con ochocientas en cadena, 1.',
        ],
      },
      {
        titulo: 'Trabaja sin saber si hará falta',
        parrafos: [
          'Cuando llega [un salto](caso:salto-acertado) no espera a ver qué pasa. Elige un camino, sigue por él, y casi siempre acierta. Si [se equivoca](caso:salto-fallado), o si [algo de delante no se podía hacer](caso:no-se-puede), tira lo que sobra y el programa no llega a verlo.',
        ],
      },
      {
        titulo: 'Lo que ocupa poder cambiar el orden',
        parrafos: [
          'Las cuentas las hacen cuatro ALU. Los 320 puestos de la cola y 208 de las 224 casillas están para adelantar trabajo sin equivocarse, y hay que fabricarlos y darles corriente aunque el programa sea como el de la cadena y no les saque nada. Por eso en una lavadora hay un núcleo como el otro.',
        ],
      },
    ],
  },

  'z-decodificadores': {
    apartados: [
      {
        parrafos: [
          'En cada ciclo miran 32 bytes seguidos del programa y sacan de ahí cuatro instrucciones como mucho.{amd §2.9, p. 26} Las cuatro primeras de este ocupan 7 bytes cada una, 28 en total, y caben. Si midieran 10, cabrían tres.',
        ],
      },
      {
        titulo: 'Hay que saber dónde empieza cada una',
        parrafos: [
          'En x86-64 unas instrucciones son más largas que otras, de uno a quince bytes,{vol2a §2.3.11, p. 2-20} y nada las separa. Para encontrar la segunda hay que averiguar cuánto mide la primera, y aquí hay que saberlo de las cuatro en el mismo ciclo. En algo se ha cedido. Las de más de 10 bytes solo las acepta el primero de los cuatro.{amd §2.9, p. 26}',
        ],
      },
      {
        titulo: 'Lo que sale por el otro lado',
        parrafos: [
          'Cada instrucción se convierte en operaciones del propio procesador, que ya vienen con todo separado, y casi siempre en una sola.{fog §24.3, p. 248} Al salir ocupa [un puesto en la cola](z-cola) y recibe [una casilla](z-registros) para su resultado. Hasta ahí todo va en el orden del programa, y es después cuando unas empiezan a adelantar a otras.',
        ],
      },
      {
        titulo: 'Ante un salto no se paran',
        parrafos: [
          'En [este programa](caso:salto-acertado) la tercera es un salto, y cuando entra todavía no se ha comparado nada. Parar los cuatro hasta saberlo costaría varios ciclos en cada salto, así que siguen por donde se supone que irá el programa. Si [no era por ahí](caso:salto-fallado), lo que han metido se tira y hay que entrar otra vez por el sitio bueno.',
        ],
      },
      {
        titulo: 'Con uno, tres ALU paradas',
        parrafos: [
          'A [las cuatro ALU](z-alus) les llegaría una sola instrucción por ciclo, y [las ocho que no se necesitan](caso:sueltas) tardarían 10 ciclos, como en el sencillo.',
        ],
      },
    ],
  },

  'z-cache': {
    apartados: [
      {
        parrafos: [
          'Un bucle que da mil vueltas son las mismas instrucciones mil veces, y descifrarlas en cada una gasta tiempo y corriente. Aquí se queda lo que ya han sacado los [decodificadores](z-decodificadores), por si vuelve a hacer falta.',
          'Caben 6912 operaciones, que es como se llama a las instrucciones ya descifradas, y en el dibujo están todas. Son 64 conjuntos de 12 líneas, con 9 operaciones en cada línea.{amd §2.9.1, p. 27}',
        ],
      },
      {
        titulo: 'La segunda vuelta entra por otra puerta',
        parrafos: [
          'La primera vez no hay nada guardado y [todo pasa por los decodificadores](caso:dos-ritmos), que van dejando aquí una copia de lo que sacan. En [la segunda](caso:segunda-vuelta) están apagados y salen de la caché seis de golpe. Podría dar nueve, pero lo que viene detrás no admite más de seis por ciclo.{fog §24.5, p. 249}',
        ],
      },
      {
        titulo: 'Entran antes y acaban a la vez',
        parrafos: [
          'Las ocho terminan en el ciclo 6 las dos veces, porque entren por donde entren la séptima tiene que esperar a la quinta y a la sexta, y la octava a la séptima. Cuando lo que retrasa a un programa son sus propias cuentas, lo único que se ahorra es el trabajo de descifrar.',
          'Para ganar tiempo tiene que haber tarea para todos. Un bucle que lee de la memoria, suma y salta puede ocupar a la vez a las ALU, a las [AGU](z-agus) y a la [unidad de saltos](z-saltos), y entonces cuatro instrucciones por ciclo se quedan cortas.',
        ],
      },
      {
        titulo: 'Si el bucle no cabe',
        parrafos: [
          'Uno demasiado largo va borrando sus propias operaciones antes de volver a usarlas, y hay que descifrarlo entero en cada vuelta. Más adelante en este capítulo está medido, con un bucle que solo [copia unos registros en otros](caso:copias), que es algo que ni siquiera pasa por las ALU. Mientras cabe salen casi seis copias por ciclo, y en cuanto deja de caber, cuatro, que son las que dan los decodificadores.',
        ],
      },
      {
        titulo: 'No es la caché de los datos',
        parrafos: [
          'Aquí solo hay operaciones. Los números del programa van a otra, los bytes de las instrucciones a una tercera, y ninguna de las dos está dibujada.',
        ],
      },
    ],
  },

  'z-cola': {
    apartados: [
      {
        parrafos: [
          'Aquí está todo lo que el núcleo tiene a medias, en el orden del programa. Cada instrucción que entra ocupa el puesto siguiente, y hay 320.{amd §2.10.3, p. 33}',
          'Mientras tanto se van calculando en el orden que convenga, y la que tiene sus datos no espera a la de delante. Cuando acaba, su resultado está en [una casilla](z-registros), pero el programa todavía no lo ve. Lo verá cuando hayan acabado bien todas las de antes. Entonces deja la cola, y a eso se le llama retirarse.',
        ],
      },
      {
        titulo: 'Una que falla cuando ya se ha seguido',
        parrafos: [
          'En [este programa](caso:no-se-puede), la segunda instrucción pide lo que hay en la dirección 0, donde no hay nada suyo. Mientras llega la respuesta se hacen la tercera y la cuarta, que dejan un 9 y un 18 para `rdx`. En el ciclo 7 le toca el turno a la segunda y se ve que no se puede. Las dos de detrás se tiran, y el programa se para con un 0 en `rdx`, igual que en un procesador que no adelante nada. Si alguna de ellas escribiera en la memoria tampoco habría nada que deshacer, porque las escrituras aguardan en una lista aparte, de 64 puestos, hasta que se pueden llevar a la caché.{amd §2.12, p. 39}',
          'El IBM 360/91, de los años sesenta, ya calculaba fuera de orden sus números con coma, pero no llevaba esta cuenta, y si algo fallaba no se podía dejar todo como estaba justo antes. Es la mayor diferencia que tiene con los de hoy.{eth diapositiva 15}',
        ],
      },
      {
        titulo: 'Unas esperan un dato y otras, su turno',
        parrafos: [
          'Por fuera se ven iguales. En [la cadena](caso:en-cadena), las seis fichas que hay aquí en el ciclo 3 esperan un número que todavía no existe. En la lectura que no se puede hacer, la tercera y la cuarta ya han terminado, y siguen aquí porque hay una delante que no.',
        ],
      },
      {
        titulo: 'Con la primera atascada se llena',
        parrafos: [
          'Entran cuatro por ciclo y salen hasta ocho, pero siempre en orden,{amd §2.10.3, p. 34} así que mientras la primera no acabe no sale ninguna. Si tuviera que esperar 80 ciclos a la memoria, detrás se llenarían los 320 puestos, porque 80 × 4 son 320. A partir de ahí no entra nada más, aunque haya ALU paradas.',
        ],
      },
      {
        titulo: 'No es la cola de las ALU',
        parrafos: [
          'Quién pasa antes a una [ALU](z-alus) se decide en unas listas más cortas que hay delante de las unidades y que no están dibujadas. En estos 320 puestos solo se lleva la cuenta de quién iba primero.',
        ],
      },
    ],
  },

  'z-registros': {
    apartados: [
      {
        parrafos: [
          'Hay 224 sitios para números{amd §2.10.3, p. 34} y el programa solo conoce [dieciséis nombres](registros-visibles), de modo que aquí ningún nombre tiene sitio fijo. `rax` está ahora en una casilla y dentro de un ciclo puede estar en otra. Al empezar hay dieciséis ocupadas, una por nombre, y las demás están libres.',
        ],
      },
      {
        titulo: 'Escribir es estrenar casilla',
        parrafos: [
          'La instrucción que va a escribir en `rax` recibe al entrar una libre, y se apunta que desde ahora `rax` está ahí. Las que vengan detrás leerán de la nueva. La vieja no se toca, porque alguna de delante puede no haberla leído aún. A esto se le llama renombrar, y tiene su capítulo, «Muchos registros con el mismo nombre».',
          '[Con las ocho del principio](caso:muchas-casillas), en el ciclo 2 han entrado todas y hay 24 casillas ocupadas, las 16 de antes y 8 nuevas. Las que todavía no tienen su número llevan «··».',
        ],
      },
      {
        titulo: 'Cuándo se recupera la vieja',
        parrafos: [
          'Al [retirarse](z-cola) la instrucción que la ha sustituido. Para entonces han acabado todas las de delante y ya no la va a pedir nadie. Cuando termina el programa vuelven a ser 16, y cuatro de ellas no son las mismas.',
        ],
      },
      {
        titulo: 'Cuatro valores con el mismo nombre',
        parrafos: [
          '[Estas parejas](caso:cuatro-veces-rax) usan `rax` de paso, cada una para lo suyo. Con [un solo sitio](s-registros) van por turnos y tardan 10 ciclos. Aquí, en el ciclo 3, hay un 3, un 5, un 7 y un 9, los cuatro son `rax`, y no se mezclan porque a cada suma se le dijo al entrar en qué casilla estaba el suyo. Acaban en el 5.',
        ],
      },
      {
        titulo: 'Ocho nombres para el mismo valor',
        parrafos: [
          '`movq %rax, %rcx` pide que `rcx` valga lo mismo que `rax`, y para eso no hace falta calcular nada ni estrenar casilla. Basta con apuntar que `rcx` está donde está `rax`. En [este programa](caso:copias) la primera instrucción pone un 7 y las otras siete lo copian. Acaban todas en el ciclo 3 con una sola ALU ocupada, y al final hay ocho nombres en una casilla. El [sencillo](sencillo), que tiene un sitio fijo para cada uno, pasa el 7 por su ALU una vez por copia y tarda 10.',
          'Ninguno de los ocho puede estropearle el 7 a los demás, porque el que se escriba después estrenará casilla. Zen 4 apunta hasta seis copias de estas en cada ciclo,{fog §24.13, p. 251} más de las cuentas que caben en sus cuatro ALU, y la guía de AMD las llama copias de cero ciclos.{amd §2.9.6, p. 30}',
        ],
      },
      {
        titulo: 'Contra una espera de verdad no sirve',
        parrafos: [
          'Las ocho de [la cadena](caso:en-cadena) tienen cada una su casilla para `rax` y tardan 10 ciclos. Cada una necesita el número que está calculando la anterior, y ese número no está todavía en ninguna parte.',
        ],
      },
      {
        titulo: 'Las que se pueden prestar',
        parrafos: [
          'En un Zen 4 de verdad hay hasta 38 por hilo que no se prestan, porque guardan los registros del programa y otras cosas del procesador.{amd §2.10.3, p. 34} Quedan 186. Cuando están todas dadas no entra nada que escriba en un registro hasta que se retire alguna instrucción, aunque haya sitio en la cola.',
          'Quien programa sigue teniendo dieciséis. Si a una función le hacen falta veinte números a la vez, unos cuantos tendrán que ir a la memoria, por muchas casillas libres que haya.',
        ],
      },
    ],
  },

  'z-alus': {
    apartados: [
      {
        parrafos: [
          'Son como [la del sencillo](s-alu), pero pueden trabajar las cuatro en el mismo ciclo.{amd §2.10.2, p. 33} Lo difícil es tenerlas ocupadas, porque hacen falta cuatro cuentas con los datos listos.',
        ],
      },
      {
        titulo: 'Cuatro cuentas, luego dos, luego una',
        parrafos: [
          'En [el programa del principio](caso:dos-ritmos) el ciclo 2 las ocupa todas. En el 3 solo hay dos cuentas que se puedan hacer, y en el 4 y el 5, una. Con [ocho que no se necesitan](caso:sueltas) trabajan las cuatro en el 2 y en el 3, y ya no queda nada.',
          'En [la cadena](caso:en-cadena) hay siempre tres paradas. Las cuentas son 1 + 1, 2 + 2, 4 + 4, y mientras una hace 2 + 2 las otras no pueden adelantar el 4 + 4, porque el 4 todavía no existe.',
        ],
      },
      {
        titulo: 'Ocho no lo harían más corto',
        parrafos: [
          'En el programa del principio, la octava instrucción necesita a la séptima, la séptima a la quinta y la quinta a la primera. Son cuatro cuentas que van por fuerza una detrás de otra, y con el ciclo de descifrar y el de apuntar salen los 6. Con una sola ALU, en cambio, entrarían cuatro instrucciones por ciclo y saldría una, y las ocho sueltas acabarían en el 10.',
        ],
      },
      {
        titulo: 'No todas saben multiplicar',
        parrafos: [
          'Sumar, comparar o [contar unos](caso:no-la-conoce) lo hace cualquiera en un ciclo.{tablas Zen 4, pp. 126 y 128} Para multiplicar está la 1, y tarda 3. Para dividir, la 0, y tarda 8 ciclos más uno por cada 9 bits del resultado.{amd §2.10.2, p. 33} Así que cuatro multiplicaciones que no se necesiten empiezan de una en una, con tres ALU sin nada que hacer.',
        ],
      },
    ],
  },

  'z-agus': {
    apartados: [
      {
        parrafos: [
          '`8(%rdi)` quiere decir «ocho bytes más allá de donde dice `rdi`». Antes de leer de la memoria hay que hacer esa suma, y de eso se ocupan estas tres, que se llaman así por *address generation unit*.{amd §2.10.2, p. 33}',
        ],
      },
      {
        titulo: 'Tres direcciones de una vez',
        parrafos: [
          '[Los números de esta lista](caso:tres-lecturas) ocupan ocho bytes cada uno, así que están en `rdi`, en `rdi` más 8 y en `rdi` más 16. En el ciclo 2 salen las tres direcciones, y cuatro ciclos después llegan juntos los tres números. El [sencillo](sencillo) pide uno, espera, pide el siguiente y vuelve a esperar, y por eso acaba en el 15 cuando Zen 4 ha terminado en el 7.',
          'En cada ciclo caben tres operaciones de memoria, de las que dos como mucho pueden ser escrituras.{amd §2.12, p. 39}',
        ],
      },
      {
        titulo: 'Cuatro ciclos, si el número está cerca',
        parrafos: [
          'Hay que calcular la dirección, ir a la caché de datos y volver. La más cercana, que se llama L1, contesta en 4 ciclos si la dirección es sencilla, como estas, y en 5 si lleva más cuentas, como multiplicar un registro por 8.{amd §2.12, p. 40} Cuando el número no está ahí hay que buscarlo más lejos y se tarda bastante más, y en «Cachés de verdad» se mide cuánto.',
        ],
      },
      {
        titulo: 'Suman aunque el número no valga',
        parrafos: [
          'Con [un 0](caso:no-se-puede) hacen su cuenta como con cualquier otro número. Que ahí el programa no tiene nada lo ve otra parte del procesador, y cuando llega la respuesta ya se ha adelantado trabajo que habrá que tirar.',
        ],
      },
      {
        titulo: 'Lo que les ahorran a las ALU',
        parrafos: [
          'Un bucle que suma los números de una lista hace una lectura por cada suma. Si la dirección la calcularan las [ALU](z-alus), la mitad de lo que hicieran sería eso.',
        ],
      },
    ],
  },

  'z-saltos': {
    apartados: [
      {
        parrafos: [
          '`je otra` quiere decir «si han salido iguales, sigue por `otra`», y hasta que no se hace la comparación no se sabe cuál es la instrucción siguiente. El [sencillo](sencillo) espera. Zen 4 supone una de las dos cosas y sigue por ahí, y esta unidad mira después si era verdad.',
        ],
      },
      {
        titulo: 'Cuando lo era',
        parrafos: [
          '[Supone que se salta](caso:salto-acertado) en el ciclo 2 y lo comprueba en el 4. No hay nada que tocar. El programa acaba en el 5, y el sencillo, que ha esperado, en el 8.',
        ],
      },
      {
        titulo: 'Cuando no, se tira todo lo de detrás',
        parrafos: [
          '[Supone que no se salta](caso:salto-fallado) y mete las cinco siguientes. En el ciclo 4 se ve que había que saltar. Entre las cinco están la 7 y la 8, que sí hacían falta, pero van detrás del salto y no se mira cuáles valían, así que salen todas y esas dos vuelven a entrar. Acaba en el 8, tres ciclos más tarde que acertando.',
          'En un Zen 4 de verdad hay muchas más etapas que volver a llenar, y se pierden de 11 a 18 ciclos. Lo más corriente son 13,{amd §2.8, p. 21} y en 13 ciclos podrían haber entrado 52 instrucciones.',
        ],
      },
      {
        titulo: 'Suponer sale a cuenta',
        parrafos: [
          'Esperar costaría en cada salto más o menos lo mismo que equivocarse, porque hasta que no se comprueba no se sabe por dónde entrar. En cien saltos serían 1300 ciclos. Suponiendo, si se falla en cinco de los cien, son 65.',
          'Quien hace la suposición es otra parte del procesador, que recuerda lo que hizo cada salto las veces anteriores. Se llama predictor, y es de lo que trata «Adivinar el camino».',
        ],
      },
      {
        titulo: 'Dos saltos en un ciclo',
        parrafos: [
          'La [ALU 0](z-alus) también sabe comprobarlos. Entre las dos pueden con dos a la vez si ninguno salta, y de los que saltan, con uno por ciclo.{fog §24.15, p. 252}',
        ],
      },
    ],
  },
};
