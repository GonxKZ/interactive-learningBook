import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'indice',
  nombre: 'índice',
  ingles: 'index',
  variantes: ['índices', 'index', 'indices'],
  necesidad:
    'Los elementos de un array cambian de dirección cuando el array crece, y conservan su sitio en la fila. Para recordar uno basta con recordar cuál es.',
  definicion:
    'La posición de un elemento dentro de una colección, contada desde 0 en casi todos los lenguajes. Para llegar al elemento hace falta también la colección.',
  frontera:
    'No dice a qué elemento lleva, solo qué sitio ocupa. Si la colección se ordena, o si otro elemento pasa a esa posición, el índice sigue siendo válido y lleva a otro.',
  falsosAmigos: [
    {
      palabra: 'index',
      idioma: 'en',
      aclaracion:
        'En una base de datos, un *index* es una estructura aparte que sirve para buscar deprisa, y no una posición.',
    },
  ],
  lenguajes: {
    c: { como: '`caja[2]` es el tercer elemento. Nadie comprueba que exista.', codigo: 'caja[2].v = 0;' },
    cpp: { como: '`caja[2]` no comprueba nada, y `caja.at(2)` lanza una excepción si no existe.' },
    java: { como: 'Con un índice que no existe, el programa lanza `ArrayIndexOutOfBoundsException`.' },
    python: { como: 'Los negativos cuentan desde el final. `caja[-1]` es el último.' },
    rust: {
      como: 'Es un `usize`, y con uno que no existe el programa se para. `caja.get(2)` da un `Option`.',
    },
    cuda: {
      como: 'Cada hilo calcula el suyo con `threadIdx` y `blockIdx`, y así sabe qué elemento le toca.',
    },
  },
  vecinos: [
    {
      termino: 'puntero',
      vinculo: 'alternativa-a',
      explicacion: 'Guarda un sitio de la memoria. El índice guarda un sitio de la colección.',
    },
    {
      termino: 'handle',
      vinculo: 'alternativa-a',
      explicacion:
        'Lleva casi siempre un índice dentro, y algo más para saber si sigue siendo el mismo elemento.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.3.2, párr. 2' },
    { recurso: '04-guia_curso-2018-floooh-handles', lugar: '«Memory safety considerations»' },
  ],
});
