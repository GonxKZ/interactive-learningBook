import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-estados-juntos',
  titulo: 'Cuántas situaciones hay si no se separan las piezas',
  tex: 'J = e^{n}',
  seLee: 'Las situaciones de todas las piezas juntas son las de una, elevadas al número de piezas.',
  simbolos: [
    {
      id: 'e',
      tex: 'e',
      nombre: 'situaciones de una pieza',
      seLee: 'e',
      queEs: 'En cuántas situaciones distintas puede estar una pieza sola.',
      unidad: null,
      minimo: 2,
      maximo: 50,
      paso: 1,
      inicial: 10,
      escala: 'lineal',
    },
    {
      id: 'n',
      tex: 'n',
      nombre: 'piezas',
      seLee: 'ene',
      queEs: 'Cuántas piezas pueden cambiar de situación sin esperar a las demás.',
      unidad: null,
      minimo: 1,
      maximo: 6,
      paso: 1,
      inicial: 4,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'J',
    nombre: 'situaciones juntas',
    seLee: 'jota',
    unidad: null,
    queEs:
      'Lo que hay que provocar para probarlo todo. Probando las piezas de una en una, y dando por buena la de debajo, serían e por n.',
  },
  calcular: ({ e = 10, n = 4 }) => e ** n,
  ejemplo: {
    valores: { e: 10, n: 4 },
    desarrollo: ['Juntas, 10 × 10 × 10 × 10 = 10\u202f000.', 'De una en una, 10 + 10 + 10 + 10 = 40.'],
  },
  limites:
    'Supone que todas las piezas tienen las mismas situaciones y que cualquiera de una puede coincidir con cualquiera de otra. En un programa de verdad hay combinaciones que no se dan nunca, pero antes de descartarlas hay que demostrarlo. El 40 solo vale si la pieza de debajo cumple de verdad lo que promete.',
  cita: {
    recurso: '16_pap_1968_dijkstra_the_multiprogramming_system_ewd196',
    lugar: 'EWD196-8',
  },
};

export default ecuacion;
