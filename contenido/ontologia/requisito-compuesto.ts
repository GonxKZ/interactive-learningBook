import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'requisito-compuesto',
  nombre: 'requisito compuesto',
  ingles: 'compound-requirement',
  variantes: ['requisitos compuestos'],
  necesidad:
    'Que una operación exista no basta muchas veces. También importa de qué tipo es su resultado o si puede lanzar una excepción.',
  definicion:
    'Un requisito que lleva la expresión entre llaves. Detrás se le puede añadir `noexcept`, y una flecha con el concepto que tiene que cumplir el tipo del resultado.',
  frontera:
    'Detrás de la flecha va un concepto, y no un tipo. Para pedir un `int` justo se escribe `std::same_as<int>`.',
  falsosAmigos: [
    {
      palabra: '->',
      idioma: 'es',
      aclaracion:
        'En una función, detrás de la flecha va el tipo que devuelve. Aquí va una condición sobre él.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay plantillas.' },
    cpp: {
      como: 'Dentro de una expresión `requires`.',
      codigo: '{ v.size() } noexcept -> std::convertible_to<int>;',
    },
    java: { como: 'La firma del método en la interfaz ya dice lo que devuelve.' },
    python: { noExiste: 'No hay nada parecido.' },
    rust: { como: 'La firma del método en el rasgo ya dice lo que devuelve.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    { termino: 'expresion-requires', vinculo: 'parte-de', explicacion: 'Va entre sus llaves.' },
    { termino: 'concepto', vinculo: 'presupone', explicacion: 'Es lo que se pone detrás de la flecha.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.5.7.4' }],
});
