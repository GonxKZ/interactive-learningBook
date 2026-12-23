import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tesela-de-hilo',
  nombre: 'tesela de hilo',
  ingles: 'thread-level tile',
  variantes: ['thread tile', 'register tile'],
  necesidad:
    'Un hilo no puede leer los registros de otro. Si cada uno calcula un solo resultado, todo lo que trae de la memoria compartida le sirve para una cuenta y se pierde.',
  definicion:
    'Los resultados que lleva un hilo a la vez en sus registros. Con una tesela de 8 × 8 lee ocho números de A y ocho de B, y con esos dieciséis hace 64 multiplicaciones.',
  frontera:
    'Los resultados a medias ocupan un registro cada uno. El tamaño lo limitan los registros que se le pueden dar a un hilo sin que quepan demasiado pocos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'micronucleo-de-gemm',
      vinculo: 'se-distingue-de',
      explicacion:
        'Es la misma idea en la CPU, donde los resultados a medias se llevan en registros vectoriales.',
    },
    {
      termino: 'tesela-de-warp',
      vinculo: 'parte-de',
      explicacion: 'Las de los 32 hilos juntas hacen la del warp.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cutlass-efficient-gemm', lugar: '§Thread-level GEMM' }],
});
