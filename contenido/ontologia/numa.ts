import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'numa',
  nombre: 'NUMA',
  ingles: 'non-uniform memory access',
  variantes: ['acceso no uniforme a la memoria', 'nodo NUMA', 'nodos NUMA'],
  necesidad:
    'Con un solo controlador de memoria, todos los procesadores de la placa hacen cola en él. Si cada uno trae el suyo se acaba la cola, pero la memoria que cuelga del vecino queda más lejos.',
  definicion:
    'Se dice del ordenador en el que cada procesador tiene su parte de la memoria y puede usar también la de los demás. Cada parte, con los núcleos que la tienen cerca, es un nodo. Lo que se tarda en leer un byte depende del nodo en el que esté y de quién lo pida.',
  frontera:
    'Los programas no necesitan saberlo para dar el resultado correcto. La memoria del otro nodo se lee con las mismas instrucciones y las cachés siguen siendo coherentes. Tampoco es una red de ordenadores, donde para leer los datos de otro hay que pedírselos con un mensaje.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'dram',
      vinculo: 'presupone',
      explicacion:
        'Los módulos de los dos nodos son iguales y tardan lo mismo en contestar. La diferencia está en el camino.',
    },
    {
      termino: 'ancho-de-banda',
      vinculo: 'presupone',
      explicacion:
        'Es lo que se gana. Con dos controladores se puede leer el doble por segundo, si cada procesador se queda en su mitad.',
    },
  ],
  citas: [
    { recurso: 'drepper-2007-memory', lugar: '§2, p. 4' },
    { recurso: '03-especificacion-2025-kdoc-mm_numa', lugar: '«What is NUMA?»' },
  ],
});
