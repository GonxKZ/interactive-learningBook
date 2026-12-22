import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'inversion-de-prioridades',
  nombre: 'inversión de prioridades',
  ingles: 'priority inversion',
  variantes: ['inversión de prioridad', 'priority inversion'],
  necesidad:
    'Con un planificador por prioridades, una tarea urgente solo debería esperar a otras más urgentes. Cuando espera a una que no lo es, algo se ha dado la vuelta, y conviene saber cómo se llama para buscarlo.',
  definicion:
    'Situación en la que una tarea de prioridad alta está parada mientras corren otras menos urgentes que no tienen que ver con ella. Ocurre cuando la alta espera un mutex que tiene una tarea baja, y una de prioridad intermedia no deja correr a la baja para que lo suelte.',
  frontera:
    'Que la alta espere a la baja mientras esta acaba con el mutex es inevitable si lo comparten, y dura lo que dure ese trozo de código. Lo grave es la parte que añaden las intermedias, porque no hay nada que le ponga un tope. A esa se la suele llamar inversión no acotada.',
  falsosAmigos: [
    {
      palabra: 'interbloqueo',
      idioma: 'es',
      aclaracion:
        'En un interbloqueo nadie puede avanzar nunca. En una inversión, el procesador trabaja todo el rato, pero para quien no toca, y se deshace sola cuando las intermedias descansan.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'mutex',
      vinculo: 'presupone',
      explicacion: 'Sin algo que se tome y se suelte, la tarea alta no tendría que esperar a la baja.',
    },
    {
      termino: 'herencia-de-prioridades',
      vinculo: 'se-distingue-de',
      explicacion: 'Es uno de los remedios. Deja la espera inevitable y quita la que añaden las intermedias.',
    },
  ],
  citas: [
    { recurso: 'reeves-1997-mars-pathfinder-jpl', lugar: '«The failure»' },
    { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§12.4.1, p. 355 y 356 del PDF' },
    { recurso: 'barry-2024-mastering-freertos', lugar: '§8.3.2, p. 210 y 211' },
  ],
});
