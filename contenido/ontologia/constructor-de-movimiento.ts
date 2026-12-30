import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'constructor-de-movimiento',
  nombre: 'constructor de movimiento',
  ingles: 'move constructor',
  variantes: [
    'constructores de movimiento',
    'asignación de movimiento',
    'move constructor',
    'move assignment',
  ],
  necesidad:
    'El constructor de copia tiene que dejar el original como estaba. Cuando al original le quedan dos líneas de vida, esa obligación sale cara y no sirve a nadie.',
  definicion:
    'Constructor que recibe una [[referencia-a-rvalue|referencia a rvalue]] de su propia clase. Hace el objeto nuevo con los recursos del otro y deja al otro sin ellos.',
  frontera:
    'Tiene que dejar el origen en un estado en el que se pueda destruir, porque su destructor se va a ejecutar igual. Y si puede lanzar una excepción, `std::vector` prefiere copiar.',
  falsosAmigos: [
    {
      palabra: 'constructor de copia',
      idioma: 'es',
      aclaracion:
        'Recibe `const T&` y no toca el original. Si no hay uno de movimiento, es el que se usa también para mover.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay constructores.' },
    cpp: {
      como: 'Lo pone el compilador si la clase no declara destructor, copias ni asignaciones.',
      codigo: 'Serie(Serie&& otra) noexcept;',
    },
    java: { noExiste: 'No hace falta.' },
    python: { noExiste: 'No hace falta.' },
    rust: { noExiste: 'Mover es copiar los bytes, y no se puede cambiar.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'semantica-de-movimiento',
      vinculo: 'parte-de',
      explicacion: 'Con la asignación de movimiento, son las dos operaciones que la hacen.',
    },
    { termino: 'referencia-a-rvalue', vinculo: 'presupone', explicacion: 'Es el tipo de su parámetro.' },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.4.5.3, párr. 2' },
    { recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'C.64 y C.66' },
  ],
});
