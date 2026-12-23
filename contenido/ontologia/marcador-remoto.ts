import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'marcador-remoto',
  nombre: 'marcador remoto',
  ingles: 'remote marker',
  variantes: ['marcadores remotos', 'remote markers'],
  necesidad:
    'Quien escribe lejos de la base principal vuelve a leer enseguida, y la copia que tiene cerca todavía no se ha enterado.',
  definicion:
    'Una clave que se pone en la caché de la región antes de escribir en la base principal. Mientras está, quien no encuentre el dato en la caché tiene que ir a buscarlo a la región principal.',
  frontera: 'Vive en una caché, que puede perderlo. Entonces se lee en la copia cercana, y puede ser vieja.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'consistencia-eventual',
      vinculo: 'se-distingue-de',
      explicacion:
        'No cambia lo que promete el sistema. Hace menos probable que alguien note que va con retraso.',
    },
  ],
  citas: [{ recurso: '16_pap_2013_nishtala_scaling_memcache_at_facebook_nsdi', lugar: '§5, p. 8' }],
});
