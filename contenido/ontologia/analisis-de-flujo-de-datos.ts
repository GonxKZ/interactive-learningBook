import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'analisis-de-flujo-de-datos',
  nombre: 'análisis de flujo de datos',
  ingles: 'data-flow analysis',
  variantes: ['dataflow analysis', 'flujo de datos'],
  necesidad:
    'Para cambiar un programa sin romperlo hay que saber cosas de él que valgan en todas las ejecuciones, y un compilador no puede probarlas todas.',
  definicion:
    'Contestar a una pregunta sobre cada punto de un programa con una ecuación por bloque, que dice lo que se sabe en un extremo a partir de lo que se sabe en el otro, y resolverlas todas a la vez.',
  frontera:
    'Da por posible cualquier camino del [[grafo-de-flujo-de-control|grafo]], así que la respuesta es aproximada. Se diseña para que, si se equivoca, sea hacia el lado que no hace daño.',
  falsosAmigos: [
    {
      palabra: 'dataflow',
      idioma: 'en',
      aclaracion:
        'También se llama así a una manera de programar en la que cada operación se ejecuta en cuanto tiene sus datos. No tiene que ver.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'analisis-estatico',
      vinculo: 'es-un',
      explicacion: 'Es una de las maneras de hacerlo, y la que usan los compiladores para optimizar.',
    },
    {
      termino: 'menor-punto-fijo',
      vinculo: 'presupone',
      explicacion: 'Es la solución de las ecuaciones que se busca.',
    },
  ],
  citas: [
    { recurso: '06-2020-cornell-cs6120-lesson-04-data-flow-analysis', lugar: '«The Data Flow Framework»' },
    { recurso: '06-2026-moller-schwartzbach-static-program-analysis', lugar: 'cap. 5, pág. 51' },
  ],
});
