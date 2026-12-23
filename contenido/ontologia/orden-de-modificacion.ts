import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'orden-de-modificacion',
  nombre: 'orden de modificación',
  ingles: 'modification order',
  variantes: ['órdenes de modificación', 'modification order'],
  necesidad:
    'Varios hilos escriben en la misma variable y otros la miran. Si cada uno contara los cambios en un orden distinto, no se podría ni contar.',
  definicion:
    'La fila en la que van todas las escrituras de una variable atómica. Hay una por variable, y todos los hilos ven la misma.',
  frontera:
    'Es de una sola variable. Dos hilos pueden no estar de acuerdo en qué se escribió antes, si se escribió en dos sitios distintos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'operacion-atomica',
      vinculo: 'presupone',
      explicacion: 'La tienen todas las variables atómicas, también con `relaxed`.',
    },
    {
      termino: 'coherencia-de-cache',
      vinculo: 'se-implementa-con',
      explicacion:
        'Es el hardware el que hace que todos los núcleos vean los cambios de una línea en el mismo orden.',
    },
  ],
  citas: [
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§6.10.2.2, párr. 4 y nota 4' },
    { recurso: '10-2023-bos-memory-ordering', lugar: '«Relaxed Ordering»' },
  ],
});
