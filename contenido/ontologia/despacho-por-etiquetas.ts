import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'despacho-por-etiquetas',
  nombre: 'despacho por etiquetas',
  ingles: 'tag dispatch',
  variantes: ['etiqueta de iterador'],
  necesidad:
    'Un mismo algoritmo se puede hacer de dos maneras, y cuál vale depende de lo que sepa hacer el tipo que ha llegado.',
  definicion:
    'Elegir entre varias funciones que se llaman igual pasándoles un objeto vacío de más, cuyo tipo dice de qué clase es lo que se les da. La [[resolucion-de-sobrecarga|resolución de sobrecarga]] escoge, y el objeto no se usa para nada.',
  frontera:
    'No hay nada que decidir al ejecutar, a diferencia de lo que pasa con una [[funcion-virtual|función virtual]].',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay sobrecarga.' },
    cpp: {
      como: 'Con las etiquetas de los iteradores, entre otras.',
      codigo: 'avanzar(i, n, std::random_access_iterator_tag{});',
    },
    java: { como: 'Se puede hacer, con un parámetro de más, y no es habitual.' },
    python: { noExiste: 'No hay sobrecarga.' },
    rust: { noExiste: 'No hay sobrecarga.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    { termino: 'resolucion-de-sobrecarga', vinculo: 'se-implementa-con', explicacion: 'Es la que elige.' },
    { termino: 'sfinae', vinculo: 'alternativa-a', explicacion: 'Consigue lo mismo sin que falle nada.' },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§25.4.2' },
    { recurso: '08-paper-1995-stepanov-lee-stl', lugar: '§5.6' },
  ],
});
