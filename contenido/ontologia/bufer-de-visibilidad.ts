import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bufer-de-visibilidad',
  nombre: 'búfer de visibilidad',
  ingles: 'visibility buffer',
  variantes: ['visibility buffer'],
  necesidad:
    'Un G-búfer de 24 bytes con ocho muestras por píxel son casi 400 MB en cada imagen de 1920 × 1080.',
  definicion:
    'Una imagen que guarda en cada muestra solo qué triángulo se ve y de qué objeto, en cuatro bytes. Después se vuelve a por sus tres vértices y se calcula lo demás.',
  frontera: 'Cambia tráfico por cuentas. Los vértices que se ven se transforman dos veces.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'coordenadas-baricentricas',
      vinculo: 'presupone',
      explicacion: 'Con ellas se vuelve a mezclar lo de los tres vértices.',
    },
  ],
  citas: [{ recurso: '15_pap_2013_burns_hunt_visibility_buffer_jcgt', lugar: '§ 1 y § 2' }],
});
