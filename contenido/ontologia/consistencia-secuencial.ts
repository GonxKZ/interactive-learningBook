import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'consistencia-secuencial',
  nombre: 'consistencia secuencial',
  ingles: 'sequential consistency',
  variantes: ['sequential consistency', 'secuencialmente consistente'],
  necesidad:
    'Quien razona sobre un programa con hilos los imagina avanzando de uno en uno, por turnos. Hacía falta escribir con precisión cuándo una máquina con varios procesadores se deja describir así.',
  definicion:
    'Propiedad de una máquina en la que el resultado de cualquier ejecución es el mismo que si las operaciones de todos los procesadores se hubieran hecho en una sola fila, con las de cada procesador en el orden de su programa.',
  frontera:
    'No fija cuál es la fila, que puede ser otra en cada ejecución, ni obliga a hacer las operaciones de una en una: basta con que el resultado no se distinga. Tampoco quita las carreras. Dos hilos que suman en la misma variable en dos pasos siguen perdiendo sumas.',
  falsosAmigos: [
    {
      palabra: 'secuencial',
      idioma: 'es',
      aclaracion:
        'Un programa secuencial es el que tiene un solo hilo. Aquí hay varios, y lo secuencial es la fila que explica el resultado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'consistencia-de-memoria',
      vinculo: 'es-un',
      explicacion:
        'Es uno de los modelos posibles, y el que prohíbe más resultados de los tres del capítulo.',
    },
    {
      termino: 'tso',
      vinculo: 'se-distingue-de',
      explicacion: 'TSO deja que una lectura se adelante a una escritura anterior a otra dirección.',
    },
  ],
  citas: [
    { recurso: 'lamport-1979-sequential-consistency', lugar: 'p. 690' },
    { recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar: '§3.4 y §3.5, pp. 22-26' },
  ],
});
