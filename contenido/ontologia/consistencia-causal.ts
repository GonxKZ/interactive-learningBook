import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'consistencia-causal',
  nombre: 'consistencia causal',
  ingles: 'causal consistency',
  variantes: ['causal consistency'],
  necesidad:
    'Alguien ve la respuesta a una pregunta que para él todavía no existe, porque las dos han llegado a su copia en otro orden.',
  definicion:
    'Promesa de que lo que ha podido influir en un cambio se ve siempre antes que él. Los cambios que no se conocían entre sí los puede ver cada uno en un orden.',
  frontera:
    'No hace que todos acaben con lo mismo. Dos personas pueden ver al revés dos cambios concurrentes, y qué queda al final hay que decidirlo aparte.',
  falsosAmigos: [
    {
      palabra: 'causal',
      idioma: 'es',
      aclaracion:
        'No dice que un cambio sea la causa de otro. Dice que quien hizo el segundo podía haber visto el primero.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'consistencia-secuencial',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquella pide un solo orden para todos.',
    },
    {
      termino: 'difusion-causal',
      vinculo: 'se-implementa-con',
      explicacion: 'Si los cambios se reparten así, cada copia los aplica en un orden que vale.',
    },
    {
      termino: 'lecturas-monotonas',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquella solo mira lo que ve una persona.',
    },
  ],
  citas: [
    {
      recurso: '16_gui_2023_van_steen_tanenbaum_distributed_systems_4ed_slides',
      lugar: 'cap. 7, «Causal consistency»',
    },
  ],
});
