import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'objetivo-de-servicio',
  nombre: 'objetivo de servicio',
  ingles: 'service-level objective',
  variantes: ['objetivos de servicio', 'SLO', 'service-level objective'],
  necesidad:
    '«El servicio funciona» no quiere decir nada hasta que se dice qué respuestas valen, quién las cuenta y durante cuánto tiempo.',
  definicion:
    'Porcentaje de peticiones que tienen que recibir una respuesta correcta antes de un plazo, contado por un cliente concreto a lo largo de un periodo.',
  frontera:
    'Lo fija quien lleva el servicio y no tiene consecuencias por sí mismo. Las consecuencias están en el acuerdo de servicio.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'acuerdo-de-servicio',
      vinculo: 'se-distingue-de',
      explicacion: 'El acuerdo es un contrato, y dice qué se paga si el objetivo no se cumple.',
    },
  ],
  citas: [{ recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes', lugar: 'p. 22' }],
});
