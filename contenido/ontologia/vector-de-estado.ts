import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'vector-de-estado',
  nombre: 'vector de estado',
  ingles: 'state vector',
  variantes: ['vectores de estado', 'state vectors'],
  necesidad:
    'Para parar una simulación y seguir mañana hace falta saber qué números hay que guardar y cuáles se pueden volver a calcular.',
  definicion:
    'Todos los números que hacen falta para calcular lo que hará un sistema a partir de ahora, si se conocen las fuerzas. En un cuerpo rígido son dónde está, hacia dónde mira y cómo se mueve y gira.',
  frontera:
    'La masa y la inercia no forman parte de él, porque no cambian. Tampoco lo que se calcula a partir de él, como la matriz de giro. Lo que un motor guarda para ir más deprisa, como los golpes del paso anterior, no es estado de la física, aunque sí hace falta para repetir la simulación bit a bit.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cuerpo-rigido',
      vinculo: 'se-distingue-de',
      explicacion:
        'El vector de estado es lo que cambia de un cuerpo. Un cuerpo tiene además una forma y una masa que no cambian.',
    },
  ],
  citas: [{ recurso: '15_pap_1997_baraff_rigid_body_simulation_1_unconstrained', lugar: '§1, p. 3' }],
});
