import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const SMAPS = '03-especificacion-2025-man-man5_proc_pid_smaps';
const MAPS = '03-especificacion-2025-man-man5_proc_pid_maps';
const PROC = '03-especificacion-2025-linux-proc';

/** Lo que escribe el programa del capítulo, con unas direcciones de ejemplo y sin las líneas que no se explican. */
const texto = `7f3a5c200000-7f3a5c300000 rw-p 00000000 00:00 0
Size:               1024 kB
Rss:                 400 kB
Pss:                 260 kB
Shared_Clean:          0 kB
Shared_Dirty:        280 kB
Private_Clean:         0 kB
Private_Dirty:       120 kB
Referenced:          400 kB
Anonymous:           400 kB
Swap:                  0 kB
`;

const diseccion: Diseccion = {
  id: 'dis-una-region-de-smaps',
  titulo: 'Las cuentas de una región en smaps',
  pregunta: '¿Qué dice cada línea sobre estas cien páginas?',
  gramatica: 'text',
  texto,
  seLee:
    'Una región anónima de 1 MiB en la que se puede leer y escribir. Tiene 400 kB en la memoria. De ellos, 280 los comparte con otro proceso y 120 son solo suyos, así que le tocan 260. No ha salido nada al espacio de intercambio.',
  tramos: {
    region: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 48 }],
    'region/direcciones': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 26 }],
    'region/permisos': [{ linea: 1, columna: 27, lineaFinal: 1, columnaFinal: 31 }],
    'region/archivo': [{ linea: 1, columna: 32, lineaFinal: 1, columnaFinal: 48 }],
    cuanta: [{ linea: 2, columna: 1, lineaFinal: 4, columnaFinal: 28 }],
    'cuanta/size': [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 28 }],
    'cuanta/rss': [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 28 }],
    'cuanta/pss': [{ linea: 4, columna: 1, lineaFinal: 4, columnaFinal: 28 }],
    'de-quien': [{ linea: 5, columna: 1, lineaFinal: 8, columnaFinal: 28 }],
    'de-quien/shared-clean': [{ linea: 5, columna: 1, lineaFinal: 5, columnaFinal: 28 }],
    'de-quien/shared-dirty': [{ linea: 6, columna: 1, lineaFinal: 6, columnaFinal: 28 }],
    'de-quien/private-clean': [{ linea: 7, columna: 1, lineaFinal: 7, columnaFinal: 28 }],
    'de-quien/private-dirty': [{ linea: 8, columna: 1, lineaFinal: 8, columnaFinal: 28 }],
    'como-esta': [{ linea: 9, columna: 1, lineaFinal: 11, columnaFinal: 28 }],
    'como-esta/referenced': [{ linea: 9, columna: 1, lineaFinal: 9, columnaFinal: 28 }],
    'como-esta/anonymous': [{ linea: 10, columna: 1, lineaFinal: 10, columnaFinal: 28 }],
    'como-esta/swap': [{ linea: 11, columna: 1, lineaFinal: 11, columnaFinal: 28 }],
  },
  piezas: [
    {
      id: 'region',
      padre: null,
      nombre: 'Qué región es',
      categoria: 'implementacion',
      queEs:
        'La misma línea que enseña `/proc/PID/maps`. Dice dónde está la región y qué se puede hacer con ella.',
      porQue:
        'Sin ella, las cuentas de debajo no se sabría de qué son. Con las direcciones de un programa en la mano, aquí se busca a qué región pertenecen.',
      cita: { recurso: MAPS, lugar: 'DESCRIPTION' },
    },
    {
      id: 'region/direcciones',
      padre: 'region',
      nombre: 'Las direcciones',
      categoria: 'implementacion',
      queEs: 'Dónde empieza la región y la primera dirección que ya no es suya, en hexadecimal.',
      porQue: 'Al restarlas sale el tamaño. Aquí la diferencia es `0x100000`, 1 MiB, que son 256 páginas.',
      detalle: [
        'Cambian en cada ejecución, porque Linux coloca las regiones al azar para que un atacante no sepa dónde está cada cosa.',
      ],
    },
    {
      id: 'region/permisos',
      padre: 'region',
      nombre: 'Los permisos',
      categoria: 'implementacion',
      queEs:
        'Se puede leer (`r`) y escribir (`w`), y no se puede ejecutar (el guion). La `p` quiere decir que lo que se escribe es privado, con copia en escritura.',
      porQue:
        'Un acceso que no encaja con esto acaba en un fallo de página y casi siempre en la muerte del proceso.',
      detalle: [
        'Con `MAP_SHARED` habría una `s` en lugar de la `p`. No tiene que ver con las líneas Shared y Private de más abajo, que cuentan quién usa ahora cada marco.',
      ],
      cita: { recurso: MAPS, lugar: 'DESCRIPTION' },
    },
    {
      id: 'region/archivo',
      padre: 'region',
      nombre: 'De qué archivo viene',
      categoria: 'implementacion',
      queEs:
        'El sitio del archivo en el que empieza la región, el disco donde está y su número de inodo. Aquí todo son ceros porque no hay archivo.',
      porQue:
        'En las regiones de una biblioteca, detrás sale además la ruta, y así se sabe de quién es la memoria.',
      cita: { recurso: MAPS, lugar: 'DESCRIPTION' },
    },
    {
      id: 'cuanta',
      padre: null,
      nombre: 'Cuánta hay',
      categoria: 'implementacion',
      queEs: 'Tres medidas de la misma región, cada una más pequeña que la anterior.',
      porQue:
        'La primera cuenta direcciones, la segunda marcos y la tercera lo que le toca pagar a este proceso.',
    },
    {
      id: 'cuanta/size',
      padre: 'cuanta',
      nombre: '`Size`',
      categoria: 'implementacion',
      queEs: 'Lo que mide la región, haya marcos detrás o no.',
      porQue: 'Es lo que se pidió con `mmap`, 256 páginas de 4 kB.',
      cita: { recurso: SMAPS, lugar: 'DESCRIPTION' },
    },
    {
      id: 'cuanta/rss',
      padre: 'cuanta',
      nombre: '`Rss`',
      categoria: 'implementacion',
      queEs: 'La parte de la región que está ahora en la RAM.',
      porQue: 'De las 256 páginas, el programa ha escrito en cien. Las demás no han llegado a tener marco.',
      termino: 'memoria-residente',
      cita: { recurso: SMAPS, lugar: 'DESCRIPTION' },
    },
    {
      id: 'cuanta/pss',
      padre: 'cuanta',
      nombre: '`Pss`',
      categoria: 'implementacion',
      queEs: 'Las mismas cien páginas, con las compartidas divididas entre quienes las comparten.',
      porQue: 'Son 120 kB enteros más la mitad de 280, porque hay dos procesos.',
      termino: 'memoria-proporcional',
      cita: { recurso: PROC, lugar: 'apartado de smaps' },
    },
    {
      id: 'de-quien',
      padre: null,
      nombre: 'De quién es',
      categoria: 'implementacion',
      queEs: 'Las páginas residentes, repartidas en cuatro montones. Los cuatro suman siempre `Rss`.',
      porQue:
        'Las dos líneas `Private` son las páginas que no ve nadie más. En una región anónima como esta, es lo que se recuperaría si el proceso terminara ahora.',
      cita: { recurso: SMAPS, lugar: 'DESCRIPTION' },
    },
    {
      id: 'de-quien/shared-clean',
      padre: 'de-quien',
      nombre: '`Shared_Clean`',
      categoria: 'implementacion',
      queEs: 'Páginas que ven varios procesos y están igual que en su archivo.',
      porQue:
        'Aquí irían el código de los programas y el de las bibliotecas. Esta región no viene de ningún archivo.',
    },
    {
      id: 'de-quien/shared-dirty',
      padre: 'de-quien',
      nombre: '`Shared_Dirty`',
      categoria: 'implementacion',
      queEs: 'Páginas que ven varios procesos y se han modificado desde que se trajeron.',
      porQue: 'Son las setenta que el padre escribió antes de `fork` y nadie ha vuelto a tocar.',
    },
    {
      id: 'de-quien/private-clean',
      padre: 'de-quien',
      nombre: '`Private_Clean`',
      categoria: 'implementacion',
      queEs: 'Páginas que solo ve este proceso y están igual que en su archivo.',
      porQue:
        'Si un programa es el único que usa una biblioteca, su código aparece aquí. Son las más baratas de recuperar, porque basta con olvidarlas, y por eso el sistema ya las da por disponibles antes de que el programa termine.',
    },
    {
      id: 'de-quien/private-dirty',
      padre: 'de-quien',
      nombre: '`Private_Dirty`',
      categoria: 'implementacion',
      queEs: 'Páginas que solo ve este proceso y ha modificado.',
      porQue:
        'Son las treinta que el padre escribió con el hijo ya nacido. La copia en escritura le dio marcos nuevos.',
      termino: 'copia-en-escritura',
    },
    {
      id: 'como-esta',
      padre: null,
      nombre: 'Qué clase de memoria es',
      categoria: 'implementacion',
      queEs: 'Tres líneas que cortan la región de otra manera. No suman entre ellas.',
      porQue: 'Dicen qué podría hacer el sistema operativo con estas páginas si le faltara memoria.',
    },
    {
      id: 'como-esta/referenced',
      padre: 'como-esta',
      nombre: '`Referenced`',
      categoria: 'implementacion',
      queEs: 'La memoria que se ha tocado desde la última vez que se borró la marca.',
      porQue:
        'Escribiendo un `1` en `/proc/PID/clear_refs` se pone a cero. Al cabo de un rato, lo que haya vuelto a subir es lo que el programa está usando.',
      cita: { recurso: SMAPS, lugar: 'DESCRIPTION' },
    },
    {
      id: 'como-esta/anonymous',
      padre: 'como-esta',
      nombre: '`Anonymous`',
      categoria: 'implementacion',
      queEs: 'Las páginas que no vienen de ningún archivo.',
      porQue:
        'No hay un disco del que volver a leerlas. Si hace falta sitio, solo pueden ir al espacio de intercambio.',
      cita: { recurso: SMAPS, lugar: 'DESCRIPTION' },
    },
    {
      id: 'como-esta/swap',
      padre: 'como-esta',
      nombre: '`Swap`',
      categoria: 'implementacion',
      queEs: 'Las páginas anónimas que el sistema ya ha mandado al espacio de intercambio.',
      porQue:
        'No están en la RAM y no cuentan en `Rss`. Una región con mucho aquí irá lenta en cuanto el programa vuelva a ella.',
      termino: 'espacio-de-intercambio',
      cita: { recurso: SMAPS, lugar: 'DESCRIPTION' },
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'region',
      hacia: 'cuanta',
      explicacion: 'Las cuentas son de las direcciones que dice esta línea.',
    },
    {
      tipo: 'precede',
      desde: 'cuanta/size',
      hacia: 'cuanta/rss',
      explicacion: 'Primero se piden las direcciones y los marcos llegan al tocarlas.',
    },
    {
      tipo: 'alimenta',
      desde: 'cuanta/rss',
      hacia: 'de-quien',
      explicacion: 'Las páginas residentes son las que se reparten en los cuatro montones.',
    },
    {
      tipo: 'alimenta',
      desde: 'de-quien/private-dirty',
      hacia: 'cuanta/pss',
      explicacion: 'Cuentan enteras, 120 kB.',
    },
    {
      tipo: 'alimenta',
      desde: 'de-quien/shared-dirty',
      hacia: 'cuanta/pss',
      explicacion: 'Cuentan la mitad, 140 kB, porque las ven dos procesos.',
    },
    {
      tipo: 'compite',
      desde: 'cuanta/rss',
      hacia: 'como-esta/swap',
      explicacion: 'Una página está en la RAM o fuera, y al salir pasa de una cuenta a la otra.',
    },
    {
      tipo: 'alimenta',
      desde: 'region/direcciones',
      hacia: 'cuanta/size',
      explicacion: 'Al restar la primera de la segunda sale el tamaño.',
    },
    {
      tipo: 'controla',
      desde: 'region/permisos',
      hacia: 'de-quien/private-dirty',
      explicacion:
        'Con la `p`, quien escribe en una página compartida se lleva una copia, y la copia se cuenta aquí.',
    },
    {
      tipo: 'controla',
      desde: 'region/archivo',
      hacia: 'como-esta/anonymous',
      explicacion: 'Como no hay ningún archivo detrás, todas las páginas son anónimas.',
    },
    {
      tipo: 'transforma',
      desde: 'de-quien/shared-clean',
      hacia: 'de-quien/shared-dirty',
      explicacion:
        'En una región pedida con `MAP_SHARED`, al escribir en la página pasa de un montón al otro.',
    },
    {
      tipo: 'alimenta',
      desde: 'de-quien/private-clean',
      hacia: 'cuanta/pss',
      explicacion: 'Cuentan enteras, igual que las de `Private_Dirty`.',
    },
    {
      tipo: 'describe',
      desde: 'como-esta/referenced',
      hacia: 'cuanta/rss',
      explicacion: 'Dice qué parte de lo residente se ha usado desde que se borró la marca.',
    },
    {
      tipo: 'precede',
      desde: 'como-esta/anonymous',
      hacia: 'como-esta/swap',
      explicacion: 'Son las que pueden acabar ahí. Las de un archivo se tiran o se escriben en él.',
    },
  ],
  recorridos: [
    {
      id: 'de-cien-paginas-a-260-kb',
      titulo: 'De cien páginas a 260 kB',
      pasos: [
        {
          pieza: 'region/permisos',
          texto: 'Se puede leer y escribir, y es privada. Es la región que el programa ha pedido con `mmap`.',
        },
        { pieza: 'cuanta/size', texto: 'Mide 1024 kB, 256 páginas.' },
        { pieza: 'cuanta/rss', texto: 'Solo 400 kB están en la RAM, las cien páginas escritas.' },
        {
          pieza: 'de-quien/private-dirty',
          texto: 'Treinta de ellas, 120 kB, son copias que se llevó el padre al volver a escribir.',
        },
        {
          pieza: 'de-quien/shared-dirty',
          texto: 'Las otras setenta, 280 kB, las siguen viendo el padre y el hijo.',
        },
        {
          pieza: 'cuanta/pss',
          texto: '120 más la mitad de 280 son 260 kB. Es lo que le toca a este proceso.',
        },
        {
          pieza: 'como-esta/anonymous',
          texto:
            'Las cien son anónimas. Si hubiera que sacarlas de la RAM, tendrían que ir al espacio de intercambio.',
        },
      ],
    },
  ],
  fuentes: [
    { recurso: SMAPS, lugar: 'DESCRIPTION' },
    { recurso: MAPS, lugar: 'DESCRIPTION' },
    { recurso: PROC, lugar: 'apartado de smaps' },
  ],
};

export default diseccion;
