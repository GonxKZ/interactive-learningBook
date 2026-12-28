import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'relacion-entre-entidades',
  nombre: 'relación',
  ingles: 'relationship',
  variantes: ['relación entre entidades', 'relationship', 'pareja', 'pair'],
  necesidad:
    'Un cañón es de una nave, y un brazo, de un cuerpo. Hay que poder preguntar de quién es uno y cuáles son los de otro.',
  definicion:
    'Pareja formada por una clase de vínculo y la [[entidad|entidad]] a la que apunta, que se le pone a otra como si fuera un [[componente|componente]] más.',
  frontera:
    'En un ECS de [[arquetipo|arquetipos]], cada destino distinto es una combinación distinta y tiene su tabla. Encontrar a los hijos es inmediato, y recorrer a todos los que son hijos de alguien pasa por muchas tablas pequeñas.',
  falsosAmigos: [
    {
      palabra: 'relación',
      idioma: 'es',
      aclaracion: 'En el modelo relacional es la tabla entera. Aquí es un vínculo entre dos entidades.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arquetipo',
      vinculo: 'se-implementa-con',
      explicacion: 'La pareja forma parte de la combinación que decide la tabla.',
    },
    { termino: 'entidad', vinculo: 'presupone', explicacion: 'El destino es el número de otra entidad.' },
  ],
  citas: [
    { recurso: '15_esp_2026_flecs_relationships', lugar: '«Definitions»' },
    { recurso: '15_esp_2026_flecs_relationships', lugar: '«Fragmentation»' },
  ],
});
