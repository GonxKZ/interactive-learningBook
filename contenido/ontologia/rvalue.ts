import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'rvalue',
  nombre: 'rvalue',
  ingles: 'rvalue',
  variantes: ['rvalues', 'R-value'],
  necesidad:
    'Quien va a guardar algo quiere saber si puede quedárselo o tiene que copiarlo. Le da igual si aún no estaba en ningún sitio o si alguien ha dicho que ya no lo necesita.',
  definicion:
    'Un [[prvalue]] o un [[xvalue]]. Es toda expresión de la que se puede aprovechar lo que tenga, y a la que se liga una `T&&`.',
  frontera:
    'Que a una variable de tipo `T&&` solo se le puedan ligar rvalues no hace que su nombre sea uno. Y desde C++11 no es lo contrario de tener un sitio, porque el xvalue lo tiene.',
  falsosAmigos: [
    {
      palabra: 'right value',
      idioma: 'en',
      aclaracion:
        'La erre viene de lo que iba a la derecha del igual. A la derecha se puede poner cualquier cosa, también un lvalue.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'categoria-de-valor', vinculo: 'es-un', explicacion: 'Junta dos de las tres.' },
    {
      termino: 'lvalue',
      vinculo: 'se-distingue-de',
      explicacion: 'Es justo lo que queda al quitar los lvalues.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.2.1, párr. 1 y 3' }],
});
