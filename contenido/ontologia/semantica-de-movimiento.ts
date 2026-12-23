import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'semantica-de-movimiento',
  nombre: 'semántica de movimiento',
  ingles: 'move semantics',
  variantes: ['mover un objeto', 'movimiento', 'move semantics'],
  necesidad:
    'Un objeto que guarda un millón de números se copia pidiendo otro sitio y pasando el millón. Si el original se va a tirar justo después, todo ese trabajo sobra.',
  definicion:
    'Manera de pasar lo que tiene un objeto a otro sin duplicarlo. El nuevo se queda con el recurso, y el viejo sigue existiendo en un estado que cada clase decide.',
  frontera:
    'No cambia de sitio ningún objeto. Hay dos, y lo que pasa de uno a otro es lo que guardaba el primero. En un tipo que no guarda nada fuera, como un `int`, mover y copiar son lo mismo.',
  falsosAmigos: [
    {
      palabra: 'memmove',
      idioma: 'en',
      aclaracion: 'Copia bytes de un sitio a otro. No sabe nada de dueños ni de constructores.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se hace a mano, copiando el puntero y poniendo el otro a nulo.' },
    cpp: { como: 'Con un constructor y una asignación que reciben `T&&`.', codigo: 'auto b = std::move(a);' },
    java: { noExiste: 'Al asignar se copia la referencia, y hay dos maneras de llegar al mismo objeto.' },
    python: { noExiste: 'Pasa lo mismo que en Java.' },
    rust: {
      como: 'Es lo que hace una asignación. El origen no se puede volver a usar.',
      codigo: 'let b = a;',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'semantica-de-valor',
      vinculo: 'presupone',
      explicacion:
        'Las dos copias son independientes. Mover es otra manera de llegar a eso cuando una sobra.',
    },
    {
      termino: 'constructor-de-movimiento',
      vinculo: 'se-implementa-con',
      explicacion: 'Es quien hace el trabajo.',
    },
  ],
  citas: [
    { recurso: '07-paper-2002-hinnant-n1377-move-semantics', lugar: '«Copy vs Move»' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.4.5.3' },
  ],
});
