import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'votacion-de-warp',
  nombre: 'votación de warp',
  ingles: 'warp vote',
  variantes: ['votación', 'warp vote', '__ballot_sync', '__any_sync', '__all_sync'],
  necesidad:
    'Cada carril sabe si él cumple una condición. Para decidir qué hace el warp hay que saber cuántos la cumplen, y cuáles.',
  definicion:
    'Operación en la que cada carril de un warp da un sí o un no y todos reciben el resultado, que puede ser los 32 bits, si hay algún sí o si todos lo son.',
  frontera:
    'Los carriles que no están en la máscara no cuentan, y en `__ballot_sync` su bit sale a cero, igual que el de quien ha votado que no.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'mascara-de-activos',
      vinculo: 'se-distingue-de',
      explicacion:
        'La de activos dice qué carriles están haciendo esa instrucción. El resultado de una votación dice cuáles han contestado que sí.',
    },
    {
      termino: 'warp',
      vinculo: 'presupone',
      explicacion:
        'Votan los 32 hilos de un warp. En un bloque lo hace `__syncthreads_or`, que además es una barrera.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§5.4.6.2' },
    { recurso: '17-2018-lin-warp-level-primitives', lugar: '§Synchronized Data Exchange' },
  ],
});
