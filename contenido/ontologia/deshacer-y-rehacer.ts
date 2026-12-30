import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'deshacer-y-rehacer',
  nombre: 'deshacer y rehacer',
  ingles: 'undo and redo',
  variantes: ['deshacer', 'rehacer'],
  necesidad:
    'Después de un corte de luz puede haber en el disco cambios que nadie confirmó y faltar otros que sí se confirmaron.',
  definicion:
    'Las dos operaciones de toda recuperación. Deshacer quita del disco lo que escribió una transacción sin confirmar. Rehacer vuelve a escribir lo que cambió una confirmada y no había llegado.',
  frontera:
    'Hay sistemas que solo necesitan una de las dos, y alguno que no necesita ninguna. Depende de cuándo dejan que las páginas vayan al disco. Las dos tienen que poder repetirse, por si hay otro corte a la mitad.',
  falsosAmigos: [
    {
      palabra: 'deshacer',
      idioma: 'es',
      aclaracion:
        'En un editor de textos lo pide una persona y se deshace lo último que ha hecho. Aquí lo decide la base de datos y es la transacción entera.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'robar-y-forzar',
      vinculo: 'se-distingue-de',
      explicacion: 'Son las decisiones de las que depende cuál de las dos hará falta.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_1981_gray_transaction_concept_virtues_limitations',
      lugar: '«Logging and locking», pp. 13-16',
    },
    { recurso: '16_gui_2024_cmu_15445_20_database_logging_recovery_notes', lugar: '§1, p. 1' },
  ],
});
