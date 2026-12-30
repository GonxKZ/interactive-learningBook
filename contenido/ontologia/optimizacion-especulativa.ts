import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'optimizacion-especulativa',
  nombre: 'optimización especulativa',
  ingles: 'speculative optimization',
  variantes: ['optimizaciones especulativas', 'especular', 'speculative optimization'],
  necesidad: 'El código que tiene que servir para cualquier dato es lento, y casi siempre llegan los mismos.',
  definicion:
    'Generar código para el caso que se ha visto, con una comprobación delante que diga si sigue siendo ese. Si no lo es, hay otro camino que vale para todos.',
  frontera:
    'El resultado es el mismo que sin ella. Lo que se arriesga es tiempo, porque si la suposición falla a menudo se tarda más que sin suponer nada.',
  falsosAmigos: [
    {
      palabra: 'ejecución especulativa',
      idioma: 'es',
      aclaracion:
        'Es lo que hace el procesador cuando sigue por una rama sin saber si es la buena. La idea se parece, y aquí quien supone es un compilador.',
    },
  ],
  lenguajes: {
    c: {
      como: 'El compilador no sabe qué ha pasado en otras ejecuciones, si no se le da un perfil.',
    },
    cpp: {
      como: 'Con un perfil puede suponer a qué función irá una llamada virtual.',
    },
    java: {
      como: 'HotSpot supone clases, ramas y valores que no son nulos.',
    },
    python: {
      como: 'PyPy supone tipos y valores en cada traza.',
    },
    rust: {
      como: 'Lo mismo que C++.',
    },
    cuda: {
      noExiste: 'El código de la GPU no se rehace mientras corre.',
    },
  },
  vecinos: [
    {
      termino: 'desoptimizacion',
      vinculo: 'presupone',
      explicacion: 'Hace falta para cuando la suposición no se cumple y ya se había empezado.',
    },
    {
      termino: 'compilacion-jit',
      vinculo: 'presupone',
      explicacion: 'Quien compila en marcha sabe qué datos han llegado.',
    },
  ],
  citas: [
    {
      recurso: '05-2001-paleczny-vick-click-hotspot-server-compiler',
      lugar: '§5 y §6',
    },
    {
      recurso: '06-2020-cornell-cs6120-lesson-11-dynamic-compilers-jit',
      lugar: '«Anatomy of a JIT»',
    },
  ],
});
