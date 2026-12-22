import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'superescalar',
  nombre: 'superescalar',
  ingles: 'superscalar',
  variantes: ['superscalar', 'procesador superescalar', 'núcleo superescalar'],
  necesidad:
    'Una cadena de montaje, por muy bien que vaya, termina como mucho una instrucción por ciclo. Para pasar de ahí hay que hacer varias en cada etapa.',
  definicion:
    'Se dice del núcleo que puede empezar varias instrucciones de un mismo programa en cada ciclo, sin que el programa diga cuáles.',
  frontera:
    'No quiere decir que las ejecute fuera de orden. Hay núcleos que empiezan dos instrucciones por ciclo y respetan el orden en que están escritas. Tampoco es lo mismo que tener varios núcleos, que ejecutan programas o hilos distintos.',
  falsosAmigos: [
    {
      palabra: 'vectorial',
      idioma: 'es',
      aclaracion:
        'Una instrucción vectorial hace la misma operación con varios datos y la escribe quien programa o el compilador. Un núcleo superescalar encuentra él solo varias instrucciones que puede hacer juntas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'segmentacion-de-instrucciones',
      vinculo: 'se-distingue-de',
      explicacion:
        'La segmentación solapa las etapas de instrucciones seguidas. Un núcleo superescalar mete además varias en cada etapa, y casi todos hacen las dos cosas.',
    },
    {
      termino: 'ilp',
      vinculo: 'presupone',
      explicacion: 'Solo sirve de algo si el programa tiene instrucciones que no dependan unas de otras.',
    },
  ],
  citas: [
    { recurso: 'cmu-15213-2015-10-optimization', lugar: 'diap. 29' },
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.4, pág. 15' },
  ],
});
