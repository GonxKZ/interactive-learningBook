import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'heuristica-de-area-superficial',
  nombre: 'heurística de área',
  ingles: 'surface area heuristic',
  variantes: ['heurística de área superficial', 'SAH', 'surface area heuristic'],
  necesidad:
    'De las mismas cosas salen muchos árboles, y hace falta saber cuál es mejor sin lanzar rayos contra todos.',
  definicion:
    'Regla que mide lo bueno que es un árbol sumando el área de las cajas de sus nodos de dentro. Cuanta menos área, menos veces entrará un rayo a mirar lo que hay en ellas.',
  frontera:
    'La cuenta es exacta para un rayo que puede venir de cualquier sitio y en cualquier dirección. Los disparos de un juego no son así, y se usa porque acierta casi siempre.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'jerarquia-de-volumenes-envolventes',
      vinculo: 'presupone',
      explicacion: 'Sirve para comparar dos árboles y para decidir dónde meter una hoja.',
    },
  ],
  citas: [{ recurso: '15_pap_2019_catto_dynamic_bounding_volume_hierarchies_gdc', lugar: 'pp. 67–77' }],
});
