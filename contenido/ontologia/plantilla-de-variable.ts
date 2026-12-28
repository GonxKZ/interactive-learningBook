import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'plantilla-de-variable',
  nombre: 'plantilla de variable',
  ingles: 'variable template',
  variantes: ['plantillas de variable', 'variable template'],
  necesidad:
    'Hace falta π para `float`, para `double` y para un tipo con más cifras. Con una sola constante de tipo `double`, unos perderían precisión y otros harían las cuentas en un tipo que no han pedido.',
  definicion:
    'Una [[plantilla]] de la que salen variables. `pi<float>` y `pi<double>` son dos, cada una con su tipo y su valor.',
  frontera:
    'No se le pasa nada al ejecutar, y no lleva paréntesis. Lo que hay entre los ángulos se decide al compilar.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'Se pone un sufijo a cada nombre, como en `FLT_MAX` y `DBL_MAX`.' },
    cpp: {
      como: 'Una variable detrás de `template`, desde C++14.',
      codigo: 'template <typename T>\nconstexpr T pi = T(3.14159265358979L);',
    },
    java: { noExiste: 'Cada clase tiene su constante, como `Integer.MAX_VALUE`.' },
    python: { noExiste: 'Una variable no tiene parámetros.' },
    rust: {
      noExiste: 'Lo más parecido es una constante asociada a un rasgo, que cada tipo define por su lado.',
    },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    { termino: 'plantilla', vinculo: 'es-un', explicacion: 'De esta salen variables.' },
    {
      termino: 'expresion-constante',
      vinculo: 'presupone',
      explicacion: 'Casi todas son `constexpr`, y su valor está ya calculado al ejecutar.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.1 y §28.8.2' },
    { recurso: '05-2020-stroustrup-hopl4-thriving-cpp-2006-2020', lugar: '§5.2, pág. 65' },
  ],
});
