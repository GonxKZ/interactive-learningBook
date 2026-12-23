import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'degradacion-controlada',
  nombre: 'degradación controlada',
  ingles: 'graceful degradation',
  variantes: ['degradar', 'modo degradado'],
  necesidad:
    'Entre contestar bien y contestar un error hay sitio para una respuesta peor que se calcula en menos tiempo.',
  definicion:
    'Bajar a propósito la calidad de las respuestas cuando no se da abasto, para poder contestar a todos. Se busca solo en lo que está en memoria, se quitan las recomendaciones o se deja de admitir comentarios.',
  frontera:
    'Ese camino se usa poco y por eso suele estar roto cuando hace falta. Hay que pasar por él de vez en cuando con carga de verdad.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'descarte-de-carga',
      vinculo: 'alternativa-a',
      explicacion: 'Se hace menos trabajo por petición en vez de atender menos peticiones.',
    },
  ],
  citas: [
    {
      recurso: '16_lib_2016_google_sre_22_addressing_cascading_failures',
      lugar: '«Load Shedding and Graceful Degradation»',
    },
  ],
});
