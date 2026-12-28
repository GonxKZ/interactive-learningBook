import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arquetipo',
  nombre: 'arquetipo',
  ingles: 'archetype',
  variantes: ['arquetipos', 'archetype', 'tabla de un ECS'],
  necesidad:
    'Un sistema quiere recorrer las entidades que tienen posición y velocidad sin preguntar a las demás y sin saltar por la memoria.',
  definicion:
    'Combinación de [[componente|componentes]] que tiene un grupo de [[entidad|entidades]], y la tabla donde se guardan todas las que tienen justo esa, con una columna por componente.',
  frontera:
    'Poner o quitar un componente cambia la combinación, y la entidad entera se copia a otra tabla. Si casi cada entidad tiene una combinación distinta, hay muchas tablas de pocas filas y recorrer deja de ser rápido.',
  falsosAmigos: [
    {
      palabra: 'arquetipo',
      idioma: 'es',
      aclaracion:
        'En el habla corriente es un modelo que se imita. Aquí nadie imita a nadie, y solo cuenta qué componentes hay.',
    },
    { palabra: 'archetype', idioma: 'en', aclaracion: 'En Maven es una plantilla para empezar un proyecto.' },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'conjunto-disperso',
      vinculo: 'alternativa-a',
      explicacion:
        'Con uno por componente, los cambios no mudan a nadie, y para buscar dos cosas a la vez hay que preguntar.',
    },
    {
      termino: 'soa',
      vinculo: 'es-un',
      explicacion: 'Cada tabla es una estructura de arrays, con todas sus columnas igual de largas.',
    },
  ],
  citas: [
    { recurso: '15_gui_2019_caini_ecs_back_and_forth_part2_sparse_sets', lugar: '«Archetypes»' },
    { recurso: '15_esp_2026_flecs_queries', lugar: '«Caching: what is it?»' },
  ],
});
