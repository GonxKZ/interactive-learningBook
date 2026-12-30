import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'corte-consistente',
  nombre: 'corte consistente',
  ingles: 'consistent cut',
  variantes: ['cortes consistentes', 'corte'],
  necesidad:
    'Preguntar a varias máquinas cómo están da respuestas de momentos distintos, y juntas pueden describir algo imposible.',
  definicion:
    'Elección de un punto en cada máquina, de manera que si dentro hay un suceso estén también todos los que ocurren antes. Ningún mensaje aparece recibido sin haberse enviado.',
  frontera:
    'Puede haber mensajes enviados y sin recibir, y para describir el sistema hay que contarlos. No tiene por qué coincidir con un instante por el que se haya pasado de verdad.',
  falsosAmigos: [
    {
      palabra: 'consistencia',
      idioma: 'es',
      aclaracion:
        'En una base de datos es que se cumplan sus reglas, y en una memoria compartida, qué valores se pueden leer.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'instantanea-distribuida',
      vinculo: 'se-implementa-con',
      explicacion: 'Es una manera de conseguir uno mientras todo sigue en marcha.',
    },
    {
      termino: 'ocurre-antes',
      vinculo: 'presupone',
      explicacion: 'Es la relación que no se puede cortar al revés.',
    },
  ],
  citas: [{ recurso: '16_pap_1989_mattern_virtual_time_global_states_vector_clocks', lugar: '§3, pp. 3-5' }],
});
