import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mapa-de-luz',
  nombre: 'mapa de luz',
  ingles: 'light map',
  variantes: ['light map', 'lightmap', 'mapas de luz'],
  necesidad:
    'Una lámpara hace un círculo de luz en mitad de una pared, y en la pared no hay más vértices que las esquinas.',
  definicion:
    'Una rejilla de medidas de luz pegada a una superficie. Se calcula al hacer el nivel, y entre una medida y otra se promedia. En Quake hay una cada 16 téxeles.',
  frontera: 'Guarda luz y no colores. La textura va aparte, y se multiplican.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cache-de-superficies',
      vinculo: 'se-distingue-de',
      explicacion:
        'El mapa tiene pocas medidas y dura toda la partida. La superficie ya mezclada tiene todos los téxeles y se pierde cuando hace falta sitio.',
    },
  ],
  citas: [
    {
      recurso: '15_lib_1997_abrash_gpbb_ch68_quake_lighting_surface_caching',
      lugar: '§ The Quest for Alternative Lighting',
    },
  ],
});
