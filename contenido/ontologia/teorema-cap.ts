import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'teorema-cap',
  nombre: 'teorema CAP',
  ingles: 'CAP theorem',
  variantes: ['CAP', 'conjetura de Brewer'],
  necesidad:
    'Se quería un servicio con copias en varios sitios que contestara siempre y siempre con el último dato, y nadie lo conseguía cuando se cortaba la red.',
  definicion:
    'Teorema que dice que, si la red puede partirse en dos grupos que no se oyen, un dato que se lee y se escribe no puede contestar siempre y además comportarse como si hubiera una sola copia.',
  frontera:
    'Obliga a elegir mientras dura un corte y en las operaciones a las que afecta. No dice nada de los demás días, ni de transacciones, ni de qué hay que elegir.',
  falsosAmigos: [
    {
      palabra: 'consistencia',
      idioma: 'es',
      aclaracion:
        'La de ACID es que se cumplan las reglas de la base de datos. Aquí es que el dato parezca uno solo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'pacelc',
      vinculo: 'se-distingue-de',
      explicacion: 'Añade lo que se elige cuando no hay ningún corte.',
    },
    {
      termino: 'linealizabilidad',
      vinculo: 'presupone',
      explicacion: 'Es lo que el teorema entiende por consistencia.',
    },
  ],
  citas: [
    { recurso: '16_pap_2002_gilbert_lynch_brewers_conjecture_cap', lugar: '§2 y teorema 1, pp. 2-5' },
    { recurso: '16_pap_2012_brewer_cap_twelve_years_later', lugar: '«Why “2 of 3” is missleading»' },
  ],
});
