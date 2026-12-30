import type { Lamina } from '#dominio/anatomia/lamina.ts';

const guia = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar });
const TABLA = guia('§2.6.2.1, tabla 3');
const LIMITADA = guia('§2.6.2.3');
const HMM = guia('§2.6.2.2.2');
const ATS = guia('§2.6.2.2.1');

const lamina: Lamina = {
  id: 'lam-cuatro-clases-de-memoria-unificada',
  titulo: 'Tres preguntas y cuatro clases',
  pregunta: '¿Qué hace la memoria unificada en la máquina que tengo delante?',
  omite: [
    'Las máquinas con varias GPU de clases distintas.',
    'Los Tegra, que comparten la RAM con la CPU y tienen su propia guía.',
  ],
  fuentes: [TABLA, LIMITADA, HMM, ATS],
  piezas: [
    {
      id: 'fallar',
      padre: null,
      nombre: '¿Puede fallar en una página?',
      ingles: 'concurrentManagedAccess',
      categoria: 'implementacion',
      queEs: 'Un atributo de la GPU. Vale 1 si sabe traer una página que le falta.',
      porQue: 'Es lo que separa mover páginas sueltas de subirlo todo antes de cada kernel.',
      cita: TABLA,
    },
    {
      id: 'limitada',
      padre: null,
      nombre: 'Limitada',
      ingles: 'limited support',
      categoria: 'implementacion',
      queEs: 'La de Windows y WSL, y la de las GPU anteriores a Pascal.',
      porQue:
        'La memoria gestionada se sube entera antes de cada kernel. La CPU no la puede tocar mientras tanto, y no puede haber más que la que tiene la GPU.',
      cita: LIMITADA,
    },
    {
      id: 'cualquiera',
      padre: null,
      nombre: '¿También con malloc?',
      ingles: 'pageableMemoryAccess',
      categoria: 'implementacion',
      queEs: 'Vale 1 si un kernel puede usar memoria que no se ha pedido con CUDA.',
      porQue: 'Con un 0, un puntero de `malloc` dentro de un kernel es un error.',
      cita: TABLA,
    },
    {
      id: 'gestionada',
      padre: null,
      nombre: 'Solo la gestionada',
      ingles: 'managed allocations only',
      categoria: 'implementacion',
      queEs: 'Páginas que van y vienen, si se han pedido con `cudaMallocManaged`.',
      porQue: 'Es lo que hay en un Linux sin HMM.',
      termino: 'memoria-gestionada',
      cita: TABLA,
    },
    {
      id: 'tablas',
      padre: null,
      nombre: '¿Una tabla de páginas o dos?',
      ingles: 'pageableMemoryAccessUsesHostPageTables',
      categoria: 'implementacion',
      queEs: 'Vale 1 si la GPU traduce con la tabla de la CPU.',
      porQue: 'Con dos tablas hay que ponerlas de acuerdo a base de fallos. Con una, no.',
      termino: 'tabla-de-paginas',
      cita: TABLA,
    },
    {
      id: 'software',
      padre: null,
      nombre: 'Toda, por software',
      ingles: 'software coherence',
      categoria: 'implementacion',
      queEs: 'HMM. Un kernel usa cualquier puntero, y las páginas se mudan a quien las toca.',
      porQue: 'La de este portátil, y la de cualquier Linux reciente con una GPU en PCIe.',
      termino: 'hmm',
      cita: HMM,
    },
    {
      id: 'hardware',
      padre: null,
      nombre: 'Toda, por hardware',
      ingles: 'hardware coherence',
      categoria: 'implementacion',
      queEs: 'ATS. Cada lado lee la memoria del otro sin que haya que mover la página.',
      porQue: 'La de Grace Hopper, donde la CPU y la GPU van unidas por NVLink-C2C.',
      termino: 'ats',
      cita: ATS,
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'fallar',
      hacia: 'limitada',
      explicacion: 'Si la respuesta es no.',
      cita: TABLA,
    },
    { tipo: 'precede', desde: 'fallar', hacia: 'cualquiera', explicacion: 'Si es que sí.', cita: TABLA },
    {
      tipo: 'precede',
      desde: 'cualquiera',
      hacia: 'gestionada',
      explicacion: 'Si la respuesta es no.',
      cita: TABLA,
    },
    { tipo: 'precede', desde: 'cualquiera', hacia: 'tablas', explicacion: 'Si es que sí.', cita: TABLA },
    { tipo: 'precede', desde: 'tablas', hacia: 'software', explicacion: 'Si hay dos.', cita: TABLA },
    { tipo: 'precede', desde: 'tablas', hacia: 'hardware', explicacion: 'Si hay una.', cita: TABLA },
  ],
  recorridos: [
    {
      id: 'este-portatil',
      titulo: 'Las respuestas de este portátil',
      pasos: [
        { pieza: 'fallar', texto: 'Vale 1. Es una GPU de 2023 con Linux.' },
        { pieza: 'cualquiera', texto: 'También vale 1.' },
        { pieza: 'tablas', texto: 'Vale 0. La GPU está al otro lado de un PCIe y tiene su propia tabla.' },
        { pieza: 'software', texto: 'Así que es de la tercera clase, con HMM.' },
      ],
    },
  ],
};

export default lamina;
