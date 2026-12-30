import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'transaccion-compensatoria',
  nombre: 'transacción compensatoria',
  ingles: 'compensating transaction',
  variantes: ['compensación', 'compensaciones', 'compensar'],
  necesidad: 'El asiento se reservó ayer y la base de datos ya confirmó. Hoy el cliente se arrepiente.',
  definicion:
    'Transacción que anula lo que hizo otra, con las reglas del negocio. Cancelar una reserva compensa haberla hecho.',
  frontera: 'No deja las cosas como estaban. Otros han podido leer y cambiar los mismos datos entre las dos.',
  falsosAmigos: [
    {
      palabra: 'deshacer',
      idioma: 'es',
      aclaracion:
        'Una base de datos deshace una transacción que aborta poniendo los valores de antes. Aquí ya ha confirmado, y poner los de antes borraría lo que hayan hecho los demás.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'saga', vinculo: 'parte-de', explicacion: 'Cada paso que se puede anular lleva la suya.' },
    {
      termino: 'registro-de-compensacion',
      vinculo: 'se-distingue-de',
      explicacion:
        'El registro de compensación es un apunte del registro de la base de datos. Esto es una operación que escribe quien hace el programa.',
    },
  ],
  citas: [
    { recurso: '16_pap_1987_garcia_molina_salem_sagas_sigmod', lugar: '§1, p. 2' },
    { recurso: '16_gui_2026_microsoft_cloud_pattern_compensating_transaction', lugar: '«Solution»' },
  ],
});
