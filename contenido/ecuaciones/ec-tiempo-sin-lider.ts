import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-tiempo-sin-lider',
  titulo: 'Cuánto tiempo se queda el grupo sin líder',
  tex: 'S = c \\,(p + v)',
  seLee: 'Los segundos sin líder son las veces que se cae por lo que se tarda en notarlo y en votar a otro.',
  simbolos: [
    {
      id: 'caidas',
      tex: 'c',
      nombre: 'las caídas del líder',
      seLee: 'ce',
      queEs: 'Cuántas veces se cae el que manda en un año.',
      unidad: ['vez', 'veces'],
      minimo: 1,
      maximo: 1000,
      paso: 1,
      inicial: 4,
      escala: 'logaritmica',
    },
    {
      id: 'plazo',
      tex: 'p',
      nombre: 'el plazo',
      seLee: 'pe',
      queEs: 'Lo que aguanta sin oír al líder el primero que se presenta.',
      unidad: ['segundo', 'segundos'],
      minimo: 0.01,
      maximo: 30,
      paso: 0.01,
      inicial: 0.2,
      escala: 'logaritmica',
    },
    {
      id: 'votacion',
      tex: 'v',
      nombre: 'la votación',
      seLee: 'uve',
      queEs: 'Pedir los votos y recibirlos, contando lo que tarda el disco de los que votan.',
      unidad: ['segundo', 'segundos'],
      minimo: 0.001,
      maximo: 1,
      paso: 0.001,
      inicial: 0.02,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'S',
    nombre: 'el tiempo sin líder',
    seLee: 'ese',
    unidad: ['segundo', 'segundos'],
    queEs: 'Lo que pasa al año sin que el grupo pueda confirmar nada, si cada elección sale a la primera.',
    escala: 'logaritmica',
  },
  calcular: ({ caidas = 1, plazo = 0, votacion = 0 }) => caidas * (plazo + votacion),
  ejemplo: {
    valores: { caidas: 4, plazo: 0.2, votacion: 0.02 },
    desarrollo: [
      'El líder se cae 4 veces al año, y los plazos andan por los 0,2 segundos.',
      'En votar se van otros 0,02.',
      '4 por 0,22 son 0,88 segundos al año.',
    ],
  },
  limites:
    'Cuenta con que la elección salga a la primera y con que quede mayoría. Si el plazo es tan corto como la votación, eso deja de pasar, y la cuenta no lo ve.',
  cita: { recurso: '16_pap_2014_ongaro_ousterhout_raft_consensus', lugar: '§5.6, p. 10' },
};

export default ecuacion;
