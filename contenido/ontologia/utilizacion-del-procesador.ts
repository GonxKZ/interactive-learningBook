import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'utilizacion-del-procesador',
  nombre: 'utilización del procesador',
  ingles: 'processor utilization',
  variantes: ['utilización', 'factor de utilización', 'utilization factor'],
  necesidad:
    'Antes de preguntar en qué orden corren las tareas conviene saber si caben. Hace falta un número que diga qué parte del procesador piden entre todas.',
  definicion:
    'Suma, para todas las tareas periódicas, de su tiempo de cómputo dividido por su periodo: U = C₁/T₁ + C₂/T₂ + … Es la fracción del tiempo del procesador que piden. Por encima de 1 no hay ningún orden con el que quepan.',
  frontera:
    'Que no pase de 1 es necesario, pero no basta con cualquier regla: con prioridades fijas hay conjuntos que piden menos y aun así incumplen un plazo. Tampoco cuenta lo que tardan los cambios de tarea ni las esperas por un mutex, que hay que sumar aparte.',
  falsosAmigos: [
    {
      palabra: 'uso de CPU',
      idioma: 'es',
      aclaracion:
        'El de un monitor del sistema se mide mirando atrás: qué parte del último segundo ha estado ocupado el procesador. La utilización se calcula antes de arrancar, con los peores casos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'tarea-periodica',
      vinculo: 'presupone',
      explicacion: 'Se calcula con el cómputo y el periodo de cada una.',
    },
    {
      termino: 'prioridad-por-frecuencia',
      vinculo: 'se-distingue-de',
      explicacion:
        'La cota de Liu y Layland compara las dos cosas: hasta qué utilización se puede asegurar que esa regla cumple.',
    },
  ],
  citas: [
    { recurso: 'liu-layland-1973-hard-real-time', lugar: '§5, p. 51 de la revista (6 del PDF)' },
    { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§12.2, p. 349 del PDF' },
  ],
});
