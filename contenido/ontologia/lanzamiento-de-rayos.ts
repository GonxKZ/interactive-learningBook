import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'lanzamiento-de-rayos',
  nombre: 'lanzamiento de rayos',
  ingles: 'ray casting',
  variantes: ['raycasting', 'raycaster', 'lanzar rayos'],
  necesidad: 'Hay que saber qué pared se ve en cada columna de la pantalla, y en el mapa hay cientos.',
  definicion:
    'Seguir desde el ojo una línea recta, el rayo, hasta lo primero con lo que choca. Lo que hay ahí es lo que se ve en esa dirección, y la distancia recorrida dice de qué tamaño.',
  frontera:
    'El rayo se queda en el primer choque. Si de ahí salieran otros, para buscar luces o reflejos, sería trazado de rayos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arbol-bsp',
      vinculo: 'alternativa-a',
      explicacion:
        'Los dos dicen qué hay delante. El rayo lo busca por el camino, y el árbol lo tiene ordenado de antes.',
    },
  ],
  citas: [{ recurso: '15_gui_2009_sanglard_wolfenstein3d_code_review', lugar: 'primer párrafo' }],
});
