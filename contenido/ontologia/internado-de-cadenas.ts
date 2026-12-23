import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'internado-de-cadenas',
  nombre: 'internado de cadenas',
  ingles: 'string interning',
  variantes: ['internado', 'internar', 'cadena internada', 'texto internado', 'interned string'],
  necesidad:
    'Un programa escribe `"id"` en cien sitios. Son las mismas letras, y no hace falta tenerlas cien veces en la memoria.',
  definicion:
    'Guardar los textos en una tabla y usar siempre el mismo [[objeto]] para los que tienen las mismas letras. Dos textos internados se pueden comparar con preguntar si son el mismo, sin mirar las letras.',
  frontera:
    'Solo vale entre textos que han pasado por la tabla. Uno hecho al ejecutar puede tener las mismas letras y ser otro objeto.',
  falsosAmigos: [
    {
      palabra: 'string deduplication',
      idioma: 'en',
      aclaracion:
        'Es algo que hace el recolector. Deja los dos objetos y les pone el mismo array de letras, y el programa no lo nota.',
    },
  ],
  lenguajes: {
    c: { como: 'Un compilador puede guardar una sola vez dos literales iguales, y la norma no lo promete.' },
    cpp: { como: 'Como en C.' },
    java: {
      como: 'Los literales y las expresiones constantes, siempre. Los demás, si se llama a `intern()`.',
      codigo: '"sol" == "so" + "l" // true',
    },
    python: {
      como: 'CPython interna los nombres y otros textos por su cuenta. Con `sys.intern` se pide a mano.',
    },
    rust: { noExiste: 'La biblioteca estándar no trae ninguna tabla. Se escribe o se usa una ajena.' },
    cuda: { noExiste: 'En un kernel no hay textos que internar.' },
  },
  vecinos: [
    {
      termino: 'literal',
      vinculo: 'presupone',
      explicacion: 'Los que están escritos en el programa son los que se internan solos.',
    },
  ],
  citas: [
    { recurso: '09-2026-jls27', lugar: '§3.10.5, pp. 46 y 47' },
    { recurso: '09-2026-cpython-string-interning', lugar: '«String interning»' },
  ],
});
