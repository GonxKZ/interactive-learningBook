import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';

const boehm = (lugar: string) => ({ recurso: '17-2022-boehm-cuda-matmul-worklog', lugar });
const cutlass = (lugar: string) => ({ recurso: '17-2026-nvidia-cutlass-efficient-gemm', lugar });

const enLaA6000 = (gflops: string): Cifra => ({
  nombre: 'En la A6000 de Boehm',
  valor: `${gflops} GFLOP/s`,
  categoria: 'observacion',
  matiz: 'su versión equivalente, con matrices de 4092 en 2022',
  cita: boehm('tabla del principio'),
});

const porCarga = (cuantas: string, matiz: string): Cifra => ({
  nombre: 'FFMA por cada carga',
  valor: cuantas,
  categoria: 'ilustracion',
  matiz,
});

const EN_COMPARTIDA = 'contadas en el código máquina del programa del capítulo';

const lamina: Lamina = {
  id: 'lam-de-808-a-10-ms',
  titulo: 'De ochocientos milisegundos a once',
  pregunta: '¿Qué hace cada versión para que cada número que lee sirva para más multiplicaciones?',
  omite: [
    'Los tiempos de esta GPU, que están en el capítulo. Las cifras de velocidad son las que publicó Boehm con la suya.',
    'Las versiones 7, 8 y 9 de Boehm. Dos buscaban quitar conflictos de bancos y salieron más lentas, y la otra prueba tamaños de tesela uno detrás de otro.',
    'El bucle desplegado. Entre la versión 5 y la 6 también cambia eso, y es alrededor de la mitad de la mejora.',
  ],
  fuentes: [boehm('§Kernel 1 a §Kernel 10'), cutlass('§Hierarchical Structure')],
  matices: [
    {
      id: 'mejora',
      verbo: 'transforma',
      directa: 'se convierte en',
      inversa: 'sale de',
      detras: { directa: 'en lo que se convierte esto', inversa: 'de donde sale esto' },
      queSignifica: 'La versión siguiente hace las mismas multiplicaciones con un cambio en el código.',
    },
  ],
  piezas: [
    {
      id: 'version-1',
      padre: null,
      nombre: 'Versión 1, un hilo por resultado',
      ingles: 'naive',
      categoria: 'implementacion',
      queEs: 'Cada hilo calcula un número del resultado, y los 32 de un warp están en la misma columna.',
      porQue: 'Es el bucle de la CPU, con un hilo en cada vuelta de los dos de fuera.',
      detalle: [
        'En cada paso, los 32 hilos leen el mismo número de B y 32 números de A que están en filas distintas. Son 33 sitios separados de la memoria.',
      ],
      cifras: [enLaA6000('309,0'), porCarga('0,5', 'las dos cargas van a la memoria global')],
      termino: 'gemm',
      cita: boehm('§Kernel 1'),
    },
    {
      id: 'version-2',
      padre: null,
      nombre: 'Versión 2, los hilos por columnas',
      ingles: 'global memory coalescing',
      categoria: 'implementacion',
      queEs: 'Lo mismo, con los 32 hilos de un warp en la misma fila del resultado.',
      porQue: 'Así leen el mismo número de A y 32 números de B que están seguidos.',
      sinElla: 'La memoria trae trozos de 32 bytes y de cada uno se usan cuatro.',
      cifras: [enLaA6000('1986,5'), porCarga('0,5', 'las dos cargas van a la memoria global')],
      termino: 'acceso-agrupado',
      cita: boehm('§Kernel 2'),
    },
    {
      id: 'version-3',
      padre: null,
      nombre: 'Versión 3, teselas en la memoria compartida',
      ingles: 'shared memory cache-blocking',
      categoria: 'implementacion',
      queEs: 'El bloque copia 32 × 32 números de A y otros tantos de B, y sus 1024 hilos los usan todos.',
      porQue: 'Cada número que llega de la memoria global sirve para 32 cuentas en lugar de una.',
      cifras: [enLaA6000('2980,3'), porCarga('0,8', EN_COMPARTIDA)],
      termino: 'tesela-de-bloque',
      cita: boehm('§Kernel 3'),
    },
    {
      id: 'version-4',
      padre: null,
      nombre: 'Versión 4, ocho resultados por hilo',
      ingles: '1D blocktiling',
      categoria: 'implementacion',
      queEs: 'Cada hilo lleva en registros ocho resultados de la misma columna.',
      porQue: 'El número de B que lee le vale para los ocho.',
      cifras: [enLaA6000('8474,7'), porCarga('2,7', EN_COMPARTIDA)],
      termino: 'tesela-de-hilo',
      cita: boehm('§Kernel 4'),
    },
    {
      id: 'version-5',
      padre: null,
      nombre: 'Versión 5, un cuadrado de ocho por ocho',
      ingles: '2D blocktiling',
      categoria: 'implementacion',
      queEs: 'Cada hilo lleva 64 resultados. Con ocho números de A y ocho de B actualiza los 64.',
      porQue: 'En un cuadrado se comparten las filas y también las columnas.',
      cifras: [enLaA6000('15 971,7'), porCarga('6,4', EN_COMPARTIDA)],
      termino: 'tesela-de-hilo',
      cita: boehm('§Kernel 5'),
    },
    {
      id: 'version-6',
      padre: null,
      nombre: 'Versión 6, cargas de cuatro en cuatro',
      ingles: 'vectorized memory access',
      categoria: 'implementacion',
      queEs: 'Todas las cargas traen 16 bytes, y A se guarda traspuesta en la memoria compartida.',
      porQue: 'Una instrucción trae cuatro números, así que hacen falta menos.',
      cifras: [enLaA6000('18 237,3'), porCarga('16', EN_COMPARTIDA)],
      cita: boehm('§Kernel 6'),
    },
    {
      id: 'version-7',
      padre: null,
      nombre: 'Versión 7, warps más altos que anchos',
      ingles: 'warp tiling',
      categoria: 'implementacion',
      queEs: 'Los 32 hilos de un warp forman 8 filas y 4 columnas, en lugar de 2 y 16.',
      porQue: 'Cambia qué números piden a la vez los 32 hilos. Aquí ganó un poco, y no está claro por qué.',
      cifras: [enLaA6000('21 779,3'), porCarga('16', EN_COMPARTIDA)],
      termino: 'tesela-de-warp',
      cita: boehm('§Kernel 10'),
    },
    {
      id: 'cublas',
      padre: null,
      nombre: 'cuBLAS',
      categoria: 'implementacion',
      queEs: 'La biblioteca de NVIDIA. Lleva cientos de kernels y elige uno según las matrices.',
      porQue: 'Es con lo que se comparan todas las demás.',
      cifras: [enLaA6000('23 249,6')],
      cita: boehm('§Kernel 10'),
    },
  ],
  relaciones: [
    {
      tipo: 'transforma',
      matiz: 'mejora',
      desde: 'version-1',
      hacia: 'version-2',
      explicacion: 'Se cambian de sitio `threadIdx.x` y `threadIdx.y`.',
    },
    {
      tipo: 'transforma',
      matiz: 'mejora',
      desde: 'version-2',
      hacia: 'version-3',
      explicacion: 'Se copia a la memoria compartida antes de multiplicar.',
    },
    {
      tipo: 'transforma',
      matiz: 'mejora',
      desde: 'version-3',
      hacia: 'version-4',
      explicacion: 'Se da a cada hilo una tira de ocho resultados.',
    },
    {
      tipo: 'transforma',
      matiz: 'mejora',
      desde: 'version-4',
      hacia: 'version-5',
      explicacion: 'La tira pasa a ser un cuadrado.',
    },
    {
      tipo: 'transforma',
      matiz: 'mejora',
      desde: 'version-5',
      hacia: 'version-6',
      explicacion: 'Se despliega el bucle y se lee de 16 en 16 bytes.',
    },
    {
      tipo: 'transforma',
      matiz: 'mejora',
      desde: 'version-6',
      hacia: 'version-7',
      explicacion: 'Se cambian las dos líneas que dan a cada hilo su fila y su columna.',
    },
    {
      tipo: 'compite',
      desde: 'version-7',
      hacia: 'cublas',
      explicacion:
        'Con matrices de 4096, cuBLAS usa teselas de 128 × 64 y también 64 resultados por hilo. Van casi igual.',
    },
  ],
  recorridos: [
    {
      id: 'cuantas-veces-se-usa',
      titulo: 'Cada número, para más cuentas',
      pasos: [
        { pieza: 'version-2', texto: 'Dos cargas de la memoria global por cada multiplicación.' },
        { pieza: 'version-3', texto: 'Casi ninguna de la global, pero más de una de la compartida.' },
        { pieza: 'version-4', texto: 'Un número de B vale para ocho multiplicaciones.' },
        { pieza: 'version-5', texto: 'Con 16 números leídos se hacen 64 multiplicaciones.' },
        { pieza: 'version-6', texto: 'Y esos 16 números llegan con cuatro cargas.' },
      ],
    },
  ],
};

export default lamina;
