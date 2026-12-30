import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'copia-superficial',
  nombre: 'copia superficial',
  ingles: 'shallow copy',
  variantes: ['copias superficiales', 'shallow copy', 'copia miembro a miembro'],
  necesidad:
    'Un objeto puede guardar sus datos fuera y quedarse solo con la dirección. Copiarlo pieza a pieza da dos objetos que señalan a los mismos datos.',
  definicion:
    'Copia que duplica cada miembro de un objeto tal como está. De un [[puntero|puntero]] se copia la dirección, y lo que hay en ella queda compartido.',
  frontera:
    'Es la que da el compilador si no se le dice otra cosa, y casi siempre es la buena. Solo falla cuando un miembro es una dirección o un número que dice «esto es mío», porque entonces hay dos dueños.',
  falsosAmigos: [
    {
      palabra: 'referencia',
      idioma: 'es',
      aclaracion:
        'Una copia superficial es otro objeto, con su propia memoria para los miembros. Una referencia es otro nombre del mismo.',
    },
  ],
  lenguajes: {
    c: { como: 'Es lo que hace `=` entre dos `struct`, y también `memcpy`.' },
    cpp: {
      como: 'Es lo que hacen el constructor y la asignación de copia que escribe el compilador, llamando a la copia de cada miembro. Si un miembro sabe copiarse entero, como un `std::vector`, el resultado ya no es superficial.',
    },
    java: {
      como: 'Es lo que hacen `Object.clone()` y constructores como `new ArrayList<>(otra)`. La lista es nueva y los elementos son los mismos.',
    },
    python: { como: '`copy.copy(x)`, `lista.copy()` y `lista[:]`.' },
    rust: {
      noExiste:
        'El compilador no copia un tipo que tenga dueño de algo. `Copy` solo se puede poner a los que se copian bien byte a byte.',
    },
    cuda: { como: 'La de C++.' },
  },
  vecinos: [
    {
      termino: 'copia-profunda',
      vinculo: 'alternativa-a',
      explicacion: 'Duplica también lo que el objeto tiene fuera.',
    },
    {
      termino: 'doble-liberacion',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que suele pasar después, cuando los dos objetos liberan la misma dirección.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.4.5.3, párr. 14' },
    { recurso: '07-course-2026-stanford-cs106l-12', lugar: 'pp. 29 a 32' },
  ],
});
