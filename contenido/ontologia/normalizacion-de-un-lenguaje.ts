import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'normalizacion-de-un-lenguaje',
  nombre: 'normalización de un lenguaje',
  ingles: 'language standardization',
  variantes: ['normalizar un lenguaje', 'language standardization', 'estandarización de un lenguaje'],
  necesidad:
    'Varias empresas hacen compiladores del mismo lenguaje y los programas de una no funcionan en la otra. Si cada una dice que la buena es la suya, no hay forma de saber qué se puede escribir.',
  definicion:
    'El trabajo de ponerse de acuerdo en qué es un lenguaje y dejarlo escrito en una [[norma-publicada|norma]] que no es de ninguno de los que lo venden.',
  frontera:
    'Llega casi siempre cuando el lenguaje ya se usa, y tiene que respetar lo que hay, incluidos los errores en los que confían los programas. Un lenguaje puede vivir muchos años sin pasar por ella, y Python, Go y Rust lo hacen.',
  falsosAmigos: [
    {
      palabra: 'normalizar',
      idioma: 'es',
      aclaracion:
        'En una base de datos, normalizar es repartir los datos en tablas para no repetirlos, y con un texto Unicode, elegir una de las maneras de escribir la misma letra. No tienen que ver con esto.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'implementacion-de-referencia',
      vinculo: 'alternativa-a',
      explicacion: 'Es la otra manera de zanjar las dudas, mirando qué hace un programa concreto.',
    },
  ],
  citas: [
    {
      recurso: '05-2020-wirfsbrock-eich-hopl4-javascript-first-20-years',
      lugar: '§1, p. 3, y §7 a §9, pp. 30 a 38',
    },
    { recurso: '05-2007-stroustrup-hopl3-evolving-cpp-1991-2006', lugar: '§3, pp. 6 a 9' },
  ],
});
