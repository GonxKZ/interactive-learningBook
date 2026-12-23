import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'caducidad-por-tiempo',
  nombre: 'caducidad',
  ingles: 'time to live',
  variantes: ['TTL', 'caduca', 'caducidad por tiempo', 'time to live'],
  necesidad: 'Lo que hay en una caché se va quedando viejo, y nadie avisa de todos los cambios.',
  definicion:
    'Tiempo que puede estar una entrada en la caché. Al pasar se da por mala aunque nadie la haya cambiado, y la siguiente vez que se pida hay que volver a por ella.',
  frontera: 'Pone un límite a lo vieja que puede ser una respuesta. No evita que lo sea mientras dura.',
  falsosAmigos: [
    {
      palabra: 'caducar',
      idioma: 'es',
      aclaracion:
        'Que haya caducado no quiere decir que se haya ido de la memoria. Muchas cachés no la quitan hasta que alguien la pide o hace falta el sitio.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arrendamiento',
      vinculo: 'se-distingue-de',
      explicacion: 'Un arrendamiento también se acaba solo, y lo que se acaba es un permiso.',
    },
  ],
  citas: [
    {
      recurso: '16_gui_2019_aws_builders_library_caching_challenges_strategies',
      lugar: '«Cache expiration», p. 5',
    },
    { recurso: '16_pap_2013_nishtala_scaling_memcache_at_facebook_nsdi', lugar: '§6.3, p. 10' },
  ],
});
