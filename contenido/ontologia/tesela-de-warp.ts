import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tesela-de-warp',
  nombre: 'tesela de warp',
  ingles: 'warp tile',
  variantes: ['warp tile'],
  necesidad:
    'Los 32 hilos de un warp leen a la vez. Según qué resultados les toquen, esas 32 lecturas piden muchos números distintos o casi todas los mismos.',
  definicion:
    'Los resultados que calculan juntos los 32 hilos de un warp, que son una parte de los del bloque.',
  frontera:
    'En el código no aparece por ninguna parte. Sale de cómo se convierte `threadIdx` en una fila y una columna.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'tesela-de-bloque',
      vinculo: 'parte-de',
      explicacion: 'Las teselas de todos los warps juntas llenan la del bloque.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cutlass-efficient-gemm', lugar: '§Warp-level GEMM' },
    { recurso: '17-2022-boehm-cuda-matmul-worklog', lugar: '§Kernel 10' },
  ],
});
