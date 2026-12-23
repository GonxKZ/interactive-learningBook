import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'red-de-distribucion-de-contenidos',
  nombre: 'red de distribución de contenidos',
  ingles: 'content delivery network',
  variantes: ['CDN', 'redes de distribución de contenidos'],
  necesidad:
    'Una foto que está en Madrid tarda lo mismo en llegar a Lima la primera vez y la que hace un millón.',
  definicion:
    'Servidores repartidos por el mundo que guardan copias de lo que más se pide y lo entregan desde el que quede más cerca. El DNS del sitio manda a la gente a ellos.',
  frontera:
    'Va bien con lo que es igual para todos y cambia poco. Si se cambia una foto antes de que caduque la copia, se sigue viendo la vieja.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'proxy-inverso',
      vinculo: 'es-un',
      explicacion:
        'Cada uno de sus servidores contesta con lo que tiene, y si no lo tiene se lo pide al sitio de origen.',
    },
  ],
  citas: [{ recurso: '16_gui_2026_donnemartin_system_design_primer', lugar: '«Content delivery network»' }],
});
