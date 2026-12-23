import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ecs',
  nombre: 'ECS',
  ingles: 'entity component system',
  variantes: ['entity component system', 'entidad, componente, sistema'],
  necesidad:
    'En un juego, lo que es cada cosa cambia durante la partida, y las mismas cuentas se hacen con miles de cosas. Con una clase por cada tipo de cosa hay que elegir entre las dos.',
  definicion:
    'Manera de escribir un programa en la que cada cosa es un número, sus datos son [[componente|componentes]] guardados aparte y las funciones, que se llaman sistemas, recorren a todas las que tienen unos componentes.',
  frontera:
    'No obliga a guardar los datos de una forma concreta. Hay ECS de tablas, de almacenes separados y hasta de objetos con un mapa. Lo que le pasa a una cosa no está escrito en ningún sitio entero, porque sale de los sistemas que la recorren.',
  falsosAmigos: [
    {
      palabra: 'ECS',
      idioma: 'en',
      aclaracion:
        'Es también el nombre de un servicio de contenedores de Amazon, *Elastic Container Service*, que no tiene nada que ver.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'componente',
      vinculo: 'presupone',
      explicacion: 'Es lo que tiene cada cosa, y lo que la distingue de las demás.',
    },
    {
      termino: 'soa',
      vinculo: 'se-implementa-con',
      explicacion: 'Los componentes de un tipo van en su propio array, y quien los usa los lee seguidos.',
    },
    {
      termino: 'procesamiento-existencial',
      vinculo: 'presupone',
      explicacion: 'Tener o no un componente contesta a la pregunta, y no hace falta un `if`.',
    },
  ],
  citas: [
    { recurso: '15_gui_2019_caini_ecs_back_and_forth_part1_intro', lugar: '«Introduction»' },
    {
      recurso: '15_esp_2026_entt_entity_registry_docs',
      lugar: '«The Registry, the Entity and the Component»',
    },
  ],
});
