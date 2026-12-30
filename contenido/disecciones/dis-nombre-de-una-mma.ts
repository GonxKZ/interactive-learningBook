import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const ptx = (lugar: string) => ({ recurso: '17-2026-nvidia-ptx-isa-9-5', lugar });
const LA_MMA = ptx('§9.7.16.5.14');

const texto = `mma.sync.aligned.m16n8k16.row.col.f32.f16.f16.f32
    {%f0, %f1, %f2, %f3},
    {%r1, %r2, %r3, %r4},
    {%r5, %r6},
    {%f0, %f1, %f2, %f3};
`;

const lineas = texto.split('\n');

/** El trozo de una línea que dice exactamente eso. */
const trozo = (linea: number, que: string, tras = '') => {
  const renglon = lineas[linea - 1] ?? '';
  const columna = renglon.indexOf(que, renglon.indexOf(tras)) + 1;
  return { linea, columna, lineaFinal: linea, columnaFinal: columna + que.length };
};

const diseccion: Diseccion = {
  id: 'dis-nombre-de-una-mma',
  titulo: 'Una multiplicación de matrices en una línea de PTX',
  pregunta: '¿Qué hay que decirle a un Tensor Core para que multiplique?',
  gramatica: 'asm',
  texto,
  seLee:
    'Multiplicad entre los 32 una matriz A de 16 por 16 y una B de 16 por 8, las dos en FP16, y sumad el resultado a C, que está en FP32. Cada hilo pone cuatro registros de A, dos de B y cuatro de C, y se queda con cuatro del resultado.',
  tramos: {
    orden: [trozo(1, 'mma.sync.aligned')],
    'orden/mma': [trozo(1, 'mma')],
    'orden/sync': [trozo(1, 'sync')],
    'orden/aligned': [trozo(1, 'aligned')],
    forma: [trozo(1, 'm16n8k16')],
    'forma/m': [trozo(1, 'm16')],
    'forma/n': [trozo(1, 'n8')],
    'forma/k': [trozo(1, 'k16')],
    colocacion: [trozo(1, 'row.col')],
    tipos: [trozo(1, 'f32.f16.f16.f32')],
    'tipos/suma': [trozo(1, 'f32'), trozo(1, 'f32', 'f16.f32')],
    'tipos/factores': [trozo(1, 'f16.f16')],
    'de-d': [trozo(2, '{%f0, %f1, %f2, %f3}')],
    'de-a': [trozo(3, '{%r1, %r2, %r3, %r4}')],
    'de-b': [trozo(4, '{%r5, %r6}')],
    'de-c': [trozo(5, '{%f0, %f1, %f2, %f3}')],
  },
  piezas: [
    {
      id: 'orden',
      padre: null,
      nombre: 'La operación',
      categoria: 'implementacion',
      queEs: 'Calcula D = A·B + C con tres matrices pequeñas repartidas entre los 32 hilos de un warp.',
      porQue: 'Con una instrucción se hacen 2048 multiplicaciones y 2048 sumas.',
      termino: 'tensor-core',
      cita: LA_MMA,
    },
    {
      id: 'orden/mma',
      padre: 'orden',
      nombre: '`mma`',
      ingles: 'matrix multiply-and-accumulate',
      categoria: 'implementacion',
      queEs: 'Las siglas de multiplicar matrices y acumular.',
      porQue:
        'Hay una hermana, `mma.sp`, para cuando la mitad de los números de A son ceros en sitios fijos.',
      cita: LA_MMA,
    },
    {
      id: 'orden/sync',
      padre: 'orden',
      nombre: '`.sync`',
      categoria: 'implementacion',
      queEs: 'Cada hilo espera a que los otros 31 lleguen a esta misma instrucción.',
      porQue: 'La matriz está repartida. Si falta un hilo, faltan sus números.',
      sinElla: 'No se puede quitar. El manual la pide para que quede escrito que hay una espera.',
      cita: LA_MMA,
    },
    {
      id: 'orden/aligned',
      padre: 'orden',
      nombre: '`.aligned`',
      categoria: 'implementacion',
      queEs: 'Promete que los 32 hilos ejecutan esta línea, y no unos esta y otros una igual en otra rama.',
      porQue: 'El compilador no lo comprueba. Si es mentira, el resultado queda sin definir.',
      sinElla:
        'Tampoco se puede quitar. Sin esa promesa, un warp dividido se quedaría esperando a hilos que van por otro lado.',
      cita: LA_MMA,
    },
    {
      id: 'forma',
      padre: null,
      nombre: 'Los tamaños',
      categoria: 'implementacion',
      queEs: 'Dicen cómo son las tres matrices. A es de M × K, B de K × N, y C y D de M × N.',
      porQue: 'Solo valen unas pocas combinaciones, y cada tipo de número tiene las suyas.',
      cita: LA_MMA,
    },
    {
      id: 'forma/m',
      padre: 'forma',
      nombre: '`m16`',
      categoria: 'implementacion',
      queEs: 'Dieciséis filas en A y en el resultado.',
      porQue: 'Cada grupo de cuatro hilos seguidos lleva dos, la suya y la que está ocho más abajo.',
      cita: ptx('§9.7.16.5.8'),
    },
    {
      id: 'forma/n',
      padre: 'forma',
      nombre: '`n8`',
      categoria: 'implementacion',
      queEs: 'Ocho columnas en B y en el resultado.',
      porQue: 'Hay ocho grupos de cuatro hilos, y cada uno guarda una columna de B.',
      cita: ptx('§9.7.16.5.8'),
    },
    {
      id: 'forma/k',
      padre: 'forma',
      nombre: '`k16`',
      categoria: 'implementacion',
      queEs: 'Cada resultado suma dieciséis productos.',
      porQue: 'Con números más cortos caben más en los mismos registros. Con TF32 son 8 y con FP8 son 32.',
      cita: LA_MMA,
    },
    {
      id: 'colocacion',
      padre: null,
      nombre: '`.row.col`',
      categoria: 'implementacion',
      queEs: 'Los números que comparten registro son vecinos de fila en A y vecinos de columna en B.',
      porQue: 'Se multiplican una fila de A y una columna de B, y así los que van juntos se usan juntos.',
      detalle: ['Con este tamaño no hay otra opción. Es una parte fija del nombre.'],
      cita: LA_MMA,
    },
    {
      id: 'tipos',
      padre: null,
      nombre: 'Los formatos',
      categoria: 'implementacion',
      queEs: 'Cuatro, en el orden D, A, B y C.',
      porQue: 'Los números que se multiplican pueden ser más cortos que los que se suman.',
      termino: 'precision-mixta',
      cita: LA_MMA,
    },
    {
      id: 'tipos/suma',
      padre: 'tipos',
      nombre: '`f32`, la suma',
      categoria: 'implementacion',
      queEs: 'El formato de C y de D, que tiene que ser el mismo.',
      porQue:
        'Aquí se acumula el error. En esta GPU, con `f16` va el doble de rápido y se equivoca mucho más.',
      cita: LA_MMA,
    },
    {
      id: 'tipos/factores',
      padre: 'tipos',
      nombre: '`f16`, los factores',
      categoria: 'implementacion',
      queEs: 'El formato de A y de B.',
      porQue: 'De él depende cuántos números caben en un registro, y por tanto cuánto mide K.',
      cita: LA_MMA,
    },
    {
      id: 'de-d',
      padre: null,
      nombre: 'Donde queda D',
      categoria: 'implementacion',
      queEs: 'Cuatro registros de cada hilo, con un `float` en cada uno. Son cuatro de los 128 resultados.',
      porQue: 'Entre los 32 hilos tienen los 16 × 8.',
      termino: 'fragmento-de-matriz',
      cita: ptx('§9.7.16.5.8'),
    },
    {
      id: 'de-a',
      padre: null,
      nombre: 'Lo que pone de A',
      categoria: 'implementacion',
      queEs: 'Cuatro registros con dos números de 16 bits en cada uno. Ocho de los 256 de A.',
      porQue: 'Cuáles son lo dice el manual, y hay que cargarlos en ese orden.',
      termino: 'fragmento-de-matriz',
      cita: ptx('§9.7.16.5.8'),
    },
    {
      id: 'de-b',
      padre: null,
      nombre: 'Lo que pone de B',
      categoria: 'implementacion',
      queEs: 'Dos registros, con cuatro de los 128 números de B.',
      porQue: 'B tiene la mitad de columnas que A de filas, así que ocupa la mitad.',
      termino: 'fragmento-de-matriz',
      cita: ptx('§9.7.16.5.8'),
    },
    {
      id: 'de-c',
      padre: null,
      nombre: 'La suma que ya había',
      categoria: 'implementacion',
      queEs: 'Los mismos cuatro registros que D, con lo que hubiera antes.',
      porQue: 'Así se encadenan. La instrucción siguiente sigue sumando sobre lo que dejó esta.',
      detalle: ['Podrían ser otros. El manual admite que C y D estén en registros distintos.'],
      cita: LA_MMA,
    },
  ],
  relaciones: [
    {
      tipo: 'transforma',
      desde: 'orden/mma',
      hacia: 'de-d',
      explicacion: 'Al acabar, en esos registros está A·B más lo que hubiera.',
    },
    {
      tipo: 'controla',
      desde: 'tipos/factores',
      hacia: 'forma/k',
      explicacion: 'Con FP16 caben dos números en un registro y K es 16. Con FP8 caben cuatro y es 32.',
    },
    {
      tipo: 'controla',
      desde: 'tipos/suma',
      hacia: 'de-d',
      explicacion: 'Con `f32` son cuatro registros. Con `f16` van de dos en dos y bastan dos.',
    },
    {
      tipo: 'describe',
      desde: 'forma/m',
      hacia: 'de-a',
      explicacion: 'Los cuatro registros de A son la parte de cada hilo de una matriz de 16 filas.',
    },
    {
      tipo: 'describe',
      desde: 'forma/n',
      hacia: 'de-b',
      explicacion: 'Los dos registros de B son la parte de cada hilo de una matriz de 8 columnas.',
    },
    {
      tipo: 'describe',
      desde: 'colocacion',
      hacia: 'de-a',
      explicacion: 'Los dos números de cada registro están seguidos en una fila de A.',
    },
    {
      tipo: 'protege',
      desde: 'orden/sync',
      hacia: 'de-a',
      explicacion: 'Sin la espera, la unidad podría empezar antes de que un hilo tuviera sus números.',
    },
    {
      tipo: 'necesita',
      desde: 'orden/sync',
      hacia: 'orden/aligned',
      explicacion: 'Esperarse en una línea sirve si todos van a pasar por ella.',
    },
    {
      tipo: 'alimenta',
      desde: 'de-c',
      hacia: 'de-d',
      explicacion: 'Lo que había en esos registros es de donde parte la suma nueva.',
    },
  ],
  recorridos: [
    {
      id: 'leerla-por-partes',
      titulo: 'De izquierda a derecha',
      pasos: [
        { pieza: 'orden', texto: 'Qué se hace, y que se hace entre los 32.' },
        { pieza: 'forma', texto: 'Con qué tamaños.' },
        { pieza: 'colocacion', texto: 'Cómo van colocados los números dentro de cada registro.' },
        { pieza: 'tipos', texto: 'En qué formato se suma y en cuál se multiplica.' },
        { pieza: 'de-a', texto: 'Y qué registros pone cada hilo, de A, de B y de la suma.' },
      ],
    },
  ],
  fuentes: [LA_MMA, ptx('§9.7.16.5.8')],
};

export default diseccion;
