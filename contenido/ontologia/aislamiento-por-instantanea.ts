import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'aislamiento-por-instantanea',
  nombre: 'aislamiento por instantánea',
  ingles: 'snapshot isolation (SI)',
  variantes: ['snapshot isolation'],
  necesidad: 'Con cerrojos, un informe que lee toda la base de datos para a los que quieren escribir.',
  definicion:
    'Nivel de aislamiento en el que cada transacción lee lo que estaba confirmado cuando empezó, sin bloquear ni ser bloqueada al leer, y solo confirma si ninguna otra ha confirmado mientras tanto un cambio en algo que ella también ha escrito.',
  frontera:
    'No es serializable, porque no mira si ha cambiado lo que se leyó, y deja pasar el sesgo de escritura. En algunas bases de datos se llama `REPEATABLE READ`, y en otras, `SERIALIZABLE`.',
  falsosAmigos: [
    {
      palabra: 'instantánea',
      idioma: 'es',
      aclaracion:
        'En una máquina virtual o en un disco es una copia guardada de todo el estado, que se puede recuperar otro día. Esta dura lo que dura la transacción.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sesgo-de-escritura',
      vinculo: 'se-distingue-de',
      explicacion: 'Es la anomalía que no impide.',
    },
    { termino: 'transaccion', vinculo: 'presupone', explicacion: 'Cada transacción tiene su propia foto.' },
  ],
  citas: [
    { recurso: '16_pap_1995_berenson_bernstein_gray_critique_ansi_sql_isolation', lugar: '§4.2, p. 9' },
    {
      recurso: '16_pap_2012_ports_grittner_serializable_snapshot_isolation_postgresql_vldb',
      lugar: '§2.1, p. 2',
    },
  ],
});
