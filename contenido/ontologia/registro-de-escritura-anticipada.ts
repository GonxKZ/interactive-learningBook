import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'registro-de-escritura-anticipada',
  nombre: 'registro de escritura anticipada',
  ingles: 'write-ahead log (WAL)',
  variantes: ['WAL', 'write-ahead log'],
  necesidad:
    'Escribir las páginas de cada transacción al confirmarla obliga a esperar por muchos sitios del disco, y no escribirlas puede perder lo que ya se había prometido.',
  definicion:
    'Archivo al que se añade por el final un apunte por cada cambio de la base de datos, y que siempre llega al disco antes que la página cambiada. Una transacción está confirmada cuando su apunte de confirmar está en él.',
  frontera:
    'La primera regla sola no basta. Los apuntes tienen que llegar en orden, y no se puede contestar hasta que esté el de confirmar. Tampoco protege si el disco se estropea, porque se pierden los dos.',
  falsosAmigos: [
    {
      palabra: 'log',
      idioma: 'en',
      aclaracion:
        'También es el archivo donde un programa va contando lo que hace para que lo lea una persona. Este lo lee la base de datos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'registro-por-diario',
      vinculo: 'se-distingue-de',
      explicacion:
        'Es la misma idea dentro de un sistema de archivos, que guarda bloques enteros y no sabe de transacciones de un programa.',
    },
    {
      termino: 'numero-de-secuencia-del-registro',
      vinculo: 'se-implementa-con',
      explicacion: 'Con él se sabe hasta dónde tiene que haber llegado.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system',
      lugar: '§6.4, pp. 88-89',
    },
    { recurso: '16_pap_1992_mohan_aries_wal_transaction_recovery', lugar: '§1.1, p. 4' },
  ],
});
