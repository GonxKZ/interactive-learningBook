import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'secuencia-de-conversion-implicita',
  nombre: 'secuencia de conversión implícita',
  ingles: 'implicit conversion sequence',
  variantes: ['secuencias de conversión implícita'],
  necesidad:
    'Dos funciones pueden recibir el mismo argumento, y para decidir cuál lo recibe mejor hay que poder comparar lo que cuesta llegar a cada una.',
  definicion:
    'Lo que hay que hacerle a un argumento para que sea del tipo de un parámetro, mirado para elegir función. Puede ser nada, una conversión del lenguaje, una escrita por alguien o los puntos suspensivos, y ese es el orden en que se prefieren.',
  frontera:
    'Solo mira tipos. Que el valor quepa, que se pierda algo o que la conversión esté borrada no cambia el orden.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hace falta, porque no hay sobrecarga.' },
    cpp: { como: 'Una por argumento y por función.' },
    java: { como: 'La idea es la misma, y se separa por fases en lugar de por rangos.' },
    python: { noExiste: 'Al llamar a una función no se convierte nada.' },
    rust: { noExiste: 'No hay sobrecarga que resolver.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'secuencia-de-conversion',
      vinculo: 'es-un',
      explicacion: 'Es la que se necesita para un parámetro, y con ella se compara.',
    },
    {
      termino: 'conversion-definida-por-el-usuario',
      vinculo: 'presupone',
      explicacion: 'Las que la llevan son peores que las que no.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§12.2.4.2.1, párr. 1' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§12.2.4.3, párr. 2' },
  ],
});
