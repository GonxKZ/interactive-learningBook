import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'numero-de-secuencia-del-registro',
  nombre: 'número de secuencia del registro',
  ingles: 'log sequence number (LSN)',
  variantes: ['LSN', 'número de secuencia'],
  necesidad:
    'Con miles de cambios apuntados y cientos de páginas a medio escribir, hay que saber deprisa cuáles de los apuntes están ya dentro de cada página.',
  definicion:
    'Número que identifica un apunte del registro y que crece siempre. Suele ser el sitio que ocupa en él. Cada página guarda el del último cambio que lleva dentro.',
  frontera:
    'Dice qué va antes y qué va después en un solo registro. No es una hora, y los de dos bases de datos no se pueden comparar. Para que el de una página diga la verdad hay que aplicarle todos los cambios en orden, sin saltarse ninguno.',
  falsosAmigos: [
    { palabra: 'número de secuencia', idioma: 'es', aclaracion: 'En TCP cuenta los bytes de una conexión.' },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'registro-de-escritura-anticipada',
      vinculo: 'parte-de',
      explicacion: 'Es la dirección de cada apunte.',
    },
  ],
  citas: [
    { recurso: '16_pap_1992_mohan_aries_wal_transaction_recovery', lugar: '§4.1 y §4.2, p. 20' },
    { recurso: '16_lib_2011_aosa_v1_bdb', lugar: '§4.6.2 y §4.8' },
  ],
});
