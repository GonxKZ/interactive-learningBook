import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const ELF = '03-especificacion-1995-tis-elf-1.2';
const ELF5 = '03-especificacion-2025-man-man5_elf';
const CABECERA = '«ELF header (Ehdr)»';

const texto = `00000000: 7f 45 4c 46 02 01 01 00 00 00 00 00 00 00 00 00  .ELF............
00000010: 03 00 3e 00 01 00 00 00 40 10 00 00 00 00 00 00  ..>.....@.......
00000020: 40 00 00 00 00 00 00 00 58 36 00 00 00 00 00 00  @.......X6......
00000030: 00 00 00 00 40 00 38 00 0e 00 40 00 1d 00 1c 00  ....@.8...@.....
`;

/** El tramo que ocupan, en el volcado, los `cuantos` bytes que empiezan en `desde`. No cruza de línea. */
const bytes = (desde: number, cuantos: number) => {
  const linea = Math.floor(desde / 16) + 1;
  const columna = 11 + 3 * (desde % 16);
  return [{ linea, columna, lineaFinal: linea, columnaFinal: columna + 3 * cuantos - 1 }] as const;
};

const diseccion: Diseccion = {
  id: 'dis-cabecera-elf',
  titulo: 'La cabecera de un ejecutable',
  pregunta: '¿Qué dicen los 64 primeros bytes de un programa?',
  gramatica: 'txt',
  texto,
  seLee:
    'Soy un ELF de 64 bits para x86-64 que se puede cargar en cualquier dirección. Empieza a ejecutarme por la posición 1040. Mi índice de segmentos está en el byte 64 y tiene 14 entradas. El de secciones está en el byte 13 912 y tiene 29.',
  tramos: {
    identificacion: bytes(0, 16),
    'identificacion/magia': bytes(0, 4),
    'identificacion/clase': bytes(4, 1),
    'identificacion/orden': bytes(5, 1),
    'identificacion/version': bytes(6, 1),
    'identificacion/sistema': bytes(7, 1),
    'identificacion/reservado': bytes(8, 8),
    tipo: bytes(16, 2),
    maquina: bytes(18, 2),
    version: bytes(20, 4),
    entrada: bytes(24, 8),
    segmentos: bytes(32, 8),
    secciones: bytes(40, 8),
    banderas: bytes(48, 4),
    'tamano-de-la-cabecera': bytes(52, 2),
    'tamano-de-un-segmento': bytes(54, 2),
    'cuantos-segmentos': bytes(56, 2),
    'tamano-de-una-seccion': bytes(58, 2),
    'cuantas-secciones': bytes(60, 2),
    'seccion-de-los-nombres': bytes(62, 2),
  },
  piezas: [
    {
      id: 'identificacion',
      padre: null,
      nombre: 'La identificación',
      ingles: 'e_ident',
      categoria: 'norma',
      queEs: 'Dieciséis bytes sueltos que se leen de uno en uno y dicen cómo hay que leer el resto.',
      porQue:
        'Un número de varios bytes no se puede interpretar sin saber en qué orden están. Por eso lo primero del archivo no tiene ninguno.',
      sinElla: 'No se sabría si los campos siguientes son de 4 o de 8 bytes ni por qué extremo empiezan.',
      cita: { recurso: ELF, lugar: 'libro I, p. 1-6 y 1-7' },
    },
    {
      id: 'identificacion/magia',
      padre: 'identificacion',
      nombre: 'El número mágico',
      ingles: 'magic number',
      categoria: 'norma',
      queEs: 'Un byte `7f`, que no es ninguna letra, y las letras `E`, `L` y `F` en ASCII.',
      porQue:
        'Quien va a ejecutar un archivo tiene que descartar enseguida los que no son un ELF, como una foto o un texto. Es lo primero que mira `execve`.',
      detalle: [
        'El `7f` del principio hace muy difícil que un archivo de texto empiece igual por casualidad.',
      ],
      cita: { recurso: '03-libro-2025-xv6-riscv-rev5', lugar: '§3.7' },
    },
    {
      id: 'identificacion/clase',
      padre: 'identificacion',
      nombre: 'La clase',
      ingles: 'EI_CLASS',
      categoria: 'norma',
      queEs: '`02`, un ELF de 64 bits. Con `01` sería de 32.',
      porQue:
        'En los de 32 bits las direcciones ocupan 4 bytes y la cabecera entera, 52. Desde el byte 24, todo está en otro sitio.',
      cita: { recurso: ELF5, lugar: CABECERA },
    },
    {
      id: 'identificacion/orden',
      padre: 'identificacion',
      nombre: 'El orden de los bytes',
      ingles: 'EI_DATA',
      categoria: 'norma',
      queEs: '`01`, el byte menos significativo va primero.',
      porQue:
        'Con `40 10` delante hay que saber si es `1040` o `4010`. Un `02` diría que el byte más significativo va primero.',
      sinElla: 'Ningún campo de más de un byte tendría un valor seguro.',
      termino: 'endianness',
      cita: { recurso: ELF5, lugar: CABECERA },
    },
    {
      id: 'identificacion/version',
      padre: 'identificacion',
      nombre: 'La versión del formato',
      ingles: 'EI_VERSION',
      categoria: 'norma',
      queEs: '`01`, la única que ha habido.',
      porQue: 'Si un día cambia el formato, los programas viejos podrán darse cuenta de que no lo entienden.',
      cita: { recurso: ELF, lugar: 'libro I, p. 1-7' },
    },
    {
      id: 'identificacion/sistema',
      padre: 'identificacion',
      nombre: 'El sistema',
      ingles: 'EI_OSABI',
      categoria: 'abi',
      queEs: '`00`, la ABI de System V, que es lo que `readelf` escribe como «UNIX - System V».',
      porQue: 'Cada sistema puede añadir sus propias extensiones, y aquí avisa de cuáles usa.',
      cita: { recurso: ELF5, lugar: CABECERA },
    },
    {
      id: 'identificacion/reservado',
      padre: 'identificacion',
      nombre: 'Versión de la ABI y reserva',
      ingles: 'EI_ABIVERSION, EI_PAD',
      categoria: 'norma',
      queEs: 'Un byte con la versión de la ABI, que vale 0, y siete sin uso que tienen que estar a cero.',
      porQue: 'Dejan sitio para añadir algo sin mover lo que viene detrás.',
      cita: { recurso: ELF5, lugar: CABECERA },
    },
    {
      id: 'tipo',
      padre: null,
      nombre: 'El tipo de archivo',
      ingles: 'e_type',
      categoria: 'norma',
      queEs:
        'El número 3, `ET_DYN`, un archivo que se puede cargar en cualquier dirección. El 1 es un archivo objeto y el 2, un ejecutable de posición fija.',
      porQue:
        'El 3 se inventó para las bibliotecas. Los ejecutables independientes de la posición llegaron después y lo usan también, porque lo que piden al cargador es lo mismo.',
      termino: 'biblioteca-compartida',
      cita: { recurso: ELF, lugar: 'libro I, p. 1-4' },
    },
    {
      id: 'maquina',
      padre: null,
      nombre: 'La máquina',
      ingles: 'e_machine',
      categoria: 'norma',
      queEs: '`3e`, 62 en decimal, el número que tiene asignado x86-64.',
      porQue:
        'El código máquina de un procesador no dice nada a otro. Si el número no es el suyo, Linux se niega a ejecutar el archivo.',
      termino: 'isa',
      cita: { recurso: 'system-v-2025-amd64-psabi', lugar: '§4.1.1' },
    },
    {
      id: 'version',
      padre: null,
      nombre: 'La versión, otra vez',
      ingles: 'e_version',
      categoria: 'norma',
      queEs: 'Un 1 escrito ahora con cuatro bytes.',
      porQue: 'Repite lo que ya decía la identificación, esta vez en el orden de bytes del archivo.',
      cita: { recurso: ELF, lugar: 'libro I, p. 1-5' },
    },
    {
      id: 'entrada',
      padre: null,
      nombre: 'El punto de entrada',
      ingles: 'e_entry',
      categoria: 'norma',
      queEs: 'La dirección `1040`, la de la primera instrucción del programa, que está en `_start`.',
      porQue: 'La primera función del archivo no tiene por qué ser la primera que se ejecute.',
      detalle: [
        'Se cuenta desde donde se cargue el programa. Si cae en `555555554000`, la primera instrucción estará en `555555555040`.',
        'Con bibliotecas compartidas, la primera instrucción del proceso es otra, la del enlazador dinámico. A esta se llega cuando él termina.',
      ],
      cita: { recurso: ELF, lugar: 'libro I, p. 1-5' },
    },
    {
      id: 'segmentos',
      padre: null,
      nombre: 'Dónde está el índice de segmentos',
      ingles: 'e_phoff',
      categoria: 'norma',
      queEs: '`40`, el byte 64 del archivo, que es el primero de detrás de esta cabecera.',
      porQue: 'El formato no fija dónde va cada índice. Solo la cabecera tiene un sitio obligatorio.',
      sinElla: 'El programa no se puede ejecutar, porque nadie sabe qué llevar a la memoria.',
      cita: { recurso: ELF, lugar: 'libro I, p. 1-2 y 1-5' },
    },
    {
      id: 'secciones',
      padre: null,
      nombre: 'Dónde está el índice de secciones',
      ingles: 'e_shoff',
      categoria: 'norma',
      queEs: '`3658`, el byte 13 912. Está al final del archivo, detrás de todo lo demás.',
      porQue:
        'El enlazador lo escribe cuando ya ha terminado con las secciones. Al ejecutar el programa nadie lo lee, así que no molesta que quede lejos.',
      sinElla: 'El programa se ejecuta igual. Ni el enlazador ni el depurador encuentran nada dentro.',
      termino: 'seccion',
      cita: { recurso: ELF, lugar: 'libro I, p. 1-2 y 1-5' },
    },
    {
      id: 'banderas',
      padre: null,
      nombre: 'Las banderas del procesador',
      ingles: 'e_flags',
      categoria: 'abi',
      queEs: 'Cuatro bytes para lo que quiera añadir cada arquitectura. En x86-64 valen 0.',
      porQue:
        'En otras sí se usan. En RISC-V dicen, por ejemplo, si el programa pasa los números con decimales en registros de coma flotante.',
      cita: { recurso: 'riscv-2022-elf-psabi', lugar: '§8.1' },
    },
    {
      id: 'tamano-de-la-cabecera',
      padre: null,
      nombre: 'Lo que mide esta cabecera',
      ingles: 'e_ehsize',
      categoria: 'norma',
      queEs: '`40`, 64 bytes.',
      porQue: 'Así un programa puede saltársela sin conocer todos sus campos.',
      cita: { recurso: ELF, lugar: 'libro I, p. 1-5' },
    },
    {
      id: 'tamano-de-un-segmento',
      padre: null,
      nombre: 'Lo que mide una entrada del índice de segmentos',
      ingles: 'e_phentsize',
      categoria: 'norma',
      queEs: '`38`, 56 bytes.',
      porQue: 'Con esto y el número de entradas se recorre el índice sin suponer nada.',
      sinElla: 'No se sabría dónde empieza la segunda entrada del índice.',
      cita: { recurso: ELF, lugar: 'libro I, p. 1-6' },
    },
    {
      id: 'cuantos-segmentos',
      padre: null,
      nombre: 'Cuántos segmentos hay',
      ingles: 'e_phnum',
      categoria: 'norma',
      queEs: '`0e`, 14 entradas.',
      porQue:
        'Es el número que borramos en el experimento de abajo. Con un 0, Linux dice que el formato no vale.',
      sinElla: 'Linux no encuentra nada que cargar y rechaza el archivo.',
      cita: { recurso: ELF, lugar: 'libro I, p. 1-6' },
    },
    {
      id: 'tamano-de-una-seccion',
      padre: null,
      nombre: 'Lo que mide una entrada del índice de secciones',
      ingles: 'e_shentsize',
      categoria: 'norma',
      queEs: '`40`, 64 bytes.',
      porQue: 'Una entrada de este índice lleva más datos que una del otro, y ocupa 8 bytes más.',
      sinElla: 'No se sabría dónde empieza la segunda entrada del índice.',
      cita: { recurso: ELF, lugar: 'libro I, p. 1-6' },
    },
    {
      id: 'cuantas-secciones',
      padre: null,
      nombre: 'Cuántas secciones hay',
      ingles: 'e_shnum',
      categoria: 'norma',
      queEs: '`1d`, 29 entradas. La primera está vacía a propósito, así que son 28 secciones.',
      porQue: 'El número 0 queda libre para decir «ninguna sección» allí donde hace falta señalar una.',
      sinElla: 'El programa se ejecuta, y el enlazador ya no reconoce el archivo.',
      cita: { recurso: ELF, lugar: 'libro I, p. 1-6' },
    },
    {
      id: 'seccion-de-los-nombres',
      padre: null,
      nombre: 'Dónde están los nombres',
      ingles: 'e_shstrndx',
      categoria: 'norma',
      queEs: '`1c`, la entrada 28. Es una sección, `.shstrtab`, que solo contiene los nombres de las demás.',
      porQue:
        'Los nombres miden cada uno lo suyo y no caben en entradas de tamaño fijo. Se guardan juntos, y cada entrada dice en qué posición empieza el suyo.',
      sinElla: 'Las secciones seguirían ahí, sin nombre.',
      cita: { recurso: ELF, lugar: 'libro I, p. 1-6' },
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'identificacion/magia',
      hacia: 'identificacion/clase',
      explicacion: 'Primero se comprueba que es un ELF. Solo entonces tiene sentido preguntar de qué clase.',
    },
    {
      tipo: 'describe',
      desde: 'identificacion/version',
      hacia: 'version',
      explicacion:
        'Los dos dicen que el formato es el de la versión 1. El primero lo dice con un byte y el segundo con cuatro.',
    },
    {
      tipo: 'describe',
      desde: 'identificacion/sistema',
      hacia: 'identificacion/reservado',
      explicacion: 'El byte que va detrás es la versión de esta ABI, y qué significa depende de cuál sea.',
    },
    {
      tipo: 'controla',
      desde: 'maquina',
      hacia: 'banderas',
      explicacion:
        'Qué quiere decir cada bandera lo fija la ABI de esa arquitectura. En x86-64 no hay ninguna.',
    },
    {
      tipo: 'controla',
      desde: 'tipo',
      hacia: 'entrada',
      explicacion:
        'Con un 3, la dirección de entrada se cuenta desde donde se cargue el programa. Con un 2 sería la definitiva.',
    },
    {
      tipo: 'describe',
      desde: 'identificacion/orden',
      hacia: 'entrada',
      explicacion:
        'Dice que `40 10` hay que leerlo del revés, como `1040`. Vale para todos los campos de abajo.',
    },
    {
      tipo: 'controla',
      desde: 'identificacion/clase',
      hacia: 'tamano-de-la-cabecera',
      explicacion: 'Con direcciones de 8 bytes la cabecera mide 64. Con las de 4, mediría 52.',
    },
    {
      tipo: 'necesita',
      desde: 'segmentos',
      hacia: 'cuantos-segmentos',
      explicacion: 'Saber dónde empieza el índice no basta. Hay que saber cuándo parar.',
    },
    {
      tipo: 'necesita',
      desde: 'segmentos',
      hacia: 'tamano-de-un-segmento',
      explicacion: 'Es el salto que hay que dar para pasar de una entrada a la siguiente.',
    },
    {
      tipo: 'necesita',
      desde: 'secciones',
      hacia: 'cuantas-secciones',
      explicacion: 'Dice cuántas entradas leer. Con un 0, para el enlazador ya no hay nada en el archivo.',
    },
    {
      tipo: 'necesita',
      desde: 'secciones',
      hacia: 'tamano-de-una-seccion',
      explicacion: 'Es el salto de una entrada a la siguiente.',
    },
    {
      tipo: 'apunta',
      desde: 'seccion-de-los-nombres',
      hacia: 'secciones',
      explicacion: 'Es un número de orden dentro de ese índice, no una posición del archivo.',
    },
  ],
  recorridos: [
    {
      id: 'para-ejecutarlo',
      titulo: 'Lo que lee quien va a ejecutarlo',
      pasos: [
        { pieza: 'identificacion/magia', texto: 'Comprueba que es un ELF. Si no, lo deja.' },
        { pieza: 'maquina', texto: 'Mira que sea código para este procesador.' },
        { pieza: 'tipo', texto: 'Es un 3, así que puede elegir en qué dirección ponerlo.' },
        { pieza: 'segmentos', texto: 'Va al byte 64, donde empieza el índice que le interesa.' },
        { pieza: 'cuantos-segmentos', texto: 'Lee 14 entradas.' },
        { pieza: 'entrada', texto: 'Cuando todo está en su sitio, sabe por dónde se empieza.' },
      ],
    },
    {
      id: 'para-enlazarlo',
      titulo: 'Lo que lee quien busca nombres',
      pasos: [
        { pieza: 'identificacion/magia', texto: 'Empieza igual, comprobando que es un ELF.' },
        { pieza: 'secciones', texto: 'Salta al byte 13 912, casi al final del archivo.' },
        { pieza: 'cuantas-secciones', texto: 'Lee 29 entradas.' },
        { pieza: 'seccion-de-los-nombres', texto: 'Va a la 28 para saber cómo se llama cada una.' },
      ],
    },
  ],
  fuentes: [
    { recurso: ELF, lugar: 'libro I, p. 1-4 a 1-7' },
    { recurso: ELF5, lugar: CABECERA },
    { recurso: 'system-v-2025-amd64-psabi', lugar: '§4.1.1' },
  ],
};

export default diseccion;
