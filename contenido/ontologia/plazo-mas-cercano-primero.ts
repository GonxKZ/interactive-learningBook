import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'plazo-mas-cercano-primero',
  nombre: 'plazo más cercano primero',
  ingles: 'earliest deadline first',
  variantes: ['EDF', 'earliest deadline first', 'deadline driven scheduling'],
  necesidad:
    'Con prioridades fijas, una tarea frecuente pasa delante aunque a otra le quede 1 ms de trabajo y el plazo encima. Hay conjuntos de tareas que cabrían en el procesador y que por eso fallan.',
  definicion:
    'Regla que en cada momento da el procesador al trabajo pendiente cuyo plazo vence antes. Con tareas periódicas e independientes cuyo plazo sea su periodo, cumple todos los plazos exactamente cuando la utilización no pasa del 100 %.',
  frontera:
    'La garantía es para un solo procesador. Con varios, dar cada uno al plazo más cercano deja de ser lo mejor posible. Si se pide más del 100 %, la regla no protege a nadie en concreto: puede llegar tarde cualquiera, también la tarea más frecuente.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'prioridad-por-frecuencia',
      vinculo: 'alternativa-a',
      explicacion:
        'Pone las prioridades una vez y no las toca. Aprovecha menos el procesador y se monta sobre cualquier planificador de prioridades fijas.',
    },
    {
      termino: 'plazo',
      vinculo: 'presupone',
      explicacion: 'Es lo único que mira para decidir a quién le toca.',
    },
  ],
  citas: [
    { recurso: 'liu-layland-1973-hard-real-time', lugar: '§7, p. 55 y 56 de la revista (10 y 11 del PDF)' },
    { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§12.3, p. 350 a 353 del PDF' },
  ],
});
