import type { Caso, Cifra } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';
import { en } from './fuentes.ts';
import { recorridos } from './recorridos.ts';
import { relaciones } from './relaciones.ts';

const REGLA = 'direcciones del proceso';

/** Lo que se midió con un programa de verdad: cambia de una máquina a otra y de una vez a otra. */
const medido = (nombre: string, valor: string, matiz: string): Cifra => ({
  nombre,
  valor,
  categoria: 'observacion',
  matiz,
});
const caso = (cuando: string, pasa: string, cita?: Cita): Caso => ({
  cuando,
  pasa,
  ...(cita !== undefined && { cita }),
});

const lamina: Lamina = {
  id: 'lam-mapa-de-un-espacio',
  titulo: 'El espacio de direcciones de un proceso',
  pregunta: '¿Qué hay en las direcciones de un proceso y quién ha puesto ahí cada cosa?',
  omite: [
    'Las direcciones son las de una ejecución concreta: un programa de C con un hilo además del principal, compilado con GCC 15.2 y enlazado con glibc 2.43, en Linux 7.0 sobre x86-64. Si lo ejecutas tú saldrán otras, porque el núcleo las elige al azar cada vez.',
    'No está a escala. Entre el montón y la zona de `mmap` hay casi 33 TiB sin nada, y en una regla de verdad todo lo demás sería una raya.',
    'Aquí se ve qué direcciones valen. Que una valga no quiere decir que tenga ya memoria detrás: casi todas las páginas se consiguen la primera vez que se tocan.',
    'Del núcleo salen sus zonas grandes, con las direcciones que da su documentación. En una máquina con las direcciones al azar, varias empiezan en otro sitio.',
  ],
  fuentes: [en('maps', '«DESCRIPTION»'), en('mapa', '§30.2.1'), en('abi', '§3.4.1, figura 3.9, p. 36')],
  piezas: [
    {
      id: 'pagina-nula',
      padre: null,
      nombre: 'Las primeras direcciones',
      categoria: 'implementacion',
      ocupa: { regla: REGLA, desde: '0x0', hasta: '0xffff' },
      queEs: 'Las direcciones más bajas, que se dejan siempre sin nada.',
      porQue:
        'Un puntero que no apunta a nada vale 0 en casi todos los sistemas. Si en la dirección 0 no hay nada, usarlo por descuido se nota en el acto.',
      sinElla:
        'Leer a través de un puntero nulo daría un valor cualquiera, y el programa seguiría adelante con él.',
      casos: [
        {
          ...caso(
            'Escribes a través de un puntero nulo',
            'El procesador no encuentra la página, el núcleo ve que esa dirección no es de nadie y el proceso recibe `SIGSEGV`.',
          ),
          recorrido: 'puntero-nulo',
        },
        caso(
          'Pides a `mmap` que ponga algo aquí',
          'Se niega. En esta máquina, un programa corriente no puede usar nada por debajo de la dirección 65536.',
          en('sysctl', 'mmap_min_addr'),
        ),
        caso(
          'El puntero nulo apunta a una estructura grande',
          'Si el campo está más allá de esos 65536 bytes, la dirección ya no cae aquí y puede que exista.',
        ),
      ],
      cifras: [
        medido('Lo que se deja libre', '65536 bytes', 'el valor de `vm.mmap_min_addr` en esta máquina'),
      ],
      cita: en('sysctl', 'mmap_min_addr'),
    },

    // — El programa ————————————————————————————————————————————————————————————————————
    {
      id: 'programa',
      padre: null,
      nombre: 'El programa',
      categoria: 'implementacion',
      capitulo: 'del-archivo-al-proceso',
      ocupa: { regla: REGLA, desde: '0x5d1be830e000', hasta: '0x5d1be8316fff' },
      queEs:
        'El archivo ejecutable, visto como memoria. Cada trozo tiene los permisos que necesita y ninguno más.',
      porQue:
        'Para ejecutar una instrucción hay que poder leerla, y el procesador solo lee de direcciones. El núcleo hace que un trozo de direcciones sea el archivo, sin copiarlo.',
      sinElla: 'No habría ninguna instrucción que ejecutar.',
      casos: [
        caso(
          'Se ejecuta otra vez',
          'Cae en otra dirección. El ejecutable se compila para poder ir en cualquier sitio, y el núcleo sortea cuál.',
        ),
        caso(
          'Dos procesos ejecutan el mismo archivo',
          'Comparten en la memoria física las páginas que nadie escribe. Cada uno tiene las suyas de lo que cambia.',
        ),
      ],
      cita: en('execve', '«DESCRIPTION»'),
    },
    {
      id: 'programa/cabeceras',
      padre: 'programa',
      nombre: 'Las cabeceras',
      ingles: 'ELF headers',
      categoria: 'abi',
      ocupa: { regla: REGLA, desde: '0x5d1be830e000', hasta: '0x5d1be830efff' },
      queEs: 'El principio del archivo: qué trozos tiene, dónde va cada uno y con qué permisos.',
      porQue:
        'El núcleo y el enlazador dinámico leen aquí cómo se monta el programa. También pone qué enlazador hay que llamar.',
      cita: en('elf', '«Program header (Phdr)»'),
    },
    {
      id: 'programa/codigo',
      padre: 'programa',
      nombre: 'El código',
      ingles: 'text',
      categoria: 'abi',
      capitulo: 'llamadas-y-pila',
      ocupa: { regla: REGLA, desde: '0x5d1be830f000', hasta: '0x5d1be830ffff' },
      queEs: 'Las instrucciones del programa. Se pueden leer y ejecutar, y no se pueden escribir.',
      porQue:
        'Si se pudieran escribir, un desbordamiento que llegara hasta aquí cambiaría lo que hace el programa.',
      sinElla: 'El contador de programa no tendría adónde apuntar.',
      casos: [
        caso(
          'El programa escribe en una de sus instrucciones',
          'La página está, pero no deja escribir. Llega `SIGSEGV`, y su código dice que faltaba el permiso.',
          en('mprotect', '«ERRORS»'),
        ),
        caso(
          'Un compilador en marcha genera código nuevo',
          'Lo escribe en otra zona, pedida con `mmap`, y luego le cambia los permisos con `mprotect`.',
          en('mprotect', '«DESCRIPTION»'),
        ),
      ],
      cita: en('elf', '«Sections», .text'),
    },
    {
      id: 'programa/constantes',
      padre: 'programa',
      nombre: 'Las constantes',
      ingles: 'read-only data',
      categoria: 'abi',
      ocupa: { regla: REGLA, desde: '0x5d1be8310000', hasta: '0x5d1be8310fff' },
      queEs: 'Lo que se lee y no se cambia nunca, como el texto entre comillas de un `printf`.',
      porQue:
        'Al ir en una página de solo lectura, cualquier intento de cambiarlo se detecta, y todos los procesos que ejecutan el programa comparten la misma copia.',
      casos: [
        caso(
          'Cambias una letra de `char *s = "hola"`',
          'La letra está en esta zona y el proceso recibe `SIGSEGV`. Con `char s[] = "hola"` tendrías una copia tuya en la pila y no pasaría nada.',
        ),
      ],
      cita: en('elf', '«Sections», .rodata'),
    },
    {
      id: 'programa/direcciones-de-fuera',
      padre: 'programa',
      nombre: 'La tabla de direcciones',
      ingles: 'global offset table (GOT)',
      categoria: 'abi',
      capitulo: 'del-archivo-al-proceso',
      ocupa: { regla: REGLA, desde: '0x5d1be8311000', hasta: '0x5d1be8311fff' },
      queEs: 'Una lista con la dirección de cada función y cada variable que está en otra biblioteca.',
      porQue:
        'Al compilar no se sabe dónde caerá `printf`. El código llama a la dirección que esté apuntada aquí, y quien la apunta es el enlazador, al arrancar.',
      sinElla:
        'Habría que corregir a mano cada llamada dentro del código, y el código dejaría de poder compartirse entre procesos.',
      casos: [
        caso(
          'El enlazador ha terminado de rellenarla',
          'La vuelve de solo lectura con `mprotect`, para que nadie pueda desviar una llamada cambiando una casilla.',
          en('dso', '§2.6, p. 32'),
        ),
        caso(
          'El programa se enlazó para resolver cada función la primera vez que se usa',
          'La parte de las funciones se queda escribible durante toda la ejecución.',
          en('dso', '§1.5.5, p. 11'),
        ),
      ],
      cita: en('dso', '§1.5.5, p. 11'),
    },
    {
      id: 'programa/variables',
      padre: 'programa',
      nombre: 'Las variables con valor',
      ingles: 'data',
      categoria: 'abi',
      capitulo: 'ambito-y-vida',
      ocupa: { regla: REGLA, desde: '0x5d1be8312000', hasta: '0x5d1be8312013' },
      queEs: 'Las variables que duran todo el programa y empiezan con un valor distinto de cero.',
      porQue: 'Ese valor tiene que venir escrito en el archivo, porque nadie lo calcula al arrancar.',
      casos: [
        caso(
          'El programa las cambia',
          'La página deja de ser la del archivo. El núcleo hace una copia para este proceso, y el archivo del disco no se entera.',
          en('mmap', 'MAP_PRIVATE'),
        ),
      ],
      cifras: [medido('Lo que ocupan aquí', '20 bytes', 'en este programa')],
      cita: en('elf', '«Sections», .data'),
    },
    {
      id: 'programa/variables-a-cero',
      padre: 'programa',
      nombre: 'Las variables a cero',
      ingles: 'BSS',
      categoria: 'abi',
      capitulo: 'ambito-y-vida',
      ocupa: { regla: REGLA, desde: '0x5d1be8312020', hasta: '0x5d1be8316e5f' },
      queEs: 'Las variables que duran todo el programa y empiezan a cero.',
      porQue:
        'Guardar en el disco miles de ceros no sirve de nada. En el archivo solo está escrito cuánto ocupan, y el sistema pone los ceros.',
      casos: [
        caso(
          'Lees una que nadie ha escrito',
          'Vale 0. C lo garantiza para todo lo que tiene duración estática, y el sistema lo cumple al cargar el programa.',
          en('elf', '«Sections», .bss'),
        ),
        caso(
          'Declaras un array global de 100 MB',
          'El ejecutable no engorda. Tampoco gasta memoria hasta que escribes en él.',
        ),
      ],
      cifras: [medido('Lo que ocupan aquí', '20 032 bytes', 'en este programa, y en el archivo ninguno')],
      cita: en('elf', '«Sections», .bss'),
    },

    // — El montón ——————————————————————————————————————————————————————————————————————
    {
      id: 'monton',
      padre: null,
      nombre: 'El montón',
      ingles: 'heap',
      categoria: 'implementacion',
      capitulo: 'pedir-y-devolver-memoria',
      ocupa: { regla: REGLA, desde: '0x5d1c238a4000', hasta: '0x5d1c238c4fff' },
      queEs: 'La zona que `malloc` va repartiendo en trozos pequeños. Crece por arriba.',
      porQue:
        'Pedirle memoria al núcleo cuesta una llamada al sistema y no baja de una página. El asignador pide mucha de una vez y la reparte él.',
      sinElla: 'Cada `malloc` de 32 bytes costaría una llamada al sistema y una página de 4096.',
      casos: [
        caso(
          'Se acaba',
          'El asignador mueve el final hacia arriba con `brk`, y lo que queda en medio pasa a valer.',
          en('brk', '«DESCRIPTION»'),
        ),
        {
          ...caso(
            'Pides mucho de una vez',
            'Si no cabe en lo que queda y llega a 128 KiB, glibc no agranda el montón. Pide una zona aparte con `mmap`.',
            en('mallopt', 'M_MMAP_THRESHOLD'),
          ),
          recorrido: 'malloc-pequeno-y-grande',
        },
        caso(
          'Intentas ejecutar algo que has escrito aquí',
          'Llega `SIGSEGV`: esta zona se puede leer y escribir, y no se puede ejecutar.',
        ),
      ],
      cifras: [
        medido(
          'Lo que se pide de primeras',
          '132 KiB',
          'con glibc 2.43, aunque el primer `malloc` sea de 32 bytes',
        ),
      ],
      cita: en('brk', '«DESCRIPTION»'),
    },
    {
      id: 'monton/bloque',
      padre: 'monton',
      nombre: 'Un bloque entregado',
      ingles: 'chunk',
      categoria: 'implementacion',
      capitulo: 'asignador-por-dentro',
      ocupa: { regla: REGLA, desde: '0x5d1c238a4010', hasta: '0x5d1c238a402f' },
      queEs: 'Lo que devolvió `malloc(32)`: 32 bytes tuyos.',
      porQue: 'Es la memoria que has pedido, y dura hasta que la devuelvas con `free`.',
      casos: [
        caso(
          'Escribes unos bytes de más',
          'Los ocho primeros caen en un hueco que sobraba y no estropean nada. El noveno pisa lo que el asignador tiene apuntado del bloque siguiente. El procesador no protesta, porque la dirección sigue siendo del montón, y el fallo saldrá más tarde y en otro sitio.',
        ),
        caso(
          'Lo usas después de `free`',
          'Tampoco protesta nadie, porque la página sigue ahí. Lees lo que haya dejado el asignador o el siguiente que lo haya recibido.',
        ),
      ],
      cifras: [medido('Lo que cabe de verdad', '40 bytes', 'con glibc 2.43, aunque se hayan pedido 32')],
      cita: en('malloc', '«DESCRIPTION»'),
    },
    {
      id: 'monton/por-repartir',
      padre: 'monton',
      nombre: 'Lo que queda por repartir',
      ingles: 'top chunk',
      categoria: 'implementacion',
      capitulo: 'asignador-por-dentro',
      queEs: 'El final del montón, que todavía no es de nadie.',
      porQue: 'De aquí se cortan los bloques nuevos cuando no hay ninguno devuelto que sirva.',
      casos: [
        caso(
          'Lees aquí por error',
          'Las direcciones valen y no pasa nada visible. Es la razón de que muchos fallos de memoria tarden en notarse.',
        ),
      ],
    },

    // — La zona de mmap ————————————————————————————————————————————————————————————————
    {
      id: 'zona-de-mmap',
      padre: null,
      nombre: 'La zona de `mmap`',
      categoria: 'implementacion',
      capitulo: 'archivos-en-memoria',
      ocupa: { regla: REGLA, desde: '0x7de4cc000000', hasta: '0x7de4d42ccfff' },
      queEs:
        'Donde el núcleo coloca lo que se pide con `mmap`: bibliotecas, pilas de otros hilos y reservas grandes.',
      porQue:
        'Cada cosa necesita un hueco seguido de direcciones y nadie sabe de antemano cuántas habrá. El núcleo busca sitio, de arriba abajo, y da la dirección que haya encontrado.',
      casos: [
        caso(
          'Pides una dirección concreta y está libre',
          'Es solo una sugerencia. Para obligar hay que decirlo con `MAP_FIXED`, que pisa lo que hubiera sin avisar.',
          en('mmap', 'MAP_FIXED'),
        ),
      ],
      cita: en('mmap', '«DESCRIPTION»'),
    },
    {
      id: 'zona-de-mmap/arena',
      padre: 'zona-de-mmap',
      nombre: 'El montón de otro hilo',
      ingles: 'arena',
      categoria: 'implementacion',
      capitulo: 'asignador-por-dentro',
      ocupa: { regla: REGLA, desde: '0x7de4cc000000', hasta: '0x7de4cfffffff' },
      queEs: 'Una reserva de direcciones para lo que pida con `malloc` un hilo que no es el principal.',
      porQue:
        'Si todos los hilos sacaran memoria del mismo montón, tendrían que esperarse unos a otros en cada `malloc`.',
      casos: [
        caso(
          'El hilo pide poco',
          'Se reservan 64 MiB de direcciones y solo 132 KiB se pueden usar. El resto no cuesta memoria: son direcciones apartadas.',
        ),
        caso(
          'Dos hilos piden a la vez del mismo',
          'glibc abre otra arena, hasta un máximo que depende de los núcleos de la máquina.',
          en('mallopt', 'M_ARENA_TEST'),
        ),
      ],
      cifras: [
        medido('Direcciones reservadas', '64 MiB', 'con glibc 2.43'),
        medido('Lo que se puede usar', '132 KiB', 'al empezar, con glibc 2.43'),
      ],
      cita: en('malloc', '«NOTES»'),
    },
    {
      id: 'zona-de-mmap/pila-del-hilo',
      padre: 'zona-de-mmap',
      nombre: 'La pila de otro hilo',
      categoria: 'implementacion',
      capitulo: 'llamadas-y-pila',
      ocupa: { regla: REGLA, desde: '0x7de4d36fe000', hasta: '0x7de4d3efefff' },
      queEs: 'La pila de un hilo que no es el principal. Es una reserva de tamaño fijo.',
      porQue:
        'Cada hilo hace sus propias llamadas, y dos no pueden apilar en el mismo sitio. Al lado de esta suele haber otras cosas, así que no puede crecer.',
      sinElla: 'El hilo no podría llamar a ninguna función.',
      casos: [
        caso(
          'El hilo llama demasiado hondo',
          'Se sale por abajo y toca la guarda. El proceso entero recibe `SIGSEGV`, aunque los demás hilos estuvieran bien.',
        ),
        caso(
          'Otro hilo escribe en una variable de esta pila',
          'Puede. Todos los hilos ven las mismas direcciones, y la pila es privada solo por costumbre.',
        ),
      ],
      cifras: [medido('Tamaño', '8 MiB', 'el mismo que `ulimit -s` en esta máquina')],
    },
    {
      id: 'zona-de-mmap/pila-del-hilo/guarda',
      padre: 'zona-de-mmap/pila-del-hilo',
      nombre: 'La guarda',
      ingles: 'guard page',
      categoria: 'implementacion',
      ocupa: { regla: REGLA, desde: '0x7de4d36fe000', hasta: '0x7de4d36fefff' },
      queEs: 'Una página, debajo de la pila, en la que nadie puede leer ni escribir.',
      porQue:
        'Sin ella, una pila que se desborda seguiría escribiendo en lo que haya debajo, que puede ser el montón de otro hilo.',
      casos: [
        caso('Alguien la toca', 'Llega `SIGSEGV`.', en('madvise', 'MADV_GUARD_INSTALL')),
        caso(
          'Miras `/proc/self/maps`',
          'Parece una página normal, que se puede leer y escribir. Desde Linux 6.13 la guarda se pone sin partir la zona en dos, y el listado no la enseña.',
          en('madvise', 'MADV_GUARD_INSTALL'),
        ),
        caso(
          'Una función tiene un array más grande que la guarda',
          'Puede saltársela entera y escribir más abajo. Contra eso, los compiladores tocan la pila página a página si se les pide.',
        ),
      ],
      cifras: [medido('Tamaño', '4096 bytes', 'una página, con glibc 2.43')],
      cita: en('madvise', 'MADV_GUARD_INSTALL'),
    },
    {
      id: 'zona-de-mmap/reserva-grande',
      padre: 'zona-de-mmap',
      nombre: 'Una reserva grande',
      categoria: 'implementacion',
      capitulo: 'pedir-y-devolver-memoria',
      ocupa: { regla: REGLA, desde: '0x7de4d3eff000', hasta: '0x7de4d3ffffff' },
      queEs: 'Lo que dio un `malloc` de 1 MiB: una zona aparte, solo para él.',
      porQue:
        'Un bloque enorme en medio del montón dejaría, al devolverlo, un hueco difícil de aprovechar. En su propia zona se devuelve entero al sistema.',
      casos: [
        caso(
          'La devuelves con `free`',
          'La zona desaparece. Si la usas después, el proceso recibe `SIGSEGV` en el acto, cosa que con un bloque pequeño no pasa.',
        ),
        caso(
          'Pides 128 KiB y en el montón todavía caben',
          'Salen del montón. El tamaño solo se mira cuando falta sitio. Además, el límite sube él solo si vas devolviendo bloques grandes.',
          en('mallopt', 'M_MMAP_THRESHOLD'),
        ),
      ],
      cifras: [
        medido('Lo que ocupa', '1 MiB y una página', 'la página de más lleva lo que apunta el asignador'),
      ],
      cita: en('mallopt', 'M_MMAP_THRESHOLD'),
    },
    {
      id: 'zona-de-mmap/libc',
      padre: 'zona-de-mmap',
      nombre: 'La biblioteca de C',
      ingles: 'libc.so.6',
      categoria: 'implementacion',
      capitulo: 'del-archivo-al-proceso',
      ocupa: { regla: REGLA, desde: '0x7de4d4000000', hasta: '0x7de4d4220fff' },
      queEs: 'El archivo que contiene `printf`, `malloc` y las funciones que piden cosas al núcleo.',
      porQue:
        'Casi todos los programas usan las mismas funciones. Con una biblioteca compartida están una vez en el disco y una vez en la memoria.',
      casos: [
        caso(
          'Hay cien procesos en marcha',
          'Cada uno la ve en una dirección distinta, y las páginas de código que hay detrás son las mismas para todos.',
        ),
      ],
      cita: en('dso', '§1, p. 1'),
    },
    {
      id: 'zona-de-mmap/libc/codigo',
      padre: 'zona-de-mmap/libc',
      nombre: 'Su código',
      categoria: 'abi',
      ocupa: { regla: REGLA, desde: '0x7de4d4028000', hasta: '0x7de4d41bffff' },
      queEs: 'Las instrucciones de la biblioteca. Aquí está `printf`.',
      porQue: 'Va con los mismos permisos que el código del programa, para que no se pueda escribir.',
      cifras: [medido('Tamaño', '1632 KiB', 'en glibc 2.43 para x86-64')],
    },
    {
      id: 'zona-de-mmap/libc/datos',
      padre: 'zona-de-mmap/libc',
      nombre: 'Sus variables',
      categoria: 'abi',
      ocupa: { regla: REGLA, desde: '0x7de4d4212000', hasta: '0x7de4d4213fff' },
      queEs:
        'Las variables de la biblioteca, como la cuenta de lo que hay libre en el montón o la ficha de `stdout`, que dice dónde se junta el texto antes de escribirlo.',
      porQue: 'El código es de todos los procesos y esto no: cada uno necesita las suyas.',
    },
    {
      id: 'zona-de-mmap/variables-del-hilo',
      padre: 'zona-de-mmap',
      nombre: 'Lo propio del hilo principal',
      ingles: 'thread-local storage (TLS)',
      categoria: 'abi',
      ocupa: { regla: REGLA, desde: '0x7de4d4268000', hasta: '0x7de4d426afff' },
      queEs: 'Las variables de las que cada hilo tiene una copia suya, como `errno`.',
      porQue:
        'Si `errno` fuera una sola, un hilo leería el error que acaba de tener otro. Con una por hilo, el mismo nombre lleva a sitios distintos.',
      casos: [
        caso(
          'Dos hilos escriben en `errno`',
          'Cada uno en la suya. El registro `fs` apunta a la zona del hilo que se está ejecutando.',
          en('tls', '§3.4.6'),
        ),
        caso(
          'El hilo no es el principal',
          'Su copia va en lo más alto de su pila, dentro de la misma reserva.',
        ),
      ],
      cita: en('tls', '§3'),
    },
    {
      id: 'zona-de-mmap/hora',
      padre: 'zona-de-mmap',
      nombre: 'Los datos de la hora',
      ingles: 'vvar',
      categoria: 'implementacion',
      ocupa: { regla: REGLA, desde: '0x7de4d4286000', hasta: '0x7de4d428bfff' },
      queEs: 'Unas páginas que el núcleo escribe y el proceso solo puede leer.',
      porQue: 'Así el proceso sabe la hora leyendo memoria, sin pedírsela a nadie.',
      cita: en('vdso', '«Example background»'),
    },
    {
      id: 'zona-de-mmap/vdso',
      padre: 'zona-de-mmap',
      nombre: 'La biblioteca del núcleo',
      ingles: 'vDSO',
      categoria: 'implementacion',
      capitulo: 'llamadas-al-sistema',
      ocupa: { regla: REGLA, desde: '0x7de4d428c000', hasta: '0x7de4d428dfff' },
      queEs: 'Un puñado de funciones que el núcleo mete en todos los procesos. No salen de ningún archivo.',
      porQue:
        'Entrar en el núcleo cuesta, y hay programas que preguntan la hora miles de veces por segundo. Estas funciones la calculan sin salir del proceso.',
      sinElla: 'Preguntar la hora volvería a costar una llamada al sistema.',
      casos: [
        caso(
          'Llamas a `clock_gettime`',
          'La biblioteca de C llama a la función de aquí, que lee los datos de la hora y vuelve.',
          en('vdso', '«Example background»'),
        ),
        caso(
          'Lo que pides no se puede saber leyendo memoria',
          'La función hace la llamada al sistema de verdad.',
        ),
      ],
      cita: en('vdso', '«DESCRIPTION»'),
    },
    {
      id: 'zona-de-mmap/enlazador',
      padre: 'zona-de-mmap',
      nombre: 'El enlazador dinámico',
      ingles: 'dynamic linker, ld.so',
      categoria: 'abi',
      capitulo: 'del-archivo-al-proceso',
      ocupa: { regla: REGLA, desde: '0x7de4d428e000', hasta: '0x7de4d42ccfff' },
      queEs:
        'El programa que carga las bibliotecas y conecta con ellas al tuyo. Se ejecuta antes que `main`.',
      porQue:
        'El núcleo carga el programa y a este, y nada más. Encontrar las bibliotecas y apuntar dónde ha caído cada función es trabajo suyo.',
      sinElla: 'Un programa que use bibliotecas compartidas no podría arrancar.',
      casos: [
        caso('Falta una biblioteca', 'El enlazador lo dice y termina el proceso. `main` no llega a empezar.'),
        caso(
          'El programa se enlazó con todo dentro',
          'No tiene cabecera que pida un enlazador, y el núcleo salta directamente a él.',
          en('execve', '«DESCRIPTION»'),
        ),
      ],
      cita: en('elf', '«Program header (Phdr)», PT_INTERP'),
    },

    // — La pila ————————————————————————————————————————————————————————————————————————
    {
      id: 'pila',
      padre: null,
      nombre: 'La pila',
      ingles: 'stack',
      categoria: 'implementacion',
      capitulo: 'llamadas-y-pila',
      ocupa: { regla: REGLA, desde: '0x7ffdd0825000', hasta: '0x7ffdd0845fff' },
      queEs: 'Donde el hilo principal apila cada llamada a función. Crece hacia abajo.',
      porQue:
        'La última función que empieza es la primera que acaba. Con una pila, hacer sitio para sus variables es restar a un registro, y liberarlo es sumar.',
      sinElla: 'No se podría llamar a una función desde otra ni guardar adónde hay que volver.',
      casos: [
        caso(
          'Una llamada necesita más de lo que hay',
          'Toca justo debajo de la zona, el núcleo reconoce la pila y la agranda. El programa no se entera.',
          en('vma', '«Virtual Memory Areas»'),
        ),
        {
          ...caso(
            'Una función se llama a sí misma sin parar',
            'La pila crece hasta su límite y el proceso recibe `SIGSEGV`.',
            en('getrlimit', 'RLIMIT_STACK'),
          ),
          recorrido: 'desbordar-la-pila',
        },
        caso(
          'Ejecutas algo que has escrito aquí',
          'Falla. Las pilas no son ejecutables, porque durante años fue la manera más fácil de colar código en un programa.',
        ),
      ],
      cifras: [
        medido('Lo que hay al empezar', '132 KiB', 'en esta ejecución'),
        medido('Hasta dónde puede crecer', '8 MiB', '`ulimit -s` en esta máquina'),
      ],
      cita: en('getrlimit', 'RLIMIT_STACK'),
    },
    {
      id: 'pila/marcos',
      padre: 'pila',
      nombre: 'Los marcos de llamada',
      ingles: 'stack frames',
      categoria: 'abi',
      capitulo: 'llamadas-y-pila',
      queEs: 'Uno por cada llamada en marcha, con sus variables y la dirección a la que hay que volver.',
      porQue: 'Dos llamadas a la misma función a la vez necesitan cada una sus variables.',
      casos: [
        caso(
          'Devuelves la dirección de una variable local',
          'Cuando la uses, ahí estará el marco de otra función. La dirección sigue valiendo, así que nadie avisa.',
        ),
      ],
      cita: en('abi', '§3.2.2, figura 3.3, p. 22'),
    },
    {
      id: 'pila/arranque',
      padre: 'pila',
      nombre: 'Lo que deja el núcleo',
      categoria: 'abi',
      ocupa: { regla: REGLA, desde: '0x7ffdd0844b80', hasta: '0x7ffdd0845fff' },
      queEs:
        'Los argumentos de la orden, el entorno y una lista de avisos, puestos en lo alto de la pila antes de empezar.',
      porQue: 'El programa no puede preguntar por ellos: cuando arranca, la única cosa que tiene es la pila.',
      casos: [
        caso(
          'Pasas miles de argumentos',
          'El núcleo pone un límite, que depende del tamaño máximo de la pila. Si te pasas, `execve` falla con `E2BIG`.',
          en('execve', '«Limits on size of arguments and environment»'),
        ),
        caso(
          'La biblioteca de C necesita saber dónde está la del núcleo',
          'Lo lee en la lista de avisos, en la entrada `AT_SYSINFO_EHDR`.',
          en('vdso', '«Finding the vDSO»'),
        ),
      ],
      cita: en('abi', '§3.4.1, figura 3.9, p. 36'),
    },

    // — Más arriba —————————————————————————————————————————————————————————————————————
    {
      id: 'guarda-final',
      padre: null,
      nombre: 'La última página',
      ingles: 'guard hole',
      categoria: 'implementacion',
      ocupa: { regla: REGLA, desde: '0x7ffffffff000', hasta: '0x7fffffffffff' },
      queEs: 'La última página de la mitad del proceso, que el núcleo no deja usar.',
      porQue:
        'Es una separación. Una instrucción que empezara en los últimos bytes acabaría en direcciones que no existen.',
      cifras: [
        { nombre: 'Tamaño', valor: '4 KiB', categoria: 'implementacion', cita: en('mapa', '§30.2.1') },
      ],
      cita: en('mapa', '§30.2.1'),
    },
    {
      id: 'no-canonicas',
      padre: null,
      nombre: 'Las direcciones que no existen',
      ingles: 'non-canonical addresses',
      categoria: 'implementacion',
      capitulo: 'traducir-direcciones',
      ocupa: { regla: REGLA, desde: '0x800000000000', hasta: '0xffff7fffffffffff' },
      queEs: 'El hueco enorme que hay entre la mitad del proceso y la del núcleo.',
      porQue:
        'Un puntero tiene 64 bits y con cuatro niveles de tablas se traducen 48. Los de más arriba tienen que ser copias del bit 47, y las direcciones en que no lo son no valen.',
      casos: [
        caso(
          'Usas una',
          'El procesador ni siquiera mira las tablas. Llega `SIGSEGV`, y la dirección que te cuentan es 0, porque el núcleo no la sabe.',
        ),
        caso(
          'La máquina usa cinco niveles de tablas',
          'Se traducen 57 bits y este hueco es mucho más pequeño.',
          en('mapa', '§30.2.2'),
        ),
      ],
      cita: en('mapa', '§30.2.1'),
    },

    // — El núcleo ——————————————————————————————————————————————————————————————————————
    {
      id: 'nucleo',
      padre: null,
      nombre: 'La mitad del núcleo',
      categoria: 'implementacion',
      capitulo: 'nucleo-y-privilegios',
      ocupa: { regla: REGLA, desde: '0xffff800000000000', hasta: '0xffffffffffffffff' },
      queEs: 'Las direcciones del sistema operativo. El programa no puede tocarlas.',
      porQue:
        'Cuando el proceso hace una llamada, el núcleo tiene que estar ya en alguna parte. Con su propia mitad, atiende sin cambiar de espacio de direcciones.',
      sinElla: 'Cada llamada al sistema y cada interrupción tendrían que cambiar antes de tablas de páginas.',
      casos: [
        caso(
          'El programa lee una de estas direcciones',
          'El procesador ve que la página es solo del núcleo y no deja. Al proceso le llega `SIGSEGV`.',
        ),
        caso(
          'El procesador es de los que tienen Meltdown',
          'Mientras se ejecuta el programa, el núcleo casi no está en sus tablas. Solo queda lo justo para poder entrar.',
          en('pti', '«Overview»'),
        ),
      ],
      cita: en('mapa', '§30.2.1'),
    },
    {
      id: 'nucleo/toda-la-memoria',
      padre: 'nucleo',
      nombre: 'Toda la memoria física',
      ingles: 'direct map',
      categoria: 'implementacion',
      ocupa: { regla: REGLA, desde: '0xffff888000000000', hasta: '0xffffc87fffffffff' },
      queEs: 'La memoria física entera, seguida, vista desde aquí.',
      porQue:
        'El núcleo tiene que poder escribir en cualquier página de cualquier proceso. Así le basta con sumar un número a la dirección física.',
      cifras: [
        { nombre: 'Lo que cabe', valor: '64 TiB', categoria: 'implementacion', cita: en('mapa', '§30.2.1') },
      ],
      cita: en('mapa', '§30.2.1'),
    },
    {
      id: 'nucleo/vmalloc',
      padre: 'nucleo',
      nombre: 'Las reservas del núcleo',
      ingles: 'vmalloc area',
      categoria: 'implementacion',
      ocupa: { regla: REGLA, desde: '0xffffc90000000000', hasta: '0xffffe8ffffffffff' },
      queEs:
        'Donde el núcleo junta páginas sueltas para que parezcan seguidas. También van aquí los registros de los dispositivos.',
      porQue:
        'Con la memoria muy usada no quedan trozos grandes seguidos. Las tablas de páginas permiten fingirlos.',
      cifras: [
        { nombre: 'Tamaño', valor: '32 TiB', categoria: 'implementacion', cita: en('mapa', '§30.2.1') },
      ],
      cita: en('mapa', '§30.2.1'),
    },
    {
      id: 'nucleo/una-ficha-por-pagina',
      padre: 'nucleo',
      nombre: 'Una ficha por página física',
      ingles: 'vmemmap',
      categoria: 'implementacion',
      ocupa: { regla: REGLA, desde: '0xffffea0000000000', hasta: '0xffffeaffffffffff' },
      queEs: 'Una lista con un `struct page` por cada página de memoria física: quién la usa y para qué.',
      porQue: 'Para saber si una página se puede reutilizar hay que saber quién la está usando todavía.',
      cifras: [
        { nombre: 'Tamaño', valor: '1 TiB', categoria: 'implementacion', cita: en('mapa', '§30.2.1') },
      ],
      cita: en('mapa', '§30.2.1'),
    },
    {
      id: 'nucleo/codigo',
      padre: 'nucleo',
      nombre: 'El código del núcleo',
      categoria: 'implementacion',
      capitulo: 'llamadas-al-sistema',
      ocupa: { regla: REGLA, desde: '0xffffffff80000000', hasta: '0xffffffff9fffffff' },
      queEs: 'Las instrucciones y las variables del sistema operativo.',
      porQue: 'Cuando el programa ejecuta `syscall`, el procesador salta a una dirección de aquí.',
      cifras: [
        { nombre: 'Tamaño', valor: '512 MiB', categoria: 'implementacion', cita: en('mapa', '§30.2.1') },
      ],
      cita: en('mapa', '§30.2.1'),
    },
    {
      id: 'nucleo/modulos',
      padre: 'nucleo',
      nombre: 'Los módulos',
      categoria: 'implementacion',
      ocupa: { regla: REGLA, desde: '0xffffffffa0000000', hasta: '0xfffffffffeffffff' },
      queEs: 'El código que se añade al núcleo en marcha, como el de una tarjeta que acabas de enchufar.',
      porQue:
        'Va pegado al código del núcleo para poder llamarlo con saltos cortos, que solo alcanzan 2 GiB.',
      cifras: [
        { nombre: 'Tamaño', valor: '1520 MiB', categoria: 'implementacion', cita: en('mapa', '§30.2.1') },
      ],
      cita: en('mapa', '§30.2.1'),
    },
    {
      id: 'nucleo/vsyscall',
      padre: 'nucleo',
      nombre: 'La puerta vieja',
      ingles: 'vsyscall',
      categoria: 'implementacion',
      ocupa: { regla: REGLA, desde: '0xffffffffff600000', hasta: '0xffffffffff600fff' },
      queEs:
        'Una página en una dirección fija, que es igual en todos los procesos. Es una manera antigua de preguntar la hora.',
      porQue:
        'Hay programas antiguos compilados para saltar a esta dirección. Se conserva para que sigan funcionando.',
      casos: [
        caso(
          'Un programa salta aquí',
          'Se detiene un momento, el núcleo hace lo que pedía y lo devuelve. Funciona, y es más lento que la biblioteca de ahora.',
          en('vdso', '«Example background»'),
        ),
      ],
      cita: en('mapa', '§30.2.1'),
    },
    {
      id: 'nucleo/zonas',
      padre: 'nucleo',
      nombre: 'La lista de zonas',
      ingles: 'virtual memory areas (VMA)',
      categoria: 'implementacion',
      capitulo: 'memoria-virtual',
      queEs:
        'Lo que el núcleo tiene apuntado de este proceso: qué trozos valen, con qué permisos y qué hay detrás.',
      porQue:
        'Cuando falta una página, alguien tiene que decidir si es un fallo del programa o una página que todavía no se había traído. Se mira aquí.',
      sinElla: 'El núcleo no sabría distinguir un error de una página pendiente.',
      casos: [
        caso(
          'Falta una página y la dirección está en la lista',
          'Se consigue la página, de un archivo o llena de ceros, y la instrucción se repite como si nada.',
        ),
        caso(
          'Falta una página y la dirección no está',
          'Llega `SIGSEGV`.',
          en('vma', '«Virtual Memory Areas»'),
        ),
        caso(
          'Lees `/proc/self/maps`',
          'Te enseña esta lista, una zona por línea. De ahí salen las direcciones de esta lámina.',
          en('maps', '«DESCRIPTION»'),
        ),
      ],
      cita: en('vma', '«Virtual Memory Areas»'),
    },
    {
      id: 'nucleo/tablas',
      padre: 'nucleo',
      nombre: 'Las tablas de páginas',
      categoria: 'implementacion',
      capitulo: 'traducir-direcciones',
      queEs: 'Lo que consulta el procesador para saber en qué página física cae cada dirección.',
      porQue:
        'La lista de zonas es cómoda para el núcleo y lenta para el procesador, que traduce en cada acceso. Las tablas están hechas para él.',
      sinElla: 'El procesador no podría traducir ninguna dirección, y el proceso no podría dar un paso.',
      casos: [
        caso('El proceso acaba de empezar', 'Están casi vacías. Se rellenan según se tocan las páginas.'),
        caso(
          'Dos procesos usan la misma dirección',
          'Cada uno tiene sus tablas, y la misma dirección lleva a páginas físicas distintas.',
        ),
      ],
      cita: en('mapa', '§30.2'),
    },
  ],
  relaciones,
  recorridos,
};

export default lamina;
