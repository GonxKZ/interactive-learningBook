import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cambio-de-vista',
  nombre: 'cambio de vista',
  ingles: 'view change',
  variantes: [],
  necesidad:
    'Si la réplica que manda se calla o le dice a cada una una cosa, las órdenes se quedan sin hacer y nadie la va a quitar desde fuera.',
  definicion:
    'En PBFT, paso de una réplica que manda a la siguiente. Las que se cansan de esperar cuentan qué órdenes tenían preparadas, con los mensajes que lo demuestran, y la nueva tiene que volver a proponerlas.',
  frontera:
    'No se vota a quien va a mandar, porque el turno sale del número de la vista. Y no echa del grupo a la anterior, que sigue siendo una réplica más.',
  falsosAmigos: [
    {
      palabra: 'vista',
      idioma: 'es',
      aclaracion:
        'En una base de datos es una consulta guardada con nombre. Aquí es el periodo en que manda la misma réplica.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'pbft',
      vinculo: 'parte-de',
      explicacion: 'Es lo que hace que el servicio siga cuando falla la que manda.',
    },
    {
      termino: 'detector-de-fallos',
      vinculo: 'presupone',
      explicacion: 'Se empieza porque se acaba un plazo, que se puede acabar sin que nadie haya fallado.',
    },
  ],
  citas: [
    { recurso: '16_pap_1999_castro_liskov_practical_byzantine_fault_tolerance_osdi', lugar: '§4.4, pp. 5-6' },
  ],
});
