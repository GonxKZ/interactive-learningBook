import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'glvalue',
  nombre: 'glvalue',
  ingles: 'glvalue',
  variantes: ['glvalues', 'generalized lvalue', 'lvalue generalizado'],
  necesidad:
    'Muchas reglas valen para cualquier expresión que designe un objeto, tanto si se ofrece a que lo vacíen como si no.',
  definicion:
    'Un [[lvalue]] o un [[xvalue]]. Es toda expresión que, al evaluarla, dice de qué objeto o de qué función se está hablando.',
  frontera:
    'Agrupa dos categorías y no es una cuarta. Tener identidad tampoco quiere decir que se le pueda pedir la dirección. `&std::move(x)` no compila, y `x` está en la memoria.',
  falsosAmigos: [
    {
      palabra: 'global',
      idioma: 'en',
      aclaracion: 'La ge es la de *generalized*. No tiene que ver con las variables globales.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'categoria-de-valor', vinculo: 'es-un', explicacion: 'Junta dos de las tres.' },
    {
      termino: 'rvalue',
      vinculo: 'se-distingue-de',
      explicacion: 'Las dos agrupaciones comparten el xvalue y nada más.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.2.1, párr. 1 y 3' }],
});
