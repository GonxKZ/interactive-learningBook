import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fallo-de-conflicto',
  nombre: 'fallo de conflicto',
  ingles: 'conflict miss',
  variantes: ['fallos de conflicto', 'conflict miss', 'conflictos en la caché'],
  necesidad:
    'Un programa puede fallar en todos los accesos con la caché casi vacía. Sin una palabra para eso, lo natural es echarle la culpa al tamaño.',
  definicion:
    '[[fallo-de-cache|Fallo de caché]] que no tendría una caché totalmente asociativa del mismo tamaño. La línea cabía, y la echaron porque su conjunto estaba lleno.',
  frontera:
    'Se calcula restando los fallos de dos cachés, así que la cuenta vale para el total mejor que para un acceso suelto. Incluso puede salir negativa, si la totalmente asociativa usa una regla de reemplazo que le va mal a ese recorrido.',
  falsosAmigos: [
    {
      palabra: 'conflicto',
      idioma: 'es',
      aclaracion:
        'No es una carrera entre hilos ni un choque de versiones. Aquí son dos líneas que comparten índice.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fallo-de-cache',
      vinculo: 'es-un',
      explicacion: 'Es una de las tres clases en que los reparten Hill y Smith.',
    },
    {
      termino: 'asociatividad-de-cache',
      vinculo: 'presupone',
      explicacion: 'Aparece cuando en un conjunto se turnan más líneas que vías tiene.',
    },
  ],
  citas: [
    {
      recurso: 'hill-smith-1989-cache-associativity',
      lugar: '§V.A, p. 1624',
    },
    {
      recurso: 'cmu-15213-2015-11-memory-hierarchy',
      lugar: 'p. 56',
    },
  ],
});
