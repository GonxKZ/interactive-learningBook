import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'pseudopolinomico',
  nombre: 'pseudopolinómico',
  ingles: 'pseudo-polynomial',
  variantes: ['pseudopolinómica', 'pseudopolinómicos', 'pseudo-polinómico'],
  necesidad:
    'Un algoritmo cuyo tiempo parece una multiplicación corriente puede tardar mil veces más solo por escribir los datos en otra unidad.',
  definicion:
    'Se dice de un algoritmo cuyo tiempo es una potencia fija de lo que valen los números de la entrada, y no de lo que ocupa escribirlos. Una cifra más multiplica el tiempo por diez.',
  frontera: 'Con números pequeños es tan bueno como uno polinómico. Con números de 64 bits no acaba.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'clase-p',
      vinculo: 'se-distingue-de',
      explicacion:
        'En P se cuenta el tamaño de los datos escritos. Un número que vale un millón ocupa siete cifras.',
    },
  ],
  citas: [
    { recurso: 'dpv-2006-ch06', lugar: '§6.4, p. 13' },
    { recurso: 'dpv-2006-ch08', lugar: '«Unary knapsack», p. 11' },
  ],
});
