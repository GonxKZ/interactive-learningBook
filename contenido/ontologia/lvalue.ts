import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'lvalue',
  nombre: 'lvalue',
  ingles: 'lvalue',
  variantes: ['lvalues', 'L-value', 'locator value'],
  necesidad:
    'Para escribir en una variable, tomar su dirección o ligarle una referencia hay que nombrar el sitio, y no lo que hay guardado en él.',
  definicion:
    'Expresión que designa un objeto o una función a los que se puede volver después. Lo son el nombre de cualquier variable, `*p`, `a[0]`, `++i` y una llamada que devuelve una referencia corriente.',
  frontera:
    'No quiere decir que se le pueda asignar. El nombre de una constante es un lvalue. Tampoco depende del tipo de la variable, y el nombre de una `int&&` también lo es.',
  falsosAmigos: [
    {
      palabra: 'left value',
      idioma: 'en',
      aclaracion:
        'La ele viene de ahí, de lo que iba a la izquierda del igual. La regla ya no vale, y la norma de C propone leerla como la de *locator*.',
    },
  ],
  lenguajes: {
    c: { como: 'Es la única categoría con nombre. Ninguna llamada lo es, porque no hay referencias.' },
    cpp: { como: 'Es una de las tres, y `decltype((e))` da un tipo con un `&`.', codigo: 'int& r = x;' },
    java: { noExiste: 'Se habla de variables.' },
    python: { noExiste: 'Los nombres apuntan a objetos, y no hay otra manera de designar un sitio.' },
    rust: { como: 'Se llama *place expression*.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'categoria-de-valor',
      vinculo: 'es-un',
      explicacion: 'Es la de lo que tiene sitio y no se ofrece a que lo vacíen.',
    },
    { termino: 'objeto', vinculo: 'presupone', explicacion: 'Es lo que designa casi siempre.' },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.2.1, párr. 1' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.3.2.1, párr. 1 y nota 55' },
  ],
});
