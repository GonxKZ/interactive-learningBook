import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-dijkstra-con-d-hijos',
  titulo: 'Dijkstra con un montículo de d hijos',
  tex: 'C = (V\\,d + E)\\,\\log_d V',
  seLee: 'Las comparaciones son, como mucho, uve por de más e, todo por el logaritmo en base de, de uve.',
  simbolos: [
    {
      id: 'V',
      tex: 'V',
      nombre: 'vértices',
      seLee: 'uve',
      queEs: 'Cada uno se saca una vez, y al bajar se mira a de hermanos en cada piso.',
      unidad: null,
      minimo: 10,
      maximo: 100_000_000,
      paso: 1,
      inicial: 1_000_000,
      escala: 'logaritmica',
    },
    {
      id: 'E',
      tex: 'E',
      nombre: 'aristas',
      seLee: 'e',
      queEs: 'Cada una puede bajar una clave, que sube comparándose solo con su padre en cada piso.',
      unidad: null,
      minimo: 10,
      maximo: 10_000_000_000,
      paso: 1,
      inicial: 4_000_000,
      escala: 'logaritmica',
    },
    {
      id: 'd',
      tex: 'd',
      nombre: 'hijos por nodo',
      seLee: 'de',
      queEs: 'Muévelo y busca el mínimo. Con más aristas se va hacia la derecha.',
      unidad: null,
      minimo: 2,
      maximo: 128,
      paso: 1,
      inicial: 2,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'C',
    nombre: 'comparaciones',
    seLee: 'ce',
    unidad: null,
    queEs: 'Un tope, si todas las aristas bajan una clave y todas las bajadas llegan hasta arriba.',
  },
  calcular: ({ V = 1_000_000, E = 4_000_000, d = 2 }) => (V * d + E) * (Math.log(V) / Math.log(d)),
  ejemplo: {
    valores: { V: 1_000_000, E: 4_000_000, d: 4 },
    desarrollo: ['(4 000 000 + 4 000 000) · log₄(1 000 000)', '8 000 000 · 9,966', '79 726 274'],
  },
  limites:
    'Cuenta comparaciones y no tiempo. Tampoco cuenta lo que pasa de verdad, que es que la mayoría de las aristas no bajan ninguna clave.',
  cita: { recurso: 'dpv-2006-ch04', lugar: 'p. 125' },
};

export default ecuacion;
