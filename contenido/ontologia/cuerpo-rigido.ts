import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cuerpo-rigido',
  nombre: 'cuerpo rígido',
  ingles: 'rigid body',
  variantes: ['cuerpos rígidos', 'rigid bodies'],
  necesidad:
    'Para mover una caja habría que seguir cada uno de sus puntos. Si se acepta que no se dobla, basta con seguir uno y saber hacia dónde mira.',
  definicion:
    'Un cuerpo que se mueve y gira sin cambiar de forma. La distancia entre dos de sus puntos es siempre la misma.',
  frontera:
    'Es una simplificación. Cualquier objeto de verdad se deforma un poco al chocar, y por eso los golpes entre cuerpos rígidos no duran nada y cambian la velocidad de repente. Una tela, una cuerda o un muelle no lo son.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'vector-de-estado',
      vinculo: 'se-distingue-de',
      explicacion:
        'El cuerpo es lo que se simula. El vector de estado son los números que hay que guardar de él entre un paso y el siguiente.',
    },
  ],
  citas: [{ recurso: '15_pap_1997_baraff_rigid_body_simulation_1_unconstrained', lugar: '§2.1' }],
});
