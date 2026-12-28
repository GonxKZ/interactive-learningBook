import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'colapso-de-referencias',
  nombre: 'colapso de referencias',
  ingles: 'reference collapsing',
  variantes: ['colapsar referencias', 'colapso'],
  necesidad:
    'Si `T` es `int&`, al escribir `T&&` se está pidiendo una referencia a una referencia, y eso no existe.',
  definicion:
    'La regla que deja en una sola las dos referencias que se juntan al rellenar un nombre. Si alguna de las dos es `&`, queda `&`. Si las dos son `&&`, queda `&&`.',
  frontera:
    'Solo pasa cuando la primera viene dentro de otro nombre, como una `T`, un alias o un `decltype`. Escrito a mano, `int& &&` es un error.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No tiene referencias.' },
    cpp: {
      como: 'Al sustituir en una plantilla, con un alias y con `decltype`.',
      codigo: 'using R = int&;\nR&& x = n;  // int&',
    },
    java: { noExiste: 'No se escriben referencias a referencias.' },
    python: { noExiste: 'Los tipos no llevan referencias.' },
    rust: { noExiste: '`&&i32` es un préstamo de otro préstamo, y es un tipo como los demás.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'referencia-de-reenvio',
      vinculo: 'parte-de',
      explicacion: 'Es lo que hace que `T&&` acabe siendo un `&` con una variable.',
    },
    { termino: 'referencia', vinculo: 'presupone', explicacion: 'Es lo que se junta.' },
  ],
  citas: [
    { recurso: '07-spec-2026-eel-dcl-ref', lugar: 'párr. 6' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.3.4.3, párr. 6' },
  ],
});
