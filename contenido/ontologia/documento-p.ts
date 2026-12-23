import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'documento-p',
  nombre: 'documento P',
  ingles: 'P-numbered paper',
  variantes: ['propuesta numerada', 'P-paper'],
  necesidad:
    'Alguien tiene una idea para C++. Contada en un pasillo no se puede votar, y a los tres años nadie recuerda qué se dijo.',
  definicion:
    'Papel dirigido al comité de C++, con un número que no cambia y una versión que sí. P3668R4 es la quinta versión de la propuesta 3668, porque se empieza a contar en R0.',
  frontera:
    'Que exista no quiere decir que la idea esté en C++, ni que vaya a estarlo. Hay que mirar qué se decidió, y con qué versión.',
  falsosAmigos: [
    {
      palabra: 'P0',
      idioma: 'en',
      aclaracion:
        'Entre quien programa, «P0» suele ser el fallo más urgente de todos. Aquí es solo el principio de un número, como en P0847.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'comite-wg21',
      vinculo: 'presupone',
      explicacion: 'Es a quien va dirigido, y quien le da el número.',
    },
    {
      termino: 'borrador-de-trabajo',
      vinculo: 'se-distingue-de',
      explicacion:
        'El borrador es la norma entera. El documento P pide un cambio en ella y, si se aprueba, sus palabras se copian allí.',
    },
  ],
  citas: [
    { recurso: '07-spec-2026-wg21-papers-index', lugar: '«P3668R4»' },
    { recurso: '07-paper-2021-azman-revzin-p0847r7-deducing-this', lugar: '§2, «Revision History»' },
  ],
});
