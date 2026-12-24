import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-de-clausura',
  nombre: 'tipo de clausura',
  ingles: 'closure type',
  variantes: ['tipos de clausura', 'clase de la lambda'],
  necesidad: 'Una lambda es un objeto, y todo objeto tiene un tipo. El de esta no lo ha escrito nadie.',
  definicion:
    'La clase sin nombre que el compilador crea para cada [[expresion-lambda|expresión lambda]]. Tiene un `operator()` con el código y un miembro por cada cosa capturada por copia.',
  frontera:
    'Dos lambdas con el mismo texto son de clases distintas. Por eso su tipo no se puede escribir, y se recoge con `auto`, con una plantilla o con `decltype`.',
  falsosAmigos: [
    {
      palabra: 'closure',
      idioma: 'en',
      aclaracion:
        'En la norma de C++ es solo el nombre de esta clase y de su objeto. La idea general, de cualquier lenguaje, es la [[clausura]].',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay lambdas.' },
    cpp: {
      como: 'La crea el compilador, y nadie más puede nombrarla.',
      codigo: 'auto f = [] {};\nusing Tipo = decltype(f);',
    },
    java: { noExiste: 'Una lambda toma el tipo de la interfaz que se le pide.' },
    python: { noExiste: 'Todas las lambdas son objetos de la clase `function`.' },
    rust: { como: 'También es único para cada una, y se escribe con `impl Fn`.' },
    cuda: { como: 'Como en C++, también dentro de un kernel.' },
  },
  vecinos: [
    { termino: 'expresion-lambda', vinculo: 'parte-de', explicacion: 'Es la clase del objeto que da.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.5.5.2, párrs. 1, 3 y 5' }],
});
