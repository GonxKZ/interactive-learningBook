import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'plazo',
  nombre: 'plazo',
  ingles: 'deadline',
  variantes: ['plazos', 'deadline', 'deadlines'],
  necesidad:
    '«Rápido» no se puede comprobar. Para saber si un trabajo ha llegado a tiempo hay que haber escrito antes hasta cuándo se le esperaba.',
  definicion:
    'Momento en el que un trabajo tiene que estar terminado. Se da como instante («en el 35») o como distancia desde que el trabajo se pide («a los 7 ms»), y con ella los dos se calculan uno a partir del otro.',
  frontera:
    'En las cuentas clásicas, el plazo de una tarea que se repite es el momento en que se vuelve a pedir. Es una simplificación cómoda. Un trabajo que llega cada 100 ms puede tener que estar listo en 5, y entonces la cota de Liu y Layland deja de valer tal cual, aunque el análisis del tiempo de respuesta sigue sirviendo.',
  falsosAmigos: [
    {
      palabra: 'timeout',
      idioma: 'en',
      aclaracion:
        'Es lo que alguien está dispuesto a esperar antes de rendirse. El plazo es de quien hace el trabajo y el *timeout*, de quien lo espera.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'tiempo-real',
      vinculo: 'parte-de',
      explicacion: 'Es lo que distingue a un sistema de tiempo real de uno que solo procura ir deprisa.',
    },
    {
      termino: 'tarea-periodica',
      vinculo: 'parte-de',
      explicacion: 'Cada vez que la tarea se pide, ese trabajo estrena plazo.',
    },
  ],
  citas: [
    { recurso: 'liu-layland-1973-hard-real-time', lugar: '§4, p. 49 de la revista (4 del PDF)' },
    { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§12.1.2, p. 343 del PDF' },
  ],
});
