/**
 * Lo que se lee de cada pieza de las dos mesas. El hilo es la pregunta de la lámina: quién hace en el chip lo que en tu
 * ordenador hace el sistema operativo. En la primera mesa se ve cada trabajo y quién lo hace, y en la segunda, en qué
 * manos acaba o por qué ya no hace falta.
 *
 * Los tamaños, las direcciones y los resultados son los de los ejemplos de este capítulo y del siguiente. Las demás
 * cuentas se pueden rehacer con lápiz.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  intro: '03-libro-2023-ostep-02-intro',
  proceso: '03-libro-2023-ostep-04-cpu-intro',
  ejecucion: '03-libro-2023-ostep-06-cpu-mechanisms',
  segmentos: '03-libro-2023-ostep-16-vm-segmentation',
  paginas: '03-libro-2023-ostep-18-vm-paging',
  tlb: '03-libro-2023-ostep-19-vm-tlbs',
  completa: '03-libro-2023-ostep-23-vm-complete',
  dispositivos: '03-libro-2023-ostep-36-file-devices',
  execve: '03-especificacion-2025-man-man2_execve',
  arm: 'arm-2010-cortex-m4-dgug',
  brown: 'brown-2016-discovering-stm32',
  leeseshia: 'lee-seshia-2025-embedded-systems-2ed',
  guia: 'cpq-2026-bare-metal-guide',
  memfault: 'memfault-2019-zero-to-main-1',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  ordenador: {
    apartados: [
      {
        parrafos: [
          'El mismo archivo de C se puede compilar para las dos mesas. En esta, cuando pulsas Intro, alguien busca el programa en el disco, le hace sitio en la memoria, lo pone en marcha, lo interrumpe para que corran otros y al acabar lo recoge todo. En [la otra](chip) no hay nadie que haga nada de eso, y aun así el programa corre. De pieza en pieza se irá viendo en qué manos acaba allí cada trabajo.',
          'En los atriles blancos está lo que has escrito tú, en los de cartón lo que han escrito otros, y los de metal son circuitos. Cada hoja son 4096 bytes, esté en el disco o en la memoria, y la escala es la misma en las dos mesas, así que se pueden comparar a ojo. El archivo de tu programa son cuatro hojas, y toda la memoria que el chip tiene para variables, dos.',
        ],
      },
      {
        titulo: 'Programas que no se conocen',
        parrafos: [
          'En este ordenador hay cientos de programas en marcha, hechos por gente que no se ha puesto de acuerdo en nada, y de ahí salen casi todos los trabajos de la mesa. Dos de ellos pueden usar la misma dirección para cosas distintas, y hace falta [un circuito](ordenador/mmu) que la lleve a un sitio o a otro según de quién venga. Un procesador solo ejecuta a uno en cada momento, y para que a todos les llegue el turno [salta un reloj](caso:turnos) que se lo quita al que esté. Las funciones que casi todos usan [se guardan aparte](ordenador/biblioteca), y hay otro programa que [las junta con cada uno](ordenador/cargador) cuando empieza.',
          'Con [uno que solo escribe una línea](caso:en-el-ordenador) se ve trabajar a todos por orden, y `main` es el último en llegar.',
        ],
      },
    ],
  },

  'ordenador/disco': {
    apartados: [
      {
        parrafos: [
          'Mientras no se usa, un programa es un archivo. En su libro de sistemas operativos, los Arpaci-Dusseau dicen que es una cosa sin vida, unas instrucciones que esperan en el disco a que alguien las ponga a trabajar.{proceso p. 1}',
          'Este ocupa 15 960 bytes. Las instrucciones de `main` ocupan 34, y 13 742 valen cero. La mayoría de esos ceros son relleno, para que las instrucciones y las variables caigan en hojas distintas, porque los permisos se dan por hojas enteras y en las variables se puede escribir pero no ejecutar.',
        ],
      },
      {
        titulo: 'Lo que le falta va apuntado',
        parrafos: [
          'En el archivo van también unos cuantos nombres. Uno es el del [cargador](ordenador/cargador), que será el primero en ejecutarse, y otro, `libc.so.6`, el de la [biblioteca](ordenador/biblioteca). De lo que hay dentro de ella solo van los nombres de las funciones que se usan, y por eso el archivo es tan pequeño. A cambio depende de lo que haya en el ordenador en el que se ejecute, y en uno que no tenga la biblioteca [no llega a empezar](caso:sin-la-biblioteca), aunque esté bien escrito.',
        ],
      },
      {
        titulo: 'Se lee según hace falta',
        parrafos: [
          'Los sistemas de antes copiaban el archivo entero en la memoria antes de empezar. Los de ahora apuntan qué trozo va en cada sitio y lo leen del disco cuando el programa llega a él,{proceso p. 4} y de un programa enorme del que hoy se use un rincón solo se trae ese rincón.',
          'Si lo ejecutas a la vez en diez terminales, habrá diez programas en marcha, cada uno con sus variables y su [pila](ordenador/memoria), y un solo archivo del que todos leen las instrucciones. [Cuando uno acaba](caso:el-programa-acaba), en el disco no ha cambiado nada.',
        ],
      },
      {
        titulo: 'El del chip también nace aquí',
        parrafos: [
          'El programa de la otra mesa se ha compilado en un ordenador, y ha sido un archivo antes de [viajar por un cable](caso:grabar-el-programa). Aquí no se puede ejecutar. Si se lo pides, Linux mira el principio, ve que las instrucciones son para otro procesador y contesta que no conoce ese formato.',
        ],
      },
    ],
  },

  'ordenador/linux': {
    apartados: [
      {
        parrafos: [
          'Mientras el procesador ejecuta tu programa, no está ejecutando a Linux. Suena raro para ser el que manda, pero los dos son listas de instrucciones, y cuando el procesador va por una no va por la otra.{ejecucion p. 7}',
          'Manda porque siempre acaban llamándolo. Entra cuando el programa [le pide algo](caso:escribir-una-linea), cuando [salta el reloj](caso:turnos) o cuando una instrucción no puede seguir porque [no hay página en la que escribir](caso:la-pila-crece). Al encender el ordenador, él mismo le dejó dicho al procesador a qué función tenía que ir en cada caso,{ejecucion p. 4} y ningún programa puede cambiarlo.',
        ],
      },
      {
        titulo: 'Cuando el turno se cedía por las buenas',
        parrafos: [
          'Hasta el sistema 9, los programas de un Mac se pasaban el procesador unos a otros, y si uno se metía en un bucle sin fin había que reiniciar la máquina.{intro p. 16} Con un reloj que interrumpe pase lo que pase, el sistema lo recupera sin pedir permiso.{ejecucion p. 8} En el ordenador del libro salta mil veces por segundo, y cuando dos programas que no paran de calcular comparten un procesador, cada uno lo tiene unos 2,8 milisegundos seguidos. De cómo se elige al siguiente trata «A quién le toca».',
        ],
      },
      {
        titulo: 'Lo que cuesta pedir algo',
        parrafos: [
          'Para atender una petición hay que apuntar por dónde iba el programa, pasar a los permisos de Linux, hacer lo que pide y volver. En 1996 se iban en eso unos 4 microsegundos con un procesador de 200 MHz,{ejecucion p. 13} o sea, 800 ciclos. Hoy baja de un microsegundo, y aun así conviene pedir de una vez todo lo que se pueda juntar, que es lo que hace [`printf`](ordenador/biblioteca).',
        ],
      },
      {
        titulo: 'Los errores de uno no los pagan todos',
        parrafos: [
          'Si un programa [escribe donde no tiene nada](caso:un-puntero-perdido) o [gasta toda la pila que se le permite](caso:la-pila-se-acaba), Linux le manda una señal que acaba con él. No sabe cuál era el error, ni lo arregla. Consigue que los demás sigan como si nada, y que el que ha fallado no continúe con los datos estropeados.',
        ],
      },
      {
        titulo: 'En el chip no cabe',
        parrafos: [
          'El archivo de Linux de este ordenador, comprimido, ocupa 17 369 480 bytes, y en la [flash](chip/flash) del chip caben 131 072. Harían falta 133 chips solo para guardarlo.',
        ],
      },
    ],
  },

  'ordenador/memoria': {
    apartados: [
      {
        parrafos: [
          'Al programa le parece que su memoria es una tira seguida, y son hojas sueltas de 4096 bytes que Linux ha ido cogiendo de donde las había libres. La que él llama 4 es la 9 de la memoria, y la que llama F, que es el 15 en hexadecimal, es la 3.',
        ],
      },
      {
        titulo: 'Por qué son todas iguales',
        parrafos: [
          'Con trozos a medida pasa como con los coches en una calle sin rayas, que entre unos y otros van quedando huecos en los que no cabe nadie. En el ejemplo de los Arpaci-Dusseau hay 24 KB libres en tres huecos, y no se le pueden dar 20 a quien los pide.{segmentos p. 9} Con páginas del mismo tamaño sirve cualquiera que esté libre,{paginas p. 12} y a quien pide 20 KB se le dan cinco de donde sea.',
        ],
      },
      {
        titulo: 'Llegan en blanco',
        parrafos: [
          'La función `dibujar` pinta las partículas en una pantalla de 6144 bytes. La prepara en la pila y [no le cabe en la página que tenía](caso:la-pila-crece), así que Linux añade otra, llena de ceros. Puede que esa hoja fuera antes de otro programa, y si no la borrara se podría leer lo que dejó escrito.{completa p. 7}',
          'La pila va ganando páginas así, sin pedirlas, hasta que son 2048, que hacen 8 MiB. El tope está para los errores. [Una función que no deja de llamarse](caso:la-pila-se-acaba) lo gasta entero enseguida, y sin él seguiría hasta dejar sin memoria a los demás.',
        ],
      },
      {
        titulo: 'El permiso es de la página entera',
        parrafos: [
          'La caja de este programa tiene 256 partículas, de la 0 a la 255. Si escribe en la 256 [cambia `quietas`](caso:un-puntero-que-cae-cerca), la variable que viene detrás, en la que cuenta las que están paradas. La página es suya, de modo que la escritura pasa y Linux ni se entera. De dónde acaba un array no hay nada apuntado en ninguna parte.',
        ],
      },
    ],
  },

  'ordenador/mmu': {
    apartados: [
      {
        parrafos: [
          'Todas las direcciones que usa el programa pasan por este circuito antes de llegar a la memoria. [La lectura de `quietas`](caso:leer-una-variable), la variable que va detrás de la caja, sale hacia `0x4840`. La MMU busca en su tabla la página 4, encuentra un 9 y sigue con `0x9840`. Las otras tres cifras no cambian, porque dicen en qué byte de la página está, y para contar 4096 bytes, que son 16 × 16 × 16, hacen falta justo tres. Las direcciones de verdad llegan a doce cifras, que en el dibujo no caben, y las que no cambian siguen siendo las tres últimas.',
        ],
      },
      {
        titulo: 'La misma dirección para dos programas',
        parrafos: [
          'Si imprimes la dirección de `quietas` sale `0x4840`, y lo de `0x9840` no lo puede averiguar un programa corriente. Otro distinto puede tener algo suyo en ese mismo `0x4840`, porque su tabla lleva a otra página. De ahí viene la protección. Para escribir en lo de otro haría falta una dirección que llevara hasta allí, y no la hay, salvo que los dos hayan pedido compartir una página.',
        ],
      },
      {
        titulo: 'Ir a la tabla cada vez',
        parrafos: [
          'La tabla la escribe [Linux](ordenador/linux) y está en la memoria, así que para cada lectura del programa habría que hacer otra solo para saber adónde ir. La MMU se lo ahorra guardando en una caché pequeña, la TLB, las respuestas que más se repiten, y mira primero ahí.{tlb p. 1}',
        ],
      },
      {
        titulo: 'Avisa, y decide otro',
        parrafos: [
          'Cuando la página no está en la tabla, el circuito se para y llama a Linux. Le da igual que [la pila necesite crecer](caso:la-pila-crece) o que un programa [escriba en la dirección 4](caso:un-puntero-perdido), porque para él es la misma falta. Linux mira lo que tiene apuntado de ese programa. En el primer caso pone la página y hace que la instrucción se repita, y en el segundo acaba con él.',
        ],
      },
      {
        titulo: 'Como en tiempos de DOS',
        parrafos: [
          'DOS no le dio importancia a proteger la memoria, y un programa mal hecho podía escribir por toda ella.{intro pp. 15-16} El chip de la otra mesa está en esa situación, porque su procesador no tiene MMU. La dirección que hay en un puntero es allí la de la memoria, y lo más que se puede hacer es [prohibir algunas](chip/mpu).',
        ],
      },
    ],
  },

  'ordenador/cargador': {
    apartados: [
      {
        parrafos: [
          'Cuando Linux ha puesto el programa en la memoria, salta a otro distinto, `/lib64/ld-linux-x86-64.so.2`. El nombre lo ha leído en el propio ejecutable,{execve «Description»} y su trabajo es dejar lista la [biblioteca](ordenador/biblioteca) antes de que `main` la use.',
        ],
      },
      {
        titulo: 'Parece de Linux y es un programa más',
        parrafos: [
          'Corre dentro de tu proceso y con tus mismos permisos, así que hasta para abrir un archivo tiene que pedirlo. De las 33 llamadas al sistema que hay [antes de la primera letra](caso:en-el-ordenador), 29 son suyas. Mira en un índice dónde está la biblioteca, la abre, pide que se la coloquen en la memoria y quita el permiso de escribir donde ya no hace falta.',
        ],
      },
      {
        titulo: 'Un hueco para cada función',
        parrafos: [
          'La biblioteca cae cada vez en una dirección distinta, y por eso el programa no puede llevar escrita la de `printf`. Lleva un hueco con el nombre de la que busca, y el cargador lo rellena cuando ya sabe dónde ha caído. Hemos contado las instrucciones que se ejecutan antes de la primera de `main`, que solo tiene nueve. Son 100 407, casi todas del cargador, y eso sin las de Linux.',
        ],
      },
      {
        titulo: 'Un mensaje con el nombre de otro',
        parrafos: [
          'En [un ordenador sin esa biblioteca](caso:sin-la-biblioteca), el cargador escribe que no puede abrir `libc.so.6` y sale con el código 127. Con ella es raro que pase, porque se instala a la vez que él, pero con cualquier otra que use el programa el mensaje es el mismo. Empieza por el nombre de tu ejecutable, y parece que se queja tu programa cuando de `main` no ha corrido ni una línea.',
        ],
      },
      {
        titulo: 'Llevarlo todo puesto',
        parrafos: [
          'Con la opción `-static`, el enlazador copia en el ejecutable la parte de la biblioteca que hace falta. El archivo pasa a 816 816 bytes, 51 veces más, y ya no hay cargador ni nada que buscar. En [el chip](chip) se hace siempre así, porque lo que no se grabe con el programa no va a estar.',
        ],
      },
    ],
  },

  'ordenador/biblioteca': {
    apartados: [
      {
        parrafos: [
          'La torre de cartón del fondo son 535 hojas con 2725 funciones dentro, y en lo que has escrito solo sale una, `printf`. Las demás están para otros. Sale menos cara de lo que parece, porque las instrucciones no cambian y con una copia en la memoria tienen bastante todos los programas que la usan.',
        ],
      },
      {
        titulo: 'Once letras de una vez',
        parrafos: [
          'La pantalla la maneja Linux, y hasta él hay un viaje. Para no hacer once, [`printf` va juntando los caracteres](caso:escribir-una-linea) y los entrega con un solo `write` cuando la línea está completa.',
          'Si la salida va a un archivo espera todavía más, hasta tener muchas. Por eso, cuando un programa muere a mitad, en el archivo puede faltar lo último que escribió. Lo hemos probado con un `printf` seguido de una escritura en un puntero nulo. En la pantalla sale la línea, y el archivo se queda vacío.',
        ],
      },
      {
        titulo: 'Años sin saber que estaba',
        parrafos: [
          'Cuando [copias una caja entera](caso:copiar-una-caja) con un `=`, Clang pone una llamada a `memcpy`, que está aquí. El enlazador la encuentra siempre, así que se puede programar durante años sin saber que hacía falta. En [el chip](chip/ayudas) se nota el primer día.',
        ],
      },
      {
        titulo: 'Quien llama a `main`',
        parrafos: [
          'La función que llama a `main` también es de la biblioteca, y gracias a eso `main` tiene adónde volver. [Al volver](caso:el-programa-acaba), esa función llama a `exit`, que entrega lo que quedara por escribir y avisa a Linux de que el programa ha terminado.{ejecucion p. 7}',
          'Con la opción `-nostdlib` se enlaza sin ella, y entonces el programa empieza directamente en `main`. Hemos probado con uno que solo dice `return 0`. Al acabar toma por dirección de vuelta lo que hay en lo alto de la pila, que es el número de argumentos, y ahí hay un 1 porque el nombre del programa también cuenta. El procesador salta a la dirección 1 y Linux lo mata. En el chip, que tampoco tiene esa función, [ocurre algo parecido](caso:main-vuelve).',
        ],
      },
    ],
  },

  'ordenador/programa': {
    apartados: [
      {
        parrafos: [
          'Tu programa no sabe casi nada de esta mesa. Para él, su memoria está toda seguida, el procesador no lo usa nadie más y `printf` es una función como las que has escrito tú.',
        ],
      },
      {
        titulo: 'Parado entre dos instrucciones',
        parrafos: [
          'Cuando [salta el reloj](caso:turnos), el procesador lo deja entre una instrucción y la siguiente, y Linux apunta por dónde iba y lo que había en los registros.{ejecucion p. 9} Al devolverle el turno lo pone todo como estaba. El programa no nota nada, a no ser que mire la hora dos veces seguidas y vea que entre una y otra han pasado varios milisegundos.',
        ],
      },
      {
        titulo: 'Hasta dónde llega por su cuenta',
        parrafos: [
          'Puede hacer cálculos y mover bytes dentro de sus páginas. Para lo demás, sea [una línea en la pantalla](caso:escribir-una-linea), un archivo o más memoria, tiene que llamar a Linux y esperar a que le conteste.',
        ],
      },
      {
        titulo: 'Un puntero que no lleva a nada',
        parrafos: [
          'En este ordenador un puntero nulo vale 0, y el miembro `v` de una partícula está 4 bytes más allá, así que `p->v = 1` [sale hacia la dirección 4](caso:un-puntero-perdido). Ahí no hay página, y Linux no deja que la pida un programa corriente. El error salta en la misma línea en la que está, y no más tarde en otra que no tiene la culpa.',
        ],
      },
      {
        titulo: 'Lo que se puede llevar al chip',
        parrafos: [
          'De esta mesa a la otra solo pasan las funciones que has escrito. Las que calculan van tal cual. Las que piden algo a Linux o a la biblioteca hay que cambiarlas, porque en [el chip](chip) no va a contestar nadie.',
        ],
      },
    ],
  },

  chip: {
    apartados: [
      {
        parrafos: [
          'Donde el ordenador tiene a Linux, aquí hay un hueco, y en toda la mesa no queda ningún atril de cartón. Lo que no es un circuito lo has escrito tú. El chip lleva un solo programa, siempre el mismo, y con eso sobra casi todo lo que hacía el sistema, porque no hay a quién dar el turno, ni de quién separar a nadie, ni quien vaya a ocupar la memoria después.',
          'Otras cosas hacen falta igual. Las variables tienen que empezar con su valor, alguien tiene que copiar una caja entera cuando el programa lo pide y la luz hay que encenderla. De eso se encarga el mismo programa, y lo que no haga él se queda sin hacer.',
        ],
      },
      {
        titulo: 'De la corriente a `main`',
        parrafos: [
          'En el ejemplo del capítulo siguiente se ejecutan 57 instrucciones [desde que se enciende](caso:en-el-chip) hasta la primera de `main`. En el ordenador eran más de cien mil. Aquí no hay que buscar nada, porque el programa está en su sitio desde que se grabó y las direcciones se decidieron al enlazarlo.',
        ],
      },
      {
        titulo: 'Sin nadie a quien pedírselo',
        parrafos: [
          '[Encender una luz](caso:encender-una-luz) es escribir en una dirección, y nadie mira si se podía. Tampoco avisa nadie cuando algo sale mal. Unas veces el procesador da un fallo y otras el programa sigue con un dato cambiado, y de qué depende se va viendo en las piezas que quedan.',
        ],
      },
    ],
  },

  'chip/flash': {
    apartados: [
      {
        parrafos: [
          'Guarda el programa sin corriente, como el [disco](ordenador/disco) del ordenador, y además el procesador lee las instrucciones directamente de ella. No hay que llevarlas a otra memoria antes de empezar, así que uno de los trabajos de Linux, el de cargar el programa, aquí desaparece.',
        ],
      },
      {
        titulo: 'Llega una vez, por un cable',
        parrafos: [
          'El programa se compila en un ordenador y [se graba desde él](caso:grabar-el-programa), con una orden como `st-flash --reset write firmware.bin 0x8000000`.{guia «Flash firmware»} El que dibuja las partículas en una pantalla ocupa 212 bytes, y 102 son de `main`. En el dibujo es la tira fina que se ve en la hoja de arriba. Lo demás está libre.',
        ],
      },
      {
        titulo: 'Lo que sobrevive a un apagón',
        parrafos: [
          '[Se va la corriente](caso:se-va-la-corriente) y aquí no cambia nada. Cuando vuelve, el programa está entero, pero empieza desde el principio, porque los registros y la [SRAM](chip/sram), que eran los que sabían por dónde iba, se han borrado.',
          'También esperan aquí los valores de las variables. Una que empiece en 7 tiene que sacar ese 7 de algún sitio en cada encendido, y este es el único que lo conserva. Por eso una tabla de 1024 cuadrados [ocupa sus 4096 bytes dos veces](caso:una-tabla-en-las-dos), aquí y en la SRAM, salvo que lleve `const` y se quede solo aquí.',
        ],
      },
      {
        titulo: 'Escribir en ella la gasta',
        parrafos: [
          'Para cambiar lo que hay grabado se borra antes un bloque entero, despacio, y cada bloque suele aguantar menos de un millón de borrados.{leeseshia §9.1.2, p. 238} Un programa que apuntara aquí la hora cada segundo, siempre en el mismo, lo gastaría en menos de doce días.',
        ],
      },
    ],
  },

  'chip/dos-palabras': {
    apartados: [
      {
        parrafos: [
          'La pila la preparaba Linux, y el sitio por el que empezar iba apuntado en el ejecutable. Aquí el procesador está solo cuando llega la corriente, y lo único que sabe hacer es leer dos palabras de un sitio fijo. La primera es la dirección donde empieza la pila, y la segunda, la de la instrucción a la que hay que ir.{arm §2.1, p. 2-4} Con ellas [arranca](caso:en-el-chip), y a ellas vuelve [después de cada apagón](caso:se-va-la-corriente).',
        ],
      },
      {
        titulo: 'Una memoria que se ve desde dos sitios',
        parrafos: [
          'El procesador las busca en las direcciones 0 y 4, y la flash de estos chips empieza en `0x08000000`. Da con ellas porque, al encender, la misma flash se ve también a partir de la dirección 0.{brown cap. 2, p. 36}',
        ],
      },
      {
        titulo: 'Números que parecen mal puestos',
        parrafos: [
          'La pila empieza en `0x20002000`, que es la dirección que sigue al último byte de la SRAM. Está bien puesta, porque este procesador primero baja y después escribe,{arm §2.1.2, p. 2-2} y lo primero que guarde irá a `0x20001FFC`.',
          'La segunda palabra dice `0x0800008D`, y el arranque está en `0x0800008C`. Ese 1 le indica al procesador que lo que hay allí son instrucciones Thumb, las únicas que entiende, y sin él daría un fallo antes de ejecutar la primera.{arm §2.1.3, p. 2-7}',
        ],
      },
      {
        titulo: 'Nadie las comprueba',
        parrafos: [
          'Las escribe el programa, así que pueden estar mal. Hemos probado a poner en la primera el final de una SRAM de 64 KiB, como si el chip fuera otro. En un emulador, que imita al chip instrucción a instrucción, arranca sin quejarse y ejecuta unas 4100, hasta que la función `dibujar` va a guardar dos registros en la pila. Entonces escribe en `0x2000FFF8`, donde este chip no tiene nada, y el fallo sale en una función que no tiene la culpa.',
        ],
      },
    ],
  },

  'chip/arranque': {
    apartados: [
      {
        parrafos: [
          'La segunda palabra lleva a esta función, que es la primera que se ejecuta. Lo que en la otra mesa se repartían Linux y el [cargador](ordenador/cargador) lo hace ella, y la tiene que traer el programa.',
          'Son dos bucles seguidos. El primero copia de la flash a la SRAM los valores de las variables que no empiezan en cero, y el segundo pone a cero las demás. En el capítulo siguiente hay una caja con cuatro partículas, que son 32 bytes, y [la copia](caso:en-el-chip) da ocho vueltas, una por palabra. Con [la tabla de cuadrados](caso:una-tabla-en-las-dos) serían 1024, y todas antes de la primera línea de `main`, que se encuentra las variables como si siempre hubieran estado así.',
        ],
      },
      {
        titulo: 'Una variable sin preparar',
        parrafos: [
          'Con [un arranque que solo llama a `main`](caso:sin-el-arranque), la variable `pasos`, que tenía que empezar en 0, vale lo que haya salido al encender. Lo hemos probado en un emulador, un programa que imita al chip, llenándole antes la SRAM de ruido. La primera vez valía 2 127 877 499, y el bucle, que va hasta 10, no dio ni una vuelta. La segunda salió un número negativo, y al bucle le quedaban más de 700 millones de vueltas cuando dejamos de mirar.',
        ],
      },
      {
        titulo: 'Lo sabe el enlazador',
        parrafos: [
          'Para copiar hay que saber cuántos bytes son, dónde se grabaron y adónde van, y eso cambia con cada programa. El procesador no tiene de dónde sacarlo. El enlazador sí, porque ha puesto él cada cosa en su sitio, y deja apuntadas las direcciones en las que esta función tiene que empezar y parar.',
        ],
      },
      {
        titulo: 'Copiado de un proyecto a otro',
        parrafos: [
          'François Baldassari cuenta que estas líneas suelen ir en un archivo que pasa de proyecto en proyecto, que pocas veces se lee y menos se cambia.{memfault introducción} Va bien hasta que cambia el chip, y entonces puede pasar lo de la [pila que empieza donde no hay memoria](chip/dos-palabras).',
        ],
      },
    ],
  },

  'chip/sram': {
    apartados: [
      {
        parrafos: [
          'Son dos hojas, 8192 bytes, y en ellas tiene que caber todo lo que cambia mientras el programa corre. Las variables empiezan por abajo y la pila baja desde arriba, sin nada que las separe.',
        ],
      },
      {
        titulo: 'Cuando se encuentran',
        parrafos: [
          'La caja de 256 partículas y `quietas`, la variable que cuenta las que están paradas, ocupan 2052 bytes y dejan 6140 para la pila. `dibujar`, que prepara ahí la pantalla, necesita 6152. A esa misma función Linux le ponía [otra página](caso:la-pila-crece). Aquí no hay quien se la dé, y [la pantalla pasa por encima de la última partícula](caso:la-pila-no-cabe). Esos bytes son memoria como los demás, así que el procesador los escribe sin protestar.',
        ],
      },
      {
        titulo: 'Solo se nota si no hay nada',
        parrafos: [
          'Un puntero que se pasa por arriba y llega a [`0x20002000`](caso:una-direccion-sin-memoria) sí da un fallo, porque en esa dirección no contesta ninguna memoria. En cambio, [escribir en la partícula 256](caso:un-puntero-que-cae-cerca) cambia `quietas` y el programa sigue, lo mismo que en el ordenador. El procesador se entera de si en una dirección hay memoria, y de quién es lo que hay en ella no sabe nada.',
        ],
      },
      {
        titulo: 'Lo que hay al encender',
        parrafos: [
          'El [arranque](chip/arranque) deja listas las variables. En el resto sigue el ruido con el que se encendió, que [cada vez es otro](caso:se-va-la-corriente), de modo que un programa que lea un byte sin haberlo escrito puede ir bien hoy y mal mañana.',
        ],
      },
      {
        titulo: 'Direcciones que no se mueven',
        parrafos: [
          'En el ordenador, `quietas` cambiaba de sitio en cada ejecución, y la dirección que se veía no era la de la memoria. [Aquí está en `0x20000800`](caso:leer-una-variable) siempre, y quien busca un error puede ir con un depurador derecho a esos cuatro bytes.',
        ],
      },
    ],
  },

  'chip/ayudas': {
    apartados: [
      {
        parrafos: [
          '[Copiar una caja entera con un `=`](caso:copiar-una-caja) es una llamada en las dos mesas. Allí contestaba la biblioteca, y aquí no hay. El compilador pide una función que se llama `__aeabi_memcpy4`, y la tiene que traer quien hace el programa.',
        ],
      },
      {
        titulo: 'El aviso llega antes de grabar',
        parrafos: [
          'Si no la ha escrito nadie, [el enlazador dice qué nombre falta](caso:faltan-las-ayudas) y no hace el ejecutable. De lo que hacían otros en el ordenador, es lo que menos cuesta echar en falta. Si el [arranque](chip/arranque) no prepara las variables, o [la pila no cabe](caso:la-pila-no-cabe), el ejecutable sale sin una queja y el problema aparece en el chip.',
        ],
      },
      {
        titulo: 'Se graba lo justo',
        parrafos: [
          'Se arregla con una `memcpy` de 18 bytes y otra función de 16, que lleva el nombre que busca Clang y le pasa el trabajo a la primera. En el ordenador hay 535 hojas por si alguien las necesita. Aquí son 34 bytes, y están porque se usan.',
        ],
      },
      {
        titulo: '`printf` también hay que traerlo',
        parrafos: [
          'Quien quiera escribir texto puede añadir una biblioteca pequeña, como newlib. Aun así tendrá que escribir `_write`, la función a la que newlib le da los caracteres para que los saque por algún sitio,{guia «Redirect printf() to UART»} porque el final del viaje, que en el ordenador era de Linux, sigue sin dueño.',
        ],
      },
    ],
  },

  'chip/perifericos': {
    apartados: [
      {
        parrafos: [
          'Una línea en la pantalla era, en el ordenador, una petición a Linux. Aquí `main` [escribe en una dirección](caso:encender-una-luz) y la luz se enciende, porque al otro lado de esa dirección hay un circuito, y cada bit que recibe es una orden. En un STM32F429, las dieciséis patas del puerto A se manejan desde las direcciones que empiezan en `0x40020000`.{guia «Memory and registers»}',
        ],
      },
      {
        titulo: 'Un puntero perdido que mueve un motor',
        parrafos: [
          'Si una escritura equivocada cae aquí, no estropea una variable. Puede poner en marcha un motor o cortar un mensaje a medias, y el procesador no tiene manera de saber que no era eso lo que querías.',
          'En el ordenador, los dispositivos también se manejan escribiendo en direcciones,{dispositivos §36.6, p. 8} pero no están en la [tabla](ordenador/mmu) de ningún programa corriente, y solo las toca Linux.',
        ],
      },
      {
        titulo: 'También llaman ellos',
        parrafos: [
          'Un botón no espera a que le pregunten. Cuando alguien lo pulsa, su circuito puede hacer que el procesador deje `main` a medias, ejecute otra función y vuelva, como hacía el reloj con los [turnos](caso:turnos). En la otra mesa esos avisos los recibe Linux, y aquí van derechos al programa. Cómo se atienden se cuenta en «Que el hardware te avise».',
        ],
      },
    ],
  },

  'chip/mpu': {
    apartados: [
      {
        parrafos: [
          'Este circuito solo sabe decir que no. La [MMU](ordenador/mmu) del ordenador, además de prohibir, llevaba cada dirección a su página, y de aquí la dirección sale igual que entró. Arm la ofrece como opción y quien fabrica el chip decide si la pone,{arm §4.5, p. 4-37} así que puede que ni esté.',
        ],
      },
      {
        titulo: 'La enciende el vigilado',
        parrafos: [
          'La tabla del ordenador la escribía Linux, y el programa no la podía tocar. La MPU está apagada hasta que la enciende el mismo programa al que va a vigilar, que también puede apagarla. Contra alguien que quiera hacer daño eso sirve de poco, mientras todo el programa corra con los mismos permisos. Contra un descuido sirve igual.',
        ],
      },
      {
        titulo: 'Una franja entre las variables y la pila',
        parrafos: [
          'Antes de dibujar, `main` [prohíbe 32 bytes](caso:con-la-mpu) por los que la pila no debería pasar. Sin esa franja, el programa seguía y [contaba mal una partícula](caso:la-pila-no-cabe). Con ella, el procesador se para en cuanto la toca y deja apuntada la dirección. La partícula ya estaba borrada y el programa hay que corregirlo igual, pero ahora se sabe por dónde empezar a mirar.',
        ],
      },
      {
        titulo: 'Quién responde al fallo',
        parrafos: [
          'Después de algo así, Linux mataba al programa y seguía con los otros. Aquí no hay otros. El procesador salta a una función que también ha tenido que escribir quien hace el programa, y en ella se decide si reiniciar, parar el motor o quedarse quieto. Además de escribirla hay que activarla. Si no, el procesador va a la de los fallos graves,{arm §2.4.2, p. 2-30} y si esa también falla, se bloquea y deja de ejecutar instrucciones.{arm §2.4.4, p. 2-31}',
        ],
      },
    ],
  },

  'chip/main': {
    apartados: [
      {
        parrafos: [
          'Son las funciones que escribiste para el ordenador y, con ellas, casi todo lo que allí hacían otros. Las variables las prepara el [arranque](chip/arranque), lo que pide el compilador [se añade a mano](chip/ayudas), la luz [se enciende desde aquí](caso:encender-una-luz), y si se quiere un vigilante hay que [ponerlo](chip/mpu). Todo va grabado junto, y lo ha traído quien hace el programa.',
          'Cargarlo, darle turnos y cambiarle las direcciones ya no hace falta. Y queda un trabajo que en el ordenador hacía Linux y aquí no ha heredado nadie, que es mirar si la pila cabe. Esa cuenta [hay que echarla antes](caso:la-pila-no-cabe).',
        ],
      },
      {
        titulo: 'Un programa que no acaba',
        parrafos: [
          'Con Linux debajo, [`return 0`](caso:el-programa-acaba) le devolvía el procesador para que se lo diera a otro. [Aquí no hay a quién](caso:main-vuelve). Si `main` vuelve, el procesador salta a `0xFFFFFFFF`, que es lo que deja al encenderse en `lr`, el registro de la dirección de vuelta,{arm §2.1.3, p. 2-4} y da un fallo. Por eso el programa de un chip se escribe como un bucle que no termina, y dentro va todo su trabajo, una vuelta detrás de otra hasta que se corta la corriente.',
        ],
      },
      {
        titulo: 'El procesador entero para él',
        parrafos: [
          'Nadie se lo quita para dárselo a otro programa. Entre dos de sus instrucciones solo se cuela lo que [avisen los periféricos](chip/perifericos), y eso también lo ha escrito él, de modo que se puede calcular cuánto tardará en contestar. En el ordenador, un programa no sabe cuándo le volverá a tocar. De lo que no puede llegar tarde trata «Llegar a tiempo».',
        ],
      },
      {
        titulo: 'El hueco se puede ocupar',
        parrafos: [
          'Con un botón, un motor y una pantalla, cada uno con sus prisas, el bucle se complica, y otra vez hace falta alguien que reparta el procesador. Entonces se pone en el hueco un sistema operativo pequeño, grabado con el programa como una función más. Es el que se escribe en «Un sistema operativo de bolsillo».',
        ],
      },
    ],
  },
};
