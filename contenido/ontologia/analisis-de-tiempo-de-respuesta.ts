import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'analisis-de-tiempo-de-respuesta',
  nombre: 'análisis del tiempo de respuesta',
  ingles: 'response-time analysis',
  variantes: ['tiempo de respuesta', 'response time', 'response-time analysis'],
  necesidad:
    'La cota de Liu y Layland deja sin contestar a muchos conjuntos de tareas, porque pasarse de ella no quiere decir que no quepan. Hace falta una cuenta que conteste sí o no.',
  definicion:
    'Cálculo de lo que pasa, en el peor caso, desde que se pide un trabajo hasta que se acaba. Con prioridades fijas se parte de lo que necesita la tarea y se le suma lo que le quitan las más urgentes en ese rato, una y otra vez, hasta que el número deja de crecer. Si no pasa del plazo, la tarea llega siempre.',
  frontera:
    'Es exacto si las tareas pueden llegar todas a la vez y cada una dura lo que dice su C. Si están desfasadas de modo que nunca coinciden, el resultado es más pesimista de la cuenta. Para tareas que comparten un mutex hay que añadir lo que puede esperar por él.',
  falsosAmigos: [
    {
      palabra: 'tiempo de respuesta',
      idioma: 'es',
      aclaracion:
        'En una web suele ser una media o un percentil de lo que se ha medido. Aquí es una cota calculada: lo que no se pasará nunca si los datos son ciertos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'prioridad-por-frecuencia',
      vinculo: 'se-distingue-de',
      explicacion:
        'La regla pone las prioridades y el análisis comprueba si con ellas se llega. Sirve también para prioridades puestas de otra forma, mientras sean fijas.',
    },
    {
      termino: 'wcet',
      vinculo: 'presupone',
      explicacion: 'Cada C que entra en la cuenta es una cota de ese tiempo.',
    },
  ],
  citas: [
    { recurso: 'liu-layland-1973-hard-real-time', lugar: '§4, teorema 1, p. 49 de la revista (4 del PDF)' },
    { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§12.2, figura 12.4, p. 347 y 348 del PDF' },
  ],
});
