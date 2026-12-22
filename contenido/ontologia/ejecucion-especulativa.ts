import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ejecucion-especulativa',
  nombre: 'ejecución especulativa',
  ingles: 'speculative execution',
  variantes: ['speculative execution', 'especular', 'ejecutar por adelantado', 'instrucciones transitorias'],
  necesidad:
    'Cuando el resultado de una comprobación tarda cientos de ciclos, esperar a tenerlo deja parado a todo el núcleo.',
  definicion:
    'Ejecutar instrucciones antes de saber si el programa va a pasar por ellas, con la condición de tirar sus resultados si resulta que no.',
  frontera:
    'Lo que se tira son los resultados que el programa puede ver, en registros y en memoria. Las cachés y los predictores se quedan como los dejó el trabajo tirado. A las instrucciones que se ejecutan y se tiran se las llama *transitorias*.',
  falsosAmigos: [
    {
      palabra: 'especular',
      idioma: 'es',
      aclaracion:
        'Aquí no hay ganancia ni engaño. Es apostar por el camino más probable y comprobarlo después.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'prediccion-de-saltos',
      vinculo: 'presupone',
      explicacion: 'Hace falta alguien que diga por qué camino seguir.',
    },
    {
      termino: 'ejecucion-fuera-de-orden',
      vinculo: 'se-distingue-de',
      explicacion:
        'Desordenar es cambiar el orden de un trabajo que hay que hacer. Especular es hacer un trabajo que quizá sobre.',
    },
    { termino: 'retiro', vinculo: 'presupone', explicacion: 'Lo especulado deja de serlo cuando se retira.' },
  ],
  citas: [{ recurso: 'kocher-2019-spectre', lugar: '§II.B, pág. 3' }],
});
