import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'analisis-mas-irritante',
  nombre: 'análisis más irritante',
  ingles: 'most vexing parse',
  variantes: ['análisis irritante', 'vexing parse'],
  necesidad:
    '`Partida nueva();` parece crear una partida, y el compilador entiende otra cosa. El error sale varias líneas después, donde se intenta usar.',
  definicion:
    'Lo que pasa cuando una línea se puede leer como la creación de un objeto y como la declaración de una función. El lenguaje manda leerla como función.',
  frontera:
    'No es un fallo del compilador. La regla está escrita en la norma, y los compiladores avisan aunque no se les pida.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay constructores, así que esa línea nunca ha querido decir otra cosa.' },
    cpp: {
      como: 'Se evita con llaves.',
      codigo: 'Partida nueva();  // una función\nPartida otra{};   // un objeto',
    },
    java: { noExiste: 'Los objetos se crean con `new`.' },
    python: { noExiste: 'Una función empieza siempre por `def` o `lambda`.' },
    rust: { noExiste: 'Las funciones empiezan por `fn` y las variables por `let`.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'declaracion',
      vinculo: 'presupone',
      explicacion: 'La duda es entre dos declaraciones que se escriben igual.',
    },
    {
      termino: 'inicializacion',
      vinculo: 'se-distingue-de',
      explicacion: 'Quien la escribe cree que está inicializando, y no lo está.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.3.3, párr. 1, y §9.4.1, párr. 16.4' }],
});
