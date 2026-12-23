import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cache-al-lado',
  nombre: 'caché al lado',
  ingles: 'look-aside cache',
  variantes: ['side cache', 'look-aside', 'cache-aside', 'cachés al lado'],
  necesidad:
    'Se quiere poner una caché delante de una base de datos sin tocar la base, y que en la caché solo entre lo que alguien ha pedido.',
  definicion:
    'Caché que no habla con la base de datos. El programa pregunta en ella, y si no está va él a la base y deja allí la respuesta. Al escribir, cambia la base y borra lo que hubiera en la caché.',
  frontera:
    'Entre que alguien lee la base y guarda lo que ha leído, otro puede haberla cambiado, y entonces se queda guardado un valor viejo.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'escritura-directa',
      vinculo: 'alternativa-a',
      explicacion:
        'Con escritura directa el programa solo habla con la caché, y es ella la que escribe en la base.',
    },
  ],
  citas: [
    { recurso: '16_pap_2013_nishtala_scaling_memcache_at_facebook_nsdi', lugar: '§2 y figura 1, p. 2' },
    {
      recurso: '16_gui_2019_aws_builders_library_caching_challenges_strategies',
      lugar: '«Inline vs. side caches», p. 4',
    },
  ],
});
