import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'expresion-requires',
  nombre: 'expresión requires',
  ingles: 'requires-expression',
  variantes: ['requires-expression', 'expresiones requires'],
  necesidad:
    'Para saber si un tipo tiene una operación, lo más directo es escribirla y mirar si compila, sin que el programa se pare cuando la respuesta es que no.',
  definicion:
    'Una pregunta que se contesta al compilar. Entre llaves lleva requisitos, y vale `true` si todos se cumplen. Puede presentar objetos con los que escribirlos, que no llegan a existir.',
  frontera:
    'Fuera de una plantilla no pregunta nada. Si lo que hay dentro no compila, es un error corriente.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'Lo más cercano es `_Generic`, que elige según el tipo.' },
    cpp: { como: 'Desde C++20.', codigo: 'requires(T a) { a.size(); }' },
    java: { noExiste: 'Se pide una interfaz.' },
    python: { como: 'Al ejecutar, con `hasattr`.', codigo: "hasattr(a, 'size')" },
    rust: { noExiste: 'Se pide un rasgo.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'clausula-requires',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquella pone una condición, y esta contesta una pregunta.',
    },
    {
      termino: 'requisito-compuesto',
      vinculo: 'se-implementa-con',
      explicacion: 'Es una de las cuatro cosas que caben entre sus llaves.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.5.7.1' }],
});
