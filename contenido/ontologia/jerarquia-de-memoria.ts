import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'jerarquia-de-memoria',
  nombre: 'jerarquía de memoria',
  ingles: 'memory hierarchy',
  variantes: ['memory hierarchy', 'jerarquías de memoria'],
  necesidad:
    'Un programa quiere que sus datos quepan todos y que lleguen enseguida. Ninguna memoria hace las dos cosas, porque las que contestan en un par de ciclos son pequeñas y las grandes tardan cientos.',
  definicion:
    'Varias memorias puestas en fila, cada una más grande, más lenta y más barata por byte que la anterior. Cada una guarda copias de lo que más se usa de la siguiente, como hace una [[cache|caché]].',
  frontera:
    'Va desde los registros hasta el disco. Los registros los reparte el compilador, las cachés trabajan solas y de llevar páginas al disco se encarga el sistema operativo.',
  falsosAmigos: [
    {
      palabra: 'jerarquía',
      idioma: 'es',
      aclaracion:
        'Aquí ningún nivel manda sobre otro. La palabra solo dice que hay un orden, el de quién está más cerca del núcleo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'cache', vinculo: 'presupone', explicacion: 'Cada nivel hace de caché del que tiene detrás.' },
    {
      termino: 'localidad',
      vinculo: 'presupone',
      explicacion:
        'Si los accesos no se repitieran ni estuvieran cerca, los niveles pequeños no acertarían nunca.',
    },
  ],
  citas: [
    { recurso: 'cmu-15213-2015-11-memory-hierarchy', lugar: 'pp. 49, 51 y 52' },
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.6, pp. 16 a 19' },
  ],
});
