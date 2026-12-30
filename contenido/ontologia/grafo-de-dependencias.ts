import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'grafo-de-dependencias',
  nombre: 'grafo de dependencias',
  ingles: 'dependency graph',
  variantes: ['grafos de dependencias', 'grafo de precedencias', 'precedence graph'],
  necesidad:
    'Probar todos los órdenes posibles para saber si una mezcla de transacciones es buena no se puede hacer con más de unas pocas.',
  definicion:
    'Dibujo con un punto por transacción y una flecha de una a otra si un paso de la primera choca con uno posterior de la segunda. La mezcla es serializable por conflictos si no hay ningún ciclo, y cualquier fila que respete las flechas es un orden en serie equivalente.',
  frontera:
    'Con un ciclo todavía puede acabar bien, si hay escrituras que nadie lee. Y supone que los datos son siempre los mismos. Una fila que se inserta a mitad no aparece en él si no se cuentan también las búsquedas.',
  falsosAmigos: [
    {
      palabra: 'grafo de esperas',
      idioma: 'es',
      aclaracion:
        'También va de transacciones, y dice cuál está esperando un cerrojo de otra. Un ciclo en él es un interbloqueo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'planificacion-serializable',
      vinculo: 'presupone',
      explicacion: 'Sirve para saber si una planificación lo es.',
    },
  ],
  citas: [
    {
      recurso: '16_gui_2024_cmu_15445_16_concurrencycontrol',
      lugar: '§6, «Conflict Serializability», pp. 3-4',
    },
    { recurso: '16_pap_1995_berenson_bernstein_gray_critique_ansi_sql_isolation', lugar: '§2.1, p. 3' },
  ],
});
