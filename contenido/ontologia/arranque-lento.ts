import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arranque-lento',
  nombre: 'arranque lento',
  ingles: 'slow start',
  variantes: ['slow start', 'slow-start'],
  necesidad:
    'En una conexión nueva no se sabe cuánto aguanta el camino. Soltarlo todo de golpe fue lo que hundió la red en 1986.',
  definicion:
    'Primera fase de una conexión TCP. La ventana de congestión empieza en unos pocos segmentos y crece uno por cada segmento confirmado, con lo que se dobla en cada ida y vuelta.',
  frontera:
    'Acaba cuando se pierde algo o cuando la ventana llega a un umbral, y desde ahí crece más despacio. Linux puede dejarlo antes si nota que los paquetes empiezan a tardar más. Vuelve a empezar tras una pausa larga.',
  falsosAmigos: [
    {
      palabra: 'slow',
      idioma: 'en',
      aclaracion:
        'Doblar en cada vuelta es muy rápido. Lo lento es el punto de partida, si se compara con mandar la ventana del otro entera, que es lo que se hacía antes.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'ventana-de-congestion', vinculo: 'presupone', explicacion: 'Es lo que crece.' },
    {
      termino: 'tiempo-de-ida-y-vuelta',
      vinculo: 'presupone',
      explicacion: 'Marca el paso. Con el servidor lejos, crece más despacio.',
    },
  ],
  citas: [
    { recurso: 'allman-2009-rfc5681-tcp-congestion-control', lugar: '§3.1 y §4.1' },
    { recurso: '16_lib_2013_grigorik_hpbn_02_building_blocks_of_tcp', lugar: '«Slow-Start»' },
  ],
});
