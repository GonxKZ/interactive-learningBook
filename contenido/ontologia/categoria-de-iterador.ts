import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'categoria-de-iterador',
  nombre: 'categoría de iterador',
  ingles: 'iterator category',
  variantes: ['categorías de iteradores', 'categoría de iteradores', 'categorías'],
  necesidad:
    'Con un puntero a un array se puede saltar cien sitios de golpe, y con una lista hay que ir de uno en uno. Un algoritmo necesita saber con qué cuenta.',
  definicion:
    'El grupo al que pertenece un iterador según las operaciones que sabe hacer sin tardar más cuanto más lejos vaya. Hay seis, y son de entrada, de salida, de avance, bidireccional, de acceso aleatorio y contiguo.',
  frontera: 'Es una propiedad del iterador. Que un contenedor tenga muchos elementos o pocos no la cambia.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'Solo hay punteros.' },
    cpp: {
      como: 'Un concepto para cada una, desde C++20. Antes, una clase vacía que se usaba de etiqueta.',
      codigo: 'static_assert(std::random_access_iterator<int*>);',
    },
    java: {
      como: '`ListIterator` añade retroceder. `RandomAccess` es una interfaz sin métodos que avisa de que pedir por número es rápido.',
    },
    python: { noExiste: 'Todos avanzan de uno en uno. Para saltar se usan los corchetes de la secuencia.' },
    rust: { como: 'Rasgos que amplían `Iterator`, como `DoubleEndedIterator` y `ExactSizeIterator`.' },
    cuda: { noExiste: 'Dentro de un kernel se usan punteros.' },
  },
  vecinos: [{ termino: 'iterador', vinculo: 'presupone', explicacion: 'Clasifica iteradores.' }],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§25.3.1, párrs. 2 a 4' },
    { recurso: '08-paper-1995-stepanov-lee-stl', lugar: '§5, pág. 6' },
  ],
});
