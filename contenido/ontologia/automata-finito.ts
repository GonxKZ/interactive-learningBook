import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'automata-finito',
  nombre: 'autómata finito',
  ingles: 'finite automaton',
  variantes: [
    'autómatas finitos',
    'autómata',
    'autómatas',
    'finite automaton',
    'finite automata',
    'autómata determinista',
    'autómata no determinista',
  ],
  necesidad:
    'Comprobar si un texto encaja con una [[expresion-regular|expresión regular]] probando caminos y volviendo atrás puede costar un tiempo que se dobla con cada letra.',
  definicion:
    'Una [[maquina-de-estados|máquina de estados]] que lee un texto letra a letra y al final contesta si lo acepta. De lo leído solo recuerda en qué estado está.',
  frontera:
    'En el determinista, un estado y una letra llevan a un solo sitio. En el no determinista pueden llevar a varios, y basta con que un camino acabe bien. Los dos reconocen los mismos conjuntos de textos, aunque el determinista puede necesitar muchos más estados.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'maquina-de-estados',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una máquina de estados puede hacer algo en cada paso, como encender una luz. El autómata finito solo contesta sí o no.',
    },
    {
      termino: 'maquina-de-turing',
      vinculo: 'se-distingue-de',
      explicacion: 'La máquina de Turing tiene además una cinta en la que puede apuntar todo lo que quiera.',
    },
  ],
  citas: [
    { recurso: '06-2014-cmu-15411-pfenning-07-lexical-analysis', lugar: '§5, pág. L7.7' },
    { recurso: '06-2010-mogensen-basics-of-compiler-design', lugar: '§2.8, pág. 30' },
  ],
});
