import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'monada',
  nombre: 'mónada',
  ingles: 'monad',
  variantes: ['mónadas', 'monad', 'monads'],
  necesidad:
    'En un programa sin efectos, una función que además escribe, falla o lleva una cuenta tiene que devolver todo eso junto con su resultado, y quien la llama tiene que pasarlo a la siguiente. Hacerlo a mano en cada llamada es aburrido y se olvida.',
  definicion:
    'Una forma de representar cálculos con dos operaciones: una convierte un valor en un cálculo que solo lo da, y otra ata un cálculo con una función que recibe su resultado y dice cuál es el cálculo siguiente. Tienen que cumplir tres leyes.',
  frontera:
    'No es una manera de leer y escribir, aunque sirva para eso. Sirve igual para los fallos, para un contador o para varias respuestas posibles. Lo que se repite de una a otra es la forma de atar.',
  falsosAmigos: [
    {
      palabra: 'mónada de Leibniz',
      idioma: 'es',
      aclaracion: 'En filosofía, una sustancia simple. Solo comparten el nombre.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'funcion-de-orden-superior',
      vinculo: 'se-implementa-con',
      explicacion: 'La operación que ata recibe la función que sigue.',
    },
  ],
  citas: [{ recurso: '09-1995-wadler-monads-for-functional-programming', lugar: '§2.5 y §3' }],
});
