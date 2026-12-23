import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const MANUAL = '03-especificacion-2025-man-man2_mmap';

const diseccion: Diseccion = {
  id: 'dis-pedir-direcciones',
  titulo: 'Una petición de direcciones, parte por parte',
  pregunta: '¿Qué le pide a Linux cada parte de una llamada a `mmap`?',
  gramatica: 'c',
  texto: 'int *p = mmap(NULL, 4096, PROT_READ | PROT_WRITE, MAP_SHARED, fd, 0);\n',
  seLee:
    'Añade a mi espacio 4096 bytes donde a ti te venga bien, para leer y escribir, que sean los del archivo `fd` desde el principio, compartidos con cualquiera que lo tenga abierto. En `p`, guarda dónde han quedado.',
  tramos: {
    llamada: [{ linea: 1, columna: 10, lineaFinal: 1, columnaFinal: 69 }],
    'llamada/donde': [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 19 }],
    'llamada/cuanto': [{ linea: 1, columna: 21, lineaFinal: 1, columnaFinal: 25 }],
    'llamada/permisos': [{ linea: 1, columna: 27, lineaFinal: 1, columnaFinal: 49 }],
    'llamada/permisos/leer': [{ linea: 1, columna: 27, lineaFinal: 1, columnaFinal: 36 }],
    'llamada/permisos/escribir': [{ linea: 1, columna: 39, lineaFinal: 1, columnaFinal: 49 }],
    'llamada/clase': [{ linea: 1, columna: 51, lineaFinal: 1, columnaFinal: 61 }],
    'llamada/archivo': [{ linea: 1, columna: 63, lineaFinal: 1, columnaFinal: 65 }],
    'llamada/desde': [{ linea: 1, columna: 67, lineaFinal: 1, columnaFinal: 68 }],
    resultado: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 7 }],
  },
  piezas: [
    {
      id: 'resultado',
      padre: null,
      nombre: '`int *p`',
      categoria: 'implementacion',
      queEs: 'Donde se guarda la dirección virtual del primer byte de la zona nueva.',
      porQue:
        'El programa no elige la dirección, así que tiene que apuntarla. Sin ella no podría usar nada de lo que ha pedido.',
      detalle: [
        'Si algo va mal, `mmap` no devuelve `NULL`. Devuelve `MAP_FAILED`, que es la dirección formada por todos los bits a uno. Un programa serio lo comprueba.',
      ],
      termino: 'direccion-virtual',
      cita: { recurso: MANUAL, lugar: 'RETURN VALUE' },
    },
    {
      id: 'llamada',
      padre: null,
      nombre: '`mmap(…)`',
      categoria: 'implementacion',
      queEs: 'Una llamada al sistema que añade una zona al espacio de direcciones del proceso.',
      porQue:
        'Un proceso no puede escribir en su propia tabla de páginas. Tiene que pedírselo al núcleo, que comprueba si le corresponde.',
      sinElla:
        'No habría manera de añadir memoria compartida ni archivos al espacio de un proceso en marcha.',
      detalle: [
        'Al volver no hay ningún marco nuevo. El núcleo ha apuntado que esas direcciones son del proceso, y los marcos llegan cuando se tocan.',
      ],
      termino: 'llamada-al-sistema',
      cita: { recurso: MANUAL, lugar: 'DESCRIPTION' },
    },
    {
      id: 'llamada/donde',
      padre: 'llamada',
      nombre: '`NULL`, dónde',
      categoria: 'implementacion',
      queEs: 'La dirección en la que se quiere la zona. Con `NULL` la elige el núcleo.',
      porQue: 'Casi nunca importa cuál sea, y el núcleo sabe qué direcciones están libres.',
      detalle: [
        'Si se da una dirección, es solo una sugerencia, salvo que se añada `MAP_FIXED`. Con esa palabra, lo que hubiera ya en esas direcciones desaparece sin avisar.',
      ],
      cita: { recurso: MANUAL, lugar: 'DESCRIPTION' },
    },
    {
      id: 'llamada/cuanto',
      padre: 'llamada',
      nombre: '`4096`, cuánto',
      categoria: 'implementacion',
      queEs: 'Los bytes que se quieren. Aquí, una página justa.',
      porQue: 'La zona se reparte en páginas enteras. Si se pide un byte, también se recibe una página.',
      termino: 'pagina',
      cita: { recurso: MANUAL, lugar: 'DESCRIPTION' },
    },
    {
      id: 'llamada/permisos',
      padre: 'llamada',
      nombre: 'Los permisos',
      categoria: 'implementacion',
      queEs: 'Qué se podrá hacer con las páginas. Acaban en los bits de cada línea de la tabla.',
      porQue:
        'La MMU los comprueba en cada acceso, así que un error se descubre en la instrucción que lo comete.',
      detalle: [
        'La barra `|` junta los bits de los dos permisos, como al construir una máscara.',
        'Con `PROT_NONE` no se puede hacer nada con la zona. Sirve para apartar direcciones o para poner una trampa detrás de un array.',
      ],
      cita: { recurso: MANUAL, lugar: 'DESCRIPTION' },
    },
    {
      id: 'llamada/permisos/leer',
      padre: 'llamada/permisos',
      nombre: '`PROT_READ`',
      categoria: 'implementacion',
      queEs: 'Las páginas se podrán leer.',
      porQue: 'Con `PROT_NONE`, que no da ningún permiso, hasta una lectura termina en `SIGSEGV`.',
      detalle: [
        'En x86-64 no se puede tener una página en la que se escriba y no se lea. Quien pide solo `PROT_WRITE` recibe los dos permisos.',
      ],
      cita: { recurso: MANUAL, lugar: 'DESCRIPTION y VERSIONS' },
    },
    {
      id: 'llamada/permisos/escribir',
      padre: 'llamada/permisos',
      nombre: '`PROT_WRITE`',
      categoria: 'implementacion',
      queEs: 'Las páginas se podrán escribir.',
      porQue: 'Si esta zona solo la fuera a leer este proceso, quitarlo evitaría estropearla por error.',
      cita: { recurso: MANUAL, lugar: 'DESCRIPTION' },
    },
    {
      id: 'llamada/clase',
      padre: 'llamada',
      nombre: '`MAP_SHARED`, para quién',
      categoria: 'implementacion',
      queEs: 'Los cambios se ven desde todas las zonas que tengan el mismo archivo.',
      porQue:
        'Es lo que hace que las dos direcciones del programa lleven al mismo marco, y que el 7 escrito por una se lea por la otra.',
      sinElla:
        'Hay que decir siempre `MAP_SHARED` o `MAP_PRIVATE`. Con `MAP_PRIVATE`, al escribir se haría una copia de la página, y por la otra dirección se seguiría leyendo un cero.',
      termino: 'marco-de-pagina',
      cita: { recurso: MANUAL, lugar: '«The flags argument»' },
    },
    {
      id: 'llamada/archivo',
      padre: 'llamada',
      nombre: '`fd`, de qué archivo',
      categoria: 'implementacion',
      queEs: 'El descriptor del archivo cuyos bytes van a aparecer en la memoria.',
      sinElla: 'Con `MAP_SHARED` y un descriptor que no sirve, `mmap` devuelve `MAP_FAILED`.',
      porQue:
        'Es la manera de decir, en dos llamadas distintas o en dos procesos, que se habla de los mismos marcos.',
      detalle: ['Para memoria corriente, sin archivo, se añade `MAP_ANONYMOUS` y aquí se pone −1.'],
      termino: 'descriptor-de-archivo',
      cita: { recurso: MANUAL, lugar: 'DESCRIPTION' },
    },
    {
      id: 'llamada/desde',
      padre: 'llamada',
      nombre: '`0`, desde qué byte del archivo',
      categoria: 'implementacion',
      queEs:
        'A partir de qué posición del archivo se cuenta. Tiene que ser un múltiplo del tamaño de página.',
      porQue:
        'Una línea de la tabla lleva a un marco entero. No se puede empezar una página a mitad de otra.',
      cita: { recurso: MANUAL, lugar: 'DESCRIPTION' },
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'llamada/donde',
      hacia: 'resultado',
      explicacion: 'Con `NULL`, el valor de `p` lo decide el núcleo.',
    },
    {
      tipo: 'describe',
      desde: 'llamada/cuanto',
      hacia: 'resultado',
      explicacion: 'Dice cuántos bytes se pueden usar a partir de `p`.',
    },
    {
      tipo: 'acuerda',
      desde: 'llamada/permisos/leer',
      hacia: 'llamada/permisos/escribir',
      explicacion: 'La barra `|` pide los dos a la vez.',
    },
    {
      tipo: 'alimenta',
      desde: 'llamada',
      hacia: 'resultado',
      explicacion: 'La llamada devuelve la dirección en la que ha quedado la zona.',
    },
    {
      tipo: 'necesita',
      desde: 'llamada/clase',
      hacia: 'llamada/archivo',
      explicacion: 'Se comparte lo que hay en un archivo, y el descriptor dice en cuál.',
    },
    {
      tipo: 'necesita',
      desde: 'llamada/desde',
      hacia: 'llamada/archivo',
      explicacion: 'Es una posición dentro de ese archivo. Sin archivo no significa nada.',
    },
    {
      tipo: 'protege',
      desde: 'llamada/permisos',
      hacia: 'resultado',
      explicacion: 'Dicen qué se podrá hacer a través de esa dirección.',
    },
  ],
  recorridos: [
    {
      id: 'dos-veces-la-misma-linea',
      titulo: 'Por qué dos llamadas iguales dan dos direcciones y un solo marco',
      pasos: [
        {
          pieza: 'llamada/donde',
          texto: 'Las dos dicen `NULL`, así que el núcleo busca sitio cada vez y da dos direcciones.',
        },
        {
          pieza: 'llamada/archivo',
          texto: 'Las dos nombran el mismo archivo, y ese archivo tiene una sola página.',
        },
        { pieza: 'llamada/clase', texto: 'Las dos quieren compartirla, así que nadie hace una copia.' },
        { pieza: 'resultado', texto: 'Quedan dos punteros distintos a los mismos bytes.' },
      ],
    },
  ],
  fuentes: [{ recurso: MANUAL, lugar: 'DESCRIPTION y RETURN VALUE' }],
};

export default diseccion;
