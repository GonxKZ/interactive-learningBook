import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'inmutabilidad',
  nombre: 'inmutabilidad',
  ingles: 'immutability',
  variantes: ['inmutable', 'inmutables', 'immutable', 'inmutabilidad superficial'],
  necesidad:
    'Un trozo de programa guarda un dato, otro lo cambia, y el primero sigue trabajando como si nadie lo hubiera tocado. Para fiarse de un dato hay que saber quién más puede escribir en él.',
  definicion: 'Propiedad de un objeto que no puede cambiar desde que se termina de crear.',
  frontera:
    'Vale para el objeto, y no para lo que señala. Una tupla con una lista dentro no cambia, y su lista sí. Tampoco es lo mismo que un nombre al que no se le puede dar otro valor.',
  falsosAmigos: [
    {
      palabra: 'const',
      idioma: 'en',
      aclaracion:
        'En C++, un `const int &` promete que nadie cambiará el número por ese camino. Por otro puede cambiar.',
    },
    {
      palabra: 'final',
      idioma: 'en',
      aclaracion:
        'En Java, impide darle otro valor a la variable. Si apunta a una lista, a la lista se le pueden añadir elementos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'estructura-persistente',
      vinculo: 'se-distingue-de',
      explicacion:
        'Aquella conserva las versiones viejas, y por dentro puede cambiar cosas mientras no se note.',
    },
  ],
  citas: [{ recurso: '09-2026-jls27', lugar: '§4.12.4, p. 103' }],
});
