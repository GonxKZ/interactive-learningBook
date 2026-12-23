import type { Lamina } from '#dominio/anatomia/lamina.ts';

const th = (lugar: string) => ({ recurso: '16_gui_2011_thompson_lmax_disruptor_whitepaper', lugar });

const SECUENCIAS = 'bytes de las cuatro secuencias, una línea para cada una';

/** El anillo es el del ejemplo `anillo`, con ocho entradas para que se vean todas. */
const lamina: Lamina = {
  id: 'lam-anillo-del-disruptor',
  titulo: 'El anillo del Disruptor',
  pregunta: '¿Quién escribe cada número, y a quién tiene que mirar antes de dar un paso?',
  omite: [
    'Solo hay ocho entradas. Uno de verdad suele tener miles.',
    'Hay un único productor. Con varios hace falta otra variable, para repartirse los números.',
    'No se dibuja cómo espera cada uno, que puede ser dando vueltas o durmiendo.',
  ],
  fuentes: [th('«Memory Allocation»'), th('«Teasing Apart the Concerns»'), th('«Sequencing»')],
  piezas: [
    {
      id: 'entradas',
      padre: null,
      nombre: 'Las entradas',
      ingles: 'ring buffer',
      categoria: 'implementacion',
      queEs: 'Un array de ocho estructuras, creadas al arrancar. Cuando se acaban se vuelve a la primera.',
      porQue: 'Nadie pide memoria mientras el programa trabaja, y están todas seguidas.',
      sinElla: 'Habría que pedir y liberar un nodo por mensaje, y quien lo libera no es quien lo pidió.',
      cabida: [{ cuantos: 8, de: 'entradas' }],
      cita: th('«Memory Allocation»'),
    },
    {
      id: 'entradas/una',
      padre: 'entradas',
      nombre: 'La entrada 13',
      categoria: 'implementacion',
      queEs: 'Está en el sitio 5, que es lo que queda al quitar de 13 los bits de arriba.',
      porQue: 'Como el tamaño es una potencia de dos, el resto de la división es un AND con 7.',
      termino: 'potencia-de-dos',
      cita: th('«Teasing Apart the Concerns»'),
    },
    {
      id: 'cursor',
      padre: null,
      nombre: 'El cursor',
      ingles: 'cursor',
      categoria: 'implementacion',
      queEs: 'El número de la última entrada publicada. Solo lo escribe quien produce.',
      porQue: 'Al subirlo se avisa de que la entrada ya está completa.',
      sinElla: 'Quien consume podría leer una entrada a medio escribir.',
      ocupa: { regla: SECUENCIAS, desde: 0, hasta: 63 },
      cita: th('«Sequencing»'),
    },
    {
      id: 'productor',
      padre: null,
      nombre: 'Quien produce',
      categoria: 'implementacion',
      queEs: 'Un hilo. Rellena la entrada siguiente y después sube el cursor.',
      porQue: 'Si solo hay uno, no hace falta ninguna operación con LOCK para coger número.',
      cita: th('«Sequencing»'),
    },
    {
      id: 'diario',
      padre: null,
      nombre: 'La secuencia del diario',
      ingles: 'consumer sequence',
      categoria: 'implementacion',
      queEs: 'Hasta qué entrada ha apuntado en el disco. Solo la escribe el hilo del diario.',
      porQue: 'Cada etapa dice por dónde va con un número suyo, sin quitar nada del anillo.',
      ocupa: { regla: SECUENCIAS, desde: 64, hasta: 127 },
      cita: th('«Sequencing»'),
    },
    {
      id: 'copia',
      padre: null,
      nombre: 'La secuencia de la copia',
      categoria: 'implementacion',
      queEs: 'Hasta qué entrada ha mandado a la otra máquina. Solo la escribe su hilo.',
      porQue: 'Va a la vez que el diario y puede ir por delante o por detrás de él.',
      ocupa: { regla: SECUENCIAS, desde: 128, hasta: 191 },
      cita: th('«Dependency Graphs»'),
    },
    {
      id: 'cuentas',
      padre: null,
      nombre: 'La secuencia de las cuentas',
      categoria: 'implementacion',
      queEs: 'Hasta qué entrada ha aplicado. Solo la escribe su hilo.',
      porQue: 'Es la última etapa. Lo que ella ha pasado ya no le hace falta a nadie.',
      ocupa: { regla: SECUENCIAS, desde: 192, hasta: 255 },
      cita: th('«Dependency Graphs»'),
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'productor', hacia: 'cursor', explicacion: 'Es el único que lo escribe.' },
    { tipo: 'apunta', desde: 'cursor', hacia: 'entradas/una', explicacion: 'Es la última publicada.' },
    { tipo: 'espera', desde: 'diario', hacia: 'cursor', explicacion: 'No puede pasar de ahí.' },
    { tipo: 'espera', desde: 'copia', hacia: 'cursor', explicacion: 'No puede pasar de ahí.' },
    { tipo: 'espera', desde: 'cuentas', hacia: 'diario', explicacion: 'Hasta que no esté en el disco, no.' },
    {
      tipo: 'espera',
      desde: 'cuentas',
      hacia: 'copia',
      explicacion: 'Ni hasta que esté en la otra máquina.',
    },
    {
      tipo: 'espera',
      desde: 'productor',
      hacia: 'cuentas',
      explicacion: 'Si le saca una vuelta entera, pisaría una entrada sin aplicar.',
    },
    { tipo: 'alimenta', desde: 'productor', hacia: 'entradas', explicacion: 'Rellena la siguiente.' },
  ],
  recorridos: [
    {
      id: 'una-orden',
      titulo: 'Una orden, de principio a fin',
      pasos: [
        { pieza: 'productor', texto: 'Mira la secuencia de las cuentas. Va por la 9, y aún queda sitio.' },
        { pieza: 'entradas/una', texto: 'Rellena la entrada 13.' },
        { pieza: 'cursor', texto: 'Pone el cursor a 13. Ya la pueden leer.' },
        { pieza: 'diario', texto: 'La apunta y pone su secuencia a 13.' },
        { pieza: 'copia', texto: 'Va más despacio. Cuando acaba, pone la suya a 13.' },
        { pieza: 'cuentas', texto: 'La menor de las dos ya es 13, así que la aplica.' },
      ],
    },
    {
      id: 'anillo-lleno',
      titulo: 'El anillo se llena',
      pasos: [
        { pieza: 'cuentas', texto: 'Se ha quedado parada en la 9.' },
        { pieza: 'cursor', texto: 'Sigue hasta la 17, que son ocho más.' },
        {
          pieza: 'productor',
          texto: 'La 18 iría al sitio 2, donde está la 10. Nadie la ha aplicado, y espera.',
        },
      ],
    },
  ],
};

export default lamina;
