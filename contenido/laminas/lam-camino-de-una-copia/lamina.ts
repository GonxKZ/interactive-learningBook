import type { Lamina } from '#dominio/anatomia/lamina.ts';

const guia = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar });
const HARRIS = { recurso: '17-2012-harris-optimize-data-transfers', lugar: '§Pinned Host Memory' };
const API = { recurso: '17-2026-nvidia-cuda-runtime-api-13-5', lugar: 'pág. 3' };
const PRACTICAS = { recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar: '§10.1.2' };

const lamina: Lamina = {
  id: 'lam-camino-de-una-copia',
  titulo: 'De la memoria de la CPU a la de la GPU',
  pregunta: '¿Por qué una copia da un rodeo y otra no?',
  omite: [
    'Las cachés de la CPU, por las que pasan las dos lecturas.',
    'Cuántos búferes intermedios hay y cuánto miden. NVIDIA no lo cuenta.',
    'La vuelta, que hace el mismo camino al revés.',
  ],
  fuentes: [HARRIS, API, guia('§2.6.3'), PRACTICAS],
  piezas: [
    {
      id: 'cpu',
      padre: null,
      nombre: 'La memoria de la CPU',
      categoria: 'implementacion',
      queEs: 'La RAM del ordenador. Aquí nacen los datos.',
      porQue: 'La GPU tiene la suya aparte, y lo que haya que calcular tiene que llegar hasta ella.',
      cita: guia('§2.6.3'),
    },
    {
      id: 'cpu/paginable',
      padre: 'cpu',
      nombre: 'Un búfer de malloc',
      ingles: 'pageable memory',
      categoria: 'implementacion',
      queEs: 'Memoria corriente. El sistema operativo puede cambiar de sitio sus páginas.',
      porQue: 'La GPU no la puede leer sola, porque a mitad de copia los datos podrían estar en otro marco.',
      termino: 'memoria-paginable',
      cita: HARRIS,
    },
    {
      id: 'cpu/intermedio',
      padre: 'cpu',
      nombre: 'El búfer intermedio',
      ingles: 'staging buffer',
      categoria: 'implementacion',
      queEs: 'Un trozo de memoria fijada que pide el controlador para él.',
      porQue: 'La CPU copia aquí los datos, y de aquí los coge la GPU.',
      sinElla: 'No se podría copiar a la GPU desde memoria corriente.',
      cita: HARRIS,
    },
    {
      id: 'cpu/fijada',
      padre: 'cpu',
      nombre: 'Un búfer de cudaMallocHost',
      ingles: 'page-locked memory',
      categoria: 'implementacion',
      queEs: 'Memoria que el sistema operativo ha prometido no mover.',
      porQue: 'La GPU la lee directamente, y la CPU no toca los datos.',
      sinElla: 'Todas las copias darían el rodeo.',
      termino: 'memoria-fijada',
      cita: guia('§2.6.3'),
    },
    {
      id: 'bus',
      padre: null,
      nombre: 'Ocho carriles de PCIe',
      categoria: 'observacion',
      queEs: 'El enlace entre la CPU y la GPU de este portátil, de cuarta generación.',
      porQue: 'Todo lo que va de una memoria a otra pasa por él, y es lo más estrecho del camino.',
      sinElla: 'No habría por dónde llevar los datos.',
      cifras: [
        {
          nombre: 'En cada sentido',
          valor: '13,4 GB/s',
          categoria: 'observacion',
          matiz: 'medidos con copias de 256 MiB',
        },
      ],
      termino: 'pcie',
    },
    {
      id: 'gpu',
      padre: null,
      nombre: 'La GPU',
      categoria: 'implementacion',
      queEs: 'Lo que hay al otro lado del bus.',
      porQue: 'Copia ella. La CPU solo le dice de dónde a dónde.',
      cita: PRACTICAS,
    },
    {
      id: 'gpu/motor',
      padre: 'gpu',
      nombre: 'Un motor de copia',
      ingles: 'copy engine',
      categoria: 'implementacion',
      queEs: 'La parte de la GPU que solo mueve datos. Esta tiene dos.',
      porQue: 'Lee la RAM por el bus mientras los núcleos calculan otra cosa.',
      sinElla: 'Los kernels tendrían que parar para copiar.',
      termino: 'motor-de-copia',
      cita: PRACTICAS,
    },
    {
      id: 'gpu/memoria',
      padre: 'gpu',
      nombre: 'La memoria global',
      categoria: 'implementacion',
      queEs: 'Donde acaban los datos, listos para el kernel.',
      porQue: 'Desde aquí se leen a unos 250 GB/s, casi veinte veces más deprisa que por el bus.',
      termino: 'memoria-global',
      cita: guia('§2.3.3.1'),
    },
  ],
  relaciones: [
    {
      tipo: 'copia',
      desde: 'cpu/intermedio',
      hacia: 'cpu/paginable',
      explicacion: 'Lo copia la CPU, con un hilo del programa que ha pedido la copia.',
      cita: API,
    },
    {
      tipo: 'alimenta',
      desde: 'cpu/intermedio',
      hacia: 'bus',
      explicacion: 'Desde aquí ya puede leer la GPU.',
      cita: HARRIS,
    },
    {
      tipo: 'alimenta',
      desde: 'cpu/fijada',
      hacia: 'bus',
      explicacion: 'Sin rodeo.',
      cita: HARRIS,
    },
    {
      tipo: 'alimenta',
      desde: 'bus',
      hacia: 'gpu/motor',
      explicacion: 'El motor es quien pide los datos.',
    },
    {
      tipo: 'alimenta',
      desde: 'gpu/motor',
      hacia: 'gpu/memoria',
      explicacion: 'Los va escribiendo según llegan.',
    },
  ],
  recorridos: [
    {
      id: 'con-rodeo',
      titulo: 'Una copia desde memoria de malloc',
      pasos: [
        { pieza: 'cpu/paginable', texto: 'Los datos están en memoria corriente.' },
        { pieza: 'cpu/intermedio', texto: 'La CPU los pasa a un búfer fijado del controlador.' },
        { pieza: 'bus', texto: 'De ahí cruzan el bus.' },
        { pieza: 'gpu/motor', texto: 'Los trae uno de los motores de copia.' },
        { pieza: 'gpu/memoria', texto: 'Y los deja en la memoria global.' },
      ],
    },
    {
      id: 'sin-rodeo',
      titulo: 'La misma, desde memoria fijada',
      pasos: [
        { pieza: 'cpu/fijada', texto: 'Los datos ya están en un sitio del que no se van a mover.' },
        { pieza: 'bus', texto: 'La CPU no los toca. Cruzan el bus una vez pedida la copia.' },
        { pieza: 'gpu/motor', texto: 'El motor los lee a su ritmo, aunque el programa esté con otra cosa.' },
        { pieza: 'gpu/memoria', texto: 'Llegan al mismo sitio, con una copia menos.' },
      ],
    },
  ],
};

export default lamina;
