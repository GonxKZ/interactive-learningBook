import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'operacion-diferida',
  nombre: 'operación diferida',
  ingles: 'deferred operation',
  variantes: ['operaciones diferidas', 'deferred operation', 'command buffer', 'etapa', 'stage'],
  necesidad:
    'Un sistema quiere crear, borrar o cambiar entidades mientras las recorre. Si lo hace en el momento, las filas se mueven debajo de él y se salta a unas o pasa dos veces por otras.',
  definicion:
    'Cambio que se apunta en una lista, y se hace más tarde, cuando ya nadie está recorriendo los datos.',
  frontera:
    'Hasta que se hace, quien lo ha pedido no lo ve. Hay que decidir en qué momento del fotograma se juntan, y si dos piden cosas contrarias gana una de las dos.',
  falsosAmigos: [
    {
      palabra: 'deferred',
      idioma: 'en',
      aclaracion:
        'El *deferred rendering* también deja algo para después, la luz, y se hace en la GPU con píxeles.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ecs',
      vinculo: 'parte-de',
      explicacion: 'Los sistemas las usan para cambiar los componentes que hay sin estropear su recorrido.',
    },
  ],
  citas: [
    { recurso: '15_esp_2026_flecs_manual', lugar: '«Deferred operations»' },
    { recurso: '15_esp_2026_entt_entity_registry_docs', lugar: '«What is allowed and what is not»' },
  ],
});
