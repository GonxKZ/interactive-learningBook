import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'comite-wg14',
  nombre: 'WG14',
  ingles: 'WG14',
  variantes: ['ISO/IEC JTC 1/SC 22/WG 14', 'comité de C'],
  necesidad:
    'Si cada fabricante añadiera a C lo que le conviene, en unos años habría tantos lenguajes como compiladores. Era lo que empezaba a pasar en 1983.',
  definicion:
    'El grupo de trabajo de ISO e IEC que mantiene la norma de C. Lo forman representantes de los organismos de normalización de varios países, estudia propuestas numeradas y decide cuáles entran en el borrador.',
  frontera:
    'Prepara el texto, pero no tiene la última palabra. Para publicarlo votan los países, y hacen falta tres cuartas partes de los votos.',
  falsosAmigos: [
    {
      palabra: 'committee',
      idioma: 'en',
      aclaracion:
        'Muchos documentos dicen «the Committee». En los de C puede ser este grupo o J11, el comité de Estados Unidos con el que trabajó durante años.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'norma-publicada',
      vinculo: 'presupone',
      explicacion: 'Su trabajo principal es la norma ISO/IEC 9899.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2003-wg14-c99-rationale', lugar: '§0, pp. 1 a 4' },
    { recurso: '04-especificacion-2011-wg14-c11-n1570', lugar: 'prólogo, párrs. 3 y 5' },
  ],
});
