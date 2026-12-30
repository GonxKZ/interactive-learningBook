import type { Lamina } from '#dominio/anatomia/lamina.ts';

const guia = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar });
const nsight = { recurso: '17-2026-nvidia-nsight-kernel-profiling-guide', lugar: 'pág. 31' };
const harris = { recurso: '17-2013-harris-global-memory-coalescing', lugar: '§Misaligned Data Accesses' };
const ajuste = { recurso: '17-2026-nvidia-ada-tuning-guide-13-5', lugar: '§1.4.2.2' };

const lamina: Lamina = {
  id: 'lam-de-la-direccion-al-sector',
  titulo: 'De 32 direcciones a unos cuantos sectores',
  pregunta: '¿Qué viaja de verdad cuando los 32 hilos de un warp piden 4 bytes cada uno?',
  omite: [
    'Los otros warps, que piden a la vez y pueden encontrarse los sectores ya traídos.',
    'La traducción de las direcciones, que también tiene sus cachés.',
    'Cómo se reparten las direcciones entre los chips de memoria. NVIDIA no lo cuenta.',
  ],
  fuentes: [guia('§2.3.4.1'), nsight, ajuste, harris],
  matices: [
    {
      id: 'sirve',
      verbo: 'alimenta',
      directa: 'manda sectores a',
      inversa: 'recibe sectores de',
      detras: { directa: 'adonde manda sectores esto', inversa: 'de donde recibe sectores esto' },
      queSignifica: 'Lo que falta en un sitio se le pide al siguiente, y vuelve en trozos de 32 bytes.',
    },
  ],
  piezas: [
    {
      id: 'warp',
      padre: null,
      nombre: 'Las 32 direcciones',
      categoria: 'implementacion',
      queEs: 'Una por carril, todas de la misma instrucción de carga.',
      porQue:
        'Lo que se tarda no depende de cuántas son, que son siempre 32, sino de lo separadas que están.',
      cifras: [
        {
          nombre: 'Bytes pedidos',
          valor: '128',
          categoria: 'implementacion',
          matiz: 'con un `float` por carril',
        },
      ],
      termino: 'warp',
      cita: guia('§2.3.4.1'),
    },
    {
      id: 'sectores',
      padre: null,
      nombre: 'Los sectores que tocan',
      ingles: 'sectors',
      categoria: 'implementacion',
      queEs: 'Trozos de 32 bytes que empiezan en un múltiplo de 32. Se apunta cada uno una sola vez.',
      porQue: 'La memoria no sabe dar menos. Con que un carril quiera un byte de un sector, viaja entero.',
      sinElla:
        'Cada carril tendría que hacer su viaje. En la primera GPU con CUDA pasaba en cuanto los datos no estaban alineados.',
      cifras: [
        {
          nombre: 'Como poco',
          valor: '4',
          categoria: 'implementacion',
          matiz: '32 `float` distintos, seguidos',
        },
        {
          nombre: 'Como mucho',
          valor: '32',
          categoria: 'implementacion',
          matiz: 'uno por carril, 1024 bytes',
        },
      ],
      termino: 'sector-de-cache',
      cita: guia('§2.3.4.1'),
    },
    {
      id: 'l1',
      padre: null,
      nombre: 'La L1 del SM',
      categoria: 'implementacion',
      queEs: 'Guarda líneas de 128 bytes, y cada una puede tener llenos unos sectores y otros no.',
      porQue: 'Si otro warp del mismo SM ya había traído el sector, no hay que salir a buscarlo.',
      sinElla: 'El sector que comparten dos warps vecinos viajaría dos veces.',
      cifras: [
        {
          nombre: 'En cada SM',
          valor: '128 KB',
          categoria: 'implementacion',
          matiz: 'junto con la memoria compartida',
          cita: ajuste,
        },
      ],
      cita: ajuste,
    },
    {
      id: 'l1/linea',
      padre: 'l1',
      nombre: 'Una línea',
      ingles: 'cache line',
      categoria: 'implementacion',
      queEs: 'Cuatro sectores seguidos, 128 bytes.',
      porQue: 'La caché apunta de qué dirección es la línea, y con cuatro bits más sabe qué sectores tiene.',
      sinElla: 'Habría que apuntar la dirección de cada sector suelto, cuatro veces más etiquetas.',
      termino: 'linea-de-cache',
      cita: nsight,
    },
    {
      id: 'l2',
      padre: null,
      nombre: 'La L2',
      categoria: 'implementacion',
      queEs: 'Una caché para todos los SM, con las mismas líneas de cuatro sectores.',
      porQue: 'Leer de ella es unas cinco veces más rápido que ir a la DRAM, si lo que se relee cabe.',
      sinElla:
        'Todo lo que no estuviera en la L1 de un SM iría a la DRAM, aunque el SM de al lado lo acabara de traer.',
      cifras: [
        {
          nombre: 'En esta GPU',
          valor: '32 MiB',
          categoria: 'observacion',
          matiz: 'lo dice `cudaGetDeviceProperties`',
        },
      ],
      cita: guia('§2.3.3.6'),
    },
    {
      id: 'dram',
      padre: null,
      nombre: 'La DRAM',
      categoria: 'implementacion',
      queEs: 'Los chips de memoria de la tarjeta. Aquí están los datos.',
      porQue: 'Es grande, y todo lo demás existe para ir a ella las menos veces posibles.',
      cifras: [
        {
          nombre: 'Leyendo sin parar',
          valor: 'unos 250 GB/s',
          categoria: 'observacion',
          matiz: 'RTX 4070 Laptop, 8 GB de GDDR6',
        },
      ],
      termino: 'memoria-global',
      cita: guia('§2.3.3.1'),
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'warp',
      hacia: 'sectores',
      explicacion: 'Cada dirección dividida entre 32 da un sector. Las que dan el mismo se juntan.',
    },
    {
      tipo: 'alimenta',
      matiz: 'sirve',
      desde: 'l1',
      hacia: 'warp',
      explicacion: 'Los sectores que ya están se sirven sin salir del SM.',
    },
    {
      tipo: 'necesita',
      desde: 'sectores',
      hacia: 'l1/linea',
      explicacion: 'Cada sector tiene su hueco dentro de una línea, y es donde se guarda al llegar.',
    },
    {
      tipo: 'alimenta',
      matiz: 'sirve',
      desde: 'l2',
      hacia: 'l1',
      explicacion: 'De cada línea, solo los sectores que faltan.',
    },
    {
      tipo: 'alimenta',
      matiz: 'sirve',
      desde: 'dram',
      hacia: 'l2',
      explicacion: 'Lo que tampoco está en la L2.',
    },
  ],
  recorridos: [
    {
      id: 'seguidos',
      titulo: 'Un `float` detrás de otro',
      pasos: [
        {
          pieza: 'warp',
          texto: 'Los 32 carriles piden 128 bytes seguidos, que empiezan en un múltiplo de 128.',
        },
        { pieza: 'sectores', texto: 'Son cuatro sectores, y en cada uno caen ocho carriles.' },
        { pieza: 'l1/linea', texto: 'Los cuatro son la misma línea, que queda llena.' },
        { pieza: 'dram', texto: 'Han viajado 128 bytes y se usan los 128.' },
      ],
    },
    {
      id: 'uno-de-cada-dos',
      titulo: 'Uno sí y otro no',
      pasos: [
        { pieza: 'warp', texto: 'Las 32 direcciones ocupan ahora 256 bytes.' },
        { pieza: 'sectores', texto: 'Son ocho sectores, con cuatro carriles en cada uno.' },
        {
          pieza: 'l1/linea',
          texto: 'Se llenan dos líneas, y la mitad de lo que hay en ellas no lo ha pedido nadie.',
        },
        { pieza: 'dram', texto: 'Han viajado 256 bytes para usar 128.' },
      ],
    },
    {
      id: 'uno-de-cada-ocho',
      titulo: 'Uno de cada ocho',
      pasos: [
        { pieza: 'warp', texto: 'Entre un carril y el siguiente hay 32 bytes.' },
        { pieza: 'sectores', texto: 'Cada carril tiene su sector. Son 32.' },
        { pieza: 'l1/linea', texto: 'Se llenan ocho líneas, y de cada sector sirven 4 bytes.' },
        { pieza: 'dram', texto: 'Han viajado 1024 bytes para usar 128.' },
      ],
    },
    {
      id: 'uno-de-cada-treinta-y-dos',
      titulo: 'Uno de cada treinta y dos',
      pasos: [
        { pieza: 'warp', texto: 'Entre un carril y el siguiente hay 128 bytes, una línea entera.' },
        { pieza: 'sectores', texto: 'Siguen siendo 32 sectores. Más de uno por carril no puede haber.' },
        { pieza: 'l1/linea', texto: 'Son 32 líneas, y cada una se queda con tres sectores vacíos.' },
        { pieza: 'dram', texto: 'Viajan los mismos 1024 bytes que saltando de ocho en ocho.' },
      ],
    },
  ],
};

export default lamina;
