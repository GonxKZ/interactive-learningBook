import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'planificacion-serializable',
  nombre: 'planificación serializable',
  ingles: 'serializable schedule',
  variantes: ['planificaciones serializables', 'serializable'],
  necesidad:
    'Mezclar transacciones da resultados que nadie quería, y hace falta una regla que diga cuáles son aceptables sin saber qué calcula cada una.',
  definicion:
    'Orden de los pasos de varias transacciones en el que cada una lee lo que habría leído, y los datos quedan como habrían quedado, con alguna manera de ejecutarlas de una en una.',
  frontera:
    'No dice cuál tiene que ser ese orden, y órdenes distintos pueden dar resultados distintos, todos buenos. Tampoco tiene que ser el orden en que llegaron. Las bases de datos comprueban una condición más fuerte, que no haya ciclos de conflictos, y rechazan algunas que habrían acabado bien.',
  falsosAmigos: [
    {
      palabra: 'serializar',
      idioma: 'es',
      aclaracion:
        'Convertir un objeto en una fila de bytes para guardarlo o mandarlo. No tiene nada que ver.',
    },
    {
      palabra: 'linealizable',
      idioma: 'es',
      aclaracion:
        'Se dice de operaciones sueltas sobre un dato y sí tiene en cuenta cuándo ocurrió cada una.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'grafo-de-dependencias',
      vinculo: 'se-implementa-con',
      explicacion: 'Con él se comprueba si hay un orden en serie equivalente.',
    },
    {
      termino: 'transaccion',
      vinculo: 'presupone',
      explicacion: 'Lo que se ordena son transacciones enteras.',
    },
  ],
  citas: [
    { recurso: '16_gui_2024_cmu_15445_16_concurrencycontrol', lugar: '§6, pp. 3-4' },
    { recurso: '16_pap_1995_berenson_bernstein_gray_critique_ansi_sql_isolation', lugar: '§2.1, p. 3' },
  ],
});
