import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'acuerdo-de-servicio',
  nombre: 'acuerdo de servicio',
  ingles: 'service-level agreement',
  variantes: ['acuerdos de servicio', 'SLA', 'service-level agreement'],
  necesidad:
    'Quien paga por un servicio quiere saber qué recibe a cambio si el servicio falla más de lo prometido.',
  definicion:
    'Contrato que incluye un objetivo de servicio y lo que pasa si no se cumple, por ejemplo que se devuelve parte del dinero.',
  frontera: 'Un servicio puede tener objetivos sin que haya firmado nada con nadie.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'objetivo-de-servicio',
      vinculo: 'presupone',
      explicacion: 'Sin un porcentaje, un cliente que mida y un periodo no hay nada que cumplir.',
    },
  ],
  citas: [{ recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes', lugar: 'p. 22' }],
});
