import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'borrador-de-trabajo',
  nombre: 'borrador de trabajo',
  ingles: 'working draft',
  variantes: ['working draft', 'borrador de la norma'],
  necesidad:
    'Entre una edición y la siguiente pasan años, y en ese tiempo se aprueban docenas de cambios. Quien escribe un compilador necesita saber cómo va quedando el texto.',
  definicion:
    'La norma entera con los cambios que el comité ha aceptado hasta un día concreto. En C lleva un número, como N3998, y no tiene valor de norma.',
  frontera:
    'Uno de ellos puede ser casi igual a la norma publicada. N3220 lo es, y por eso se cita en lugar de C23. Para saber en qué se diferencian hay que leer su portada.',
  falsosAmigos: [
    {
      palabra: 'draft',
      idioma: 'en',
      aclaracion:
        'También se llama así a la versión de una propuesta suelta. Un borrador de trabajo es el documento completo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'norma-publicada',
      vinculo: 'se-distingue-de',
      explicacion: 'La norma ya se ha votado y publicado. El borrador sigue abierto.',
    },
    {
      termino: 'especificacion-tecnica',
      vinculo: 'se-distingue-de',
      explicacion:
        'También las especificaciones técnicas tienen borradores. Los de la norma llevan dentro el lenguaje entero.',
    },
  ],
  citas: [
    { recurso: '07-spec-2026-wg14-c2y-n3998', lugar: 'portada, p. i' },
    { recurso: '07-spec-2026-wg14-projects', lugar: '«Revision of the C standard»' },
  ],
});
