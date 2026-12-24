import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'trazado-por-frentes-de-onda',
  nombre: 'trazado por frentes de onda',
  ingles: 'wavefront path tracing',
  variantes: ['frentes de onda', 'wavefront path tracing', 'wavefront'],
  necesidad:
    'En un programa que lo hace todo, los hilos de un grupo se esperan unos a otros en cada material.',
  definicion:
    'Llevar a la vez muchos caminos y hacer una etapa para todos antes de pasar a la siguiente. Cada etapa es un programa, y los caminos esperan en la cola de la que les toca.',
  frontera:
    'Todo lo que se sabe de un camino va a la memoria y vuelve en cada etapa. Si los materiales cuestan poco, eso es más caro que esperarse.',
  falsosAmigos: [
    {
      palabra: 'wavefront',
      idioma: 'en',
      aclaracion:
        'AMD llama así a un grupo de hilos que van a la vez, lo que NVIDIA llama *warp*. También hay un formato de modelos 3D de una empresa con ese nombre.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'megakernel',
      vinculo: 'alternativa-a',
      explicacion: 'Un solo programa sin colas, con los datos en los registros.',
    },
    {
      termino: 'warp',
      vinculo: 'presupone',
      explicacion: 'En cada cola todos los hilos de un grupo quieren hacer lo mismo.',
    },
  ],
  citas: [
    { recurso: '15_pap_2013_laine_karras_aila_megakernels_wavefront_path_tracing_hpg', lugar: 'pp. 4 y 5' },
    { recurso: '15_lib_2023_pharr_jakob_humphreys_pbrt4_wavefront_gpu', lugar: '§ 15.1.2' },
  ],
});
