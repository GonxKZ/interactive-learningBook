import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-fases-de-dinic',
  titulo: 'El tope de recorridos de Dinic con capacidades de uno',
  tex: 'T = 2\\sqrt{V}',
  seLee: 'Los recorridos son dos por la raíz cuadrada de uve.',
  simbolos: [
    {
      id: 'V',
      tex: 'V',
      nombre: 'nudos',
      seLee: 'uve',
      queEs: 'Las personas, los turnos, la fuente y el destino.',
      unidad: null,
      minimo: 4,
      maximo: 10000000,
      paso: 1,
      inicial: 20002,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'T',
    nombre: 'recorridos',
    seLee: 'te',
    unidad: null,
    queEs: 'Como mucho se hacen estos, y casi siempre muchos menos.',
  },
  calcular: ({ V = 20002 }) => 2 * Math.sqrt(V),
  ejemplo: {
    valores: {
      V: 20002,
    },
    desarrollo: ['2 · √20 002', '2 · 141,4', '282,9'],
  },
  limites:
    'Hace falta que por cada nudo de en medio pase un litro como mucho, que es lo que ocurre al repartir turnos.',
  cita: {
    recurso: 'cpalg-2026-dinic_max_flow',
    lugar: '«Unit networks»',
  },
};

export default ecuacion;
