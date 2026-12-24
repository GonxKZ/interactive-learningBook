import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sombreado-por-clusteres',
  nombre: 'sombreado por clústeres',
  ingles: 'clustered shading',
  variantes: [
    'clustered shading',
    'sombreado por mosaicos',
    'tiled shading',
    'clustered forward',
    'clustered deferred',
  ],
  necesidad:
    'Hay quinientas luces en la escena y a cada píxel le llegan siete. Mirarlas todas para encontrar esas siete es casi todo el trabajo.',
  definicion:
    'Partir lo que ve la cámara en cajas pequeñas y apuntar una vez en cada una qué luces la tocan. Cada píxel mira la lista de su caja.',
  frontera:
    'Si solo se parte la pantalla, sin partir la distancia, se llaman mosaicos. Un mosaico con algo cerca y algo lejos lleva también las luces que hay en medio, que no tocan nada.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sombreado-diferido',
      vinculo: 'se-distingue-de',
      explicacion:
        'Aquello decide cuándo se da la luz. Esto, cuáles se miran, y se puede usar con una pasada o con dos.',
    },
  ],
  citas: [{ recurso: '15_pap_2012_olsson_billeter_assarsson_clustered_shading_hpg', lugar: '§ 1 y § 3' }],
});
