import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-dos-mayorias',
  titulo: 'Las máquinas que comparten dos mayorías',
  tex: 'c = 2\\left(\\left\\lfloor \\frac{n}{2} \\right\\rfloor + 1\\right) - n',
  seLee:
    'Las que comparten, como poco, son las de una mayoría más las de la otra, menos las que hay en total.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'máquinas',
      seLee: 'ene',
      queEs: 'Cuántas hay en el grupo, contando las que estén apagadas.',
      unidad: ['máquina', 'máquinas'],
      minimo: 1,
      maximo: 15,
      paso: 1,
      inicial: 5,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'c',
    nombre: 'en común',
    seLee: 'ce',
    unidad: ['máquina', 'máquinas'],
    queEs: 'Las que están en las dos mayorías aunque se elijan para que coincidan lo menos posible.',
  },
  calcular: ({ n = 1 }) => 2 * (Math.floor(n / 2) + 1) - n,
  ejemplo: {
    valores: { n: 5 },
    desarrollo: [
      'La mitad de 5, sin decimales, es 2. Una mayoría son 3.',
      'Dos mayorías suman 6, y solo hay 5 máquinas.',
      'Por lo menos una está en las dos.',
    ],
  },
  limites:
    'Vale para mayorías sacadas del mismo grupo. Si dos máquinas no están de acuerdo en quién forma el grupo, sus mayorías pueden no coincidir en nada.',
  cita: { recurso: '16_pap_2001_lamport_paxos_made_simple', lugar: '§2.2, p. 5' },
};

export default ecuacion;
