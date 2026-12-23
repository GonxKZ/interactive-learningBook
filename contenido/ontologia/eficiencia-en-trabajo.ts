import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'eficiencia-en-trabajo',
  nombre: 'eficiencia en trabajo',
  ingles: 'work efficiency',
  variantes: ['work-efficient', 'eficiente en trabajo'],
  necesidad:
    'Un algoritmo paralelo puede terminar en menos pasos y hacer muchas más operaciones que el bucle de siempre. Hace falta una palabra para separar los que no hacen trabajo de más.',
  definicion:
    'La que tiene un algoritmo paralelo cuando el total de operaciones que hace, sumando las de todos los hilos, crece igual que en el mejor secuencial.',
  frontera:
    'Es una cuenta de operaciones y no de tiempo. El árbol de prefijos hace el doble de sumas que el bucle y se considera eficiente, porque ese doble no crece con los datos. Y donde los carriles sobran, como dentro de un warp, un algoritmo que no lo es puede salir más barato.',
  falsosAmigos: [
    {
      palabra: 'eficiencia',
      idioma: 'es',
      aclaracion:
        'La eficiencia paralela es otra cosa: cuánto se ha acelerado un programa partido por los núcleos que usa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'trabajo-y-profundidad',
      vinculo: 'presupone',
      explicacion: 'Compara el trabajo del algoritmo paralelo con el del secuencial.',
    },
    {
      termino: 'cascada-de-algoritmos',
      vinculo: 'se-distingue-de',
      explicacion:
        'La cascada es una manera de conseguirla. Casi todo el trabajo lo hacen hilos sueltos con el algoritmo secuencial.',
    },
  ],
  citas: [{ recurso: '17-2007-harris-sengupta-owens-scan', lugar: '§39.1.1' }],
});
