import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sesgo-de-escritura',
  nombre: 'sesgo de escritura',
  ingles: 'write skew',
  variantes: ['write skew'],
  necesidad:
    'Dos transacciones comprueban la misma regla, cada una escribe en un sitio distinto y entre las dos la rompen, sin que ninguna haya pisado a la otra.',
  definicion:
    'Anomalía en la que dos transacciones a la vez leen los mismos datos y cada una cambia uno distinto. Cada una deja las cosas bien si está sola, y juntas no.',
  frontera:
    'La permite el aislamiento por instantánea y la impiden los cerrojos de lectura hasta el final. No es una actualización perdida, porque aquí no se pierde ninguna escritura. Si además cada una inserta una fila nueva, tampoco la paran los cerrojos sobre las filas que hay.',
  falsosAmigos: [
    {
      palabra: 'sesgo',
      idioma: 'es',
      aclaracion:
        'En estadística es un error que tira siempre hacia el mismo lado. Aquí es la traducción de *skew*, algo que queda torcido.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'aislamiento-por-instantanea',
      vinculo: 'presupone',
      explicacion: 'Es el nivel en el que aparece.',
    },
    {
      termino: 'serializacion-sobre-instantaneas',
      vinculo: 'se-distingue-de',
      explicacion: 'Se inventó para impedirlo.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_1995_berenson_bernstein_gray_critique_ansi_sql_isolation',
      lugar: '§4.2, A5B, pp. 9-10',
    },
    {
      recurso: '16_pap_2012_ports_grittner_serializable_snapshot_isolation_postgresql_vldb',
      lugar: '§2.1.1, p. 2',
    },
  ],
});
