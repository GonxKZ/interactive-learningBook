import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'condicionamiento',
  nombre: 'condicionamiento',
  ingles: 'conditioning',
  variantes: ['mal condicionado', 'bien condicionado', 'número de condición', 'condition number'],
  necesidad:
    'Un resultado sale mal y hay que saber si se arregla con un algoritmo mejor o si el fallo está en los datos.',
  definicion:
    'Lo que crece el [[error-relativo|error relativo]] de los datos al resolver un problema sin cometer ningún error por el camino. Para una suma es la suma de los valores absolutos partida por el valor absoluto de la suma.',
  frontera:
    'Es una propiedad del problema con unos datos concretos y no del programa que lo resuelve. El mismo problema puede estar bien condicionado con unos números y mal con otros. Y estar mal condicionado no asegura que el resultado sea malo: solo quita la garantía.',
  falsosAmigos: [
    {
      palabra: 'condición',
      idioma: 'es',
      aclaracion:
        'En programación, una condición es lo que decide un `if`. En una carrera entre hilos, *race condition* tampoco tiene relación.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'estabilidad-numerica',
      vinculo: 'se-distingue-de',
      explicacion:
        'El condicionamiento viene con el problema. La estabilidad es del algoritmo que se elige para resolverlo.',
    },
    {
      termino: 'cancelacion-catastrofica',
      vinculo: 'presupone',
      explicacion:
        'Es el caso más corriente de un problema mal condicionado: dos números casi iguales y una resta.',
    },
  ],
  citas: [{ recurso: '17-2025-eijkhout-intro-hpc-vol1', lugar: '§3.6.4, p. 178 y 179' }],
});
