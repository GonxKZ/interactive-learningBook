import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'asociacion-tipada',
  nombre: 'asociación',
  ingles: 'association',
  variantes: ['asociaciones', 'associations'],
  necesidad:
    'Quién es amigo de quién, qué comentarios tiene una foto o a quién le gusta son listas que cambian a todas horas, y se leen casi siempre por el final.',
  definicion:
    'En TAO, una flecha de un objeto a otro con un tipo y una fecha. Entre los mismos dos objetos solo puede haber una de cada tipo.',
  frontera:
    'Va en una dirección. Para recorrerla al revés se guarda otra, y si se cae algo entre medias puede quedarse una sin la otra hasta que alguien lo repare.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'particion-horizontal',
      vinculo: 'presupone',
      explicacion:
        'Cada una se guarda donde está el objeto del que sale, y así una lista entera está en una sola máquina.',
    },
  ],
  citas: [
    { recurso: '16_pap_2013_bronson_tao_facebook_social_graph_usenix_atc', lugar: '§3.1 y §3.4, pp. 2-3' },
  ],
});
