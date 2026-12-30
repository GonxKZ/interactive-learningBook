import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reubicacion-trivial',
  nombre: 'reubicación trivial',
  ingles: 'trivial relocation',
  variantes: ['trivial relocation', 'trivially relocatable', 'trivialmente reubicable'],
  necesidad:
    'Al crecer, un vector se lleva sus elementos a otro sitio. Los mueve uno a uno y destruye los de antes, y para un `unique_ptr` todo ese trabajo acaba siendo copiar un puntero.',
  definicion:
    'Llevar un objeto a otra dirección copiando sus bytes, sin llamar a su constructor de mover ni al destructor del de antes. El original deja de existir sin que se ejecute nada.',
  frontera:
    'No es lo mismo que poderse copiar con `memcpy`. Ahí quedan dos objetos, y aquí solo el nuevo. Tampoco se puede con cualquier tipo. Uno que guarde su propia dirección se quedaría apuntando al sitio de antes.',
  falsosAmigos: [
    {
      palabra: 'move',
      idioma: 'en',
      aclaracion:
        'Mover deja dos objetos, y al de antes le falta todavía su destructor. Al reubicar queda uno.',
    },
  ],
  lenguajes: {
    c: { como: 'Es lo que hace `realloc` con todo, sin preguntar.', codigo: 'realloc(p, 2 * n)' },
    cpp: {
      como: 'P2786 llegó a estar en el borrador de C++26 y N5050 no la tiene. Clang 21 conserva la palabra `trivially_relocatable_if_eligible`.',
    },
    java: {
      como: 'El recolector mueve los objetos copiando sus bytes, y cambia después las referencias que les apuntan.',
    },
    python: { como: 'CPython no mueve los objetos.' },
    rust: {
      como: 'Es lo que hace siempre mover. Se copian los bytes y no se vuelve a mirar el original.',
      codigo: 'let b = a;',
    },
    cuda: { como: 'Depende de la edición de C++ que admita el compilador de CUDA que se use.' },
  },
  vecinos: [
    {
      termino: 'semantica-de-movimiento',
      vinculo: 'se-distingue-de',
      explicacion: 'Mover llama a un constructor que escribe el autor de la clase. Reubicar no llama a nada.',
    },
    {
      termino: 'movimiento-destructivo',
      vinculo: 'se-distingue-de',
      explicacion:
        'El de Rust es una regla del lenguaje para todos los tipos. Este es un permiso que se da a algunos, y solo lo usa quien reserva la memoria.',
    },
  ],
  citas: [
    {
      recurso: '08-paper-2025-childers-p2996r13-reflection',
      lugar: '«Since P2996R10», y la referencia de P2786R13',
    },
  ],
});
