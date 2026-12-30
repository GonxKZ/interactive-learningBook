import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'borrado-de-genericos',
  nombre: 'borrado',
  ingles: 'type erasure',
  variantes: ['borrado de tipos', 'borrado de genéricos', 'borrar los tipos', 'erasure'],
  necesidad:
    'Los programas de 1998 usaban listas que no decían qué guardaban. Tenían que seguir funcionando con las que sí lo dicen.',
  definicion:
    'Lo que hace el compilador de Java con los parámetros de tipo después de comprobarlos. Los quita, pone en su sitio la primera cota y añade conversiones donde se usan.',
  frontera:
    'Las declaraciones guardan el tipo entero en el atributo `Signature`. Los objetos no llevan nada.',
  falsosAmigos: [
    {
      palabra: 'type erasure',
      idioma: 'en',
      aclaracion:
        'En C++ se llama igual a esconder un tipo detrás de otro que lo envuelve, como hace `std::function`. Lo escribe el programador, y no lo hace el compilador con nada.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No tiene tipos con parámetros.' },
    cpp: {
      noExiste: 'Cada juego de argumentos de una plantilla da una clase distinta, también al ejecutar.',
    },
    java: {
      como: 'Lo hace `javac` con todas las clases y métodos genéricos.',
      codigo: 'new ArrayList<String>().getClass() == new ArrayList<Integer>().getClass() // true',
    },
    python: {
      como: 'Las anotaciones no se comprueban al ejecutar. `list[int]()` hace una lista como cualquier otra.',
    },
    rust: { noExiste: 'Hace una copia de cada función para cada tipo.' },
    cuda: { noExiste: 'Como en C++.' },
  },
  vecinos: [],
  citas: [
    { recurso: '09-2026-jls27', lugar: '§4.6, p. 79' },
    { recurso: '08-paper-1998-bracha-odersky-wadler-gj', lugar: '§3, p. 5' },
  ],
});
