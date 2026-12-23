import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'saga',
  nombre: 'saga',
  ingles: 'saga',
  variantes: ['sagas'],
  necesidad:
    'Un viaje son tres reservas en tres bases de datos distintas. Ninguna transacción las abarca, y aun así no puede quedarse en dos.',
  definicion:
    'Secuencia de transacciones que confirman una detrás de otra. Si una falla, se ejecutan otras que compensan las anteriores.',
  frontera:
    'Acaba entera o compensada, pero no está aislada. Mientras tanto los demás ven lo que ya se ha confirmado.',
  falsosAmigos: [
    {
      palabra: 'saga',
      idioma: 'es',
      aclaracion:
        'No tiene que ver con las historias largas de familias. El nombre se lo sugirió Bruce Lindsay a los autores, según cuentan en los agradecimientos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'transaccion',
      vinculo: 'se-distingue-de',
      explicacion:
        'Los cambios de una transacción que aborta no los ha visto nadie. Los de una saga compensada, sí.',
    },
    {
      termino: 'transaccion-compensatoria',
      vinculo: 'se-implementa-con',
      explicacion: 'Hace falta una por cada paso que se pueda anular.',
    },
  ],
  citas: [
    { recurso: '16_pap_1987_garcia_molina_salem_sagas_sigmod', lugar: '§1, pp. 1-2' },
    { recurso: '16_gui_2026_microsoft_cloud_pattern_saga', lugar: '«Solution»' },
  ],
});
