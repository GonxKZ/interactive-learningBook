import type { Termino } from '#dominio/ontologia/termino.ts';

export default {
  id: 'memoria',
  nombre: 'memoria',
  ingles: 'memory',
  variantes: [],
  necesidad: 'Los datos tienen que estar en algún sitio mientras se usan.',
  definicion: 'Una fila de bytes, cada uno con su dirección.',
  frontera: 'No es el disco.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [],
  citas: [{ recurso: 'r-c23', lugar: '§3.14' }],
} satisfies Termino;
