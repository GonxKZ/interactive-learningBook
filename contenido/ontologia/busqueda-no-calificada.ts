import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'busqueda-no-calificada',
  nombre: 'búsqueda no calificada',
  ingles: 'unqualified name lookup',
  variantes: ['búsqueda sin calificar'],
  necesidad:
    'Un nombre se puede declarar en muchos sitios a la vez, y al usarlo sin decir de cuál se habla hay que elegir uno.',
  definicion:
    'La búsqueda de un [[nombre]] escrito sin nada delante. Empieza en el bloque donde está y sale de [[ambito|ámbito]] en ámbito, por la clase y sus bases y por los espacios de nombres, hasta el global. Se detiene en el primero donde lo encuentra.',
  frontera:
    'Solo decide qué declaraciones se van a considerar. Si en ese sitio hay varias funciones con el mismo nombre, cuál se llama se decide después, y si ninguna encaja no se sigue buscando más afuera.',
  falsosAmigos: [],
  lenguajes: {
    c: { como: 'De dentro afuera por los bloques, hasta las declaraciones del archivo.' },
    cpp: {
      como: 'En una llamada se le añade la [[busqueda-dependiente-de-argumentos|dependiente de argumentos]].',
      codigo: 'avisar(7);',
    },
    java: {
      como: 'Por los bloques, la clase con las que hereda, y las clases que la contienen. Después, lo que se haya importado.',
    },
    python: { como: 'En la función, en las que la contienen, en el módulo y en los nombres de fábrica.' },
    rust: {
      como: 'Por los bloques y después en el módulo, con lo que se haya traído con `use` y los nombres de fábrica.',
    },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'ocultacion',
      vinculo: 'presupone',
      explicacion: 'Como se para en el primero, los de más afuera quedan tapados.',
    },
    {
      termino: 'nombre-calificado',
      vinculo: 'se-distingue-de',
      explicacion: 'Con `geo::` delante se mira solo ahí.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.5.3' }],
});
