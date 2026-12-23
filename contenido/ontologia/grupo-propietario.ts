import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'grupo-propietario',
  nombre: 'grupo',
  ingles: 'owning group',
  variantes: ['grupo propietario', 'grupos de EnTT', 'full-owning group', 'owning group'],
  necesidad:
    'Con un almacén por componente, recorrer dos a la vez obliga a preguntar por cada entidad y a saltar de un array a otro.',
  definicion:
    'Acuerdo por el que unos cuantos [[conjunto-disperso|almacenes]] tienen delante, y en el mismo orden, a las entidades que están en todos ellos.',
  frontera:
    'Un almacén no puede estar en dos órdenes, así que no puede ser de dos grupos que lo quieran distinto. Cada vez que una entidad entra o sale se intercambian datos en todos los almacenes del grupo.',
  falsosAmigos: [
    {
      palabra: 'grupo',
      idioma: 'es',
      aclaracion: 'En matemáticas es un conjunto con una operación. En EnTT, el dueño de unos almacenes.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'conjunto-disperso',
      vinculo: 'presupone',
      explicacion: 'El orden de los que están dentro da igual para buscar, y por eso se puede elegir.',
    },
    {
      termino: 'arquetipo',
      vinculo: 'alternativa-a',
      explicacion:
        'Una tabla hace lo mismo para todos los componentes a la vez. El grupo, para los que se elijan.',
    },
  ],
  citas: [
    { recurso: '15_esp_2026_entt_entity_registry_docs', lugar: '«Full-owning groups»' },
    { recurso: '15_gui_2019_caini_ecs_back_and_forth_part2_sparse_sets', lugar: '«Independent sparse sets»' },
  ],
});
