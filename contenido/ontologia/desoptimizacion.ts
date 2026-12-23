import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'desoptimizacion',
  nombre: 'desoptimización',
  ingles: 'deoptimization',
  variantes: ['desoptimizar', 'desoptimizado', 'deoptimization', 'bailout'],
  necesidad:
    'Un código optimizado ha juntado funciones y se ha saltado cuentas. Si hay que pararlo a la mitad, lo que tiene en los registros no se parece a las variables del programa.',
  definicion:
    'Dejar un código optimizado a mitad de camino y seguir en el que no lo está, después de rehacer las variables y los marcos que habría tenido este.',
  frontera:
    'No es un fallo del programa y no cambia lo que hace. El código que se deja se puede tirar o seguir usando en otras llamadas.',
  falsosAmigos: [
    {
      palabra: 'compilar sin optimizar',
      idioma: 'es',
      aclaracion: 'No es compilar con `-O0`. Se hace con el programa en marcha y en un punto concreto.',
    },
  ],
  lenguajes: {
    c: {
      noExiste: 'El ejecutable ya no puede cambiar.',
    },
    cpp: {
      noExiste: 'Lo mismo que C.',
    },
    java: {
      como: 'HotSpot vuelve al intérprete, y se ve con `-Xlog:deoptimization=debug`.',
    },
    python: {
      como: 'PyPy vuelve al intérprete cuando falla una guarda.',
    },
    rust: {
      noExiste: 'Lo mismo que C.',
    },
    cuda: {
      noExiste: 'Lo mismo que C.',
    },
  },
  vecinos: [
    {
      termino: 'optimizacion-especulativa',
      vinculo: 'se-distingue-de',
      explicacion: 'Una supone y la otra se ocupa de que suponer no sea peligroso.',
    },
    {
      termino: 'marco-de-llamada',
      vinculo: 'presupone',
      explicacion:
        'De un marco del código optimizado pueden salir varios, uno por cada función que se había metido dentro.',
    },
  ],
  citas: [
    {
      recurso: '05-1992-holzle-chambers-ungar-dynamic-deoptimization',
      lugar: '§3, pp. 3 a 5',
    },
    {
      recurso: '05-2001-paleczny-vick-click-hotspot-server-compiler',
      lugar: '§5 y §7',
    },
  ],
});
