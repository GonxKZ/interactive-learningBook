import type { Lamina } from '#dominio/anatomia/lamina.ts';

const guia = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar });
const UNO = guia('§2.6.1');
const FIJADA = guia('§2.6.3.1');

const lamina: Lamina = {
  id: 'lam-un-solo-espacio-de-direcciones',
  titulo: 'De quién es cada puntero',
  pregunta: '¿Cómo sabe CUDA en qué memoria está lo que señala un puntero?',
  omite: [
    'Las direcciones de verdad, que cambian cada vez que se lanza el programa.',
    'La memoria unificada, que puede estar en un lado o en el otro.',
    'Las demás GPU. Cada una tendría su propio tramo.',
  ],
  fuentes: [UNO, FIJADA],
  piezas: [
    {
      id: 'proceso',
      padre: null,
      nombre: 'Las direcciones del proceso',
      categoria: 'implementacion',
      queEs: 'Las direcciones virtuales que puede usar el programa, en la CPU y en la GPU.',
      porQue: 'Ninguna se repite. Cada una es de un solo sitio.',
      sinElla:
        'El mismo número podría valer en la CPU y en la GPU, y habría que apuntar aparte de quién es cada puntero.',
      termino: 'espacio-de-direcciones-virtual-unificado',
      cita: UNO,
    },
    {
      id: 'proceso/cpu',
      padre: 'proceso',
      nombre: 'Memoria de la CPU',
      categoria: 'implementacion',
      queEs: 'Los tramos de direcciones que llevan a la RAM.',
      porQue: 'La CPU los lee siempre. La GPU, según como se pidieran.',
      cita: UNO,
    },
    {
      id: 'proceso/cpu/malloc',
      padre: 'proceso/cpu',
      nombre: 'Un puntero de malloc',
      categoria: 'observacion',
      queEs: '`cudaPointerGetAttributes` dice que no es de CUDA.',
      porQue: 'Nadie le ha contado a CUDA que esa memoria existe.',
    },
    {
      id: 'proceso/cpu/registrado',
      padre: 'proceso/cpu',
      nombre: 'Otro, fijado después',
      categoria: 'observacion',
      queEs: 'Salió de `malloc` y pasó por `cudaHostRegister`. Ya cuenta como fijado.',
      porQue: 'Sirve para memoria que ha pedido una biblioteca que no es nuestra.',
      cita: guia('§2.6.3'),
    },
    {
      id: 'proceso/cpu/fijado',
      padre: 'proceso/cpu',
      nombre: 'Un puntero de cudaMallocHost',
      categoria: 'implementacion',
      queEs: 'Memoria de la CPU, fijada. Vale tal cual dentro de un kernel.',
      porQue: 'Viene ya mapeada para la GPU.',
      termino: 'memoria-anfitrion-mapeada',
      cita: FIJADA,
    },
    {
      id: 'proceso/gpu',
      padre: 'proceso',
      nombre: 'Memoria de la GPU',
      categoria: 'implementacion',
      queEs: 'El tramo que lleva a la GDDR6 de la tarjeta.',
      porQue: 'Si la CPU usa una de estas direcciones, el programa se cae.',
      cita: UNO,
    },
    {
      id: 'proceso/gpu/cudamalloc',
      padre: 'proceso/gpu',
      nombre: 'Un puntero de cudaMalloc',
      categoria: 'implementacion',
      queEs: 'CUDA dice que es de la GPU, y de cuál.',
      porQue: 'Es lo que necesitan los kernels para ir deprisa.',
      termino: 'memoria-global',
      cita: UNO,
    },
    {
      id: 'copia',
      padre: null,
      nombre: 'cudaMemcpy con cudaMemcpyDefault',
      categoria: 'implementacion',
      queEs: 'Una copia que no dice en qué sentido va.',
      porQue: 'CUDA mira los dos punteros y lo averigua.',
      sinElla: 'Habría que decir en cada copia de qué lado es cada puntero, y acertar.',
      cita: UNO,
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'proceso/cpu/malloc',
      hacia: 'proceso/cpu/registrado',
      explicacion: '`cudaHostRegister` la fija donde está. La dirección no cambia, y CUDA ya la conoce.',
    },
    {
      tipo: 'necesita',
      desde: 'copia',
      hacia: 'proceso',
      explicacion: 'Si dos memorias pudieran usar la misma dirección, no habría manera de saberlo.',
      cita: UNO,
    },
    {
      tipo: 'copia',
      desde: 'proceso/gpu/cudamalloc',
      hacia: 'proceso/cpu/malloc',
      explicacion: 'Sube, porque el origen es de la CPU y el destino, de la GPU.',
    },
    {
      tipo: 'copia',
      desde: 'proceso/cpu/fijado',
      hacia: 'proceso/gpu/cudamalloc',
      explicacion: 'Baja.',
    },
  ],
  recorridos: [
    {
      id: 'de-quien-es',
      titulo: 'Cuatro punteros, uno por uno',
      pasos: [
        { pieza: 'proceso/cpu/malloc', texto: 'De este CUDA no sabe nada.' },
        { pieza: 'proceso/cpu/registrado', texto: 'Este también salió de malloc, y ya está fijado.' },
        { pieza: 'proceso/cpu/fijado', texto: 'Este nació fijado, y un kernel lo puede usar.' },
        { pieza: 'proceso/gpu/cudamalloc', texto: 'Y este es de la GPU.' },
        { pieza: 'copia', texto: 'Con eso, una copia sabe sola si tiene que subir o bajar.' },
      ],
    },
  ],
};

export default lamina;
