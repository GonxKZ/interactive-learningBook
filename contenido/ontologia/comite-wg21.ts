import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'comite-wg21',
  nombre: 'WG21',
  ingles: 'WG21',
  variantes: ['ISO/IEC JTC 1/SC 22/WG 21', 'comité de C++'],
  necesidad:
    'Cuatro compiladores leen el mismo programa y tienen que entender lo mismo. Alguien tiene que decidir qué es C++, y no puede ser ninguno de los cuatro.',
  definicion:
    'El grupo de trabajo de ISO e IEC que mantiene la norma de C++. Lo forman voluntarios de empresas, universidades y países, que estudian propuestas por escrito y votan cuáles entran en el borrador.',
  frontera:
    'Aprobar una novedad no la pone en ningún compilador. Cada proyecto la programa cuando puede, y a veces la tiene antes de que se vote.',
  falsosAmigos: [
    {
      palabra: 'committee',
      idioma: 'en',
      aclaracion:
        'En los papeles de C++, «the committee» es este grupo. En los de C es el WG14, que tiene otra gente, otras reuniones y otra norma.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'comite-wg14',
      vinculo: 'se-distingue-de',
      explicacion:
        'El WG14 hace la norma de C. Los dos se vigilan para no separarse más de la cuenta, y hay gente que está en ambos.',
    },
    {
      termino: 'borrador-de-trabajo',
      vinculo: 'presupone',
      explicacion: 'Su trabajo diario consiste en decidir qué se cambia en él.',
    },
    {
      termino: 'documento-p',
      vinculo: 'presupone',
      explicacion: 'Solo estudia ideas que le lleguen escritas así.',
    },
  ],
  citas: [
    { recurso: '05-2020-stroustrup-hopl4-thriving-cpp-2006-2020', lugar: 'pp. 18 a 22' },
    { recurso: '05-1993-stroustrup-hopl2-history-of-cpp-1979-1991', lugar: 'p. 46' },
  ],
});
