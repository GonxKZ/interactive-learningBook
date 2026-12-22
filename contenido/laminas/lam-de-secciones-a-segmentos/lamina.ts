import type { Lamina } from '#dominio/anatomia/lamina.ts';

const ELF = '03-especificacion-1995-tis-elf-1.2';
const DREPPER = '03-especificacion-2011-drepper-dsohowto';
const MAPS = '03-especificacion-2025-man-man5_proc_pid_maps';

const lamina: Lamina = {
  id: 'lam-de-secciones-a-segmentos',
  titulo: 'El archivo `mapa` y las cinco páginas que salen de él',
  pregunta: '¿Qué bytes del archivo acaban en la memoria, y dónde?',
  omite: [
    'Las bibliotecas. Aquí solo está lo que `execve` proyecta del propio ejecutable.',
    'Las secciones van agrupadas, porque treinta por separado no se leerían. Los tamaños sí están a escala, también los huecos.',
    'Son las medidas de `mapa.c` compilado con GCC 15.2 y enlazado con GNU ld 2.46. Con otras versiones cambian los números y el orden se mantiene parecido.',
  ],
  fuentes: [
    { recurso: ELF, lugar: 'libro I, p. 1-1, y libro III, p. A-7 y A-8' },
    { recurso: DREPPER, lugar: '§1.1' },
    { recurso: MAPS, lugar: '«Description»' },
  ],
  piezas: [
    {
      id: 'archivo',
      padre: null,
      nombre: 'El archivo `mapa`',
      categoria: 'implementacion',
      queEs: 'El ejecutable tal como está en el disco, del primer byte al último.',
      porQue: 'Un programa tiene que poder guardarse y copiarse aunque nadie lo esté ejecutando.',
      cifras: [{ nombre: 'Tamaño', valor: '16 184 bytes', categoria: 'observacion', matiz: 'con GCC 15.2' }],
    },
    {
      id: 'archivo/cabecera',
      padre: 'archivo',
      nombre: 'La cabecera',
      ingles: 'ELF header',
      categoria: 'implementacion',
      queEs: 'Los 64 primeros bytes. Dicen para qué procesador es y dónde están los dos índices.',
      porQue: 'Alguien tiene que estar en un sitio conocido para que se encuentre todo lo demás.',
      sinElla: 'Linux ni siquiera sabe que es un ejecutable y no intenta cargarlo.',
      cita: { recurso: ELF, lugar: 'libro I, p. 1-3 a 1-5' },
    },
    {
      id: 'archivo/segmentos',
      padre: 'archivo',
      nombre: 'El índice de segmentos',
      ingles: 'program header table',
      categoria: 'implementacion',
      queEs:
        'Catorce fichas de 56 bytes. Las cuatro de tipo `LOAD` dicen qué tramo del archivo va a qué dirección.',
      porQue: 'Quien carga un programa quiere hacerlo deprisa, y le basta con saber permisos y direcciones.',
      sinElla: 'No hay nada que cargar. El programa no llega a empezar.',
      cita: { recurso: ELF, lugar: 'libro I, p. 2-2 a 2-4' },
    },
    {
      id: 'archivo/consulta',
      padre: 'archivo',
      nombre: 'Lo que consulta el enlazador dinámico',
      categoria: 'implementacion',
      queEs: 'Qué bibliotecas hacen falta, qué funciones se les piden y qué casillas hay que rellenar.',
      porQue: 'Al compilar no se sabe dónde va a estar `printf`, así que se deja apuntado lo que falta.',
      detalle: [
        'Son nueve secciones, de `.note.gnu.build-id` a `.rela.plt`. Van en el primer segmento, que solo se puede leer.',
      ],
      cita: { recurso: ELF, lugar: 'libro III, p. A-10' },
    },
    {
      id: 'archivo/codigo',
      padre: 'archivo',
      nombre: 'El código',
      categoria: 'implementacion',
      queEs: '`.text` y otras cinco secciones pequeñas, todas de instrucciones. Son 809 bytes.',
      porQue: 'Es lo único que necesita permiso de ejecución, y por eso va aparte.',
    },
    {
      id: 'archivo/constantes',
      padre: 'archivo',
      nombre: 'Las constantes',
      categoria: 'implementacion',
      queEs:
        '`.rodata`, con los textos entre comillas, y las tablas con las que un depurador recorre la pila.',
      porQue: 'Si nadie va a cambiarlas, se pueden cerrar a la escritura y compartir entre procesos.',
    },
    {
      id: 'archivo/tablas',
      padre: 'archivo',
      nombre: 'Las tablas que se rellenan al cargar',
      categoria: 'implementacion',
      queEs: '`.init_array`, `.dynamic` y la GOT. Hay que escribir direcciones en ellas una sola vez.',
      porQue: 'Las direcciones de las bibliotecas no se conocen hasta que el proceso está en marcha.',
      detalle: [
        'El enlazador las deja juntas y a propósito al final de una página. Así, cuando ya están llenas, se puede cerrar la página entera sin tocar `.data`.',
      ],
    },
    {
      id: 'archivo/datos',
      padre: 'archivo',
      nombre: '`.data`',
      categoria: 'implementacion',
      queEs:
        'Las variables con duración estática que empiezan con algún valor. En este programa son 16 bytes.',
      porQue: 'Su valor inicial tiene que estar escrito en alguna parte.',
    },
    {
      id: 'archivo/para-enlazar',
      padre: 'archivo',
      nombre: 'Lo que no se carga',
      categoria: 'implementacion',
      queEs: 'La firma del compilador y los nombres de todos los símbolos.',
      porQue:
        'Les sirven a `nm`, a `gdb` y a quien vuelva a enlazar. Al programa en marcha no le hacen falta.',
      detalle: [
        'Con `strip` se quita. Este ejecutable baja de 16 184 a 14 464 bytes y sigue funcionando igual.',
      ],
    },
    {
      id: 'archivo/secciones',
      padre: 'archivo',
      nombre: 'El índice de secciones',
      ingles: 'section header table',
      categoria: 'implementacion',
      queEs: 'Una ficha de 64 bytes por sección, con su nombre, su posición y su tamaño.',
      porQue:
        'El enlazador junta trozos del mismo tipo de muchos archivos, y necesita saber cuál es cada uno.',
      sinElla: 'El programa funciona igual. Es la predicción que hiciste al principio del capítulo.',
      cita: { recurso: ELF, lugar: 'libro I, p. 1-9 a 1-11' },
    },
    {
      id: 'memoria',
      padre: null,
      nombre: 'La memoria del proceso',
      categoria: 'implementacion',
      queEs: 'Cinco páginas seguidas de 4096 bytes, a partir de `555555554000`.',
      porQue:
        'Los permisos se dan por páginas enteras, así que lo que necesita permisos distintos no puede compartir una.',
      cifras: [
        {
          nombre: 'Lo que ocupa',
          valor: '20 480 bytes',
          categoria: 'observacion',
          matiz: 'más que el archivo',
        },
      ],
    },
    {
      id: 'memoria/pagina-0',
      padre: 'memoria',
      nombre: 'Página 0, `r--`',
      categoria: 'implementacion',
      queEs: 'Los primeros 4096 bytes del archivo, con la cabecera y todo.',
      porQue: 'El enlazador dinámico lee aquí el índice de segmentos y lo que tiene que buscar.',
    },
    {
      id: 'memoria/pagina-1',
      padre: 'memoria',
      nombre: 'Página 1, `r-x`',
      categoria: 'implementacion',
      queEs: 'El código. Se puede leer y ejecutar, y no se puede escribir.',
      porQue:
        'Si se pudiera escribir, un error o un atacante podrían cambiar el programa mientras se ejecuta.',
    },
    {
      id: 'memoria/pagina-2',
      padre: 'memoria',
      nombre: 'Página 2, `r--`',
      categoria: 'implementacion',
      queEs:
        'Las constantes. Por el final asoman las tablas del segmento siguiente, porque están en la misma página del archivo.',
      porQue: 'Se proyectan páginas enteras. Lo que haya al lado viene también.',
    },
    {
      id: 'memoria/pagina-3',
      padre: 'memoria',
      nombre: 'Página 3, las tablas',
      categoria: 'implementacion',
      queEs:
        'Otra vez la misma página del archivo, ahora para usar las tablas. Empieza en `rw-` y acaba en `r--`.',
      porQue: 'Hay que poder escribir en ella un rato, mientras se rellenan las direcciones.',
    },
    {
      id: 'memoria/pagina-4',
      padre: 'memoria',
      nombre: 'Página 4, `rw-`',
      categoria: 'implementacion',
      queEs: 'Los 16 bytes de `.data` y, detrás, ceros.',
      porQue: 'Es la única del ejecutable en la que el programa puede escribir mientras funciona.',
    },
    {
      id: 'memoria/pagina-4/bss',
      padre: 'memoria/pagina-4',
      nombre: '`.bss`',
      categoria: 'implementacion',
      queEs:
        'Ocho bytes a cero que no están en ninguna parte del archivo. Allí solo hay apuntado cuántos son.',
      porQue: 'Guardar ceros en el disco no sirve de nada.',
      detalle: [
        'En esa posición el archivo tiene la firma de GCC. Al cargar el programa se borra desde aquí hasta el final de la página, y la firma no llega a verse.',
      ],
      cita: { recurso: ELF, lugar: 'libro III, p. A-8' },
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'archivo/cabecera',
      hacia: 'archivo/segmentos',
      explicacion: 'Dice en qué posición empieza y cuántas fichas tiene. En este archivo va justo detrás.',
    },
    {
      tipo: 'apunta',
      desde: 'archivo/cabecera',
      hacia: 'archivo/secciones',
      explicacion: 'Está al final del archivo, y sin este número no habría forma de encontrarlo.',
    },
    {
      tipo: 'necesita',
      desde: 'archivo/segmentos',
      hacia: 'archivo/cabecera',
      explicacion: 'Nadie más sabe dónde empieza ni cuántas fichas tiene.',
    },
    {
      tipo: 'necesita',
      desde: 'memoria',
      hacia: 'archivo/segmentos',
      explicacion: 'Cada página existe porque una ficha `LOAD` la pide.',
    },
    ...(
      [
        ['consulta', 'El primer `LOAD`, que empieza en el byte 0 y abarca también la cabecera.'],
        ['codigo', 'El segundo, con permiso de ejecución.'],
        ['constantes', 'El tercero, otra vez de solo lectura.'],
        ['tablas', 'El principio del cuarto, que además está señalado en la ficha `GNU_RELRO`.'],
        ['datos', 'El final del cuarto, 16 bytes.'],
      ] as const
    ).map(([trozo, explicacion]) => ({
      tipo: 'describe' as const,
      desde: 'archivo/segmentos',
      hacia: `archivo/${trozo}`,
      explicacion,
    })),
    {
      tipo: 'describe',
      desde: 'archivo/segmentos',
      hacia: 'memoria/pagina-4/bss',
      explicacion:
        'El cuarto `LOAD` mide 640 bytes en el archivo y 648 en la memoria. Esos ocho de más son `.bss`.',
    },
    {
      tipo: 'describe',
      desde: 'archivo/secciones',
      hacia: 'archivo/para-enlazar',
      explicacion:
        'Es el único índice que lo nombra. Ningún segmento lo incluye, y por eso no llega a la memoria.',
    },
    {
      tipo: 'alimenta',
      desde: 'archivo/consulta',
      hacia: 'memoria/pagina-0',
      explicacion: 'Mismos bytes y misma posición dentro de la página.',
    },
    {
      tipo: 'alimenta',
      desde: 'archivo/codigo',
      hacia: 'memoria/pagina-1',
      explicacion: 'Empieza en la posición `1000` del archivo y en la `1000` de la memoria.',
    },
    {
      tipo: 'alimenta',
      desde: 'archivo/constantes',
      hacia: 'memoria/pagina-2',
      explicacion: 'De la posición `2000` a la `2000`.',
    },
    {
      tipo: 'alimenta',
      desde: 'archivo/tablas',
      hacia: 'memoria/pagina-3',
      explicacion:
        'De la posición `2d90` del archivo a la `3d90` de la memoria. Cambia la página y no las tres últimas cifras.',
    },
    {
      tipo: 'alimenta',
      desde: 'archivo/datos',
      hacia: 'memoria/pagina-4',
      explicacion: 'De la posición `3000` a la `4000`.',
    },
    {
      tipo: 'equivale',
      desde: 'memoria/pagina-2',
      hacia: 'memoria/pagina-3',
      explicacion:
        'Recién cargadas son la misma página del archivo, proyectada dos veces con permisos distintos.',
    },
  ],
  recorridos: [
    {
      id: 'del-indice-a-los-ceros',
      titulo: 'De la cabecera a una variable a cero',
      pasos: [
        {
          pieza: 'archivo/cabecera',
          texto: '`execve` lee el principio del archivo y busca los cuatro bytes de un ELF.',
        },
        {
          pieza: 'archivo/segmentos',
          texto: 'La cabecera le lleva al índice de segmentos. Tiene cuatro `LOAD`.',
        },
        {
          pieza: 'archivo/datos',
          texto:
            'El último acaba en `.data`. En el archivo mide 640 bytes y en la memoria tiene que medir 648.',
        },
        {
          pieza: 'memoria/pagina-4',
          texto: 'Proyecta la página entera, y con ella vienen bytes que no son del segmento.',
        },
        {
          pieza: 'memoria/pagina-4/bss',
          texto: 'Los borra. Los ocho primeros ceros son las variables de `.bss`.',
        },
      ],
    },
    {
      id: 'una-pagina-dos-veces',
      titulo: 'La página del archivo que sale dos veces',
      pasos: [
        { pieza: 'archivo/constantes', texto: 'Las constantes acaban en la posición `2188`.' },
        {
          pieza: 'archivo/tablas',
          texto: 'Las tablas empiezan en la `2d90`, en la misma página del archivo.',
        },
        { pieza: 'memoria/pagina-2', texto: 'Se proyecta una vez con `r--` para leer las constantes.' },
        {
          pieza: 'memoria/pagina-3',
          texto: 'Y otra, 4096 bytes más arriba, con `rw-` para poder rellenar las tablas.',
        },
      ],
    },
  ],
};

export default lamina;
