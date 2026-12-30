import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'proyeccion-de-lectura',
  nombre: 'proyección de lectura',
  ingles: 'projection',
  variantes: ['proyección', 'proyecciones', 'vista materializada'],
  necesidad:
    'Contar los billetes vendidos en cada ruta obliga a repasar todos los eventos, y la pantalla se abre cien veces al día.',
  definicion:
    'Tabla calculada a partir de los eventos y hecha para una pregunta concreta. Apunta hasta qué evento ha leído.',
  frontera: 'Se puede borrar y volver a hacer. No se escribe nunca en ella directamente.',
  falsosAmigos: [
    {
      palabra: 'proyección',
      idioma: 'es',
      aclaracion:
        'En gráficos, la proyección pasa de tres dimensiones a dos. En las dos se pierde algo de lo que había.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'almacenar-eventos', vinculo: 'presupone', explicacion: 'Se saca de los eventos.' },
    {
      termino: 'operacion-idempotente',
      vinculo: 'presupone',
      explicacion: 'Un evento puede llegar dos veces y solo se puede contar una.',
    },
  ],
  citas: [
    { recurso: '16_gui_2026_microsoft_cloud_pattern_event_sourcing', lugar: '«Solution»' },
    {
      recurso: '16_gui_2026_microsoft_cloud_pattern_cqrs',
      lugar: '«Combine the Event Sourcing and CQRS patterns»',
    },
  ],
});
