import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'almacenar-eventos',
  nombre: 'almacenar eventos',
  ingles: 'event sourcing',
  variantes: ['almacenamiento de eventos', 'registro de eventos'],
  necesidad:
    'La cuenta dice 1300 puntos y la clienta dice que no le salen. Con solo ese número no hay nada que mirar.',
  definicion:
    'Guardar cada cosa que ha pasado, en orden y sin cambiar ninguna, y calcular el estado a partir de ellas.',
  frontera:
    'El estado se puede tirar y volver a calcular. Con una tabla normal y un historial de cambios al lado no se puede, porque nada asegura que coincidan.',
  falsosAmigos: [
    {
      palabra: 'evento',
      idioma: 'es',
      aclaracion:
        'Un evento de la pantalla, como una pulsación, se atiende y se olvida. Estos se guardan para siempre.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'proyeccion-de-lectura',
      vinculo: 'se-implementa-con',
      explicacion: 'Para preguntar por el estado sin repasarlo todo.',
    },
    {
      termino: 'cqrs',
      vinculo: 'se-distingue-de',
      explicacion: 'Se suelen usar juntos, y cada uno se puede usar sin el otro.',
    },
  ],
  citas: [
    { recurso: '16_gui_2005_fowler_event_sourcing', lugar: '«How it Works»' },
    { recurso: '16_gui_2026_microsoft_cloud_pattern_event_sourcing', lugar: '«Solution»' },
  ],
});
