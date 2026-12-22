import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const ELF = '03-especificacion-1995-tis-elf-1.2';

const texto = `  Type           Offset   VirtAddr           PhysAddr           FileSiz  MemSiz   Flg Align
  LOAD           0x002d90 0x0000000000003d90 0x0000000000003d90 0x000280 0x000288 RW  0x1000
`;

/** La columna entera, con su título encima. */
const columna = (desde: number, cuantas: number, titulo: number) =>
  [
    { linea: 2, columna: desde, lineaFinal: 2, columnaFinal: desde + cuantas },
    { linea: 1, columna: desde, lineaFinal: 1, columnaFinal: desde + titulo },
  ] as const;

const diseccion: Diseccion = {
  id: 'dis-segmento-load',
  titulo: 'Un segmento que se carga en la memoria',
  pregunta: '¿Qué le pide esta línea a quien carga el programa?',
  gramatica: 'txt',
  texto,
  seLee:
    'Toma 640 bytes del archivo a partir de la posición 2d90 y ponlos en la dirección 3d90, contada desde donde hayas decidido cargar el programa. Reserva 648, con los 8 que sobran a cero. Que se pueda leer y escribir, y que no se pueda ejecutar.',
  tramos: {
    tipo: columna(3, 4, 4),
    desplazamiento: columna(18, 8, 6),
    direccion: columna(27, 18, 8),
    fisica: columna(46, 18, 8),
    'en-el-archivo': columna(65, 8, 7),
    'en-la-memoria': columna(74, 8, 6),
    permisos: columna(83, 2, 3),
    alineacion: columna(87, 6, 5),
  },
  piezas: [
    {
      id: 'tipo',
      padre: null,
      nombre: 'El tipo',
      ingles: 'p_type',
      categoria: 'norma',
      queEs: '`LOAD`, un tramo que hay que llevar a la memoria.',
      porQue:
        'El índice tiene también entradas que solo dan información, como `INTERP` o `GNU_STACK`. Hay que poder distinguirlas.',
      cita: { recurso: ELF, lugar: 'libro I, p. 2-3' },
    },
    {
      id: 'desplazamiento',
      padre: null,
      nombre: 'Dónde empieza en el archivo',
      ingles: 'p_offset',
      categoria: 'norma',
      queEs: 'La posición `2d90`, contada en bytes desde el principio del archivo.',
      porQue: 'Las direcciones de la memoria y las posiciones del archivo avanzan cada una a su ritmo.',
      detalle: [
        'Acaba en `d90`, igual que la dirección. Si las tres últimas cifras no coincidieran, no se podría proyectar el archivo página a página.',
      ],
      cita: { recurso: ELF, lugar: 'libro I, p. 2-2' },
    },
    {
      id: 'direccion',
      padre: null,
      nombre: 'Dónde va en la memoria',
      ingles: 'p_vaddr',
      categoria: 'norma',
      queEs: 'La dirección `3d90`, una página más allá que su posición en el archivo.',
      porQue: 'Las distancias entre el código y los datos se decidieron al enlazar y hay que respetarlas.',
      detalle: [
        'En un ejecutable independiente de la posición se le suma la dirección en la que se cargue. Con la base `555555554000`, el segmento empieza en `555555557d90`.',
      ],
      termino: 'direccion-virtual',
      cita: { recurso: ELF, lugar: 'libro I, p. 2-2' },
    },
    {
      id: 'fisica',
      padre: null,
      nombre: 'La dirección física',
      ingles: 'p_paddr',
      categoria: 'norma',
      queEs: 'Una copia de la anterior que en Linux nadie lee.',
      porQue:
        'Importa en máquinas sin memoria virtual, donde un segmento puede estar guardado en la flash y usarse desde la RAM.',
      capitulo: 'arranque-sin-sistema',
      cita: { recurso: ELF, lugar: 'libro I, p. 2-2' },
    },
    {
      id: 'en-el-archivo',
      padre: null,
      nombre: 'Lo que ocupa en el archivo',
      ingles: 'p_filesz',
      categoria: 'norma',
      queEs: '`280`, 640 bytes que se leen del disco.',
      porQue: 'Puede ser menos de lo que ocupará en la memoria.',
      cita: { recurso: ELF, lugar: 'libro I, p. 2-2' },
    },
    {
      id: 'en-la-memoria',
      padre: null,
      nombre: 'Lo que ocupa en la memoria',
      ingles: 'p_memsz',
      categoria: 'norma',
      queEs: '`288`, 648 bytes.',
      porQue:
        'Los 8 bytes de más son `.bss`. En el archivo no están, y en la memoria tienen que empezar a cero.',
      sinElla:
        'No habría forma de decir que faltan ceros por poner, y cada variable a cero ocuparía sitio en el disco.',
      cita: { recurso: ELF, lugar: 'libro I, p. 2-2 y 2-3' },
    },
    {
      id: 'permisos',
      padre: null,
      nombre: 'Los permisos',
      ingles: 'p_flags',
      categoria: 'norma',
      queEs: '`R` y `W`, se puede leer y escribir. Falta la `E` de ejecutar.',
      porQue: 'Es lo que decide qué secciones van juntas en un segmento.',
      cita: { recurso: ELF, lugar: 'libro III, p. 2-3' },
    },
    {
      id: 'alineacion',
      padre: null,
      nombre: 'La alineación',
      ingles: 'p_align',
      categoria: 'norma',
      queEs: '`1000`, 4096 bytes, lo que mide una página.',
      porQue:
        'La posición en el archivo y la dirección tienen que dar el mismo resto al dividirlas entre este número.',
      termino: 'pagina',
      cita: { recurso: ELF, lugar: 'libro I, p. 2-2' },
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'tipo',
      hacia: 'en-la-memoria',
      explicacion:
        'Solo los segmentos `LOAD` ocupan memoria por sí mismos. Los demás hablan de trozos que ya están dentro de uno de estos.',
    },
    {
      tipo: 'equivale',
      desde: 'fisica',
      hacia: 'direccion',
      explicacion: 'El enlazador repite el mismo número cuando nadie le ha pedido otra cosa.',
    },
    {
      tipo: 'alimenta',
      desde: 'desplazamiento',
      hacia: 'direccion',
      explicacion: 'Los bytes que están en esa posición del archivo aparecen en esa dirección.',
    },
    {
      tipo: 'controla',
      desde: 'alineacion',
      hacia: 'desplazamiento',
      explicacion: '`2d90` y `3d90` dejan el mismo resto, `d90`, al dividirlos entre `1000`.',
    },
    {
      tipo: 'transforma',
      desde: 'en-el-archivo',
      hacia: 'en-la-memoria',
      explicacion:
        'Los 640 bytes del archivo y 8 ceros hacen los 648 de la memoria. Si los dos números fueran iguales, el segmento no tendría `.bss`.',
    },
    {
      tipo: 'protege',
      desde: 'permisos',
      hacia: 'en-la-memoria',
      explicacion: 'Valen para todas las páginas que toca el segmento, también para la parte que no es suya.',
    },
  ],
  recorridos: [
    {
      id: 'cargarlo',
      titulo: 'Lo que hace quien carga este segmento',
      pasos: [
        { pieza: 'tipo', texto: 'Es `LOAD`, así que hay trabajo.' },
        {
          pieza: 'direccion',
          texto: 'Baja la dirección hasta el principio de su página, de `3d90` a `3000`, y le suma la base.',
        },
        {
          pieza: 'desplazamiento',
          texto: 'Hace lo mismo con la posición en el archivo, de `2d90` a `2000`.',
        },
        {
          pieza: 'en-el-archivo',
          texto: 'Proyecta desde ahí hasta cubrir el byte `3010` del archivo. Son dos páginas.',
        },
        { pieza: 'permisos', texto: 'Les pone permiso de lectura y escritura.' },
        {
          pieza: 'en-la-memoria',
          texto:
            'Escribe ceros desde donde acaban los datos del archivo hasta el final de la segunda página.',
        },
      ],
    },
  ],
  fuentes: [
    { recurso: ELF, lugar: 'libro I, p. 2-2 y 2-3, y libro III, p. A-7 a A-9' },
    { recurso: '03-especificacion-2025-man-man5_elf', lugar: '«Program header (Phdr)»' },
  ],
};

export default diseccion;
