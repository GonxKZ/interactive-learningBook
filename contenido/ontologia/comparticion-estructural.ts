import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'comparticion-estructural',
  nombre: 'compartición estructural',
  ingles: 'structural sharing',
  variantes: ['comparten nodos', 'structural sharing'],
  necesidad:
    'Guardar mil versiones de una estructura de cien mil elementos parece pedir mil copias, aunque entre dos versiones solo haya un elemento distinto.',
  definicion: 'Que dos versiones de una estructura usen los mismos nodos en las partes en que son iguales.',
  frontera:
    'Solo es segura si nadie cambia los nodos compartidos, porque el cambio se vería en las dos. Y solo se puede compartir un nodo si todo lo que cuelga de él es igual.',
  falsosAmigos: [
    {
      palabra: 'compartición falsa',
      idioma: 'es',
      aclaracion:
        'Dos núcleos que se estorban porque escriben en la misma línea de caché. No tiene nada que ver.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'inmutabilidad',
      vinculo: 'presupone',
      explicacion: 'Si los nodos pudieran cambiar, una versión estropearía otra.',
    },
  ],
  citas: [{ recurso: '09-1996-okasaki-purely-functional-data-structures-thesis', lugar: 'p. 2' }],
});
