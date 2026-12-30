import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bufer-de-profundidad',
  nombre: 'búfer de profundidad',
  ingles: 'z-buffer',
  variantes: ['z-buffer', 'búfer z', 'depth buffer', 'Z-buffering'],
  necesidad:
    'Un monstruo se mete a medias detrás de una columna, y no hay ningún orden en el que pintarlos enteros.',
  definicion:
    'Una segunda imagen que guarda, en cada píxel, a qué distancia está lo que se ha pintado. Antes de escribir un píxel se compara su distancia con la guardada, y si está más lejos se deja como estaba.',
  frontera:
    'Resuelve el orden y no ahorra trabajo. Lo que acaba tapado se ha proyectado igual, y a veces también se ha pintado.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'algoritmo-del-pintor',
      vinculo: 'alternativa-a',
      explicacion: 'Con él se puede pintar en cualquier orden. Cuesta memoria y una comparación por píxel.',
    },
    {
      termino: 'bufer-de-fotograma',
      vinculo: 'se-distingue-de',
      explicacion:
        'Tienen un hueco para cada píxel los dos. Uno guarda colores, y este, distancias que no ve nadie.',
    },
  ],
  citas: [
    {
      recurso: '15_lib_1997_abrash_gpbb_ch66_quake_hidden_surface_removal',
      lugar: '§ Drawing Moving Objects',
    },
  ],
});
