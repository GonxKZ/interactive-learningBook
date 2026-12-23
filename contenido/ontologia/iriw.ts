import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'iriw',
  nombre: 'IRIW',
  ingles: 'independent reads of independent writes',
  variantes: ['prueba de los dos testigos', 'independent reads of independent writes'],
  necesidad:
    'Hay finales raros que no se explican cambiando de sitio los accesos de un hilo. Hacía falta un programa que separase una cosa de la otra.',
  definicion:
    'Prueba de tornasol con cuatro hilos. Dos escriben, cada uno en su variable, y los otros dos leen las dos en orden contrario. Se pregunta si cada lector puede ver antes una escritura distinta.',
  frontera:
    'Solo dice algo de la memoria si cada lector lee por orden. Si sus dos lecturas se pueden cruzar, el final sale también en máquinas en las que cada escritura llega a todos a la vez.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'prueba-de-tornasol',
      vinculo: 'es-un',
      explicacion: 'Es una de las que tienen nombre propio.',
    },
    {
      termino: 'atomicidad-multicopia',
      vinculo: 'presupone',
      explicacion: 'Con los lectores en orden, el final sale solo en las máquinas que no la tienen.',
    },
  ],
  citas: [
    { recurso: 'sarkar-sewell-2011-power', lugar: 'p. 2' },
    { recurso: 'sewell-2010-x86tso', lugar: '§2.2' },
  ],
});
