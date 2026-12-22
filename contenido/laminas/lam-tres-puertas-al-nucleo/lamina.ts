import type { Lamina } from '#dominio/anatomia/lamina.ts';

/** El núcleo es xv6 y el procesador, un RISC-V. Los nombres de las funciones son los de su código. */
const xv6 = (lugar: string) => ({ recurso: '03-libro-2025-xv6-riscv-rev5', lugar });
const riscv = (lugar: string) => ({ recurso: '03-especificacion-2021-riscv-priv', lugar });

const lamina: Lamina = {
  id: 'lam-tres-puertas-al-nucleo',
  titulo: 'Tres motivos para entrar en el núcleo y una sola puerta',
  pregunta:
    'Si una petición, un fallo y una interrupción entran en xv6 por la misma dirección, ¿cómo sabe el núcleo qué ha pasado y dónde tiene que volver?',
  omite: [
    'Solo dibuja lo que ocurre cuando el procesador estaba ejecutando un programa. Si estaba ya dentro del núcleo, `stvec` lleva a otra rutina, `kernelvec`, que guarda los registros en la pila.',
    'No dibuja la pila del núcleo ni `satp`, el registro que dice qué mapa de memoria se usa. `uservec` pone los del núcleo al entrar, y `userret`, el mapa del programa al salir.',
    'Hay un procesador. Con varios, cada uno tiene sus propios registros y pueden estar todos entrando a la vez.',
    'Las interrupciones del reloj y del disco se dibujan juntas en `devintr`. Con la del reloj, `usertrap` puede además darle el procesador a otro programa.',
  ],
  fuentes: [xv6('cap. 4, págs. 43 a 49'), riscv('§4.1, tabla 4.2')],
  piezas: [
    {
      id: 'programa',
      padre: null,
      nombre: 'Tu programa',
      ingles: 'user code',
      categoria: 'implementacion',
      queEs: 'Las instrucciones que se estaban ejecutando, en modo usuario, cuando ocurre algo.',
      porQue:
        'El procesador solo tiene un sitio por el que va. Para que trabaje el núcleo, el programa tiene que quedarse a medias.',
      termino: 'modo-privilegiado',
      cita: xv6('§4.2, pág. 45'),
    },
    {
      id: 'peticion',
      padre: 'programa',
      nombre: 'Una petición',
      ingles: 'system call',
      categoria: 'implementacion',
      queEs:
        'La instrucción `ecall`. El programa entra porque quiere y ha dejado en `a7` el número de lo que pide.',
      porQue: 'Es la única manera que tiene un programa de pedir algo al núcleo.',
      sinElla: 'El programa podría calcular, y nada más. No podría leer, escribir ni terminar.',
      detalle: [
        'Al volver tiene que seguir en la instrucción de después. Si volviera a `ecall`, repetiría la petición para siempre.',
      ],
      termino: 'llamada-al-sistema',
      cita: xv6('§4.3, pág. 47'),
    },
    {
      id: 'fallo',
      padre: 'programa',
      nombre: 'Un fallo',
      ingles: 'exception',
      categoria: 'implementacion',
      queEs: 'Una instrucción que no se puede acabar, como leer una dirección que el programa no tiene.',
      porQue: 'El procesador no puede seguir como si nada ni sabe qué hacer. Le pregunta al núcleo.',
      sinElla: 'Una lectura imposible tendría que devolver cualquier cosa, y el programa seguiría con ella.',
      detalle: [
        'Hay fallos con arreglo. Un programa puede pedirle memoria a xv6 sin que se la dé todavía, con la opción `SBRK_LAZY`. La primera vez que la toca hay un fallo, el núcleo pone la página y la misma instrucción se repite, esta vez con éxito.',
        'Si el núcleo no puede arreglarlo, cierra el programa.',
      ],
      termino: 'excepcion-del-procesador',
      cita: xv6('§4.2, pág. 46'),
    },
    {
      id: 'cualquiera',
      padre: 'programa',
      nombre: 'Una suma cualquiera',
      categoria: 'ilustracion',
      queEs: 'Una instrucción que no pide nada y no falla. Está aquí porque le ha tocado.',
      porQue: 'Una interrupción llega entre dos instrucciones, sean las que sean.',
      detalle: [
        'Este programa no puede notar nada al volver. No esperaba perder el procesador, así que todos sus registros tienen que estar como los dejó.',
      ],
      cita: xv6('cap. 4, pág. 43'),
    },
    {
      id: 'aparatos',
      padre: null,
      nombre: 'Los aparatos',
      ingles: 'devices',
      categoria: 'implementacion',
      queEs: 'Lo que está fuera del procesador y puede avisarle de que ha pasado algo.',
      porQue: 'Un disco tarda mucho en contestar, y mientras tanto el procesador puede estar con otra cosa.',
      cita: xv6('cap. 4, pág. 43'),
    },
    {
      id: 'reloj',
      padre: 'aparatos',
      nombre: 'El reloj',
      ingles: 'timer',
      categoria: 'implementacion',
      queEs: 'Interrumpe cada cierto tiempo, haga lo que haga el programa.',
      porQue: 'Un programa que diera vueltas sin pedir nada se quedaría el procesador para siempre.',
      sinElla: 'El núcleo solo volvería a trabajar cuando el programa quisiera o se equivocara.',
      cifras: [
        {
          nombre: 'Lo que deja en scause',
          valor: '5, con el bit de interrupción a 1',
          categoria: 'norma',
          cita: riscv('§4.1.8, tabla 4.2'),
        },
      ],
      capitulo: 'nucleo-y-privilegios',
    },
    {
      id: 'disco',
      padre: 'aparatos',
      nombre: 'El disco',
      ingles: 'disk',
      categoria: 'implementacion',
      queEs: 'Interrumpe cuando ha terminado de leer o de escribir lo que se le había encargado.',
      porQue: 'La otra opción es preguntarle una y otra vez si ha acabado.',
      detalle: [
        'El programa interrumpido casi nunca es el que espera el dato. Ese está parado, y el procesador lo tenía otro.',
      ],
      cifras: [
        {
          nombre: 'Lo que deja en scause',
          valor: '9, con el bit de interrupción a 1',
          categoria: 'norma',
          cita: riscv('§4.1.8, tabla 4.2'),
        },
      ],
      cita: xv6('cap. 4, pág. 43'),
    },
    {
      id: 'procesador',
      padre: null,
      nombre: 'Los registros del salto',
      ingles: 'control registers',
      categoria: 'norma',
      queEs:
        'Los registros que intervienen al entrar. Un programa cambia `pc` cada vez que salta. Los otros cinco no puede leerlos ni escribirlos.',
      porQue: 'El salto lo da el procesador solo, sin ejecutar ninguna instrucción que lo explique.',
      detalle: [
        'Aquí caben las respuestas a tres preguntas: por dónde iba el programa, en qué nivel estaba y qué ha pasado. Guardar los registros y cambiar de pila y de mapa ya son instrucciones de `uservec`.',
        'Hay un juego de estos registros por procesador, y no uno por programa. Lo que apunta una entrada lo pisa la siguiente.',
      ],
      termino: 'trampa',
      cita: xv6('§4.1, págs. 44 y 45'),
    },
    {
      id: 'pc',
      padre: 'procesador',
      nombre: 'pc',
      ingles: 'program counter',
      categoria: 'norma',
      queEs: 'La dirección de la instrucción que se ejecuta. Cambiar este número es saltar.',
      porQue: 'Sin él, el procesador no sabría cuál es la siguiente.',
      sinElla: 'No habría manera de seguir ningún programa.',
      cita: xv6('§4.1, pág. 44'),
    },
    {
      id: 'stvec',
      padre: 'procesador',
      nombre: 'stvec',
      ingles: 'trap vector',
      categoria: 'norma',
      queEs:
        'La dirección de la puerta. El núcleo la escribe y el procesador salta a ella siempre que hay que entrar.',
      porQue:
        'Si el programa eligiera dónde se entra, podría caer detrás de las comprobaciones del núcleo, con todos los permisos.',
      sinElla: 'El procesador sabría que tiene que entrar en el núcleo y no sabría dónde está.',
      cita: xv6('§4.1, págs. 44 y 45'),
    },
    {
      id: 'sepc',
      padre: 'procesador',
      nombre: 'sepc',
      ingles: 'exception program counter',
      categoria: 'norma',
      queEs: 'Una copia de `pc`, hecha justo antes del salto. Es la dirección de vuelta.',
      porQue: 'El salto pisa `pc`, y con él se perdería por dónde iba el programa.',
      sinElla: 'Se podría entrar en el núcleo y no volver.',
      detalle: [
        'En una petición y en un fallo apunta a la instrucción que los ha provocado. En una interrupción, a la que iba a ejecutarse.',
        'Para un fallo arreglado es justo lo que hace falta, porque hay que repetirla. Para una petición hay que sumarle 4.',
        'Dura poco aquí. Si otro programa entra en el núcleo, su dirección se escribe encima, y por eso `usertrap` guarda la de este en el trapframe nada más empezar.',
      ],
      cita: riscv('§4.1.7, pág. 69'),
    },
    {
      id: 'scause',
      padre: 'procesador',
      nombre: 'scause',
      ingles: 'supervisor cause',
      categoria: 'norma',
      queEs: 'Un número que dice el motivo. Su bit más alto vale 1 si ha sido una interrupción.',
      porQue: 'La puerta es la misma para todos, así que el motivo tiene que ir escrito en otro sitio.',
      sinElla: 'El núcleo no podría distinguir a quien pide algo de quien se ha equivocado.',
      cifras: [
        { nombre: 'Una petición', valor: '8', categoria: 'norma', cita: riscv('§4.1.8, tabla 4.2') },
        {
          nombre: 'Un fallo al leer',
          valor: '13',
          categoria: 'norma',
          matiz: 'si la página no está o no se puede leer',
          cita: riscv('§4.1.8, tabla 4.2'),
        },
        {
          nombre: 'Un fallo al escribir',
          valor: '15',
          categoria: 'norma',
          matiz: 'si la página no está o no se puede escribir',
          cita: riscv('§4.1.8, tabla 4.2'),
        },
      ],
      cita: riscv('§4.1.8, pág. 70'),
    },
    {
      id: 'sstatus',
      padre: 'procesador',
      nombre: 'sstatus',
      ingles: 'supervisor status',
      categoria: 'norma',
      queEs: 'Varios bits sueltos. Aquí importan dos: de qué nivel se venía y si se admiten interrupciones.',
      porQue:
        'Al volver hay que recuperar el nivel de antes. Y mientras el núcleo guarda los registros, otra interrupción los pisaría.',
      sinElla: 'El núcleo no sabría si a quien ha interrumpido es un programa o él mismo.',
      detalle: [
        'El bit `SIE` se apaga al entrar. Vale para el núcleo. Mientras corre un programa, el procesador no lo mira, y las interrupciones entran aunque esté apagado.',
        'El bit `SPP` guarda el nivel de antes, y `sret` lo usa para volver a él. Antes de salir, `prepare_return` lo pone a 0, que es el nivel de los programas.',
      ],
      cita: riscv('§4.1.1'),
    },
    {
      id: 'sscratch',
      padre: 'procesador',
      nombre: 'sscratch',
      ingles: 'scratch register',
      categoria: 'norma',
      queEs: 'Un registro que el procesador no usa para nada. Está para que el núcleo deje algo un momento.',
      porQue:
        'Copiar `a1` a la memoria pide tener la dirección en otro registro, y en todos hay algo del programa. Dejando `a0` aquí queda uno libre.',
      sinElla: 'La primera instrucción del núcleo ya estropearía un registro del programa.',
      cita: xv6('§4.2, pág. 46'),
    },
    {
      id: 'nucleo',
      padre: null,
      nombre: 'El núcleo de xv6',
      ingles: 'kernel',
      categoria: 'implementacion',
      queEs: 'El código que se ejecuta con todos los permisos desde que se entra hasta que se vuelve.',
      porQue: 'Solo él puede tocar los aparatos y la memoria de todos.',
      termino: 'nucleo-del-sistema-operativo',
      cita: xv6('cap. 4, pág. 43'),
    },
    {
      id: 'trampolin',
      padre: 'nucleo',
      nombre: 'El trampolín',
      ingles: 'trampoline',
      categoria: 'implementacion',
      queEs: 'Una página de código que está en el mismo sitio del mapa del programa y del mapa del núcleo.',
      porQue:
        'El procesador no cambia de mapa al entrar. La puerta tiene que verse con el del programa, y seguir en su sitio cuando se ponga el del núcleo.',
      sinElla: 'La instrucción de después del cambio de mapa estaría en otra parte, o en ninguna.',
      cifras: [
        {
          nombre: 'Su dirección',
          valor: '0x3ffffff000',
          categoria: 'implementacion',
          matiz: 'la última página del espacio de direcciones',
          cita: xv6('§4.2, pág. 46'),
        },
      ],
      cita: xv6('§4.2, pág. 46'),
    },
    {
      id: 'uservec',
      padre: 'trampolin',
      nombre: 'uservec',
      categoria: 'implementacion',
      queEs:
        'Lo primero que se ejecuta. Guarda los registros del programa, pone la pila y el mapa del núcleo y salta a `usertrap`.',
      porQue: 'Nada de lo que viene después puede tocar un registro hasta que estén todos a salvo.',
      sinElla: 'Cualquier función del núcleo borraría lo que el programa tenía a medias.',
      detalle: [
        'Está en ensamblador porque en C no se puede decidir qué registros se tocan.',
        'La pila del núcleo la saca del trapframe. La del programa no le sirve, porque puede estar llena o apuntar a cualquier sitio.',
      ],
      cita: xv6('§4.2, págs. 46 y 47'),
    },
    {
      id: 'userret',
      padre: 'trampolin',
      nombre: 'userret',
      categoria: 'implementacion',
      queEs: 'Lo último. Vuelve al mapa del programa, repone sus registros y ejecuta `sret`.',
      porQue: '`sret` baja de nivel y salta a `sepc` a la vez, igual que se subió y se saltó al entrar.',
      sinElla: 'El programa seguiría con los registros que hubiera dejado el núcleo.',
      cita: xv6('§4.2, pág. 47'),
    },
    {
      id: 'trapframe',
      padre: 'nucleo',
      nombre: 'El trapframe',
      ingles: 'trapframe',
      categoria: 'implementacion',
      queEs:
        'Una página por proceso. Mientras trabaja el núcleo guarda los 31 registros del programa y, en una casilla aparte, su dirección de vuelta.',
      porQue:
        'El núcleo va a usar esos mismos registros. Y si entre medias entra otro programa, el procesador pisa `sepc` con la dirección de vuelta del otro.',
      sinElla: 'El programa volvería con los registros del núcleo y quizá a la dirección de otro.',
      detalle: [
        'RISC-V tiene 32 registros, y el libro de xv6 dice que se guardan los 32. En el código son 31, porque `x0` vale siempre cero.',
        'La respuesta a una petición se escribe aquí, en el hueco de `a0`. Cuando se reponen los registros, el programa la encuentra donde C deja lo que devuelve una función.',
        'Lleva además cuatro datos del núcleo, que `uservec` necesita nada más entrar: su pila, su mapa, la dirección de `usertrap` y el número del procesador.',
      ],
      cifras: [
        {
          nombre: 'Su dirección en el mapa del programa',
          valor: '0x3fffffe000',
          categoria: 'implementacion',
          matiz: 'una página por debajo del trampolín',
          cita: xv6('§4.2, pág. 46'),
        },
      ],
      cita: xv6('§4.2, pág. 46'),
    },
    {
      id: 'usertrap',
      padre: 'nucleo',
      nombre: 'usertrap',
      categoria: 'implementacion',
      queEs:
        'La función en C que pone a salvo la dirección de vuelta, mira el motivo y llama a quien le toca.',
      porQue:
        'Las tres entradas comparten todo lo de antes y todo lo de después. Solo esta parte es distinta.',
      sinElla: 'Haría falta repetir la entrada y la salida para cada motivo.',
      cita: xv6('§4.2, pág. 46'),
    },
    {
      id: 'syscall',
      padre: 'nucleo',
      nombre: 'syscall',
      categoria: 'implementacion',
      queEs: 'Saca del trapframe el número de la petición y lo usa para elegir una función de una tabla.',
      porQue: 'El programa dice qué quiere y nunca dónde está el código que lo hace.',
      detalle: [
        'Antes de llamarla, `usertrap` le suma 4 a la dirección de vuelta que ha guardado en el trapframe.',
      ],
      termino: 'llamada-al-sistema',
      cita: xv6('§4.3, pág. 47'),
    },
    {
      id: 'vmfault',
      padre: 'nucleo',
      nombre: 'vmfault',
      categoria: 'implementacion',
      queEs:
        'Mira si la dirección que ha fallado es de memoria que el programa pidió con `SBRK_LAZY` y, si lo es, se la da.',
      porQue:
        'Un programa no siempre sabe cuánta memoria va a usar. Así puede pedir para el peor caso, y solo se gasta la que toca.',
      detalle: ['No cambia la dirección de vuelta. La instrucción tiene que repetirse.'],
      cita: xv6('§5.1, págs. 51 y 52'),
    },
    {
      id: 'devintr',
      padre: 'nucleo',
      nombre: 'devintr',
      categoria: 'implementacion',
      queEs: 'Mira si ha sido un aparato y cuál. Si lo ha sido, lo atiende.',
      porQue: 'Los programas no pueden tocar los aparatos, que son de todos.',
      detalle: [
        'El bit de interrupción de `scause` lo mira ella. Si vale 0, contesta que no ha sido ningún aparato y `usertrap` sigue buscando.',
        'No cambia la dirección de vuelta. El programa sigue en la instrucción que le tocaba.',
      ],
      cita: xv6('§4.2, pág. 46'),
    },
    {
      id: 'cierre',
      padre: 'nucleo',
      nombre: 'Cerrar el programa',
      ingles: 'kill',
      categoria: 'implementacion',
      queEs: 'Lo que se hace si el motivo no es ninguno de los anteriores o el fallo no tiene arreglo.',
      porQue: 'Repetir la instrucción daría el mismo fallo, y saltársela sería inventarse un resultado.',
      detalle: ['Es el único camino de la lámina que no vuelve.'],
      cita: xv6('§4.2, pág. 46'),
    },
    {
      id: 'preparar-vuelta',
      padre: 'nucleo',
      nombre: 'prepare_return',
      categoria: 'implementacion',
      queEs:
        'Deja `stvec` y el trapframe listos para la próxima entrada y vuelve a poner en `sepc` la dirección de vuelta.',
      porQue:
        'Dentro del núcleo `stvec` llevaba a otra rutina. Quien salga tiene que dejar la puerta como estaba.',
      sinElla: 'La siguiente entrada caería en la rutina que atiende al propio núcleo.',
      cita: xv6('§4.2, págs. 46 y 47'),
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'peticion',
      hacia: 'scause',
      explicacion: '`ecall` deja en `scause` un 8.',
    },
    {
      tipo: 'alimenta',
      desde: 'fallo',
      hacia: 'scause',
      explicacion: 'Una lectura imposible deja un 13, y una escritura, un 15.',
    },
    {
      tipo: 'alimenta',
      desde: 'reloj',
      hacia: 'scause',
      explicacion: 'Deja un 5 y pone a 1 el bit que dice que ha sido una interrupción.',
    },
    {
      tipo: 'alimenta',
      desde: 'disco',
      hacia: 'scause',
      explicacion: 'Deja un 9 y pone a 1 el bit que dice que ha sido una interrupción.',
    },
    {
      tipo: 'precede',
      desde: 'reloj',
      hacia: 'cualquiera',
      explicacion:
        'El aviso se atiende antes de empezar la suma, que espera a que el núcleo devuelva el procesador.',
    },
    {
      tipo: 'copia',
      desde: 'sepc',
      hacia: 'pc',
      explicacion: 'El procesador apunta por dónde iba el programa justo antes de saltar.',
    },
    {
      tipo: 'alimenta',
      desde: 'stvec',
      hacia: 'pc',
      explicacion: 'El salto consiste en copiar aquí la dirección que puso el núcleo.',
    },
    {
      tipo: 'apunta',
      desde: 'stvec',
      hacia: 'uservec',
      explicacion: 'Es la dirección de su primera instrucción, dentro del trampolín.',
    },
    {
      tipo: 'necesita',
      desde: 'programa',
      hacia: 'pc',
      explicacion: 'Se ejecuta la instrucción a la que apunta, y nada más.',
    },
    {
      tipo: 'necesita',
      desde: 'uservec',
      hacia: 'stvec',
      explicacion: 'Nadie la llama. Solo se llega a ella porque su dirección está en `stvec`.',
    },
    {
      tipo: 'necesita',
      desde: 'uservec',
      hacia: 'sscratch',
      explicacion: 'Deja ahí `a0` para tener un registro libre con el que empezar.',
    },
    {
      tipo: 'necesita',
      desde: 'uservec',
      hacia: 'trapframe',
      explicacion: 'Escribe en él los 31 registros del programa y saca de él la pila y el mapa del núcleo.',
    },
    {
      tipo: 'necesita',
      desde: 'userret',
      hacia: 'trapframe',
      explicacion: 'Lee de él los registros que tiene que reponer.',
    },
    {
      tipo: 'necesita',
      desde: 'userret',
      hacia: 'sepc',
      explicacion: '`sret` salta a la dirección que haya en él.',
    },
    {
      tipo: 'necesita',
      desde: 'userret',
      hacia: 'sstatus',
      explicacion: '`sret` baja al nivel que diga `SPP`.',
    },
    {
      tipo: 'precede',
      desde: 'uservec',
      hacia: 'usertrap',
      explicacion:
        'Con los registros a salvo, y la pila y el mapa del núcleo puestos, ya se puede ejecutar C.',
    },
    {
      tipo: 'necesita',
      desde: 'usertrap',
      hacia: 'uservec',
      explicacion: 'Está escrita en C. Usaría los registros del programa sin haberlos guardado nadie.',
    },
    {
      tipo: 'copia',
      desde: 'trapframe',
      hacia: 'sepc',
      explicacion: 'Lo primero que hace `usertrap` es copiar `sepc` aquí, antes de que otra entrada lo pise.',
    },
    {
      tipo: 'alimenta',
      desde: 'usertrap',
      hacia: 'trapframe',
      explicacion: 'Guarda la dirección de vuelta. Si era una petición, le suma 4 ahí mismo.',
    },
    {
      tipo: 'necesita',
      desde: 'usertrap',
      hacia: 'scause',
      explicacion: 'Lee el motivo para saber a quién llamar.',
    },
    {
      tipo: 'controla',
      desde: 'usertrap',
      hacia: 'syscall',
      explicacion: 'La llama si `scause` vale 8.',
    },
    {
      tipo: 'controla',
      desde: 'usertrap',
      hacia: 'vmfault',
      explicacion: 'La llama si no ha sido un aparato y el motivo es un 13 o un 15.',
    },
    {
      tipo: 'controla',
      desde: 'usertrap',
      hacia: 'devintr',
      explicacion: 'La llama siempre que el motivo no sea un 8, y ella contesta si ha sido un aparato.',
    },
    {
      tipo: 'controla',
      desde: 'usertrap',
      hacia: 'cierre',
      explicacion: 'Con cualquier otro motivo, el programa se acaba aquí.',
    },
    {
      tipo: 'necesita',
      desde: 'syscall',
      hacia: 'usertrap',
      explicacion: 'Solo la llama ella, cuando ya ha visto el 8.',
    },
    {
      tipo: 'controla',
      desde: 'usertrap',
      hacia: 'preparar-vuelta',
      explicacion: 'La llama al acabar, sea cual sea el motivo, si el programa sigue vivo.',
    },
    {
      tipo: 'alimenta',
      desde: 'syscall',
      hacia: 'trapframe',
      explicacion: 'Escribe la respuesta en el hueco de `a0`.',
    },
    {
      tipo: 'alimenta',
      desde: 'preparar-vuelta',
      hacia: 'sepc',
      explicacion: 'Vuelve a poner en él la dirección de vuelta de este programa.',
    },
    {
      tipo: 'necesita',
      desde: 'preparar-vuelta',
      hacia: 'trapframe',
      explicacion: 'De él saca la dirección de vuelta, y en él deja lo que `uservec` buscará la próxima vez.',
    },
    {
      tipo: 'alimenta',
      desde: 'preparar-vuelta',
      hacia: 'sstatus',
      explicacion: 'Pone `SPP` a 0, para que `sret` baje al nivel de los programas.',
    },
    {
      tipo: 'alimenta',
      desde: 'preparar-vuelta',
      hacia: 'stvec',
      explicacion: 'Vuelve a apuntarlo a `uservec`.',
    },
    {
      tipo: 'precede',
      desde: 'preparar-vuelta',
      hacia: 'userret',
      explicacion: 'Lo que queda ya solo puede hacerse desde el trampolín.',
    },
  ],
  recorridos: [
    {
      id: 'una-peticion',
      titulo: 'El programa pide algo',
      pasos: [
        { pieza: 'peticion', texto: 'El programa ejecuta `ecall`, con el número de lo que quiere en `a7`.' },
        { pieza: 'sepc', texto: 'El procesador apunta la dirección de esa misma `ecall`.' },
        { pieza: 'scause', texto: 'Y el motivo, un 8.' },
        {
          pieza: 'sstatus',
          texto: 'En `SPP` apunta que venía de un programa. Apaga `SIE` y sube de nivel.',
        },
        { pieza: 'stvec', texto: 'Y salta a la dirección que hay aquí. Todo eso lo hace de una vez.' },
        { pieza: 'uservec', texto: 'Guarda los registros del programa y pone la pila y el mapa del núcleo.' },
        { pieza: 'usertrap', texto: 'Lee el motivo. Es un 8, así que es una petición.' },
        {
          pieza: 'trapframe',
          texto: 'La dirección de vuelta se guarda aquí, junto a los registros, y se le suman 4.',
        },
        {
          pieza: 'syscall',
          texto: 'Busca el número en su tabla, llama a la función y deja la respuesta en el hueco de `a0`.',
        },
        {
          pieza: 'preparar-vuelta',
          texto: 'La puerta queda lista, y la dirección de vuelta, otra vez en `sepc`.',
        },
        {
          pieza: 'userret',
          texto:
            'Repone los registros, y `sret` devuelve el procesador a la instrucción de después de `ecall`.',
        },
      ],
    },
    {
      id: 'un-fallo-con-arreglo',
      titulo: 'El programa toca una página que aún no tiene',
      pasos: [
        {
          pieza: 'fallo',
          texto:
            'Lee una dirección de memoria que pidió con `SBRK_LAZY` y que el núcleo todavía no le ha dado.',
        },
        { pieza: 'sepc', texto: 'El procesador apunta la dirección de la lectura.' },
        { pieza: 'scause', texto: 'El motivo es un 13.' },
        { pieza: 'uservec', texto: 'La puerta es la misma, y los registros se guardan igual.' },
        {
          pieza: 'usertrap',
          texto:
            'Guarda la dirección de vuelta sin sumarle nada. Mira el motivo, que es un 13, y llama a `vmfault`.',
        },
        { pieza: 'vmfault', texto: 'Busca una página libre y la pone donde el programa la esperaba.' },
        {
          pieza: 'userret',
          texto:
            'Se vuelve a la misma lectura, que se repite entera y ahora encuentra algo. El programa no lo nota.',
        },
      ],
    },
    {
      id: 'un-fallo-sin-arreglo',
      titulo: 'El programa lee donde no debe',
      pasos: [
        { pieza: 'fallo', texto: 'Lee una dirección que nunca ha sido suya.' },
        { pieza: 'scause', texto: 'El motivo vuelve a ser un 13. El procesador no sabe si tiene arreglo.' },
        { pieza: 'usertrap', texto: 'Llama a `vmfault`, que lo comprueba y contesta que no.' },
        { pieza: 'cierre', texto: 'El núcleo cierra el programa. Esta vez no hay vuelta.' },
      ],
    },
    {
      id: 'una-interrupcion',
      titulo: 'Salta el reloj',
      pasos: [
        {
          pieza: 'cualquiera',
          texto: 'El programa va por una suma. No ha pedido nada ni ha hecho nada mal.',
        },
        { pieza: 'reloj', texto: 'El reloj avisa. El procesador lo atiende antes de empezar la suma.' },
        { pieza: 'sepc', texto: 'Apunta la dirección de la suma, que aún no se ha hecho.' },
        { pieza: 'scause', texto: 'El motivo es un 5, con el bit de interrupción a 1.' },
        { pieza: 'uservec', texto: 'Se entra por la misma puerta.' },
        {
          pieza: 'usertrap',
          texto: 'Guarda la dirección de vuelta. No es un 8, así que pregunta si ha sido un aparato.',
        },
        {
          pieza: 'devintr',
          texto: 'Ha sido el reloj, así que el núcleo puede darle ahora el procesador a otro programa.',
        },
        {
          pieza: 'trapframe',
          texto:
            'Cuando el otro entre en el núcleo pisará `sepc`. La dirección de este sigue aquí, porque cada proceso tiene su trapframe.',
        },
        {
          pieza: 'preparar-vuelta',
          texto: 'Antes o después le vuelve a tocar, y su dirección vuelve a `sepc`.',
        },
        {
          pieza: 'userret',
          texto: 'Se hace la suma, con todos los registros como estaban.',
        },
      ],
    },
  ],
};

export default lamina;
