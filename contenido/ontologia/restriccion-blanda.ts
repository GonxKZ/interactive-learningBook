import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'restriccion-blanda',
  nombre: 'restricción blanda',
  ingles: 'soft constraint',
  variantes: ['restricciones blandas', 'soft constraints'],
  necesidad:
    'Un muelle duro escrito como una fuerza explota con los pasos de un juego, y una restricción normal no cede nada.',
  definicion:
    'Restricción a la que se le añade un término que perdona más velocidad cuanto mayor es el golpe. Se comporta como un muelle con amortiguador y es estable con cualquier dureza.',
  frontera:
    'No es un muelle más exacto. Uno muy duro se queda sin oscilar, porque el paso no da para enseñarlo. Lo que se elige es la frecuencia y el amortiguamiento, y la dureza sale de ahí y de la masa efectiva.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'restriccion-fisica',
      vinculo: 'es-un',
      explicacion: 'Con el término que cede a cero vuelve a ser una restricción normal.',
    },
    {
      termino: 'masa-efectiva',
      vinculo: 'presupone',
      explicacion: 'Con ella se pasa de la frecuencia a la dureza del muelle.',
    },
  ],
  citas: [{ recurso: '15_pap_2011_catto_soft_constraints_gdc', lugar: 'pp. 8 y 27–34' }],
});
