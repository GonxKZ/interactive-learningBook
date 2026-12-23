import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'consulta-ecs',
  nombre: 'consulta',
  ingles: 'query',
  variantes: ['consulta de un ECS', 'consultas', 'query', 'view'],
  necesidad:
    'Cada sistema trabaja con las entidades que tienen unos componentes, y hay que encontrarlas en cada fotograma.',
  definicion:
    'Lo que pide un sistema de un [[ecs|ECS]], dicho como los componentes que tienen que tener las entidades. En uno de [[arquetipo|arquetipos]] puede guardar la lista de las tablas que le sirven.',
  frontera:
    'La lista guardada solo cambia cuando aparece o desaparece una tabla. Lo que se pregunte de cada entidad, y no de su tabla, hay que mirarlo cada vez.',
  falsosAmigos: [
    {
      palabra: 'consulta',
      idioma: 'es',
      aclaracion:
        'En una base de datos se escribe en un lenguaje, SQL, y puede juntar, agrupar y contar. Aquí se piden columnas, y lo demás lo hace el sistema.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arquetipo',
      vinculo: 'presupone',
      explicacion:
        'Como todas las filas de una tabla tienen lo mismo, la pregunta se hace una vez por tabla.',
    },
    {
      termino: 'ecs',
      vinculo: 'parte-de',
      explicacion: 'Es la manera de decirle qué entidades le tocan a cada sistema.',
    },
  ],
  citas: [
    { recurso: '15_esp_2026_flecs_queries', lugar: '«Caching: what is it?»' },
    { recurso: '15_esp_2026_entt_entity_registry_docs', lugar: '«Views»' },
  ],
});
