import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'caudal',
  nombre: 'caudal',
  ingles: 'throughput',
  variantes: ['throughput'],
  necesidad:
    'Cuando varias operaciones se solapan, saber cuánto tarda una no dice cuántas se hacen en un segundo.',
  definicion:
    'Número de operaciones que terminan en cada unidad de tiempo. En un procesador se suele dar en operaciones por ciclo.',
  frontera:
    'Es un máximo que se alcanza con trabajo de sobra y sin dependencias. Si cada operación necesita el resultado de la anterior, no se solapan y salen al ritmo que marca la [[latencia]].',
  falsosAmigos: [
    {
      palabra: 'reciprocal throughput',
      idioma: 'en',
      aclaracion:
        'Las tablas de instrucciones traen el inverso, los ciclos que pasan de media entre una operación y la siguiente. Un 0,5 en esa columna quiere decir dos por ciclo.',
    },
    {
      palabra: 'rendimiento',
      idioma: 'es',
      aclaracion:
        'Es más amplio. Un programa puede rendir más porque acaba antes, porque atiende más peticiones o porque gasta menos.',
    },
    {
      palabra: 'bandwidth',
      idioma: 'en',
      aclaracion:
        'Es el caudal de datos de un camino, en bytes por segundo. Aquí se le llama ancho de banda.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'latencia',
      vinculo: 'se-distingue-de',
      explicacion: 'Se puede mejorar uno y dejar igual la otra, que es lo que hace la segmentación.',
    },
  ],
  citas: [
    { recurso: '02-bakhvalov-2024-perf-book-2ed', lugar: '§3.2, p. 39' },
    { recurso: 'agner-fog-2025-instruction-tables', lugar: '«Definition of terms», pp. 2-4' },
    { recurso: 'dive-into-systems-2020-c5-pipelining', lugar: '§5.7' },
  ],
});
