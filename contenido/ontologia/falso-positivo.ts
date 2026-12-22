import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'falso-positivo',
  nombre: 'falso positivo',
  ingles: 'false positive',
  variantes: ['false positive', 'falsos positivos', 'falsa alarma'],
  necesidad:
    'Una herramienta avisa de un fallo, lo buscas y no está. Pasa tanto que hay que poder contarlo y compararlo.',
  definicion: 'Aviso de un fallo que no existe.',
  frontera:
    'Que no puedas provocar el fallo no demuestra que el aviso sea falso. Puede faltar la entrada que lo hace aparecer.',
  falsosAmigos: [
    {
      palabra: 'positivo',
      idioma: 'es',
      aclaracion:
        'Positivo como en un análisis de sangre, donde dar positivo es que se ha encontrado algo, y no suele ser una buena noticia.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'falso-negativo',
      vinculo: 'se-distingue-de',
      explicacion: 'Es el error contrario. Evitar siempre uno obliga a aceptar algunos del otro.',
    },
  ],
  citas: [
    {
      recurso: '06-2026-gcc-using-gnu-compiler-collection',
      lugar: '§3.9, `-Wmaybe-uninitialized`, pp. 130 y 131',
    },
  ],
});
