import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-cola-de-un-contador',
  titulo: 'La cola delante de un contador',
  tex: 'T = \\dfrac{n\\,t}{a}',
  seLee:
    'Los atómicos sobre una misma dirección se hacen de uno en uno, así que se tarda lo que dura cada uno por los que haya. Juntar varias sumas en un atómico quita esos turnos de la cola.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'Sumas',
      seLee: 'ene',
      queEs: 'Cuántas veces hay que sumar en el contador, en millones.',
      unidad: 'millones',
      minimo: 1,
      maximo: 1000,
      paso: 1,
      inicial: 67,
      escala: 'logaritmica',
    },
    {
      id: 't',
      tex: 't',
      nombre: 'Un atómico',
      seLee: 'te',
      queEs: 'Lo que pasa entre que acaba un atómico y acaba el siguiente sobre la misma dirección.',
      unidad: 'ns',
      minimo: 0.1,
      maximo: 5,
      paso: 0.01,
      inicial: 0.46,
      escala: 'lineal',
    },
    {
      id: 'a',
      tex: 'a',
      nombre: 'Sumas en cada atómico',
      seLee: 'a',
      queEs:
        'Cuántas sumas van juntas en un atómico. Una si nadie las agrupa, 32 si lo hace el warp entero, 256 si lo hace un bloque de ese tamaño.',
      unidad: null,
      minimo: 1,
      maximo: 1024,
      paso: 1,
      inicial: 1,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'T',
    nombre: 'Tiempo',
    seLee: 'te mayúscula',
    unidad: 'ms',
    queEs: 'Lo que tarda en vaciarse la cola. Un millón de veces un nanosegundo es un milisegundo.',
  },
  calcular: ({ n = 67, t = 0.46, a = 1 }) => (n * t) / a,
  ejemplo: {
    valores: { n: 67, t: 0.46, a: 32 },
    desarrollo: ['67 × 0,46 = 30,82 ms si nadie agrupa', '30,82 / 32 = 0,96 ms con un atómico por warp'],
  },
  limites:
    'Vale cuando todos van a la misma dirección. Con varias, unas sumas se hacen a la vez que otras. Los 0,46 ns son los de esta GPU, y no se puede bajar del tiempo de lanzar los bloques, que con 262 144 son unas décimas de milisegundo.',
  cita: { recurso: '17-2023-cmu-15418-lec08-perf2', lugar: 'pág. 53' },
};

export default ecuacion;
