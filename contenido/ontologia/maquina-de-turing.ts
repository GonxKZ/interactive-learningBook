import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'maquina-de-turing',
  nombre: 'máquina de Turing',
  ingles: 'Turing machine',
  variantes: ['Turing machine', 'máquinas de Turing'],
  necesidad:
    'Para demostrar que ningún procedimiento mecánico resuelve un problema hay que hablar de todos los procedimientos a la vez, también de los que nadie ha pensado todavía. Hace falta una definición exacta de lo que es uno.',
  definicion:
    'Modelo de cálculo formado por una cinta dividida en casillas y tan larga como haga falta, una cabeza que lee y escribe una casilla cada vez, un número finito de estados y una tabla que dice, para cada [[estado]] y cada símbolo leído, qué escribir, a qué lado moverse y a qué estado pasar.',
  frontera:
    'Hay muchas variantes, con varias cintas, con la cinta infinita por un solo lado o que escriben y se mueven en pasos distintos. Todas calculan lo mismo, aunque unas tarden bastante más que otras. Un ordenador real se queda corto en una cosa, porque su memoria se acaba.',
  falsosAmigos: [
    {
      palabra: 'máquina',
      idioma: 'es',
      aclaracion:
        'Turing no construyó ninguna para trabajar con ella. La definió para razonar sobre lo que se puede calcular.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'maquina-de-estados',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una máquina de estados finita solo recuerda en qué estado está. La de Turing puede además escribir en la cinta y volver a leer lo escrito, y por eso puede contar sin límite.',
    },
  ],
  citas: [
    { recurso: 'turing-1936-computable-numbers', lugar: '§1 y §2, pp. 231 y 232' },
    { recurso: 'turing-1936-computable-numbers', lugar: '§3, p. 233' },
    { recurso: 'erickson-2018-turing-machines', lugar: '§6.4, pp. 5 y 7' },
  ],
});
