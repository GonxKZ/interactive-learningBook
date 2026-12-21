import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const MAPS = '03-especificacion-2025-man-man5_proc_pid_maps';
const DESCRIPCION = '«Description»';

const texto = `555555558000-555555559000 rw-p 00003000 00:26 129565                     espejo
`;

const tramo = (desde: number, hasta: number) =>
  [{ linea: 1, columna: desde, lineaFinal: 1, columnaFinal: hasta }] as const;

const diseccion: Diseccion = {
  id: 'dis-linea-del-mapa',
  titulo: 'Una región del mapa',
  pregunta: '¿Qué dice de una región cada una de sus seis columnas?',
  gramatica: 'txt',
  texto,
  seLee:
    'De la dirección 555555558000 hasta justo antes de la 555555559000 hay una página que se puede leer y escribir. Lo que se escriba es solo de este proceso. Sus bytes vienen del archivo espejo, a partir de la posición 3000.',
  tramos: {
    direcciones: tramo(1, 26),
    'direcciones/principio': tramo(1, 13),
    'direcciones/final': tramo(14, 26),
    permisos: tramo(27, 31),
    'permisos/leer': tramo(27, 28),
    'permisos/escribir': tramo(28, 29),
    'permisos/ejecutar': tramo(29, 30),
    'permisos/privada': tramo(30, 31),
    desplazamiento: tramo(32, 40),
    dispositivo: tramo(41, 46),
    inodo: tramo(47, 53),
    ruta: tramo(74, 80),
  },
  piezas: [
    {
      id: 'direcciones',
      padre: null,
      nombre: 'Las direcciones',
      ingles: 'address',
      categoria: 'implementacion',
      queEs: 'El tramo del espacio de direcciones que ocupa la región.',
      porQue: 'Todo lo que está fuera de los tramos del mapa no existe para el proceso, y tocarlo lo mata.',
      termino: 'espacio-de-direcciones',
      cita: { recurso: MAPS, lugar: DESCRIPCION },
    },
    {
      id: 'direcciones/principio',
      padre: 'direcciones',
      nombre: 'La primera dirección',
      categoria: 'implementacion',
      queEs:
        'El primer byte de la región. Acaba en `000` porque una región empieza siempre en el borde de una página.',
      porQue:
        'Restándole la base del programa, `555555554000`, queda `4000`, que es la dirección que tenía la página en el ejecutable.',
    },
    {
      id: 'direcciones/final',
      padre: 'direcciones',
      nombre: 'La primera que ya no es suya',
      categoria: 'implementacion',
      queEs:
        'La dirección que viene detrás del último byte. La resta de las dos es el tamaño, `1000`, 4096 bytes.',
      porQue: 'Así el final de una región pegada a otra es justo el principio de la siguiente.',
    },
    {
      id: 'permisos',
      padre: null,
      nombre: 'Los permisos',
      ingles: 'perms',
      categoria: 'implementacion',
      queEs: 'Cuatro letras, una por posición. Un guion quiere decir que ese permiso falta.',
      porQue:
        'Las tres primeras las comprueba el procesador en cada acceso. La cuarta la usa Linux al escribir.',
      cita: { recurso: MAPS, lugar: DESCRIPCION },
    },
    {
      id: 'permisos/leer',
      padre: 'permisos',
      nombre: '`r`, leer',
      categoria: 'implementacion',
      queEs: 'Se pueden leer sus bytes.',
      porQue: 'También se pueden reservar direcciones sin permiso de nada. Al tocarlas, el proceso muere.',
    },
    {
      id: 'permisos/escribir',
      padre: 'permisos',
      nombre: '`w`, escribir',
      categoria: 'implementacion',
      queEs: 'Se pueden cambiar sus bytes.',
      porQue: 'Aquí están `contador` y `cero`, que son variables.',
      sinElla: 'Un `contador++` mataría al proceso, como al cambiar un texto entre comillas.',
    },
    {
      id: 'permisos/ejecutar',
      padre: 'permisos',
      nombre: 'Un guion donde iría la `x`',
      categoria: 'implementacion',
      queEs: 'Estos bytes no se pueden ejecutar.',
      porQue:
        'Son datos. Si algún fallo hiciera saltar al procesador aquí, el proceso moriría en vez de obedecerlos.',
      capitulo: 'dificultar-el-ataque',
    },
    {
      id: 'permisos/privada',
      padre: 'permisos',
      nombre: '`p`, privada',
      ingles: 'private',
      categoria: 'implementacion',
      queEs:
        'Al escribir en una página, el proceso recibe antes una copia para él. Con `s`, *shared*, se escribiría en la original.',
      porQue: 'Sin esto, cambiar una variable global cambiaría el ejecutable del disco.',
      termino: 'copia-en-escritura',
      cita: { recurso: MAPS, lugar: DESCRIPCION },
    },
    {
      id: 'desplazamiento',
      padre: null,
      nombre: 'La posición en el archivo',
      ingles: 'offset',
      categoria: 'implementacion',
      queEs: 'De qué byte del archivo sale el primero de la región.',
      porQue:
        'Con ella se vuelve al índice de segmentos. `3000` cae dentro del cuarto segmento, el que empieza en la `2d80` y acaba en la `3014`.',
      detalle: ['En una región que no viene de un archivo suele valer 0 y no quiere decir nada.'],
      cita: { recurso: MAPS, lugar: DESCRIPCION },
    },
    {
      id: 'dispositivo',
      padre: null,
      nombre: 'El dispositivo',
      ingles: 'dev',
      categoria: 'implementacion',
      queEs: 'Dos números que identifican el disco, o el sistema de archivos, donde está el archivo.',
      porQue:
        'El número de inodo solo es único dentro de un sistema de archivos, así que hace falta la pareja.',
      sinElla: 'Con el inodo solo, habría que probar en todos los sistemas de archivos de la máquina.',
      cita: { recurso: MAPS, lugar: DESCRIPCION },
    },
    {
      id: 'inodo',
      padre: null,
      nombre: 'El inodo',
      ingles: 'inode',
      categoria: 'implementacion',
      queEs: 'El número que tiene el archivo en su sistema de archivos. Un 0 dice que no hay archivo.',
      porQue:
        'Un archivo puede tener varios nombres, cambiar de nombre o perderlo. El inodo sigue siendo el mismo.',
      termino: 'inodo',
      cita: { recurso: MAPS, lugar: DESCRIPCION },
    },
    {
      id: 'ruta',
      padre: null,
      nombre: 'La ruta',
      ingles: 'pathname',
      categoria: 'implementacion',
      queEs: 'El archivo del que salen los bytes. Aquí se ha quitado la carpeta para que quepa.',
      porQue:
        'Cuando no hay archivo, puede haber un nombre entre corchetes, como `[heap]` o `[stack]`, o nada.',
      cita: { recurso: MAPS, lugar: DESCRIPCION },
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'direcciones/principio',
      hacia: 'direcciones/final',
      explicacion: 'La resta de las dos es el tamaño de la región.',
    },
    {
      tipo: 'compite',
      desde: 'permisos/escribir',
      hacia: 'permisos/ejecutar',
      explicacion:
        'Una región con los dos permisos deja que alguien escriba código y lo ejecute. En este mapa no hay ninguna.',
    },
    {
      tipo: 'precede',
      desde: 'permisos/leer',
      hacia: 'permisos/privada',
      explicacion:
        'Leer no cuesta una copia. La página se sigue compartiendo hasta que alguien escribe en ella.',
    },
    {
      tipo: 'necesita',
      desde: 'permisos/privada',
      hacia: 'permisos/escribir',
      explicacion: 'La copia se hace al escribir. Sin permiso de escritura no llega a hacerse nunca.',
    },
    {
      tipo: 'alimenta',
      desde: 'ruta',
      hacia: 'direcciones',
      explicacion:
        'Los bytes de la región llegan de ese archivo cuando alguien toca la página por primera vez.',
    },
    {
      tipo: 'describe',
      desde: 'desplazamiento',
      hacia: 'direcciones/principio',
      explicacion: 'Dice qué byte del archivo está en la primera dirección. Los demás van seguidos.',
    },
    {
      tipo: 'protege',
      desde: 'permisos/privada',
      hacia: 'ruta',
      explicacion: 'Lo que el proceso escriba se queda en su copia y el archivo no cambia.',
    },
    {
      tipo: 'describe',
      desde: 'inodo',
      hacia: 'ruta',
      explicacion: 'Identifica el archivo aunque alguien lo haya renombrado o borrado después de abrirlo.',
    },
    {
      tipo: 'necesita',
      desde: 'inodo',
      hacia: 'dispositivo',
      explicacion: 'Dos discos pueden tener cada uno su inodo 129565.',
    },
  ],
  recorridos: [
    {
      id: 'hasta-la-variable',
      titulo: 'De la línea a `contador`',
      pasos: [
        {
          pieza: 'direcciones/principio',
          texto: '`contador` está en `555555558010`, 16 bytes después de que empiece esta región.',
        },
        {
          pieza: 'desplazamiento',
          texto:
            'La región empieza en la posición `3000` del archivo, así que su valor inicial está en la `3010`.',
        },
        {
          pieza: 'ruta',
          texto: 'Si abres `espejo` por el byte `3010` encontrarás `2a 00 00 00`, que es 42.',
        },
        {
          pieza: 'permisos/privada',
          texto:
            'Al hacer `contador++`, el 43 se escribe en una copia de la página. El 42 sigue en el disco.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: MAPS, lugar: DESCRIPCION }],
};

export default diseccion;
