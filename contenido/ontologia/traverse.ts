import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'traverse',
  nombre: 'traverse',
  ingles: 'traverse',
  variantes: ['recorrido con efectos', 'traversal'],
  necesidad:
    'Se aplica a cada elemento de una lista una función que puede fallar, y sale una lista de resultados que pueden faltar. Lo que se quiere es la lista entera, o saber que no se ha podido.',
  definicion:
    'Recorrido de una estructura que transforma cada elemento con una función con efectos, los junta con un [[funtor-aplicativo]] y devuelve la estructura entera dentro de un solo efecto.',
  frontera:
    'La estructura que sale tiene la misma forma que la que entra. Reducir una lista a un número es un caso particular, en el que el efecto es ir sumando y la lista que sale no se mira.',
  falsosAmigos: [
    {
      palabra: 'traverse',
      idioma: 'en',
      aclaracion:
        'En muchos programas es solo recorrer un árbol o un grafo nodo a nodo, sin que salga ninguna estructura nueva.',
    },
  ],
  lenguajes: {
    c: { como: 'Un bucle que guarda y que sale en cuanto algo falla.' },
    cpp: { como: 'No está en la biblioteca. Se escribe un bucle con un `return` dentro.' },
    java: { como: 'No está en la biblioteca.' },
    python: { como: 'No está en la biblioteca. Con excepciones basta una comprensión.' },
    rust: {
      como: '`collect` lo hace con `Option` y con `Result`, si se le dice el tipo que se espera.',
      codigo: 'textos.iter().map(lee).collect::<Option<Vec<_>>>()',
    },
    cuda: { como: 'No hay nada parecido.' },
  },
  vecinos: [
    {
      termino: 'funtor-aplicativo',
      vinculo: 'se-implementa-con',
      explicacion: 'Es quien sabe juntar los efectos de dos elementos.',
    },
  ],
  citas: [{ recurso: '09-2009-gibbons-oliveira-essence-of-the-iterator-pattern', lugar: '§3, pp. 8 y 9' }],
});
