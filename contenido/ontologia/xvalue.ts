import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'xvalue',
  nombre: 'xvalue',
  ingles: 'xvalue',
  variantes: ['xvalues', 'expiring value', 'eXpiring lvalue'],
  necesidad:
    'A veces un objeto con sitio y con nombre no se va a usar más, y quien lo sabe quiere decirlo para que se aproveche lo que tiene dentro.',
  definicion:
    'Expresión que designa un objeto y da permiso para reutilizar lo que guarda. Lo son `std::move(x)`, una llamada que devuelve una `T&&` y un miembro de un objeto que se está acabando, como `crear().nombre`.',
  frontera:
    'Es un permiso, y no vacía nada. El objeto sigue como estaba hasta que alguien lo use. Una variable declarada `T&&` no da un xvalue al nombrarla, salvo en un `return` o en un `throw`.',
  falsosAmigos: [
    {
      palabra: 'temporal',
      idioma: 'es',
      aclaracion: '`std::move(x)` es un xvalue, y `x` puede ser una variable que dure todo el programa.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Sin referencias ni movimientos no hace falta.' },
    cpp: { como: 'Desde C++11. `decltype((e))` da un tipo con `&&`.', codigo: 'std::move(x)' },
    java: { noExiste: 'Las variables guardan referencias, y copiar una no cuesta nada.' },
    python: { noExiste: 'Pasa lo mismo que en Java.' },
    rust: {
      noExiste:
        'Al asignar se mueve, salvo los tipos `Copy` como `i32`, y el compilador prohíbe volver a usar el origen.',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'categoria-de-valor',
      vinculo: 'es-un',
      explicacion: 'Es la que tiene sitio y además se puede aprovechar.',
    },
    {
      termino: 'lvalue',
      vinculo: 'se-distingue-de',
      explicacion: 'Los dos designan un objeto. Este lo ofrece.',
    },
    {
      termino: 'prvalue',
      vinculo: 'se-distingue-de',
      explicacion: 'Los dos se pueden aprovechar. Este ya está en algún sitio.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.2.1, párr. 1 y 4' }],
});
