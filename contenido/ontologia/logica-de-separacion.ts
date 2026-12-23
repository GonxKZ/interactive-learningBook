import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'logica-de-separacion',
  nombre: 'lógica de separación',
  ingles: 'separation logic',
  variantes: ['separation logic', 'lógicas de separación'],
  necesidad:
    'Una función escribe por un puntero. Para seguir demostrando hay que saber qué celdas han cambiado, y otro puntero cualquiera podría llevar a la misma.',
  definicion:
    'Una lógica para razonar sobre programas en la que cada afirmación habla de un trozo de memoria y dice, además, que ese trozo es de quien la hace. `a ↦ 1` es «la celda `a` tiene un 1 y es mía». `P ∗ Q` es que se cumplen las dos en trozos que no comparten ninguna celda.',
  frontera:
    'La separación está en la demostración y no en la memoria. Dos celdas separadas pueden estar una al lado de otra.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'Es donde más hace falta, porque el tipo de un puntero no dice si otro lleva al mismo sitio.',
    },
    cpp: { como: 'Como en C.' },
    java: { como: 'Con las referencias pasa lo mismo que con los punteros de C.' },
    python: { como: 'Como en Java.' },
    rust: {
      como: 'Un `&mut` ya promete que nadie más llega a ese dato, y buena parte de la separación sale de los tipos.',
    },
    cuda: { como: 'Sirve para decir qué parte de la memoria es de cada hilo.' },
  },
  vecinos: [
    {
      termino: 'especificacion',
      vinculo: 'presupone',
      explicacion: 'Sus afirmaciones van en la precondición y en la postcondición, como las de siempre.',
    },
  ],
  citas: [{ recurso: '10-2018-jung-et-al-iris-from-the-ground-up-jfp18', lugar: '§1.1' }],
});
