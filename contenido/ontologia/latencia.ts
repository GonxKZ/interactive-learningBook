import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'latencia',
  nombre: 'latencia',
  ingles: 'latency',
  variantes: ['latency'],
  necesidad:
    'Decir que algo es rápido no aclara si acaba pronto o si salen muchos por segundo. Para lo primero hacía falta un nombre.',
  definicion:
    'Tiempo que pasa desde que una operación empieza hasta que su resultado se puede usar. En un procesador se cuenta en ciclos o en nanosegundos.',
  frontera:
    'De una instrucción de la que nadie espera el resultado, como una escritura en memoria, cuesta decir cuál es la latencia. Las tablas dan la que pasa desde un operando concreto hasta el resultado, que puede ser distinta para cada operando.',
  falsosAmigos: [
    {
      palabra: 'delay',
      idioma: 'en',
      aclaracion: 'A veces se usa por latencia, pero también por una espera añadida a propósito.',
    },
    {
      palabra: 'lentitud',
      idioma: 'es',
      aclaracion:
        'Una operación con mucha latencia puede tener un caudal enorme. Una multiplicación tarda tres ciclos y puede salir una en cada ciclo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'caudal',
      vinculo: 'se-distingue-de',
      explicacion:
        'La latencia dice cuánto tarda una. El caudal, cuántas terminan por unidad de tiempo. Solo se deduce la una del otro si no se solapan.',
    },
  ],
  citas: [
    { recurso: '02-bakhvalov-2024-perf-book-2ed', lugar: '§3.2, p. 39' },
    { recurso: 'agner-fog-2025-instruction-tables', lugar: '«Definition of terms», pp. 2-4' },
    { recurso: 'dive-into-systems-2020-c5-pipelining', lugar: '§5.7' },
  ],
});
