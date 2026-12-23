import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mandato',
  nombre: 'mandato',
  ingles: 'term',
  variantes: ['mandatos', 'número de mandato', 'terms'],
  necesidad:
    'Una máquina que ha estado incomunicada sigue creyendo que manda quien mandaba. Hace falta algo que le diga que lo suyo es viejo, sin fiarse de la hora de nadie.',
  definicion:
    'Cada uno de los trozos en que Raft divide el tiempo. Llevan números seguidos, cada uno empieza con una elección, y en cada uno hay como mucho un líder. Todos los mensajes llevan el número, y quien ve uno mayor que el suyo se pasa a él.',
  frontera:
    'No dura un tiempo fijo, ni empieza a la vez en todas las máquinas. Puede haber mandatos sin líder, cuando nadie reúne los votos.',
  falsosAmigos: [
    {
      palabra: 'plazo',
      idioma: 'es',
      aclaracion:
        'En español un mandato también es el tiempo que dura el cargo. Aquí solo es un número, y nadie sabe de antemano cuánto va a durar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'eleccion-de-lider',
      vinculo: 'se-distingue-de',
      explicacion: 'La elección es con lo que empieza un mandato, y puede acabar sin líder.',
    },
  ],
  citas: [{ recurso: '16_pap_2014_ongaro_ousterhout_raft_consensus', lugar: '§5.1, p. 5' }],
});
