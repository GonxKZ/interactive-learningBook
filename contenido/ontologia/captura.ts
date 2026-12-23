import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'captura',
  nombre: 'captura',
  ingles: 'capture',
  variantes: ['capturas', 'capturar', 'lista de capturas'],
  necesidad:
    'El código de una lambda se ejecuta en otro momento y en otro sitio, y necesita variables de donde se escribió.',
  definicion:
    'Cada variable de fuera que una [[expresion-lambda|lambda]] se lleva, y la manera de llevársela. `[x]` guarda una copia y `[&x]` se refiere a la original.',
  frontera:
    'La copia se hace al crear la lambda, y no al llamarla. Una captura por referencia no alarga la vida de nada.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'El contexto se pasa a mano, casi siempre con un `void *`.' },
    cpp: { como: 'Entre corchetes, delante de los parámetros.', codigo: '[a, &b, c = std::move(d)]' },
    java: { como: 'Siempre una copia, y la variable no puede cambiar después.' },
    python: { como: 'Siempre la variable, y nunca su valor.' },
    rust: { como: 'La elige el compilador según el uso. Con `move` se lleva todo.' },
    cuda: { como: 'Como en C++. Una referencia a una variable de la CPU no vale dentro de la GPU.' },
  },
  vecinos: [
    { termino: 'expresion-lambda', vinculo: 'parte-de', explicacion: 'Va en los corchetes.' },
    { termino: 'variable-libre', vinculo: 'presupone', explicacion: 'Es lo que se captura.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.5.5.3, párrs. 1, 10 y 12' }],
});
