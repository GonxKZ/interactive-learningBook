import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'definicion-que-alcanza',
  nombre: 'definición que alcanza',
  ingles: 'reaching definition',
  variantes: [
    'definiciones que alcanzan',
    'definición alcanza',
    'definiciones alcanzables',
    'reaching definitions',
  ],
  necesidad:
    'Para cambiar una lectura por un número hay que saber qué línea le ha dado su valor a la variable, y si puede haber sido más de una.',
  definicion:
    'Una línea que escribe una variable y desde la que se puede llegar al punto que se mira sin que nadie la vuelva a escribir por el camino.',
  frontera:
    'Dice cuáles pueden haber sido, y no cuál ha sido. En [[forma-ssa|forma SSA]] cada nombre se escribe en un solo sitio y la pregunta ya está contestada.',
  falsosAmigos: [
    {
      palabra: 'definition',
      idioma: 'en',
      aclaracion:
        'En C, una definición es la declaración que reserva sitio o da el cuerpo de una función. Aquí es cualquier asignación.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'variable-viva',
      vinculo: 'se-distingue-de',
      explicacion:
        'Mira hacia el otro lado. Una dice quién lo ha escrito, y la otra, si alguien lo va a leer.',
    },
    {
      termino: 'analisis-de-flujo-de-datos',
      vinculo: 'se-implementa-con',
      explicacion: 'Se calculan con uno que va hacia delante.',
    },
  ],
  citas: [
    { recurso: '06-2014-cmu-15411-pfenning-05-dataflow-analysis', lugar: '§6, pág. L5.8' },
    { recurso: '06-2020-cornell-cs6120-lesson-04-data-flow-analysis', lugar: '«The Data Flow Framework»' },
  ],
});
