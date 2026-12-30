import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'robo-de-trabajo',
  nombre: 'robo de trabajo',
  ingles: 'work stealing',
  variantes: ['robar trabajo', 'roban trabajo'],
  necesidad:
    'Si las tareas van a una cola común, todos los hilos se pelean por ella. Si se reparten al principio, unos acaban pronto y otros no.',
  definicion:
    'Manera de repartir tareas en la que cada hilo guarda las suyas y las hace, y solo cuando se queda sin ninguna le quita una a otro elegido al azar.',
  frontera:
    'No divide el trabajo. Eso lo hace el programa, y si las tareas son pocas o hay una enorme, robar no lo arregla.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cola-de-dos-extremos',
      vinculo: 'presupone',
      explicacion: 'Es donde cada hilo guarda lo suyo y donde le roban.',
    },
    {
      termino: 'planificador-voraz',
      vinculo: 'se-distingue-de',
      explicacion: 'El voraz sabe siempre qué hay por hacer. Aquí a veces se pregunta a quien no tiene nada.',
    },
  ],
  citas: [
    { recurso: 'mit-6172-2018-lec07', lugar: 'diap. 47 a 58' },
    { recurso: 'le-2013-work-stealing-weak-mm', lugar: '§2, p. 1' },
  ],
});
