import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cache-de-superficies',
  nombre: 'caché de superficies',
  ingles: 'surface cache',
  variantes: ['surface cache', 'surface caching'],
  necesidad:
    'Mezclar la textura con la luz cuesta, y la pared que se ve en esta imagen es casi siempre la misma que en la anterior.',
  definicion:
    'Un trozo de memoria con las superficies que ya tienen la luz puesta, para volver a usarlas en la imagen siguiente. Cuando no cabe otra, se tiran las que se hicieron antes.',
  frontera:
    'Si la luz cambia, la copia guardada ya no vale. Una explosión obliga a rehacer las paredes que ilumina.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cache',
      vinculo: 'es-un',
      explicacion: 'Guarda el resultado de una cuenta por si se vuelve a pedir.',
    },
    { termino: 'mapa-de-luz', vinculo: 'presupone', explicacion: 'De ahí sale la luz que se mezcla.' },
  ],
  citas: [
    { recurso: '15_lib_1997_abrash_gpbb_ch68_quake_lighting_surface_caching', lugar: '§ Surface Caching' },
  ],
});
