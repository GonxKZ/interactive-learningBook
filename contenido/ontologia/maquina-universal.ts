import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'maquina-universal',
  nombre: 'máquina universal',
  ingles: 'universal machine',
  variantes: ['universal machine', 'universal Turing machine', 'máquina de Turing universal'],
  necesidad:
    'Con una máquina distinta para cada cálculo habría que construir un aparato por programa. Interesa una sola que haga el trabajo de todas.',
  definicion:
    '[[maquina-de-turing|Máquina de Turing]] que recibe en la cinta la tabla de otra máquina y hace lo que haría ella. La tabla deja de estar en el aparato y pasa a ser un dato.',
  frontera:
    'Universal no quiere decir que resuelva cualquier problema. Hace todo lo que pueda hacer alguna máquina de Turing, y lo que no puede hacer ninguna tampoco lo hace ella.',
  falsosAmigos: [
    {
      palabra: 'universal',
      idioma: 'es',
      aclaracion:
        'De una herramienta se dice que es universal cuando sirve para muchas cosas. Esta lo es porque puede imitar a cualquier otra máquina del mismo tipo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'maquina-de-turing',
      vinculo: 'es-un',
      explicacion: 'Es una más, con su tabla fija y su número finito de estados.',
    },
  ],
  citas: [
    { recurso: 'turing-1936-computable-numbers', lugar: '§6, pp. 241 y 242' },
    { recurso: 'erickson-2018-undecidable', lugar: '§7.4, p. 4' },
  ],
});
