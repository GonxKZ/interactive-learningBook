import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'paradigma',
  nombre: 'paradigma de programación',
  ingles: 'programming paradigm',
  variantes: ['paradigma', 'paradigmas de programación', 'paradigms'],
  necesidad:
    'Dos lenguajes con la sintaxis muy distinta pueden pedirte que pienses igual, y dos programas del mismo lenguaje pueden no parecerse en nada. Hacía falta una palabra para lo que comparten los primeros y separa a los segundos.',
  definicion:
    'Una manera de programar que se apoya en una teoría o en un conjunto coherente de principios, y que se puede describir por los conceptos que incluye, como las clausuras, las variables que cambian o los hilos.',
  frontera:
    'Un lenguaje casi nunca tiene uno solo. Python permite escribir con bucles, con objetos y con funciones puras en el mismo archivo, así que se puede preguntar en qué paradigma está escrito un trozo de programa, y rara vez en cuál está un lenguaje entero.',
  falsosAmigos: [
    {
      palabra: 'paradigma de Kuhn',
      idioma: 'es',
      aclaracion:
        'El filósofo Thomas Kuhn llamó así a la manera de hacer ciencia de una época, que otra sustituye. Los de programación conviven, y ninguno ha sustituido a los demás.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'estado-con-nombre',
      vinculo: 'presupone',
      explicacion: 'Es uno de los conceptos que más separan unos paradigmas de otros.',
    },
    {
      termino: 'clausura',
      vinculo: 'presupone',
      explicacion: 'Con ella y con variables que cambian ya se tiene lo necesario para los objetos.',
    },
  ],
  citas: [
    { recurso: '09-2009-van-roy-programming-paradigms-for-dummies', lugar: 'pp. 10 y 12' },
    { recurso: '09-2009-van-roy-programming-paradigms-for-dummies', lugar: '§2.1 y fig. 2, p. 13' },
  ],
});
