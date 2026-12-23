import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'carrera-de-determinacion',
  nombre: 'carrera de determinación',
  ingles: 'determinacy race',
  variantes: ['carreras de determinación'],
  necesidad:
    'Un programa paralelo da bien el resultado mil veces, y el día que el reparto cae de otra manera da otro.',
  definicion:
    'Dos tareas que podrían ir a la vez usan el mismo sitio de la memoria, y al menos una de ellas escribe.',
  frontera:
    'La hay aunque en esta ejecución las dos las haya hecho el mismo hilo, una detrás de otra. Por eso no basta con ver que el resultado es bueno.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'carrera-de-datos',
      vinculo: 'se-distingue-de',
      explicacion:
        'Esa es de una ejecución y de dos hilos concretos, y un cerrojo la quita. Esta es del programa, y con un cerrojo puede seguir, porque el orden de las dos tareas sigue sin estar decidido.',
    },
  ],
  citas: [{ recurso: 'mit-6172-2018-lec07', lugar: 'diap. 6 y 8' }],
});
