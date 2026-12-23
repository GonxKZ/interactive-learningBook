import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mamparo',
  nombre: 'mamparo',
  ingles: 'bulkhead',
  variantes: ['mamparos', 'compartimento', 'compartimentos'],
  necesidad:
    'Un servicio llama a otros cuatro con los mismos hilos. Se atasca uno, y los hilos de los cuatro acaban esperándolo a él.',
  definicion:
    'Reparto de los hilos, las conexiones o las máquinas en grupos separados, para que lo que se atasque en uno no pueda gastar los de los demás. El nombre es el de las paredes que separan los compartimentos de un barco.',
  frontera:
    'Lo que sobra en un grupo no lo puede usar otro, así que en total hace falta algo más. El grupo que se atasca se hunde igual.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'disyuntor',
      vinculo: 'se-distingue-de',
      explicacion:
        'El disyuntor deja de llamar. El mamparo deja llamar y limita cuánto se puede gastar en ello.',
    },
  ],
  citas: [{ recurso: '16_gui_2026_microsoft_cloud_pattern_bulkhead', lugar: '«Solution»' }],
});
