import type { Lamina } from '#dominio/anatomia/lamina.ts';

const XV6 = '03-libro-2025-xv6-riscv-rev5';
const FORK = '03-especificacion-2025-man-man2_fork';
const EXEC = '03-especificacion-2025-man-man2_execve';
const SENALES = '03-especificacion-2025-man-man7_signal';
const ESTADO = '03-especificacion-2025-man-man5_proc_pid_status';
const LIMITES = '03-especificacion-2025-man-man2_getrlimit';
const NORMA_DE_C = '04-especificacion-2024-wg14-c23-n3220';

const lamina: Lamina = {
  id: 'lam-anatomia-de-un-proceso',
  titulo: 'El proceso hola, un instante antes de fork',
  pregunta: '¿Dónde está la palabra cuando `printf` ya ha vuelto y el archivo sigue vacío?',
  omite: [
    'Los tamaños no están a escala. El búfer son 4096 bytes y la biblioteca de C pasa de dos millones.',
    'En la memoria faltan el cargador, unas páginas pequeñas que pone el núcleo y, debajo de `main`, las dos funciones de la biblioteca que la han llamado.',
    'La pila crece en el dibujo hacia delante. En la memoria crece hacia las direcciones bajas.',
    'La ficha junta lo que en Linux está repartido en varios `struct`. De la del hijo se ven seis de las nueve tarjetas, y de las 64 señales, veinte.',
    'De los registros se dibujan tres. En x86-64 hay dieciséis de uso general, el de la instrucción siguiente, el de las banderas y los vectoriales.',
    'Hay un solo procesador, para que se vea el cambio de turno. Con dos, el padre y el hijo podrían estar en marcha a la vez.',
  ],
  fuentes: [
    { recurso: XV6, lugar: '§1.1 a §1.4, §2.5, §2.7, §3.1, §4.2, §4.4, §6.1, §9.4 y §10.13' },
    { recurso: '03-paper-1974-ritchie-unix-1974', lugar: '§5, pág. 370' },
    { recurso: FORK, lugar: '«DESCRIPTION» y «ERRORS»' },
    { recurso: EXEC, lugar: '«Effect on process attributes»' },
    {
      recurso: SENALES,
      lugar: '«Signal dispositions», «Execution of signal handlers» y «Standard signals»',
    },
    { recurso: ESTADO, lugar: '«State» y «Uid, Gid»' },
    { recurso: LIMITES, lugar: '«DESCRIPTION»' },
    { recurso: '03-especificacion-2025-man-man2_brk', lugar: '«DESCRIPTION»' },
    { recurso: '04-especificacion-2025-man3-mallopt', lugar: '«M_TOP_PAD»' },
    { recurso: NORMA_DE_C, lugar: '§5.1.2.3.4, §7.23.3 y §7.24.4.4' },
    {
      recurso: 'system-v-2025-amd64-psabi',
      lugar: '§3.2.2, págs. 22 y 23, §3.3.2, pág. 30, y apéndice A.2.1, pág. 146',
    },
    { recurso: '03-libro-2010-tlpi-04', lugar: '§4.3.1, pág. 74, y §4.7, pág. 83' },
  ],
  piezas: [
    {
      id: 'memoria',
      padre: null,
      nombre: 'Su memoria',
      ingles: 'address space',
      categoria: 'implementacion',
      queEs: 'Todo lo que el programa puede leer y escribir por su cuenta, sin pedir permiso.',
      porQue: 'Si dos programas usaran la misma, un error en uno estropearía el otro.',
      sinElla: 'No hay instrucciones que ejecutar ni sitio donde dejar un resultado.',
      capitulo: 'memoria-virtual',
    },
    {
      id: 'memoria/instrucciones',
      padre: 'memoria',
      nombre: 'Las instrucciones de `hola`',
      categoria: 'implementacion',
      queEs: 'El programa, traído del archivo ejecutable. Las de `main` son una docena.',
      porQue: 'El procesador solo ejecuta lo que está en la memoria.',
      detalle: [
        'De la palabra repetida no hay aquí ningún rastro. Las tres llamadas son a `puts`, a `fork` y a `wait`, porque el compilador cambia por `puts` un `printf` que no tiene nada que rellenar y acaba en salto de línea.',
      ],
      capitulo: 'del-archivo-al-proceso',
    },
    {
      id: 'memoria/monton',
      padre: 'memoria',
      nombre: 'El montón',
      ingles: 'heap',
      categoria: 'implementacion',
      queEs: 'La zona de donde salen los trozos que da `malloc`.',
      porQue: 'No todo lo que hace falta guardar se sabe al compilar.',
      capitulo: 'pedir-y-devolver-memoria',
    },
    {
      id: 'memoria/monton/bufer',
      padre: 'memoria/monton',
      nombre: 'El búfer de la salida',
      ingles: 'buffer',
      categoria: 'implementacion',
      queEs: 'Un array donde la biblioteca junta lo que se va imprimiendo. Dentro está `hola`, sin escribir.',
      porQue: 'Cada `write` es un viaje al núcleo. Salen más baratos si van llenos.',
      sinElla: 'Cada `printf` iría derecho al archivo, y la palabra saldría una sola vez.',
      cifras: [
        {
          nombre: 'Lo que cabe',
          valor: '4096 bytes',
          categoria: 'observacion',
          matiz: 'glibc 2.43, con la salida en un archivo',
        },
        {
          nombre: 'Lo que hay ahora',
          valor: '5 bytes',
          categoria: 'observacion',
          matiz: 'las cuatro letras y el salto de línea',
        },
      ],
      cita: { recurso: NORMA_DE_C, lugar: '§7.23.3, párrs. 3 y 7' },
    },
    {
      id: 'memoria/biblioteca',
      padre: 'memoria',
      nombre: 'La biblioteca de C',
      categoria: 'implementacion',
      queEs: 'El código de `printf`, `fork`, `exit` y las demás, con sus propias variables.',
      porQue: 'Con ella, `hola.c` dice qué quiere imprimir y no cómo se le pide a este núcleo.',
      sinElla: '`hola` no tendría a quién llamar.',
      termino: 'biblioteca-estandar',
    },
    {
      id: 'memoria/pila',
      padre: 'memoria',
      nombre: 'La pila',
      ingles: 'stack',
      categoria: 'implementacion',
      queEs: 'Las llamadas que están a medias, una encima de otra, con sus variables locales.',
      porQue: 'Al terminar `fork` hay que saber a qué punto de `main` se vuelve.',
      termino: 'pila',
    },
    {
      id: 'registros',
      padre: null,
      nombre: 'Los registros',
      categoria: 'implementacion',
      queEs: 'Los números con los que trabaja el procesador. Mientras a `hola` le dure el turno, son suyos.',
      porQue: 'Las cuentas se hacen aquí. La memoria queda demasiado lejos para cada paso.',
      termino: 'registro',
    },
    {
      id: 'registros/siguiente',
      padre: 'registros',
      nombre: 'La siguiente instrucción',
      ingles: 'instruction pointer',
      categoria: 'implementacion',
      queEs: 'La dirección de lo próximo que se va a ejecutar. Ahora mismo, la llamada a `fork`.',
      porQue: 'Con copiar este número, el hijo aparece en el mismo punto que su padre.',
      termino: 'contador-de-programa',
    },
    {
      id: 'registros/cima',
      padre: 'registros',
      nombre: 'La cima de la pila',
      categoria: 'implementacion',
      queEs: 'La dirección del último dato que se ha apilado.',
      porQue: 'La pila crece y mengua con cada llamada, y alguien tiene que llevar la cuenta.',
      termino: 'puntero-de-pila',
    },
    {
      id: 'registros/resultado',
      padre: 'registros',
      nombre: 'Lo que ha devuelto',
      categoria: 'implementacion',
      queEs: 'El valor que deja en `rax` la última función al volver. Ahora hay un 5, de `printf`.',
      porQue: 'Quien llama tiene que saber cómo ha ido, y un registro es lo más rápido.',
    },
    {
      id: 'frontera',
      padre: null,
      nombre: 'La frontera',
      categoria: 'implementacion',
      queEs: 'Hasta aquí llega el programa. Lo del otro lado está en la memoria del núcleo.',
      porQue:
        'En la ficha está escrito lo que el programa tiene prohibido. Si pudiera cambiarla, no habría nada prohibido.',
      sinElla: 'Al programa le bastaría con escribir un 0 en el hueco del dueño para ser `root`.',
      termino: 'modo-privilegiado',
      capitulo: 'nucleo-y-privilegios',
      cita: { recurso: XV6, lugar: '§2.7' },
    },
    {
      id: 'ficha',
      padre: null,
      nombre: 'La ficha',
      ingles: 'process control block',
      categoria: 'implementacion',
      queEs: 'Lo que el núcleo apunta de este proceso.',
      porQue: 'El procesador se reparte, y hay que poder parar un programa y seguirlo más tarde.',
      sinElla: 'El núcleo no sabría que `hola` existe.',
      cita: { recurso: XV6, lugar: '§2.5, págs. 26 y 27' },
    },
    {
      id: 'ficha/numero',
      padre: 'ficha',
      nombre: 'Su número',
      ingles: 'PID',
      categoria: 'implementacion',
      queEs: 'Con este número lo nombran los demás programas.',
      porQue: 'A un programa no se le puede dar la dirección de una ficha del núcleo.',
    },
    {
      id: 'ficha/padre',
      padre: 'ficha',
      nombre: 'Su padre',
      categoria: 'implementacion',
      queEs: 'La ficha del proceso que lo creó, aquí el intérprete de órdenes.',
      porQue: 'Alguien tiene que recoger el código de salida.',
    },
    {
      id: 'ficha/estado',
      padre: 'ficha',
      nombre: 'Su estado',
      categoria: 'implementacion',
      queEs: 'Si está en marcha, listo, bloqueado o zombi.',
      porQue: 'El planificador solo reparte turnos entre los que pueden aprovecharlos.',
      capitulo: 'planificacion',
      cita: { recurso: ESTADO, lugar: '«State»' },
    },
    {
      id: 'ficha/registros-guardados',
      padre: 'ficha',
      nombre: 'Sitio para los registros',
      categoria: 'implementacion',
      queEs: 'Aquí se copian los registros cada vez que el programa deja el procesador.',
      porQue: 'El siguiente va a usar los mismos, y borraría lo que hubiera.',
      sinElla: 'Al devolverle el turno no se sabría por dónde iba.',
      capitulo: 'hilos',
    },
    {
      id: 'ficha/tablas',
      padre: 'ficha',
      nombre: 'Dónde está su memoria',
      categoria: 'implementacion',
      queEs: 'Las tablas que dicen en qué página física está cada página del programa.',
      porQue: 'Las direcciones que usa el programa son solo suyas, y hay que traducirlas en cada acceso.',
      capitulo: 'traducir-direcciones',
    },
    {
      id: 'ficha/dueno',
      padre: 'ficha',
      nombre: 'De quién es',
      categoria: 'implementacion',
      queEs: 'El usuario y el grupo, reales y efectivos.',
      porQue: 'Es lo que se compara con los permisos cada vez que abre algo.',
      cita: { recurso: ESTADO, lugar: '«Uid, Gid»' },
    },
    {
      id: 'ficha/limites',
      padre: 'ficha',
      nombre: 'Cuánto puede gastar',
      categoria: 'implementacion',
      queEs: 'Un tope para cada recurso.',
      porQue: 'Un programa con un error podría dejar sin memoria o sin procesos a todos los demás.',
      cita: { recurso: LIMITES, lugar: '«DESCRIPTION»' },
    },
    {
      id: 'ficha/senales',
      padre: 'ficha',
      nombre: 'Sus señales',
      categoria: 'implementacion',
      queEs: 'Un bit por cada señal pendiente, y qué hacer cuando llegue cada una.',
      porQue: 'Una señal llega cuando el proceso está a otra cosa, y tiene que esperar en algún sitio.',
      termino: 'senal',
      cita: { recurso: SENALES, lugar: '«Signal dispositions»' },
    },
    {
      id: 'ficha/carpeta',
      padre: 'ficha',
      nombre: 'Su carpeta',
      categoria: 'implementacion',
      queEs: 'Por dónde se empieza a buscar un nombre que no lleva una barra delante.',
      porQue: 'Casi nunca se escribe la ruta entera, y hay que saber desde dónde se busca.',
    },
    {
      id: 'ficha/descriptores',
      padre: 'ficha',
      nombre: 'La tabla de descriptores',
      categoria: 'implementacion',
      queEs: 'Una fila por cada cosa abierta. El número de la fila es el descriptor.',
      porQue: 'Con un número pequeño, el núcleo encuentra el archivo de un salto y comprueba que existe.',
      sinElla: '`write` no sabría dónde escribir.',
      termino: 'descriptor-de-archivo',
      cita: { recurso: XV6, lugar: '§1.2' },
    },
    {
      id: 'ficha/descriptores/0',
      padre: 'ficha/descriptores',
      nombre: 'El 0, la entrada',
      categoria: 'implementacion',
      queEs: 'Lo que se teclea en la terminal. `hola` no lo usa.',
      porQue: 'Lo hereda del intérprete como todo lo demás.',
    },
    {
      id: 'ficha/descriptores/1',
      padre: 'ficha/descriptores',
      nombre: 'El 1, la salida',
      categoria: 'implementacion',
      queEs: 'Lleva a `salida.txt`, porque el intérprete lo cambió antes de cargar el programa.',
      porQue: '`printf` escribe aquí sin preguntar qué hay al otro lado.',
      detalle: [
        'De esta fila depende que la palabra salga una vez o dos. Si llevara a la terminal, el búfer estaría ya vacío.',
      ],
    },
    {
      id: 'ficha/descriptores/2',
      padre: 'ficha/descriptores',
      nombre: 'El 2, los errores',
      categoria: 'implementacion',
      queEs: 'Lleva a la terminal, aunque la salida vaya a un archivo.',
      porQue: 'Un error que se escribe en el archivo no lo ve nadie.',
    },
    {
      id: 'terminal-abierta',
      padre: null,
      nombre: 'La terminal, abierta',
      categoria: 'implementacion',
      queEs: 'Lo que hay detrás del 0 y del 2. La abrió el programa que te enseña la ventana.',
      porQue: 'La comparten todos los procesos que has lanzado desde ella.',
    },
    {
      id: 'archivo-abierto',
      padre: null,
      nombre: '`salida.txt`, abierto',
      ingles: 'open file description',
      categoria: 'implementacion',
      queEs: 'Una ficha pequeña que recuerda cómo se abrió y por qué byte se va.',
      porQue: 'Varios procesos pueden escribir por turnos en el mismo archivo sin pisarse.',
      sinElla: 'El segundo `hola` se escribiría encima del primero.',
      cita: { recurso: FORK, lugar: '«DESCRIPTION»' },
    },
    {
      id: 'archivo-abierto/posicion',
      padre: 'archivo-abierto',
      nombre: 'La posición',
      ingles: 'file offset',
      categoria: 'implementacion',
      queEs: 'El byte 0. Todavía no se ha escrito nada.',
      porQue: 'Cada `write` empieza donde acabó el anterior.',
      sinElla: 'Habría que decir en cada `write` a qué byte va.',
    },
    {
      id: 'archivo',
      padre: null,
      nombre: '`salida.txt`',
      categoria: 'implementacion',
      queEs: 'El archivo. Existe desde que el intérprete lo abrió, y ocupa cero bytes.',
      porQue: 'Es lo que va a quedar cuando todos los procesos hayan terminado.',
      capitulo: 'sistemas-de-archivos',
    },
    {
      id: 'hijo',
      padre: null,
      nombre: 'El sitio del hijo',
      categoria: 'implementacion',
      queEs: 'Una ficha libre. Cuando `hola` llame a `fork`, aquí estará el proceso 7.',
      porQue: 'Para lanzar un programa hace falta antes otro proceso, y se hace copiando uno.',
    },
    {
      id: 'hijo/registros',
      padre: 'hijo',
      nombre: 'Los registros del hijo',
      categoria: 'implementacion',
      queEs: 'Una copia de los de su padre, con un valor cambiado.',
      porQue: 'Con ellos, el hijo empieza a mitad de `main`, por donde iba el padre.',
    },
    {
      id: 'hijo/memoria',
      padre: 'hijo',
      nombre: 'La memoria del hijo',
      categoria: 'implementacion',
      queEs: 'Otra igual que la de su padre, con las mismas direcciones y con otro búfer.',
      porQue: 'Desde que nace, lo que escriba uno no lo tiene que ver el otro.',
    },
    {
      id: 'hijo/descriptores',
      padre: 'hijo',
      nombre: 'La tabla del hijo',
      categoria: 'implementacion',
      queEs: 'Los mismos números, que llevan a las mismas cosas abiertas.',
      porQue: 'El hijo sigue donde estaba el padre, y puede escribir sin abrir nada.',
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'registros/siguiente',
      hacia: 'memoria/instrucciones',
      explicacion: 'Señala la llamada a `fork`, la segunda de `main`.',
    },
    {
      tipo: 'apunta',
      desde: 'registros/cima',
      hacia: 'memoria/pila',
      explicacion:
        'Lo que está por debajo de esta dirección se considera libre, menos los primeros 128 bytes, que en x86-64 puede usar una función que no llame a ninguna otra.',
    },
    {
      tipo: 'necesita',
      desde: 'memoria/instrucciones',
      hacia: 'memoria/biblioteca',
      explicacion: 'Las tres llamadas de `main` van a parar a ella.',
    },
    {
      tipo: 'controla',
      desde: 'memoria/biblioteca',
      hacia: 'memoria/monton/bufer',
      explicacion: 'Decide cuándo se llena y cuándo se vacía, según adónde lleve el 1.',
    },
    {
      tipo: 'alimenta',
      desde: 'memoria/monton/bufer',
      hacia: 'ficha/descriptores/1',
      explicacion: 'Cuando se vacíe, sus cinco bytes saldrán con un `write(1, …)`.',
    },
    {
      tipo: 'alimenta',
      desde: 'memoria/biblioteca',
      hacia: 'registros/resultado',
      explicacion: 'Aquí deja `printf` los bytes que dice haber escrito.',
    },
    {
      tipo: 'traduce',
      desde: 'ficha/tablas',
      hacia: 'memoria',
      explicacion: 'Convierte cada dirección del programa en un sitio de la memoria física.',
    },
    {
      tipo: 'protege',
      desde: 'frontera',
      hacia: 'ficha',
      explicacion: 'El procesador rechaza cualquier acceso del programa a esta zona.',
    },
    {
      tipo: 'describe',
      desde: 'ficha/numero',
      hacia: 'ficha',
      explicacion: 'Es como la nombran los programas.',
    },
    {
      tipo: 'apunta',
      desde: 'ficha/padre',
      hacia: 'ficha',
      explicacion: 'A otra ficha igual que esta, la del intérprete.',
    },
    {
      tipo: 'describe',
      desde: 'ficha/estado',
      hacia: 'registros',
      explicacion: 'Si está en marcha, los registros buenos son los del procesador. Si no, los guardados.',
    },
    {
      tipo: 'copia',
      desde: 'ficha/registros-guardados',
      hacia: 'registros',
      explicacion: 'Se hace al salir del procesador y se deshace al volver.',
    },
    {
      tipo: 'controla',
      desde: 'ficha/senales',
      hacia: 'registros/siguiente',
      explicacion:
        'Si llega una para la que el programa tiene una función preparada, lo siguiente es esa función.',
    },
    {
      tipo: 'controla',
      desde: 'ficha/dueno',
      hacia: 'archivo-abierto',
      explicacion: 'Se comparó con los permisos al abrirlo. Después ya no se vuelve a mirar.',
    },
    {
      tipo: 'controla',
      desde: 'ficha/limites',
      hacia: 'ficha/descriptores',
      explicacion: 'Dice hasta qué número puede llegar la tabla.',
    },
    {
      tipo: 'alimenta',
      desde: 'ficha/carpeta',
      hacia: 'archivo-abierto',
      explicacion: '`salida.txt` se buscó empezando por aquí.',
    },
    {
      tipo: 'apunta',
      desde: 'ficha/descriptores/0',
      hacia: 'terminal-abierta',
      explicacion: 'De aquí leería si `hola` leyera algo.',
    },
    {
      tipo: 'apunta',
      desde: 'ficha/descriptores/1',
      hacia: 'archivo-abierto',
      explicacion: 'El intérprete puso esta fila antes de cargar el programa.',
    },
    {
      tipo: 'apunta',
      desde: 'ficha/descriptores/2',
      hacia: 'terminal-abierta',
      explicacion: 'Lleva al mismo sitio que el 0, porque nadie lo ha redirigido.',
    },
    {
      tipo: 'describe',
      desde: 'archivo-abierto/posicion',
      hacia: 'archivo',
      explicacion: 'Dice en qué byte del archivo caerá el próximo `write`.',
    },
    {
      tipo: 'apunta',
      desde: 'archivo-abierto',
      hacia: 'archivo',
      explicacion: 'Puede haber varias fichas de estas para un mismo archivo, cada una con su posición.',
    },
    {
      tipo: 'necesita',
      desde: 'hijo',
      hacia: 'ficha',
      explicacion: 'De aquí saldrán su carpeta, su dueño y sus límites.',
    },
    {
      tipo: 'copia',
      desde: 'hijo/registros',
      hacia: 'registros',
      explicacion: 'Cuando nazca, con un 0 en `rax`.',
    },
    {
      tipo: 'copia',
      desde: 'hijo/memoria',
      hacia: 'memoria',
      explicacion: 'Con el búfer y la palabra dentro.',
    },
    {
      tipo: 'copia',
      desde: 'hijo/descriptores',
      hacia: 'ficha/descriptores',
      explicacion: 'Las mismas filas, con los mismos números.',
    },
    {
      tipo: 'apunta',
      desde: 'hijo/descriptores',
      hacia: 'archivo-abierto',
      explicacion: 'Su fila 1 llevará a la misma ficha que la del padre.',
    },
  ],
  recorridos: [
    {
      id: 'el-viaje-de-la-palabra',
      titulo: 'Hasta dónde ha llegado `hola`',
      pasos: [
        {
          pieza: 'memoria/instrucciones',
          texto: '`main` llama a `printf` y le da la dirección del texto, que está aquí mismo.',
        },
        {
          pieza: 'memoria/biblioteca',
          texto:
            'Antes de guardar nada, la biblioteca pregunta con `fstat` qué hay detrás del 1. Es un archivo, así que esperará a tener el búfer lleno.',
        },
        {
          pieza: 'memoria/monton',
          texto:
            'El búfer hay que ponerlo en algún sitio, y el montón está sin estrenar. Le pide páginas al núcleo.',
        },
        {
          pieza: 'memoria/monton/bufer',
          texto:
            'Copia los cinco bytes y `printf` vuelve. La palabra se queda aquí, y en el archivo no hay nada todavía.',
        },
      ],
    },
    {
      id: 'si-acabara-ahora',
      titulo: 'Si `hola` acabara aquí, sin `fork`',
      pasos: [
        {
          pieza: 'memoria/biblioteca',
          texto:
            '`main` ha vuelto y la biblioteca llama a `exit`, que lo primero que mira es si queda algo en algún búfer.',
        },
        {
          pieza: 'memoria/monton/bufer',
          texto: 'Quedan cinco bytes. Los manda con un solo `write` al descriptor 1.',
        },
        {
          pieza: 'ficha/descriptores/1',
          texto: 'El núcleo mira adónde lleva la fila 1 y encuentra `salida.txt`, abierto.',
        },
        {
          pieza: 'archivo-abierto/posicion',
          texto: 'Escribe desde el byte 0 y deja la posición en el 5. La palabra ha salido del proceso.',
        },
      ],
    },
    {
      id: 'con-la-pantalla',
      titulo: 'Sin redirigir, a la pantalla',
      pasos: [
        {
          pieza: 'ficha/descriptores/1',
          texto: 'Se escribe `./hola` a secas, y la fila 1 lleva a la terminal, igual que la 0 y la 2.',
        },
        {
          pieza: 'memoria/biblioteca',
          texto:
            'Esta vez `fstat` contesta que es una terminal, y la biblioteca vaciará el búfer en cada salto de línea.',
        },
        {
          pieza: 'memoria/monton/bufer',
          texto:
            'El búfer es más pequeño, de 1024 bytes, y recibe los mismos cinco. El último es un salto de línea.',
        },
        {
          pieza: 'terminal-abierta',
          texto: 'Se vacía antes de que `printf` vuelva, y la palabra sale en la pantalla.',
        },
        {
          pieza: 'hijo/memoria',
          texto:
            'Cuando llega `fork`, el búfer que se copia está vacío, y al hijo no le queda nada por escribir.',
        },
      ],
    },
    {
      id: 'mil-veces',
      titulo: 'Mil veces `hola`',
      pasos: [
        {
          pieza: 'memoria/instrucciones',
          texto: 'Este programa imprime la palabra mil veces. Son 5000 bytes, y en el búfer caben 4096.',
        },
        {
          pieza: 'memoria/monton/bufer',
          texto:
            'Se llena en la vuelta 820. Dentro hay 819 palabras enteras, que son 4095 bytes, y la `h` de la siguiente.',
        },
        {
          pieza: 'ficha/descriptores/1',
          texto: 'La biblioteca lo vacía con un `write` de 4096 bytes, el primero del programa.',
        },
        {
          pieza: 'archivo',
          texto:
            'El archivo acaba en una palabra a medias. Los cuatro bytes que le faltan ya están en el búfer.',
        },
        {
          pieza: 'memoria/monton/bufer',
          texto: 'Quedan por imprimir 180 palabras. Con esos cuatro bytes son 904, y no llegan a llenarlo.',
        },
        {
          pieza: 'archivo-abierto/posicion',
          texto:
            'Salen al terminar, con otro `write`, y la posición acaba en el 5000. Han sido dos viajes para mil `printf`.',
        },
      ],
    },
    {
      id: 'un-mensaje-de-error',
      titulo: 'Un mensaje de error',
      pasos: [
        {
          pieza: 'memoria/instrucciones',
          texto: 'El programa avisa de que falta un dato con `fprintf(stderr, …)`.',
        },
        {
          pieza: 'ficha/descriptores/2',
          texto: 'La biblioteca no junta los errores. Los 14 bytes van al 2 en cuanto se piden.',
        },
        {
          pieza: 'terminal-abierta',
          texto: 'Ya se ven en la pantalla, y la palabra, que se imprimió antes, sigue en el búfer.',
        },
      ],
    },
    {
      id: 'pedir-mas-memoria',
      titulo: 'De dónde salen los 4096 bytes',
      pasos: [
        {
          pieza: 'memoria/monton',
          texto: '`hola` arranca sin montón. Hasta el primer `printf` no lo ha necesitado nadie.',
        },
        {
          pieza: 'ficha/tablas',
          texto:
            'La biblioteca pide sitio con `brk`. El núcleo apunta que hay 34 páginas más, y no busca memoria para ninguna.',
        },
        {
          pieza: 'memoria/monton',
          texto:
            'Ya hay montón, de 136 KiB. Cada página recibirá su memoria la primera vez que alguien la toque.',
        },
        {
          pieza: 'memoria/monton/bufer',
          texto:
            'De ahí salen los 4096 bytes. Lo que sobra es para los próximos `malloc`, que ya no tendrán que ir al núcleo.',
        },
      ],
    },
    {
      id: 'lo-que-copia-fork',
      titulo: 'Qué copia `fork` y qué no',
      pasos: [
        {
          pieza: 'hijo',
          texto:
            'El núcleo busca una ficha libre, le pone un número nuevo, el 7, y apunta que su padre es el 6.',
        },
        {
          pieza: 'hijo/registros',
          texto: 'Copia los registros, y en `rax` pone un 0. Es lo que `fork` le va a devolver al hijo.',
        },
        {
          pieza: 'hijo/memoria',
          texto: 'Copia la memoria entera, con el búfer dentro. Desde aquí hay dos palabras sin escribir.',
        },
        { pieza: 'hijo/descriptores', texto: 'Copia la tabla, fila a fila.' },
        {
          pieza: 'archivo-abierto',
          texto:
            'La ficha de `salida.txt` no se copia. Las dos tablas llevan a la misma, y la posición es una para los dos.',
        },
        {
          pieza: 'archivo-abierto/posicion',
          texto: 'El hijo termina y vacía su búfer. Escribe desde el 0 y deja la posición en el 5.',
        },
        {
          pieza: 'archivo',
          texto:
            'El padre vacía el suyo, que empieza donde acabó el otro. Ha habido un solo `printf` y quedan dos líneas.',
        },
      ],
    },
    {
      id: 'esperar-al-hijo',
      titulo: 'El padre espera al hijo',
      pasos: [
        {
          pieza: 'ficha/estado',
          texto:
            'El padre llama a `wait`, y el 7 no ha terminado. Pasa a `S` y deja el procesador hasta que haya algo que recoger.',
        },
        {
          pieza: 'registros/resultado',
          texto: 'El hijo ejecuta el mismo `wait`, pero no tiene hijos. Le devuelve −1 y sigue.',
        },
        {
          pieza: 'archivo-abierto/posicion',
          texto: 'Vuelve de `main`, y `exit` vacía su búfer. La posición pasa del 0 al 5.',
        },
        {
          pieza: 'hijo',
          texto:
            'Ha terminado. Suelta la memoria y los archivos, y queda su ficha en `Z`, con un 0 para quien pregunte cómo acabó.',
        },
        { pieza: 'hijo', texto: 'El padre recoge ese 0, y la ficha del 7 vuelve a estar libre.' },
        {
          pieza: 'registros/resultado',
          texto: '`wait` le devuelve un 7, el número del hijo que ha recogido.',
        },
        {
          pieza: 'archivo',
          texto: 'Ahora termina él y escribe la segunda línea. Con `wait`, la del hijo va siempre delante.',
        },
      ],
    },
    {
      id: 'se-queda-sin-padre',
      titulo: 'El padre no espera',
      pasos: [
        {
          pieza: 'ficha/estado',
          texto:
            'Este programa no llama a `wait`. El padre acaba el primero, escribe su línea y se queda en `Z`.',
        },
        { pieza: 'hijo', texto: 'El hijo sigue, y el núcleo le apunta otro padre, el proceso 1.' },
        { pieza: 'archivo', texto: 'Cuando termina, escribe la suya detrás.' },
        {
          pieza: 'hijo',
          texto: 'El 1 recoge su código, como el de todos los que se quedan solos, y la ficha se libera.',
        },
      ],
    },
    {
      id: 'le-quitan-el-turno',
      titulo: 'Le quitan el procesador',
      pasos: [
        {
          pieza: 'ficha/estado',
          texto: 'Hay dos procesos en `R` y un procesador. Lo tiene el 6, y el 7 espera.',
        },
        {
          pieza: 'ficha/registros-guardados',
          texto:
            'Salta el reloj. El núcleo copia aquí los registros del 6, que se ha quedado entre dos instrucciones.',
        },
        {
          pieza: 'hijo',
          texto: 'Cambia de tablas. Desde ahora, las mismas direcciones llevan a la memoria del 7.',
        },
        {
          pieza: 'registros',
          texto: 'Pone en el procesador los registros que tenía guardados el 7, que sigue por su `wait`.',
        },
        {
          pieza: 'registros',
          texto: 'En el turno siguiente se hace lo mismo al revés, y el 6 sigue sin haber notado nada.',
        },
      ],
    },
    {
      id: 'cambiar-de-carpeta',
      titulo: 'El hijo se cambia de carpeta',
      pasos: [
        {
          pieza: 'hijo',
          texto: 'El 7 llama a `chdir("/")`. Cambia la suya, y la de su padre se queda en `/tmp`.',
        },
        {
          pieza: 'ficha/carpeta',
          texto:
            'Los dos abren `notas.txt`, así, sin barra delante. El padre llega a `/tmp/notas.txt` y el hijo, a `/notas.txt`.',
        },
        {
          pieza: 'archivo-abierto',
          texto:
            '`salida.txt` estaba abierto de antes, y ahí la carpeta ya no pinta nada. El hijo escribe en el mismo.',
        },
      ],
    },
    {
      id: 'cada-uno-abre',
      titulo: 'Si cada uno abre el archivo',
      pasos: [
        {
          pieza: 'archivo-abierto',
          texto:
            'El hijo abre `salida.txt` por su cuenta. Ahora hay dos fichas del mismo archivo, cada una con su posición.',
        },
        {
          pieza: 'archivo-abierto/posicion',
          texto: 'El hijo escribe desde su 0 y pasa al 5. La posición del padre no se ha movido.',
        },
        {
          pieza: 'archivo',
          texto:
            'El padre también escribe desde el 0, encima. Han salido diez bytes y en el archivo hay cinco.',
        },
      ],
    },
    {
      id: 'lo-que-tira-exec',
      titulo: 'Otro programa en el mismo proceso',
      pasos: [
        {
          pieza: 'memoria/instrucciones',
          texto: 'En vez de `fork`, `hola` llama a `execve` para cargar `pwd`. La palabra sigue en el búfer.',
        },
        {
          pieza: 'memoria',
          texto:
            'La memoria de `hola` se suelta entera. Dentro iba la palabra, que ya no se escribirá nunca.',
        },
        {
          pieza: 'memoria/instrucciones',
          texto: 'En su lugar está la de `pwd`, que empieza por el principio y sin montón.',
        },
        {
          pieza: 'ficha/senales',
          texto:
            'Se olvidan las funciones que `hola` tuviera preparadas para las señales, porque se han ido con su memoria.',
        },
        {
          pieza: 'ficha/carpeta',
          texto:
            'El resto de la ficha se queda. `pwd` pregunta en qué carpeta está, y es la que tenía `hola`.',
        },
        {
          pieza: 'ficha/descriptores/1',
          texto:
            'También la tabla. `pwd` escribe en su salida de siempre, y lo que imprime acaba en `salida.txt`.',
        },
      ],
    },
    {
      id: 'como-llego-aqui',
      titulo: 'Cómo llegó el 1 al archivo',
      pasos: [
        {
          pieza: 'memoria',
          texto:
            'Un momento antes, el 6 era una copia de `bash`, con las tres primeras filas en la terminal.',
        },
        { pieza: 'ficha/descriptores', texto: 'Abre `salida.txt`, y le toca la primera fila libre, la 3.' },
        {
          pieza: 'ficha/descriptores/1',
          texto: 'Con `dup2(3, 1)` copia la fila 3 en la 1, y la salida ya lleva al archivo.',
        },
        { pieza: 'ficha/descriptores', texto: 'Cierra la 3, que ha dejado de hacer falta.' },
        { pieza: 'memoria/instrucciones', texto: 'Y carga `hola`, que se encuentra la tabla puesta.' },
      ],
    },
    {
      id: 'el-orden-importa',
      titulo: '`2>&1`, delante o detrás',
      pasos: [
        {
          pieza: 'terminal-abierta',
          texto:
            '`> salida.txt 2>&1` son dos órdenes, y el intérprete las hace de izquierda a derecha. Primero lleva el 1 al archivo.',
        },
        {
          pieza: 'ficha/descriptores/2',
          texto: 'Después copia en el 2 lo que haya en el 1. Los errores van también al archivo.',
        },
        {
          pieza: 'terminal-abierta',
          texto: 'Escritas al revés, lo primero es copiar el 1 en el 2, y el 1 todavía lleva a la pantalla.',
        },
        {
          pieza: 'ficha/descriptores/1',
          texto: 'Llevar luego el 1 al archivo no cambia el 2. Los errores siguen saliendo en la pantalla.',
        },
      ],
    },
    {
      id: 'sin-entrada',
      titulo: 'Lanzado sin entrada',
      pasos: [
        {
          pieza: 'ficha/descriptores/0',
          texto: '`<&-` cierra la entrada antes de cargar el programa, y la fila 0 se queda libre.',
        },
        {
          pieza: 'ficha/descriptores/0',
          texto: '`hola` abre `notas.txt`. Le dan el número más bajo que esté libre, que es el 0.',
        },
        {
          pieza: 'ficha/descriptores/0',
          texto: 'Desde ahora, quien lea de la entrada estará leyendo `notas.txt`. Aquí se lleva 24 bytes.',
        },
      ],
    },
    {
      id: 'no-caben-mas',
      titulo: 'Cuando la tabla se llena',
      pasos: [
        {
          pieza: 'ficha/limites',
          texto:
            '`ulimit -n 5` baja el límite a cinco filas, de la 0 a la 4, y lo hereda lo que se lance después.',
        },
        { pieza: 'ficha/descriptores', texto: '`hola` abre dos archivos, que se llevan la 3 y la 4.' },
        {
          pieza: 'registros/resultado',
          texto: 'El tercer `open` devuelve −1. Al archivo no le pasa nada, es que no queda ninguna fila.',
        },
        { pieza: 'ficha/descriptores', texto: 'Cierra la 4, lo intenta otra vez y le dan esa.' },
      ],
    },
    {
      id: 'ctrl-c',
      titulo: 'Control-C con la palabra dentro',
      pasos: [
        {
          pieza: 'terminal-abierta',
          texto:
            'Se pulsa Control-C. En vez de pasarle esa tecla a `hola`, la terminal pide que se le mande una señal.',
        },
        {
          pieza: 'ficha/senales',
          texto: 'El núcleo enciende la casilla de la 2, `SIGINT`. `hola` no se ha enterado todavía.',
        },
        {
          pieza: 'ficha/estado',
          texto:
            'Las casillas se miran cuando toca volver al programa. Como `hola` no dijo qué hacer con esta señal, se acaba ahí.',
        },
        {
          pieza: 'memoria',
          texto:
            'Nadie ha llamado a `exit`, así que la memoria se suelta con la palabra dentro. El archivo se queda vacío.',
        },
        {
          pieza: 'terminal-abierta',
          texto:
            'Con `echo $?` el intérprete cuenta que ha acabado con un 130, que es 128 más el número de la señal.',
        },
      ],
    },
    {
      id: 'ctrl-z',
      titulo: 'Parado con Control-Z',
      pasos: [
        { pieza: 'ficha/senales', texto: 'Control-Z manda otra señal, la 20, que pide parar y no acabar.' },
        {
          pieza: 'ficha/estado',
          texto: 'Pasa a `T`. Se guardan sus registros, y la memoria y los archivos se quedan como están.',
        },
        {
          pieza: 'terminal-abierta',
          texto: 'El intérprete avisa y vuelve a pedir órdenes. El 6 sigue ahí, sin gastar procesador.',
        },
        { pieza: 'ficha/senales', texto: 'Con `fg` le llega la 18, `SIGCONT`, y vuelve a estar listo.' },
        {
          pieza: 'registros',
          texto: 'Cuando le toca el turno sigue por la misma instrucción, con los valores que tenía.',
        },
      ],
    },
    {
      id: 'con-un-manejador',
      titulo: 'Una señal que `hola` sabe atender',
      pasos: [
        {
          pieza: 'ficha/senales',
          texto:
            'Este programa ha dicho qué hacer con la 10, `SIGUSR1`. Hay que llamar a su función `una_mas`.',
        },
        {
          pieza: 'ficha/numero',
          texto: 'Desde otra terminal alguien escribe `kill -USR1 6`, con el número por el que se le conoce.',
        },
        {
          pieza: 'memoria/pila',
          texto: 'Antes de volver al programa, el núcleo deja en la pila una copia de los registros.',
        },
        {
          pieza: 'registros/siguiente',
          texto:
            'Y cambia el de la siguiente instrucción, que ahora es la primera de `una_mas`. `main` no la ha llamado.',
        },
        {
          pieza: 'memoria/pila',
          texto:
            'Cuando la función acaba, el núcleo recupera la copia, y `hola` sigue por el `fork` al que iba.',
        },
      ],
    },
    {
      id: 'la-pila-se-llena',
      titulo: 'Una función que no para de llamarse',
      pasos: [
        {
          pieza: 'memoria/instrucciones',
          texto: '`baja` guarda 1000 bytes suyos y se llama a sí misma, sin nada que la pare.',
        },
        {
          pieza: 'registros/cima',
          texto: 'Cada llamada pone otra hoja y mueve la cima algo más de 1000 bytes.',
        },
        {
          pieza: 'memoria/pila',
          texto: 'Al cabo de unas 8000 llamadas ya no caben más en los 8 MiB que le dejan.',
        },
        {
          pieza: 'ficha/limites',
          texto:
            'La siguiente necesita otra página. Con ella la pila mediría 8196 KiB, y el límite son 8192.',
        },
        {
          pieza: 'ficha/senales',
          texto:
            'El núcleo manda la 11, `SIGSEGV`, la misma que cuando se sigue un puntero perdido, y el proceso se acaba.',
        },
      ],
    },
    {
      id: 'tocar-su-ficha',
      titulo: 'Escribir en su propia ficha',
      pasos: [
        {
          pieza: 'frontera',
          texto:
            'El programa escribe un 0 en la dirección de su ficha. El procesador ve que esa página es del núcleo y no llega a escribir nada.',
        },
        { pieza: 'ficha/senales', texto: 'Avisa al núcleo, que le apunta la 11, `SIGSEGV`.' },
        {
          pieza: 'memoria',
          texto: '`hola` no había dicho qué hacer con ella, y se acaba. La palabra se pierde con la memoria.',
        },
      ],
    },
    {
      id: 'abrir-lo-de-otro',
      titulo: 'Abrir un archivo de otro',
      pasos: [
        {
          pieza: 'ficha/dueno',
          texto:
            '`hola` quiere abrir `/etc/shadow`, que es de `root`, el usuario 0. El núcleo compara los dos dueños, y el de `hola` es el 1000.',
        },
        { pieza: 'registros/resultado', texto: '`open` devuelve −1, y la tabla se queda como estaba.' },
        {
          pieza: 'ficha/dueno',
          texto:
            '`passwd` lo lanza la misma persona, pero el archivo de ese programa lleva una marca, y con ella corre como si fuera su dueño, el 0.',
        },
        {
          pieza: 'ficha/descriptores',
          texto: 'Ahora sí es el mismo, y el archivo queda abierto en la fila 3.',
        },
      ],
    },
  ],
};

export default lamina;
