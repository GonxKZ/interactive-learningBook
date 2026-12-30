import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'factor-de-carga',
  nombre: 'factor de carga',
  ingles: 'load factor',
  variantes: ['factores de carga', 'load factor', 'carga de la tabla'],
  necesidad:
    'Lo que cuesta buscar no depende de cuántas claves hay ni de cuántas casillas, por separado. Depende de cómo de llena está la tabla.',
  definicion: 'Claves guardadas divididas entre casillas, `α = n/m`.',
  frontera:
    'Con [[encadenamiento]] puede pasar de 1, porque en una casilla caben muchas claves. Con [[direccionamiento-abierto|direccionamiento abierto]] no llega nunca a pasar, y las búsquedas empeoran mucho antes. No hay un valor bueno para todas las tablas.',
  falsosAmigos: [
    {
      palabra: 'probabilidad de colisión',
      idioma: 'es',
      aclaracion:
        'Con mil claves en un millón de casillas el factor es 0,001, y aun así en casi cuatro de cada diez tablas choca alguna pareja.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay tablas hash con esa cuenta en la biblioteca.' },
    cpp: {
      como: '`load_factor()` da el que hay y `max_load_factor()` el que hace crecer la tabla, que en libstdc++ empieza en 1.',
    },
    java: {
      como: 'Es un argumento del constructor de `HashMap`. Si no se dice nada, vale 0,75.',
      codigo: 'new HashMap<String, Integer>(16, 0.75f)',
    },
    python: { noExiste: 'Un `dict` lo decide solo y no lo enseña.' },
    rust: {
      noExiste: '`HashMap` no lo enseña. Se ve en `capacity()`, que dice cuántas caben antes de crecer.',
    },
    cuda: { noExiste: 'No hay tablas hash en la biblioteca.' },
  },
  vecinos: [
    {
      termino: 'colision',
      vinculo: 'se-distingue-de',
      explicacion: 'Dice cuántas colisiones cabe esperar por clave, y no si las habrá.',
    },
  ],
  citas: [
    { recurso: 'mit-6046j-2015-lec08', lugar: 'p. 2' },
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§23.2.8.1, párr. 228 a 231' },
  ],
});
