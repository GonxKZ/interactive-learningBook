import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'orden-parcial-de-plantillas',
  nombre: 'orden parcial de plantillas',
  ingles: 'partial ordering',
  variantes: ['orden parcial', 'más especializada'],
  necesidad:
    'Un `int*` vale para `f(T)` y para `f(T*)`, y las dos lo reciben igual de bien. Lo razonable es que gane la que se escribió para punteros.',
  definicion:
    'La relación que dice cuál de dos plantillas es más particular. Lo es la que solo acepta cosas que la otra también aceptaría, y el compilador lo averigua dándole a cada una un tipo inventado sacado de la otra.',
  frontera:
    'Hay parejas que no se pueden ordenar, como `f(T)` y `f(T&)`, y con ellas la llamada es ambigua. Solo se usa si los argumentos no han decidido antes.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No tiene plantillas.' },
    cpp: {
      como: 'Entre plantillas de función y entre especializaciones parciales.',
      codigo: 'template <typename T> void f(T);\ntemplate <typename T> void f(T*);  // más particular',
    },
    java: { como: 'Entre métodos que valen los dos se elige el más específico, con una regla parecida.' },
    python: { noExiste: 'No tiene plantillas.' },
    rust: { noExiste: 'Dos implementaciones de un rasgo no pueden valer para el mismo tipo.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    { termino: 'resolucion-de-sobrecarga', vinculo: 'parte-de', explicacion: 'Es uno de sus desempates.' },
    {
      termino: 'deduccion-de-argumentos-de-plantilla',
      vinculo: 'se-implementa-con',
      explicacion: 'Se prueba a deducir una plantilla con los tipos de la otra.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.7.7.3' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.10.3.5' },
  ],
});
