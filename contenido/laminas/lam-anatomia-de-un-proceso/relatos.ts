/**
 * Lo que se lee de cada pieza, en el orden en que se recorren el programa, su ficha y lo que tiene abierto. Los números son
 * los de `hola` en un x86-64 con Linux 7.0 y glibc 2.43, parado justo después de `printf` y con la salida en un archivo.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  xv6: '03-libro-2025-xv6-riscv-rev5',
  unix: '03-paper-1974-ritchie-unix-1974',
  c: '04-especificacion-2024-wg14-c23-n3220',
  abi: 'system-v-2025-amd64-psabi',
  fork: '03-especificacion-2025-man-man2_fork',
  senales: '03-especificacion-2025-man-man7_signal',
  estado: '03-especificacion-2025-man-man5_proc_pid_status',
  limites: '03-especificacion-2025-man-man2_getrlimit',
  brk: '03-especificacion-2025-man-man2_brk',
  mallopt: '04-especificacion-2025-man3-mallopt',
  tlpi: '03-libro-2010-tlpi-04',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  memoria: {
    apartados: [
      {
        parrafos: [
          'La lámina es un programa parado en un instante concreto. `hola` ha llamado a `printf`, `printf` ha vuelto diciendo que todo ha ido bien y en `salida.txt` no hay todavía ni un byte. En algún sitio tiene que estar la palabra, y como no ha salido todavía habrá que buscarla dentro del propio programa.',
          'Un proceso tiene dos mitades. En esta el programa lee y escribe por su cuenta, sin pedirle nada a nadie. La otra la lleva el núcleo del sistema operativo, que es el programa que reparte la máquina entre todos, y está sobre el oro, al otro lado de [la frontera](frontera).{xv6 §1.1, p. 10}',
        ],
      },
      {
        titulo: 'Cuatro tramos y mucho hueco en medio',
        parrafos: [
          'La memoria es una fila de casillas de un byte, y al número de cada casilla se le llama dirección. `hola` usa cuatro tramos de esa fila, uno para [sus instrucciones](memoria/instrucciones), otro para [el montón](memoria/monton), que es lo que se pide sobre la marcha, otro para [la biblioteca de C](memoria/biblioteca) y el último para [la pila](memoria/pila), donde están las llamadas a medias. El artículo con el que se presentó Unix en 1974 describe ya tres, las instrucciones, los datos que crecen cuando se pide y la pila.{unix §5, p. 370}',
          'Entre un tramo y otro hay direcciones que no llevan a ninguna parte. Si el programa usa una de esas por error, el núcleo lo cierra.',
        ],
      },
      {
        titulo: 'Casi tres megas para escribir cuatro letras',
        parrafos: [
          'En este instante `hola` tiene apuntados 2776 KiB, y 2128 son de la biblioteca de C, de la que aprovecha muy poco. Linux da también otro número bastante menor, de unos 1700, porque no cuenta lo mismo. El primero son las direcciones que el programa puede usar y el segundo, las que ya tienen detrás memoria de verdad, que se reparte en páginas de 4096 bytes. [En el montón se ve la diferencia](caso:pedir-mas-memoria), con 136 KiB apuntados y solo 8 gastados.',
          'Los dos están en `/proc/6/status`, en las líneas `VmSize` y `VmRSS`. Y de esos 1700 solo 104 KiB son de `hola` y de nadie más, porque el resto son páginas sacadas de archivos, que se comparten con todos los programas que usan la misma biblioteca.',
        ],
      },
      {
        titulo: 'La memoria se cambia y el proceso sigue',
        parrafos: [
          '[Un momento antes](caso:como-llego-aqui), en este mismo proceso, aquí había una copia de `bash`, el intérprete donde has escrito la orden, y se tiró entera para poner lo de `hola`. Si ahora `hola` pidiera [cargar otro programa](caso:lo-que-tira-exec) se iría lo suyo, con la palabra dentro, y el proceso seguiría siendo el 6.',
          'De los cuatro tramos, el que lo pone todo en marcha es el de [las instrucciones](memoria/instrucciones).',
        ],
      },
    ],
  },

  'memoria/instrucciones': {
    apartados: [
      {
        parrafos: [
          'El procesador no sabe leer un archivo. Va a una dirección de la memoria, lee la instrucción que haya y la ejecuta, así que el código de `hola` ha tenido que venir del disco hasta aquí antes de poder hacer nada.',
          'En la tarjeta están el texto que se va a imprimir y las tres llamadas de `main`. Compilada sin optimizar, `main` son 12 instrucciones que ocupan 45 bytes. Quitando las llamadas quedan nueve, que colocan los datos donde cada una los espera y dejan la pila como estaba.',
        ],
      },
      {
        titulo: 'Se pasa la dirección y no la palabra',
        parrafos: [
          '[`main` no le da a `printf` las letras](caso:el-viaje-de-la-palabra). Le da la dirección donde empiezan, y desde ahí se van copiando hasta que aparece un byte a cero, que es como se marca en C dónde acaba un texto. El original no se mueve. Por eso hay ahora mismo dos `hola` en la memoria, este, que vino con el programa, y el que espera en [el búfer](memoria/monton/bufer).',
        ],
      },
      {
        titulo: 'Aquí no puede escribir nadie',
        parrafos: [
          'Cambiar la `h` por una `H` parece inocente. `char *p = "hola\\n"; p[0] = \'H\';` compila sin un solo aviso, ni siquiera con `-Wall -Wextra`, y al ejecutarlo el programa se cierra en cuanto llega a `p[0]`. Estas páginas están marcadas de solo lectura, y el procesador rechaza la escritura.',
          'La marca sirve también para ahorrar. Si lanzas diez `hola` a la vez, los diez procesos usan las mismas páginas de instrucciones, y se puede porque ninguno las va a cambiar.{unix §5, p. 370}',
        ],
      },
      {
        titulo: 'Mil vueltas en 56 bytes',
        parrafos: [
          'Un `main` que imprime la palabra una vez y acaba ocupa 30 bytes, y [el que la imprime mil veces](caso:mil-veces), 56. Las instrucciones son casi las mismas, y el procesador vuelve atrás a por ellas en cada vuelta.',
          'Las letras copiadas necesitan un sitio donde sí se pueda escribir, y `printf` lo saca del [montón](memoria/monton).',
        ],
      },
    ],
  },

  'memoria/monton': {
    apartados: [
      {
        parrafos: [
          'En `hola.c` no hay ningún `malloc`, y aun así `hola` tiene un montón de 136 KiB. Lo ha pedido `printf` la primera vez que se la ha llamado, porque necesitaba dejar la palabra en un sitio que siguiera ahí después de volver.',
          'El compilador puede reservar sitio para lo que ya conoce, como el texto `hola`, pero no sabe cuántas líneas tendrá un archivo que todavía no ha visto. Lo que solo se sabe con el programa en marcha se pide en ese momento con `malloc`, y se devuelve con `free`.',
        ],
      },
      {
        titulo: 'Se compra al por mayor',
        parrafos: [
          '`malloc` es una función de [la biblioteca](memoria/biblioteca), que lleva la cuenta de qué trozos están dados y cuáles libres. Cuando no le queda nada que dar acude al núcleo con [`brk`](caso:pedir-mas-memoria), una llamada que mueve el final del montón,{brk «DESCRIPTION»} y lo que recibe son páginas enteras.',
          'Ir al núcleo por cada petición saldría caro, así que pide 128 KiB más de lo que le hace falta.{mallopt «M_TOP_PAD»} La cuenta sale a lápiz. El búfer son 4 KiB, que con los 128 hacen 132, justo 33 páginas. Pero delante de cada trozo la biblioteca guarda unos bytes con lo que mide, y con ellos ya no cabe, de modo que hace falta otra página. Treinta y cuatro páginas de 4 KiB son los 136.',
        ],
      },
      {
        titulo: 'Prometer no gasta',
        parrafos: [
          'De esas 34 páginas solo dos tienen memoria detrás. El núcleo apunta que el montón llega hasta ahí y no busca nada más, y la primera vez que el programa escribe en una la consigue en ese momento. Así se puede pedir mucho por si acaso y gastar solo lo que se use.',
        ],
      },
      {
        titulo: 'Si el núcleo dice que no',
        parrafos: [
          'Con un límite de memoria tan bajo que `brk` falle, `printf` no protesta y la palabra sale igual. La biblioteca lleva dentro un búfer de un solo byte para estos apuros. Con él, en el archivo acaba `hola` y dos saltos de línea, 6 bytes en lugar de 10, porque las cuatro letras salieron antes de [copiar el proceso](caso:lo-que-copia-fork) y lo único que quedaba en aquel byte era el salto.',
          'De este montón ha salido [el búfer](memoria/monton/bufer), y quien decide cuándo se llena y cuándo se vacía es [la biblioteca](memoria/biblioteca).',
        ],
      },
    ],
  },

  'memoria/monton/bufer': {
    apartados: [
      {
        parrafos: [
          'Aquí está la palabra. Son cinco bytes, las cuatro letras y el salto de línea, al principio de un array en el que caben 4096. `printf` los ha copiado y ha vuelto, y para el programa eso ya es haber escrito.',
        ],
      },
      {
        titulo: 'Dos viajes en lugar de dos mil',
        parrafos: [
          'Un programa que imprime [la palabra mil veces](caso:mil-veces) tiene que sacar 5000 bytes. En el búfer entran 819 palabras de cinco, que hacen 4095, y queda sitio para la `h` de la siguiente. Entonces se vacía por primera vez. Faltan los otros cuatro bytes de esa palabra y 180 palabras más, que son 904, y salen cuando el programa acaba.',
          'El mismo programa con el búfer quitado hace 2000 viajes, porque la palabra va en uno y el salto de línea en otro.',
        ],
      },
      {
        titulo: 'La pregunta sale aunque no acabe en salto de línea',
        parrafos: [
          'Cuando la salida es [una terminal](caso:con-la-pantalla), el búfer se vacía en cada salto de línea. Según eso, `printf("¿Cuántos años tienes? ")` seguido de `scanf` tendría que dejarte delante de una pantalla vacía, y la pregunta se ve. La biblioteca vacía también la salida cuando el programa va a ponerse a leer,{c §7.23.3, párr. 3} porque para contestar hay que haber leído la pregunta.',
        ],
      },
      {
        titulo: 'Lo que hay aquí se puede perder',
        parrafos: [
          'Nadie más que la biblioteca sabe que estos cinco bytes están pendientes. Si el programa acaba [por las buenas](caso:si-acabara-ahora), ella los manda antes de salir. Si lo corta [una señal](caso:ctrl-c) o se pone [otro programa en su sitio](caso:lo-que-tira-exec), se van con la memoria y no avisa nadie.',
          'Imagina un programa que va anotando en un archivo lo que hace, y que se estrella. Abres el archivo, la última línea es de mucho antes y te pones a buscar el error en el sitio equivocado, cuando las que faltan se habían impreso y estaban en el búfer. Con `fflush(stdout)` detrás de cada una salen en el acto.',
          'De todo esto se ocupa [la biblioteca de C](memoria/biblioteca).',
        ],
      },
    ],
  },

  'memoria/biblioteca': {
    apartados: [
      {
        parrafos: [
          '`hola` llama a tres funciones y lleva puestas unas 2700. Están todas en un archivo, la biblioteca de C, que se coloca entero en la memoria de cada programa que la usa y que en esta máquina son 2 190 608 bytes.',
          'Como viene con el sistema y casi todo pasa por ella, es fácil tomarla por un trozo del núcleo. Corre en la memoria de `hola` y con sus mismos permisos, así que no puede hacer nada que `main` no pudiera hacer por su cuenta, y cuando necesita algo del núcleo se lo tiene que pedir.',
        ],
      },
      {
        titulo: 'Pregunta una vez y se queda con la respuesta',
        parrafos: [
          '[En el primer `printf`](caso:el-viaje-de-la-palabra), antes de guardar nada, la biblioteca le pregunta al núcleo con `fstat` qué hay detrás del 1. Si es un archivo coge un búfer de 4096 bytes y espera a llenarlo. [Si es una terminal](caso:con-la-pantalla) le basta con uno de 1024, y lo vacía en cada salto de línea.',
          'Ya no vuelve a preguntar. Un programa que empiece escribiendo en un archivo y cambie luego el 1 a la terminal seguirá guardándoselo todo hasta el final, aunque haya alguien delante esperando.',
        ],
      },
      {
        titulo: 'Está antes y después de `main`',
        parrafos: [
          'Parece que el programa empieza en `main`, y a `main` la llama la biblioteca. También recoge lo que `main` devuelve, y entonces hace [lo mismo que si alguien hubiera llamado a `exit`](caso:si-acabara-ahora),{c §5.1.2.3.4, párr. 1} que antes de irse mira si queda algo en algún búfer y lo manda.{c §7.24.4.4, párrs. 3 y 4} El `write` que todavía no se ha hecho saldrá de ahí, de una función que `hola.c` no nombra.',
        ],
      },
      {
        titulo: 'Los errores de `hola` se notan aquí',
        parrafos: [
          'La biblioteca guarda sus apuntes en la misma memoria que los datos del programa, sin nada que los separe. Si pides 24 bytes y escribes 40, los que sobran caen encima de esos apuntes y no se queja nadie. El programa se cierra más tarde, en un `printf` que solo quería su búfer y no tiene la culpa, con el mensaje `malloc(): corrupted top size`.',
          'Mientras ella trabaja, `main` espera a que vuelva, y eso se apunta en [la pila](memoria/pila). Por dónde va el programa en cada momento lo dicen [los registros](registros).',
        ],
      },
    ],
  },

  'memoria/pila': {
    apartados: [
      {
        parrafos: [
          'Ahora solo hay una hoja, la de `main`. Hace un momento había dos, porque `main` había llamado a `printf` y [esperaba debajo](caso:el-viaje-de-la-palabra) a que acabara. Cada función que empieza pone encima la suya, con sus variables y la dirección a la que hay que volver, y la quita al terminar. Como la última en empezar es la primera en acabar, para poner y quitar solo se toca la de arriba.',
        ],
      },
      {
        titulo: 'Reservar sitio es una resta',
        parrafos: [
          'Para dar sitio a las variables de una función no se busca ningún hueco. Se mueve [la cima](registros/cima) y ya está. Tampoco se limpia nada al quitar la hoja, y por eso una variable a la que no le has dado valor trae lo que dejara la última función que pasó por ahí. Si una guarda un 42 en la suya y la siguiente imprime la suya sin haberla tocado, puede salir 42.',
        ],
      },
      {
        titulo: 'Por qué el búfer no está aquí',
        parrafos: [
          'La hoja de `printf` desaparece en cuanto vuelve, con lo que tuviera dentro. Un búfer guardado en ella se perdería en ese momento, y la palabra tiene que aguantar hasta que el programa acabe. Lo que va a durar más que la función que lo crea se pide al [montón](memoria/monton).',
        ],
      },
      {
        titulo: 'Una hoja que no ha puesto el programa',
        parrafos: [
          'Si llega [una señal para la que `hola` tiene preparada una función](caso:con-un-manejador), el núcleo deja aquí una copia de todos los registros y pone esa función encima, como si alguien la hubiera llamado.{senales «Execution of signal handlers»} En esta máquina la copia ocupa unos 3000 bytes. Cuando la función acaba, se recoge y el programa sigue por donde iba.',
        ],
      },
      {
        titulo: 'Ocho mebibytes y ni una hoja más',
        parrafos: [
          '[Una función que se llama a sí misma sin parar](caso:la-pila-se-llena) pone hojas hasta llegar al límite, que en Linux son 8 MiB si nadie lo cambia. Cuántas caben depende de lo que ocupen. Con 1000 bytes de variables en cada una son unas 8000. La función más corta que se puede escribir gasta 16 bytes por llamada, y 8 388 608 entre 16 son 524 288, que es casi exactamente lo que aguantó al probarla, 523 575.',
        ],
      },
    ],
  },

  registros: {
    apartados: [
      {
        parrafos: [
          'La memoria de `hola` pasa de los dos megas y medio, y lo que el procesador tiene entre manos en este instante cabe en 144 bytes. Son 16 registros de uso general, el que dice por dónde va el programa y el de las banderas, a 8 bytes cada uno, sin contar los que se usan para operar con vectores.',
          'Un registro es una casilla que está dentro del propio procesador, y las cuentas se hacen ahí porque ir a la memoria a por cada número tardaría mucho más.',
        ],
      },
      {
        titulo: 'Prestados mientras dure el turno',
        parrafos: [
          'Cada procesador tiene un solo juego de registros, y lo usa el programa que esté corriendo. [Cuando le quitan el turno a `hola`](caso:le-quitan-el-turno), el núcleo copia todos sus números en [la ficha](ficha/registros-guardados), pone los del siguiente y, cuando le vuelve a tocar, los deja como estaban. Pueden haber pasado unos milisegundos o [una tarde entera](caso:ctrl-z), y el programa solo podría notarlo mirando el reloj.',
        ],
      },
      {
        titulo: 'Tres que se leen de corrido',
        parrafos: [
          'De los de `hola` interesan tres. [`rip`](registros/siguiente) dice qué instrucción toca, [`rsp`](registros/cima) dónde acaba la pila y [`rax`](registros/resultado) qué ha devuelto la última función. En el dibujo ponen `fork`, `main` y 5, o sea, que lo siguiente es llamar a `fork`, que la función en marcha es `main` y que `printf` ha dicho que ha escrito cinco bytes.',
        ],
      },
      {
        titulo: 'Las variables van y vienen',
        parrafos: [
          'Una variable de C está en la memoria, y el compilador la trae a un registro cuando la necesita. Con las optimizaciones puestas puede pasar toda su vida en uno sin llegar a la memoria, y en cuanto ese registro se usa para otra cosa ya no queda rastro de ella. Entonces el depurador contesta `<optimized out>` cuando le preguntas cuánto vale.',
          'Todos estos números los puede cambiar el programa con una instrucción. Lo que viene ahora no, y de eso se encarga [la frontera](frontera).',
        ],
      },
    ],
  },

  'registros/siguiente': {
    apartados: [
      {
        parrafos: [
          'Es la dirección de la instrucción que toca. El procesador la lee, deja aquí la dirección de la que viene detrás y la ejecuta, una vez tras otra. Saltar es escribir aquí otra dirección.',
          'Las 12 instrucciones de `main` ocupan 45 bytes, que no se pueden repartir a partes iguales, porque no todas miden lo mismo. Un `ret` es un byte y una llamada son cinco, así que hasta que no ha leído una el procesador no sabe dónde empieza la siguiente.',
        ],
      },
      {
        titulo: 'Llamar es apuntar la vuelta y saltar',
        parrafos: [
          'Una llamada deja en [la pila](memoria/pila) la dirección de la instrucción que viene detrás y pone aquí el principio de la función. El `ret` del final la recoge. Si por el camino un programa ha escrito de más en un array de la pila puede haber pisado esa dirección, y entonces, al volver, sigue por donde diga lo que haya quedado escrito.',
        ],
      },
      {
        titulo: 'Dos procesos en la misma línea',
        parrafos: [
          '[`fork` copia también este número](caso:lo-que-copia-fork), y el hijo sigue a la vuelta de una llamada que no ha hecho él. Si en lugar de eso empezara `main` desde el principio, imprimiría otra vez la palabra y llamaría otra vez a `fork`, su hijo haría lo mismo y el hijo de su hijo también, hasta que no cupieran más procesos.',
        ],
      },
      {
        titulo: 'El núcleo también escribe aquí',
        parrafos: [
          'Cuando el núcleo [le devuelve el turno](caso:le-quitan-el-turno) a `hola`, pone aquí la dirección que tenía guardada. [Al cargar otro programa](caso:lo-que-tira-exec) pone la de la primera instrucción del nuevo,{xv6 §1.1, p. 12} y [con una señal](caso:con-un-manejador), la de una función que `main` no ha llamado, hasta que esa función acaba y vuelve la de antes.',
        ],
      },
    ],
  },

  'registros/cima': {
    apartados: [
      {
        parrafos: [
          'Con un solo número se lleva toda [la pila](memoria/pila). Si la cima está en la dirección 8000 y una función necesita 32 bytes para lo suyo, la deja en 7968 y usa lo que hay en medio. Al acabar suma 32 y vuelve a 8000.',
          'Se resta porque en x86-64 la pila crece hacia las direcciones bajas.{abi §3.2.2, p. 22} En el dibujo crece hacia ti para que se vean los nombres.',
        ],
      },
      {
        titulo: 'Los 128 bytes que sí se respetan',
        parrafos: [
          'Lo que queda más allá de la cima se da por libre y lo puede pisar cualquiera, con una excepción. Los 128 bytes siguientes los puede usar, sin mover la cima, una función que no vaya a llamar a ninguna otra.{abi §3.2.2, p. 23} El núcleo tiene que acordarse, porque cuando [llega una señal](caso:con-un-manejador) y quiere dejar ahí los registros podría estar escribiendo encima de una cuenta a medias.',
        ],
      },
      {
        titulo: 'Restar no falla y escribir sí',
        parrafos: [
          'En [una función que se llama a sí misma sin parar](caso:la-pila-se-llena), la cima baja algo más de 1000 bytes cada vez. Ninguna de esas restas falla, aunque se salga de los 8 MiB que le dejan, y lo que falla es la primera escritura que cae fuera. De ahí que el depurador suela señalar el principio de una función que no tiene nada de malo.',
        ],
      },
    ],
  },

  'registros/resultado': {
    apartados: [
      {
        parrafos: [
          'El 5 es la respuesta de `printf`, los bytes que dice haber escrito. `main` no lo mira, y ahí se queda hasta que la llamada siguiente deja el suyo encima.',
        ],
      },
      {
        titulo: 'Un 5 que no promete nada',
        parrafos: [
          'Linux tiene un archivo, `/dev/full`, que a todo el que escribe en él le contesta que no cabe. Con `./hola > /dev/full`, `printf` devuelve 5 y el programa acaba con un 0, como si nada. El error llega cuando la biblioteca vacía [el búfer](memoria/monton/bufer) al salir, y para entonces ya no queda nadie a quien contárselo. Un programa que guarda algo que importa mira también lo que devuelven `fflush` y `fclose`.',
        ],
      },
      {
        titulo: 'El motivo va en otro sitio',
        parrafos: [
          'Cuando el núcleo no puede hacer lo que le piden, deja aquí un número negativo que dice por qué.{abi apéndice A.2.1, p. 146} La biblioteca lo guarda en una variable, `errno`, y al programa le da un −1. [Si no queda ninguna fila libre](caso:no-caben-mas) el motivo es el 24, y [si el archivo es de otro](caso:abrir-lo-de-otro), el 13. El −1 es el mismo, así que quien no mira `errno` no puede distinguirlos.',
          'Aun mirándolo hay sorpresas. Con la tabla llena, abrir un archivo que no existe da también el 24, porque el núcleo busca primero la fila y después el archivo.',
        ],
      },
      {
        titulo: 'La misma llamada y dos respuestas',
        parrafos: [
          '`hola` y su hijo ejecutan el mismo `wait`. [A `hola` le llega un 7](caso:esperar-al-hijo), el número del hijo que ha recogido, y al hijo un −1, porque no tiene ninguno.',
        ],
      },
    ],
  },

  frontera: {
    apartados: [
      {
        parrafos: [
          'El cristal del dibujo es un bit. En las tablas con las que se traducen las direcciones, cada página lleva uno que dice si la puede usar un programa corriente,{xv6 §3.1, p. 33} y el procesador lo mira en todos los accesos sin que el núcleo tenga que estar delante.',
          'Lo que se guarda detrás es [la ficha](ficha), donde pone lo que el programa puede hacer y lo que no. Si la tuviera a su alcance, con escribir un 0 en la tarjeta del [dueño](ficha/dueno) se convertiría en el administrador. [Cuando lo intenta](caso:tocar-su-ficha), el procesador no llega a escribir, avisa al núcleo y el programa se cierra.',
        ],
      },
      {
        titulo: 'Tres veces al otro lado',
        parrafos: [
          'Para pasar hay que pedirlo, con una llamada al sistema. Desde que empezó `main`, `hola` lo ha hecho tres veces, una para [saber qué hay detrás del 1](caso:el-viaje-de-la-palabra) y dos para [conseguir el montón](caso:pedir-mas-memoria). Ninguna de las tres era para escribir la palabra.',
        ],
      },
      {
        titulo: 'Desde el otro lado sí se ve',
        parrafos: [
          'El núcleo puede leer la memoria del programa, y le hace falta. Cuando llegue el `write` tendrá que sacar los cinco bytes del búfer, y lo único que le dan es una dirección. Antes de usarla comprueba que sea de `hola`.{xv6 §4.4, p. 48} Si no lo hiciera, bastaría con darle la dirección de la ficha para que la copiara él mismo en un archivo.',
        ],
      },
      {
        titulo: 'De los demás programas lo separan las tablas',
        parrafos: [
          'Este bit protege al núcleo, y no impide que `hola` lea la memoria de otro programa. De eso se encargan [sus tablas](ficha/tablas), en las que la memoria de los demás ni aparece. Están en [la ficha](ficha), con todo lo que el núcleo sabe de él.',
        ],
      },
    ],
  },

  ficha: {
    apartados: [
      {
        parrafos: [
          'El núcleo no se acuerda de `hola` por haberlo tenido delante hace un momento. Todo lo que sabe de él está aquí, y cada vez que `hola` le pide algo empieza por venir a mirar.',
        ],
      },
      {
        titulo: 'Quién es, por dónde iba y qué tiene',
        parrafos: [
          'Tres tarjetas dicen quién es, y son [su número](ficha/numero), [su padre](ficha/padre) y [su dueño](ficha/dueno). Otras tres sirven para dejarlo a medias y seguir luego, [el estado](ficha/estado), [el sitio para los registros](ficha/registros-guardados) y [las tablas de su memoria](ficha/tablas). Las demás dicen en qué [carpeta](ficha/carpeta) trabaja, hasta dónde llegan [sus límites](ficha/limites), qué [avisos](ficha/senales) le han llegado y [qué tiene abierto](ficha/descriptores).',
        ],
      },
      {
        titulo: 'Llega la primera y se va la última',
        parrafos: [
          '[Al crear un proceso](caso:lo-que-copia-fork) se empieza por buscarle una ficha. [Cuando termina](caso:esperar-al-hijo) se sueltan la memoria y los archivos, y ella se queda, porque tiene apuntado cómo acabó y su padre todavía no lo ha leído. Lo que enseña `ps` son fichas, y por eso salen también procesos que ya han terminado.',
        ],
      },
      {
        titulo: 'Dos páginas y media por proceso',
        parrafos: [
          'La ficha de Linux mide 9920 bytes, sin contar lo que cuelga de ella, como las tablas. En un ordenador con cuatrocientos procesos son 9920 × 400, casi cuatro megas solo para llevar la cuenta de quién hay.',
          'La tarjeta que más se consulta es la de [las tablas](ficha/tablas), porque el procesador las necesita en cada acceso a la memoria.',
        ],
      },
    ],
  },

  'ficha/numero': {
    apartados: [
      {
        parrafos: [
          'Los números se dan por orden. `hola` es el 6 porque el anterior fue el 5, y [su hijo será el 7](caso:lo-que-copia-fork) si nadie crea otro proceso entre medias. En un ordenador con cosas en marcha suele haber alguien, y los números saltan. Tres programas lanzados aquí uno detrás de otro fueron el 1 066 046, el 1 066 061 y el 1 066 072.',
        ],
      },
      {
        titulo: 'Para hablar de él desde fuera',
        parrafos: [
          'Otros programas lo nombran con este número. [`kill -USR1 6`](caso:con-un-manejador) le manda una señal desde otra terminal, y `cat /proc/6/status` enseña lo que el núcleo quiera contar. Saberse el número no da ningún permiso, porque antes de hacer caso el núcleo compara [los dueños](ficha/dueno).',
        ],
      },
      {
        titulo: 'El número se vuelve a usar',
        parrafos: [
          'Cuando el 6 acabe y su [padre](ficha/padre) lo recoja, el número quedará libre, y algún día lo llevará un programa que no tendrá nada que ver. Aquí no pasan de 4 194 304, así que tarda. Pero un programa que apunta un número en un archivo, y semanas después le manda una señal, puede estar cerrando al que no era.',
        ],
      },
    ],
  },

  'ficha/padre': {
    apartados: [
      {
        parrafos: [
          'Escribes `./hola > salida.txt` y la terminal tarda un momento en devolverte el `$`. El que te hace esperar es `bash`, que ha creado este proceso y está parado en un `wait` hasta que acabe. Con un `&` al final de la orden no espera, y puedes escribir otra mientras `hola` sigue.',
        ],
      },
      {
        titulo: 'A quién avisar',
        parrafos: [
          'El núcleo necesita saber quién es para el día en que `hola` termine. Tendrá que despertar a alguien y guardarle el código de salida, y ese alguien solo puede ser el padre, porque `wait` recoge a los hijos de quien la llama y a nadie más.{xv6 §1.1, p. 12} El código espera en [la ficha](ficha), con [el estado](ficha/estado) en `Z`.',
        ],
      },
      {
        titulo: 'Otro padre para el que se queda solo',
        parrafos: [
          'Si es el padre el que acaba primero, [el núcleo escribe aquí otro número](caso:se-queda-sin-padre), el 1 si ningún otro se ha ofrecido. El 1 está siempre en marcha y llama a `wait` una y otra vez.{xv6 §9.4, p. 85} Sin ese cambio, la ficha del hijo se quedaría ocupando sitio al terminar, a la espera de alguien que ya no existe.',
        ],
      },
      {
        titulo: 'Tirando del hilo se llega al 1',
        parrafos: [
          'Cada programa en marcha tiene un padre, menos el 1, así que siguiendo esta tarjeta de ficha en ficha se acaba siempre en él. `pstree -ps $$` te enseña el camino desde tu terminal, que suele pasar por el programa de la ventana y por el que lleva tu sesión.',
        ],
      },
    ],
  },

  'ficha/estado': {
    apartados: [
      {
        parrafos: [
          'Es una letra, y quien más la mira es el planificador, la parte del núcleo que reparte los turnos. Solo elige entre los que están en `R`, y en los demás ni se fija.',
        ],
      },
      {
        titulo: 'Quién cambia la letra',
        parrafos: [
          'A veces la cambia el propio programa, sin pretenderlo. [`hola` llama a `wait`](caso:esperar-al-hijo), el hijo no ha acabado y el núcleo lo pasa a `S`. De ahí no puede salir solo, porque no está ejecutando nada, y lo saca lo que estaba esperando, que aquí es el final del 7.',
          'La `T` la ponen otros, por ejemplo [quien pulsa Control-Z](caso:ctrl-z), y la `Z` es la última, la del que ha terminado y no ha recogido nadie.{estado «State»}',
        ],
      },
      {
        titulo: 'La misma letra para el que corre y el que espera turno',
        parrafos: [
          '[Cuando le quitan el turno](caso:le-quitan-el-turno), la `R` no cambia, y con ella sola no se sabe si está corriendo o esperando. El dibujo lo escribe debajo.',
        ],
      },
      {
        titulo: 'Esperar sin gastar',
        parrafos: [
          'Un programa en `S` no gasta procesador. El que, en vez de dormirse, pregunta en bucle si ya ha llegado lo que espera se queda siempre en `R`, y se lleva turno tras turno para no hacer nada. En un portátil se oye en el ventilador.',
          'Lo que hace falta para volver a ponerlo en marcha está en [la tarjeta de al lado](ficha/registros-guardados).',
        ],
      },
    ],
  },

  'ficha/registros-guardados': {
    apartados: [
      {
        parrafos: [
          'Mientras `hola` tiene el procesador, los tres huecos están vacíos en el dibujo. En la memoria del núcleo siguen puestos los números de la última vez, pero están pasados de fecha, porque los buenos son [los del procesador](registros).',
        ],
      },
      {
        titulo: 'Cualquier instante es bueno',
        parrafos: [
          '[El reloj](caso:le-quitan-el-turno) no espera a que acabe una línea de C. Puede llegar con una suma a medio camino, el primer número ya en un registro y el segundo todavía en la memoria, y da igual, porque se guardan todos y al volver se sigue por la instrucción que tocaba.',
          'También se guardan cuando es `hola` quien entra en el núcleo a pedir algo. El núcleo corre en el mismo procesador y va a usar los mismos registros, así que lo primero que hace es ponerlos a salvo. xv6 es para otro procesador, que tiene el doble, y guarda 32, uno detrás de otro.{xv6 §4.2, p. 46}',
        ],
      },
      {
        titulo: 'La memoria no hay que guardarla',
        parrafos: [
          'Los registros ocupan unos miles de bytes como mucho, y la memoria de `hola`, 2776 KiB. Copiarla a otro sitio en cada cambio de turno y traerla de vuelta en el siguiente sería un trabajo enorme, y no hace falta, porque se queda donde está y lo que se cambia son [las tablas](ficha/tablas).',
        ],
      },
      {
        titulo: 'Hay otra copia que sí está a su alcance',
        parrafos: [
          'Cuando llega [una señal](caso:con-un-manejador) se hace otra copia parecida, y esa se deja en [la pila](memoria/pila) del programa. Allí `hola` la puede leer y hasta cambiar, y cuando la función del aviso acaba, el núcleo pone en el procesador lo que encuentre, salvo lo que un programa no podría cambiar por su cuenta.',
        ],
      },
    ],
  },

  'ficha/tablas': {
    apartados: [
      {
        parrafos: [
          'Las direcciones que usa `hola` no dicen en qué sitio de los chips está cada cosa. Eso lo dicen estas tablas, que tienen una línea por cada página de 4096 bytes con el número de la página de memoria que le ha tocado.',
          'Pon que su página 100 está en la 7. La dirección 409 605 es 100 × 4096 + 5, es decir, el byte 5 de la página 100, y acaba en 7 × 4096 + 5, que es la 28 677. Esa cuenta la hace el procesador en cada acceso. El núcleo solo rellena las líneas.',
        ],
      },
      {
        titulo: 'Cambiar de proceso es cambiar de tablas',
        parrafos: [
          'El procesador sabe qué tablas tiene que usar porque su dirección está en un registro que solo puede tocar el núcleo. [Al darle el turno a otro](caso:le-quitan-el-turno) se cambia ese registro, y con eso la misma dirección lleva a la memoria del otro sin haber copiado nada.',
        ],
      },
      {
        titulo: 'Líneas en blanco',
        parrafos: [
          '[Cuando crece el montón](caso:pedir-mas-memoria) el núcleo no rellena nada. Apunta aparte que esas direcciones ya valen, y espera. La primera vez que `hola` escribe en una, el procesador se encuentra la línea en blanco y entra en el núcleo, que mira sus apuntes, pone una página y hace que la instrucción se repita. Si la dirección no estuviera apuntada, el mismo viaje acabaría con el programa cerrado.',
        ],
      },
      {
        titulo: '52 KiB en vez de 256 GiB',
        parrafos: [
          'En x86-64 un programa puede usar 128 TiB de direcciones,{abi §3.3.2, p. 30} que son 34 359 738 368 páginas. Con 8 bytes por línea harían falta 256 GiB de tablas, más memoria de la que tiene casi cualquier ordenador, y por eso se guardan en forma de árbol, donde lo vacío no ocupa. Las de `hola` son 52 KiB.',
          'Las tablas cambian cuando `hola` pide algo. [Las señales](ficha/senales) le llegan de fuera, sin que haya pedido nada.',
        ],
      },
    ],
  },

  'ficha/dueno': {
    apartados: [
      {
        parrafos: [
          'El núcleo no sabe cómo te llamas. A cada persona que usa el ordenador le corresponde un número, y la que ha lanzado `hola` es la 1000. El nombre solo aparece en `/etc/passwd`, un archivo de texto que lo empareja con el número, y la orden `id` dice cuál es el tuyo.',
        ],
      },
      {
        titulo: 'Se compara al abrir',
        parrafos: [
          'Los archivos también tienen un número de dueño, y permisos distintos para él, para su grupo y para los demás. [Cuando `hola` pide `/etc/shadow`](caso:abrir-lo-de-otro), donde se guarda con qué comprobar las contraseñas, el núcleo ve que el archivo es del 0, que `hola` es del 1000 y que a los demás no se les deja nada, y contesta que no.',
          'Una vez abierto ya no se vuelve a mirar. Un programa puede abrir algo siendo el 0, ponerse después un número cualquiera y seguir usándolo.',
        ],
      },
      {
        titulo: 'Quién lo lanza y con qué permisos corre',
        parrafos: [
          'El dueño está apuntado cuatro veces, y aquí importan dos, el de quien ha lanzado el programa y el que se usa para comparar.{estado «Uid, Gid»} Casi siempre son iguales. En [`passwd`](caso:abrir-lo-de-otro), el programa con el que se cambia la contraseña, el primero es el tuyo y el segundo es 0, porque tiene que escribir en un archivo que tú no puedes ni leer. El primero le hace falta para no dejarte cambiar la de otro.',
          'Junto a esto va otra manera de poner freno, que es [cuánto puede gastar](ficha/limites).',
        ],
      },
    ],
  },

  'ficha/limites': {
    apartados: [
      {
        parrafos: [
          'Un programa que abre archivos en un bucle y se olvida de cerrarlos acabaría dejando sin sitio a los demás. Para que un error así lo pague solo quien lo ha cometido hay un tope por cada cosa que se puede gastar. La tarjeta enseña dos, 1024 filas en la tabla de lo abierto y 8 MiB de pila, y hay otros para la memoria, el tiempo de procesador o el número de procesos.{limites «DESCRIPTION»}',
        ],
      },
      {
        titulo: 'A quién se le dice que no',
        parrafos: [
          '[Cuando la tabla se llena](caso:no-caben-mas) hay una llamada esperando respuesta, así que `open` devuelve −1 y el programa puede cerrar algo y volver a probar.',
          '[La pila](caso:la-pila-se-llena) crece sola, sin que nadie la pida. Al pasarse no hay llamada a la que devolverle un −1, y lo único que puede hacer el núcleo es mandar una [señal](ficha/senales), la 11, que de serie acaba con el programa.{limites «DESCRIPTION»}',
        ],
      },
      {
        titulo: 'Se pone antes de lanzar',
        parrafos: [
          'A `hola` no le ha puesto estos topes nadie en particular. Los ha heredado de `bash`, igual que [la carpeta](ficha/carpeta) o [el dueño](ficha/dueno), así que para limitar un programa que no has escrito tú basta con bajar el de `bash` con `ulimit` y lanzarlo después.',
        ],
      },
    ],
  },

  'ficha/senales': {
    apartados: [
      {
        parrafos: [
          'En el dibujo hay veinte casillas, una por señal, y Linux tiene 64. Una señal es un aviso que lleva un número y nada más. La 2 llega cuando alguien pulsa Control-C, la 11 cuando el programa usa una dirección que no es suya y la 20 con Control-Z.{senales «Standard signals»}',
        ],
      },
      {
        titulo: 'Se enciende ahora y se mira después',
        parrafos: [
          'Mandar una señal es encender una casilla, y el que la manda no espera a nada. `hola` puede estar sin el turno, o en mitad de una llamada. El núcleo mira las casillas [cuando va a devolverle el procesador](caso:ctrl-c), porque en ese momento puede hacerle seguir por otro sitio.',
          'Se ven en `/proc/6/status`, en la línea `ShdPnd`, que son 64 bits escritos en hexadecimal. Con la 2 pendiente acaba en `2`, que es el segundo bit, y con la 2 y la 10 acaba en `202`.',
        ],
      },
      {
        titulo: 'El programa puede pedir otra cosa',
        parrafos: [
          'La ficha guarda también qué hacer cuando llegue cada una. Si el programa no ha dicho nada vale lo que venga de serie, que para la 2 es acabar y para la 20, [quedarse parado](caso:ctrl-z). Con casi todas puede pedir que no se le haga caso, o dejar preparada [una función suya](caso:con-un-manejador) para que se ejecute cuando llegue. Las dos que no lo admiten son la 9 y la 19.{senales «Signal dispositions» y «Standard signals»}',
        ],
      },
      {
        titulo: 'Control-C se lleva la palabra',
        parrafos: [
          'El programa que acaba por una señal no pasa por `exit`, y nadie vacía [el búfer](memoria/monton/bufer). [La palabra se pierde](caso:ctrl-c) aunque `printf` volviera hace rato. Quien quiera guardar lo que tiene a medias ha de pedir antes que con la 2 se ejecute una función suya.',
          'Queda la tarjeta más larga, [la de lo que tiene abierto](ficha/descriptores).',
        ],
      },
    ],
  },

  'ficha/carpeta': {
    apartados: [
      {
        parrafos: [
          '`salida.txt` es solo la mitad de un nombre. Como no empieza por una barra, se busca a partir de esta carpeta, y si aquí pone `/tmp` el archivo es `/tmp/salida.txt`.{xv6 §1.4, p. 17} Con `/etc/hosts` se empieza desde arriba del todo, y esta tarjeta ni se mira.',
        ],
      },
      {
        titulo: 'Es donde estabas tú',
        parrafos: [
          'Al escribir la orden, `hola` ha heredado la carpeta de `bash`, la que tuvieras en ese momento, y da lo mismo dónde esté guardado el programa. De ahí sale un error muy corriente. Un programa abre `datos.txt`, funciona cuando lo lanzas desde su carpeta y deja de encontrarlo cuando lo lanzas desde otra.',
        ],
      },
      {
        titulo: 'Solo cuenta mientras se busca',
        parrafos: [
          '[El hijo se cambia de carpeta](caso:cambiar-de-carpeta) y sigue escribiendo en el mismo `salida.txt`, porque ya estaba [abierto](archivo-abierto). La diferencia aparece con lo que busque a partir de entonces. A [un programa cargado encima](caso:lo-que-tira-exec) le pasa igual, y empieza a buscar donde lo hacía `hola`.',
        ],
      },
      {
        titulo: 'Una carpeta borrada',
        parrafos: [
          'El núcleo guarda aquí la carpeta y no su ruta, y eso se nota si alguien la borra con el programa en marcha. `getcwd`, la llamada con la que un programa pregunta dónde está, falla, y crear un archivo también, aunque en lo que ya estaba abierto se sigue escribiendo sin problema. En `/proc/6/cwd` aparece la ruta antigua con `(deleted)` detrás. El `pwd` de `bash` no se entera, porque contesta con la que tenía apuntada.',
        ],
      },
    ],
  },

  'ficha/descriptores': {
    apartados: [
      {
        parrafos: [
          'Cuando llegue la hora de escribir, `hola` no dirá `salida.txt`. Dirá que en el 1, y el núcleo vendrá a la fila 1 y seguirá el hilo que sale de ella. Ese número solo significa algo en esta tabla, y el 1 de otro programa puede llevar a cualquier otro sitio.',
        ],
      },
      {
        titulo: 'Puedes mirar la de cualquier programa tuyo',
        parrafos: [
          '`ls -l /proc/6/fd` enseña una línea por fila y adónde lleva. En este instante serían tres, con [la entrada](ficha/descriptores/0) y [los errores](ficha/descriptores/2) en la terminal y [la salida](ficha/descriptores/1) en el archivo. [Se preparó así](caso:como-llego-aqui) antes de que `hola` empezara.',
        ],
      },
      {
        titulo: 'El hueco más bajo',
        parrafos: [
          'Lo que se abre va a la primera fila libre, y al cerrarlo la fila queda libre para lo siguiente.{xv6 §1.2, p. 14} Eso se presta a un error difícil de ver. Un trozo del programa cierra el 4, otro abre un archivo y le dan [el mismo 4](caso:no-caben-mas). Si el primero se olvida de que lo había cerrado y escribe en él, no falla nada, y lo que escribe acaba en el archivo del otro.',
        ],
      },
      {
        titulo: 'Mil veinticuatro filas dan para poco',
        parrafos: [
          'A un programa corriente le sobran casi todas. Un servidor gasta una por cada cliente conectado, y con las tres primeras ocupadas y otra para escuchar le quedan 1020 antes de llegar al [tope](ficha/limites).',
          'Las filas 0 y 2 llevan [a la terminal](terminal-abierta).',
        ],
      },
    ],
  },

  'ficha/descriptores/0': {
    apartados: [
      {
        parrafos: [
          '`hola` no lee nada y aun así tiene esta fila puesta, porque la recibió con las demás. Un programa que leyera de ella recibiría lo que escribieras en [la terminal](terminal-abierta), línea a línea, y mientras no escribieras nada se quedaría esperando.',
        ],
      },
      {
        titulo: 'Un hueco que se llena con lo que no debe',
        parrafos: [
          '[Cerrar la entrada antes de arrancar](caso:sin-entrada) parece una manera limpia de decir que no hay nada que leer. Pero el primer archivo que abra el programa se quedará con el 0, y a partir de ahí cualquier función que lea de la entrada estará leyendo ese archivo sin saberlo. El intérprete de xv6 lo evita comprobando al arrancar que tiene abiertas las tres primeras filas.{xv6 §1.2, p. 13}',
          'Cuando de verdad no hay nada que leer se escribe `./hola < /dev/null`. Ese archivo contesta siempre que ya se ha llegado al final, y la fila queda ocupada.',
        ],
      },
    ],
  },

  'ficha/descriptores/1': {
    apartados: [
      {
        parrafos: [
          'En el código de `hola` no aparece `salida.txt`. El programa escribe en el 1, y es esta fila la que lleva al [archivo](archivo-abierto), porque [alguien la cambió](caso:como-llego-aqui) antes de que `hola` empezara.',
        ],
      },
      {
        titulo: 'Hay programas que miran antes de escribir',
        parrafos: [
          'Un programa puede preguntar qué hay aquí y portarse de una manera o de otra. `ls` pone los nombres en columnas si la salida es una terminal, y uno por línea si no lo es. Compáralo escribiendo `ls` y después `ls | cat`.',
          'En `hola` la pregunta la hace [la biblioteca](memoria/biblioteca), y de lo que le contesten depende cuándo sale la palabra. [Con la terminal en esta fila](caso:con-la-pantalla) saldría antes de que `printf` volviera.',
        ],
      },
      {
        titulo: 'Sin nada detrás',
        parrafos: [
          '`./hola >&-` cierra esta fila antes de arrancar. `printf` guarda la palabra como siempre, el `write` del final recibe la respuesta de que esa fila no existe, y el programa acaba con un 0. No ha salido nada en ninguna parte y nadie se ha quejado.',
        ],
      },
    ],
  },

  'ficha/descriptores/2': {
    apartados: [
      {
        parrafos: [
          'Con `> salida.txt` ha cambiado la fila 1, y esta sigue llevando a [la terminal](terminal-abierta). Para eso hay dos salidas. Si `hola` tiene que quejarse de algo mientras su resultado va a un archivo, la queja la ves tú y el archivo queda limpio.',
        ],
      },
      {
        titulo: 'Los errores no esperan',
        parrafos: [
          'La norma de C no deja que [lo que se escribe aquí](caso:un-mensaje-de-error) espere a llenar un búfer,{c §7.23.3, párr. 7} y se agradece cuando algo va mal. Si el programa se estrella justo después, el mensaje ya está en la pantalla, mientras que lo impreso con `printf` se pierde con él. A cambio se ve todo desordenado. En el caso del dibujo, la palabra se imprimió primero y el error sale antes.',
        ],
      },
      {
        titulo: 'El 2, adonde lleve el 1 ahora',
        parrafos: [
          '`2>&1` copia en esta fila [lo que haya en la 1 en ese momento](caso:el-orden-importa), y lo que se olvida es lo de «en ese momento». Escrito delante de `> salida.txt`, la 1 todavía lleva a la terminal.',
          'Abrir el archivo dos veces, con `> todo.txt 2> todo.txt`, tampoco sirve. Cada fila tendría [su propia posición](archivo-abierto/posicion) y las dos empezarían en el 0. Si por una sale `salida` y después por la otra `error`, en el archivo queda `error` y el salto de línea que le sobra a la primera.',
        ],
      },
    ],
  },

  'terminal-abierta': {
    apartados: [
      {
        parrafos: [
          'Las filas [0](ficha/descriptores/0) y [2](ficha/descriptores/2) acaban en el mismo sitio. Para el núcleo la terminal es una cosa más que se abre, se lee y se escribe, y la abrió el programa que te enseña la ventana. `bash` la recibió de él y `hola` la ha recibido de `bash`, así que ninguno de los dos ha tenido que abrir nada.',
        ],
      },
      {
        titulo: 'Delante hay una persona',
        parrafos: [
          'Al otro lado de un archivo no espera nadie, y al otro lado de la terminal estás tú. [La biblioteca lo tiene en cuenta](caso:con-la-pantalla) y enseña cada línea en cuanto está completa. También se nota al leer. Lo que tecleas se queda en el núcleo hasta que pulsas Intro, y por eso puedes borrar antes de que el programa vea nada.{xv6 §6.1, p. 57}',
        ],
      },
      {
        titulo: 'A `hola` no le llega ningún Control-C',
        parrafos: [
          '[Control-C](caso:ctrl-c) y [Control-Z](caso:ctrl-z) no se guardan con las demás teclas. El núcleo las reconoce y, en vez de dárselas al programa, manda [una señal](ficha/senales) a los procesos que estén usando la terminal en ese momento.{senales «Standard signals»} Por eso funcionan con un programa que no lee nunca el teclado, y si lo que has lanzado es `ls | wc`, les llega a los dos.',
        ],
      },
      {
        titulo: 'Si cierras la ventana',
        parrafos: [
          'Con la ventana desaparece la terminal, y a los programas que quedaran en ella les llega otra señal, la 1, `SIGHUP`, que de serie los cierra.{senales «Standard signals»}',
          'La fila 1 lleva a otro sitio, [a `salida.txt`](archivo-abierto).',
        ],
      },
    ],
  },

  'archivo-abierto': {
    apartados: [
      {
        parrafos: [
          'Entre la fila 1 y el archivo hay una ficha más, y es fácil pasarla por alto porque casi nadie la nombra. La crea `open` y guarda lo que es de esta apertura, que es si se va a leer o a escribir, [por qué byte se va](archivo-abierto/posicion) y cuántas filas llevan a ella.{xv6 §10.13, p. 101}',
          'Linux la enseña en `/proc/6/fdinfo/1`, donde pone `pos: 0` y `flags: 0100001`. El 1 del final quiere decir que se abrió solo para escribir.',
        ],
      },
      {
        titulo: 'Una para los dos o una para cada uno',
        parrafos: [
          '[`fork` no copia esta ficha](caso:lo-que-copia-fork). Las filas de los dos procesos llevan a ella, y la posición es de ambos.{fork «DESCRIPTION»} [Si el hijo abre el archivo por su cuenta](caso:cada-uno-abre) hay dos fichas con dos posiciones, las dos en el 0, y lo que escribe el segundo tapa lo del primero.',
        ],
      },
      {
        titulo: 'Un archivo borrado que sigue ahí',
        parrafos: [
          'Una vez abierto no se vuelven a mirar ni la carpeta, ni el nombre, ni los permisos. [El hijo puede irse a otra carpeta](caso:cambiar-de-carpeta) y sigue escribiendo aquí. Y si alguien borra `salida.txt`, desaparece el nombre y `hola` ni se entera, porque el archivo no se libera hasta que se cierra la última fila que lleva a él.{xv6 §1.4, p. 18}',
          'De ahí viene un misterio frecuente en los servidores. Se borra un archivo enorme y el disco sigue igual de lleno, porque algún programa lo tiene abierto todavía.',
          'El hilo que sale de esta ficha acaba en [el archivo](archivo).',
        ],
      },
    ],
  },

  'archivo-abierto/posicion': {
    apartados: [
      {
        parrafos: [
          '`write` no dice en qué sitio quiere escribir. Empieza en el byte que marque este número y al acabar lo deja detrás del último que ha escrito, de manera que dos seguidos quedan uno a continuación del otro. Con [las mil palabras](caso:mil-veces) va del 0 al 4096, y de ahí al 5000.',
        ],
      },
      {
        titulo: 'El próximo byte se puede elegir',
        parrafos: [
          'Con `lseek` un programa pone aquí el número que quiera. Si lo lleva al 1 000 000 en un archivo vacío y escribe un byte, el archivo pasa a medir 1 000 001 bytes. Al leer lo de en medio salen ceros, aunque en el disco solo se hayan gastado 4096 bytes.{tlpi §4.7, p. 83}',
        ],
      },
      {
        titulo: 'El tamaño es del archivo y la posición no',
        parrafos: [
          '[Si el padre y el hijo abren por separado](caso:cada-uno-abre), cada uno tiene la suya, y el segundo empieza en el 0 aunque en [el archivo](archivo) haya ya cinco bytes.',
          'Con `>>` no ocurre. El archivo se abre entonces de manera que el núcleo lleva la posición al final antes de cada `write`,{tlpi §4.3.1, p. 74} y los dos procesos pueden abrirlo por separado sin taparse. De la primera forma quedan 5 bytes y de la segunda, 10.',
        ],
      },
    ],
  },

  archivo: {
    apartados: [
      {
        parrafos: [
          'Existe y mide cero bytes. Lo creó [el intérprete al abrirlo](caso:como-llego-aqui), antes de cargar `hola`, así que una orden mal escrita también deja su archivo. Con `esto-no-existe > vacio.txt` sale un error, y al lado aparece `vacio.txt` sin nada dentro.',
        ],
      },
      {
        titulo: 'Lo que no sabe de sí mismo',
        parrafos: [
          'De un archivo se apunta cuánto mide, de quién es y en qué bloques del disco está. Por dónde va cada programa está en [otra ficha](archivo-abierto), y el nombre, en la carpeta, porque un mismo archivo puede tener varios.{xv6 §1.4, p. 17}',
        ],
      },
      {
        titulo: 'Diez, cinco o cero',
        parrafos: [
          'El mismo programa puede dejar aquí tamaños distintos, y con el número se adivina lo que ha pasado. Con 10 bytes, [los dos procesos han escrito por la misma ficha](caso:lo-que-copia-fork). Con 5, [cada uno abrió el archivo](caso:cada-uno-abre) y el segundo tapó al primero, o no llegó a haber hijo. Con 0, [una señal](caso:ctrl-c) lo cerró antes de vaciar el búfer.',
        ],
      },
      {
        titulo: 'Bytes, y no líneas',
        parrafos: [
          '[Con mil palabras](caso:mil-veces) hay un rato en el que acaba en una `h` suelta. Dónde se corta cada `write` lo decide el tamaño del búfer y no el final de una línea, así que otro programa que lea el archivo en ese momento se encuentra media palabra.',
          'Para que lleguen hasta aquí los 10 bytes hace falta otro proceso, y [su sitio](hijo) todavía está vacío.',
        ],
      },
    ],
  },

  hijo: {
    apartados: [
      {
        parrafos: [
          'Este lado está vacío porque el 7 no ha nacido. `fork` es lo siguiente que va a hacer `hola`, y cuando vuelva habrá aquí otro proceso completo, con su ficha, [sus registros](hijo/registros), [su memoria](hijo/memoria) y [su tabla](hijo/descriptores).',
          '[En el dibujo](caso:lo-que-copia-fork) se copian uno detrás de otro para que se vean. El orden de verdad cambia de un núcleo a otro, y desde fuera da igual, porque el hijo no empieza a correr hasta que está entero.',
        ],
      },
      {
        titulo: 'Puede que no nazca',
        parrafos: [
          'Si ya hay demasiados procesos, `fork` devuelve −1 y no hay hijo.{fork «ERRORS»} Se puede ver sin llenar la máquina, con `(ulimit -u 1; exec ./hola > salida.txt)`. El tope cuenta todos los procesos de tu usuario, y puesto sin más en la terminal dejaría a `bash` sin poder lanzar nada. Los paréntesis abren otro `bash`, que es quien se lo queda, y con `exec` ese `bash` se convierte en `hola` sin crear ningún proceso, así que el único `fork` que falla es el del programa.',
          'En `salida.txt` queda una sola línea, porque no ha habido copia. `hola` no mira lo que le han contestado y acaba con un 0.',
        ],
      },
      {
        titulo: 'Dos líneas iguales',
        parrafos: [
          'Mirando `salida.txt` no se sabe cuál ha escrito cada uno. En este programa la del hijo va siempre delante, porque [el padre lo espera](caso:esperar-al-hijo). [Sin el `wait`](caso:se-queda-sin-padre) no lo ha fijado nadie, y si acaba antes el padre, el hijo se queda con otro, que recogerá su código cuando termine.',
          'La que sale repetida viene en [la memoria](hijo/memoria).',
        ],
      },
    ],
  },

  'hijo/registros': {
    apartados: [
      {
        parrafos: [
          'Salvo el de `rax`, los números son los de su padre. `rip` dice que lo siguiente es `wait`, `rsp` marca la misma dirección de la pila y en `rax`, donde el padre tendrá un 7, hay un 0.',
        ],
      },
      {
        titulo: 'El hijo no empieza por el principio',
        parrafos: [
          'Lo primero que se piensa es que repite el programa desde `main`. Si fuera así, `printf` se ejecutaría dos veces y en la terminal saldrían dos palabras, y [sale una](caso:con-la-pantalla). El hijo [aparece a la vuelta de `fork`](caso:lo-que-copia-fork) sin haber ejecutado nada de lo de arriba, y lo que sabe de ello es lo que se ha encontrado escrito en [la memoria](hijo/memoria).',
        ],
      },
      {
        titulo: 'Iguales solo un instante',
        parrafos: [
          'La llamada siguiente es la misma para los dos, [`wait`](caso:esperar-al-hijo), y ya les deja números distintos, un 7 al padre y un −1 al hijo. Que `rsp` valga lo mismo en ambos no estorba, porque cada uno traduce la dirección con sus tablas.',
        ],
      },
    ],
  },

  'hijo/memoria': {
    apartados: [
      {
        parrafos: [
          'La segunda palabra sale de aquí. No la ha impreso nadie. Estaba en el búfer del padre, y [al copiar la memoria](caso:lo-que-copia-fork) se ha copiado con todo lo demás.',
        ],
      },
      {
        titulo: 'En las mismas direcciones',
        parrafos: [
          'La copia tiene que quedar donde estaba el original. La memoria está llena de direcciones guardadas, como la que le dice a la biblioteca dónde empieza el búfer, y se copian tal cual. Si en el hijo el búfer estuviera en otro sitio habría que buscarlas todas y corregirlas, y no hay manera de distinguir una dirección de un número cualquiera.',
        ],
      },
      {
        titulo: 'Una copia que no se nota',
        parrafos: [
          'Cuando la salida es la terminal, `fork` copia el búfer igual que aquí. Pero ya se había vaciado en el salto de línea, y [el hijo recibe uno sin nada pendiente](caso:con-la-pantalla).',
        ],
      },
      {
        titulo: 'Lo que pasaría sin copiarla',
        parrafos: [
          'Con una sola memoria para los dos, el primero en acabar vaciaría el único búfer que hay, al otro no le quedaría nada y saldría una línea. También podría cualquiera de los dos cambiarle las variables al otro en mitad de una cuenta.',
          'Lo que sí comparten está al final de [los hilos de su tabla](hijo/descriptores).',
        ],
      },
    ],
  },

  'hijo/descriptores': {
    apartados: [
      {
        parrafos: [
          'Los números se copian, y lo que hay al final de los hilos no. La fila 1 del hijo lleva a [la misma ficha](archivo-abierto) de `salida.txt` que la del padre, con una sola [posición](archivo-abierto/posicion).',
        ],
      },
      {
        titulo: 'Hacen falta las dos cosas',
        parrafos: [
          'Ya se puede seguir el camino entero de [las dos líneas](caso:lo-que-copia-fork). La palabra esperaba en [el búfer](memoria/monton/bufer), dentro de la memoria, y `fork` la copió. El hijo escribe la suya desde el 0 y deja la posición en el 5, y el padre escribe la otra desde ahí. Si la posición se hubiera copiado también, el padre habría empezado en el 0, y con los mismos dos `write` [una habría tapado a la otra](caso:cada-uno-abre).',
        ],
      },
      {
        titulo: 'Para qué se comparte',
        parrafos: [
          'En `(date; ls) > todo.txt` trabajan dos programas, uno después de otro, y los nombres caen detrás de la fecha sin que ninguno sepa del otro.{xv6 §1.2, p. 15} Si cada uno empezara en el 0, `ls` borraría la fecha al escribir encima.',
          'Prueba ahora a [quitar el `wait`](caso:se-queda-sin-padre) y mira en qué orden acaban los dos.',
        ],
      },
    ],
  },
};
