import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'lecturas-monotonas',
  nombre: 'lecturas monótonas',
  ingles: 'monotonic reads',
  variantes: ['monotonic reads', 'lectura monótona'],
  necesidad:
    'Alguien lee un mensaje, vuelve a entrar un minuto después y ha desaparecido, porque le ha atendido otra copia.',
  definicion:
    'Promesa de que, si una persona ha leído un valor, sus lecturas siguientes le dan ese o uno más nuevo.',
  frontera:
    'No promete que el primero fuera el último que se escribió, ni dice nada de lo que ven los demás. Quien no haya leído nada puede empezar por algo muy viejo.',
  falsosAmigos: [
    {
      palabra: 'monótono',
      idioma: 'es',
      aclaracion: 'Aquí no es aburrido. Es que solo va en una dirección.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'consistencia-causal',
      vinculo: 'parte-de',
      explicacion:
        'Quien la cumple da también esta, porque lo que uno ha leído influye en lo que hace después.',
    },
    {
      termino: 'consistencia-eventual',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquella habla de cómo acaban las copias, y esta de lo que ve una persona por el camino.',
    },
  ],
  citas: [
    {
      recurso: '16_gui_2023_van_steen_tanenbaum_distributed_systems_4ed_slides',
      lugar: 'cap. 7, «Monotonic reads»',
    },
  ],
});
