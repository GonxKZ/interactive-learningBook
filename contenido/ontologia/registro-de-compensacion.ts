import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'registro-de-compensacion',
  nombre: 'registro de compensación',
  ingles: 'compensation log record (CLR)',
  variantes: ['registros de compensación', 'CLR'],
  necesidad:
    'Si la luz se va mientras se deshace una transacción, al volver no se sabe por dónde se iba, y deshacer dos veces lo mismo estropea los datos.',
  definicion:
    'Apunte que se escribe al deshacer un cambio. Cuenta lo que se ha hecho para deshacerlo y qué cambio de esa transacción toca después. Se puede rehacer y no se deshace nunca.',
  frontera:
    'Los escribe tanto la recuperación como una transacción que aborta sin que haya fallado nada. Hay uno por cada cambio deshecho, por muchos cortes que haya.',
  falsosAmigos: [
    {
      palabra: 'transacción de compensación',
      idioma: 'es',
      aclaracion:
        'Es una transacción nueva que contrarresta otra ya confirmada, como devolver un dinero cobrado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'repetir-la-historia',
      vinculo: 'presupone',
      explicacion: 'Al rehacerlos se llega a donde se había quedado el trabajo de deshacer.',
    },
    {
      termino: 'registro-de-escritura-anticipada',
      vinculo: 'parte-de',
      explicacion: 'Es una de las clases de apunte que lleva.',
    },
  ],
  citas: [
    { recurso: '16_pap_1992_mohan_aries_wal_transaction_recovery', lugar: '§3, pp. 16-19, y §5.2, p. 25' },
  ],
});
