import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'especificador-decltype',
  nombre: 'especificador decltype',
  ingles: 'decltype specifier',
  variantes: ['especificadores decltype'],
  necesidad:
    'Una función suma dos cosas de tipos que no conoce y tiene que decir qué devuelve. El tipo es el de `a + b`, y hacía falta una manera de escribir eso.',
  definicion:
    'Un tipo que se escribe señalando un nombre o una [[expresion|expresión]]. Con un nombre a secas da el tipo de su declaración. Con cualquier otra cosa da el tipo de la expresión, y le añade `&` o `&&` según su [[categoria-de-valor|categoría de valor]].',
  frontera:
    'Lo de dentro no se ejecuta. `decltype(++n)` deja `n` como estaba, y una función a la que solo se le pregunta el tipo puede no tener cuerpo.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'Desde C23 hay `typeof`, que se parece. No añade ninguna referencia, porque en C no existen.',
      codigo: 'typeof(nota) otra = 3;',
    },
    cpp: { como: 'Desde C++11.', codigo: 'decltype(notas[0]) primera = notas[0];' },
    java: { noExiste: 'No se puede escribir un tipo a partir de una expresión.' },
    python: {
      como: '`type(x)` pregunta por el tipo del objeto cuando el programa está en marcha, y sí evalúa lo de dentro.',
      codigo: 'type(nota)',
    },
    rust: { noExiste: 'Los tipos se escriben o se deducen, y no se pueden pedir a una expresión.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'especificador-auto',
      vinculo: 'se-distingue-de',
      explicacion: '`auto` puede quitar la referencia y el `const` de fuera. `decltype` no quita nada.',
    },
    {
      termino: 'categoria-de-valor',
      vinculo: 'presupone',
      explicacion: 'De ella depende que salga `T`, `T&` o `T&&`.',
    },
  ],
  citas: [{ recurso: '08-spec-2026-eel-dcl-type-decltype', lugar: 'párr. 1' }],
});
