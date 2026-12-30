import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fase-amplia',
  nombre: 'fase amplia',
  ingles: 'broad phase',
  variantes: ['broad phase', 'broadphase'],
  necesidad:
    'Entre nueve mil cosas hay cuarenta millones de parejas, y casi todas están a decenas de metros. Calcular sus contactos de uno en uno no cabe en un fotograma.',
  definicion:
    'Primera parte de la detección de choques. Con una prueba barata sobre volúmenes sencillos descarta casi todas las parejas y deja una lista corta de las que podrían tocarse.',
  frontera:
    'Puede dejar pasar parejas que no se tocan, porque la fase estrecha las quita. Una que se toca y no pasa ya no la mira nadie.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fase-estrecha',
      vinculo: 'se-distingue-de',
      explicacion: 'La estrecha recibe la lista y calcula con la forma de verdad si se tocan y dónde.',
    },
    {
      termino: 'caja-envolvente-alineada',
      vinculo: 'se-implementa-con',
      explicacion: 'Comparar dos de estas cajas son seis comparaciones de números.',
    },
  ],
  citas: [{ recurso: '15_pap_2019_catto_dynamic_bounding_volume_hierarchies_gdc', lugar: 'pp. 3–6 y 14–16' }],
});
