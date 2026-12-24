import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'roaring-bitmap',
  nombre: 'mapa de bits Roaring',
  ingles: 'Roaring bitmap',
  variantes: ['mapas de bits Roaring', 'Roaring', 'mapa Roaring', 'mapas Roaring'],
  necesidad:
    'Un mapa de bits cruza dos conjuntos muy deprisa y ocupa lo que diga su número mayor, aunque dentro haya pocos.',
  definicion:
    'Conjunto de enteros de 32 bits partido en trozos por sus 16 bits altos. De cada trozo se guardan los 16 bajos, en una lista ordenada si son 4096 o menos y en un mapa de 65 536 bits si son más.',
  frontera:
    'Contesta siempre bien, porque guarda los números. Sale a cuenta cuando están agrupados, y con números muy repartidos se queda en una lista corta por trozo.',
  falsosAmigos: [
    {
      palabra: 'bitmap',
      idioma: 'en',
      aclaracion:
        'También se llama así a una imagen guardada píxel a píxel. Aquí es un conjunto, con un bit por número.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'filtro-de-bloom',
      vinculo: 'se-distingue-de',
      explicacion: 'También son bits a uno, y aquí cada bit es de un solo número.',
    },
  ],
  citas: [
    { recurso: 'chambi-lemire-2016-roaring', lugar: '§2, pp. 2-3' },
    { recurso: 'lemire-2018-roaring-impl', lugar: '§1, p. 2' },
  ],
});
