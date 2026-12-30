import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'entidad',
  nombre: 'entidad',
  ingles: 'entity',
  variantes: ['entidades', 'entity'],
  necesidad:
    'Los componentes de una cosa están en sitios distintos. Hace falta algo que diga cuáles van juntos, y que se pueda guardar y pasar a otros.',
  definicion:
    'Número que identifica a una cosa en un [[ecs|ECS]]. Suele llevar dentro el índice con el que se buscan sus componentes y una versión, que sube cada vez que ese índice se vuelve a usar.',
  frontera:
    'No tiene datos ni funciones. Una entidad sin componentes existe y no le pasa nada. El número solo significa algo en el mundo que lo dio.',
  falsosAmigos: [
    {
      palabra: 'entidad',
      idioma: 'es',
      aclaracion:
        'En las bases de datos es una clase de cosa, como «cliente», y no una de ellas. En HTML es una manera de escribir un carácter.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'handle-con-generacion',
      vinculo: 'es-un',
      explicacion: 'Es uno que en vez de llevar a un objeto lleva a varias columnas.',
    },
    {
      termino: 'componente',
      vinculo: 'se-distingue-de',
      explicacion: 'La entidad dice de quién son los datos, y los componentes son los datos.',
    },
  ],
  citas: [
    {
      recurso: '15_gui_2019_caini_ecs_back_and_forth_part1_intro',
      lugar: '«Towards an objects-free solution: entities are indexes»',
    },
    {
      recurso: '15_esp_2026_entt_entity_registry_docs',
      lugar: '«The Registry, the Entity and the Component»',
    },
  ],
});
