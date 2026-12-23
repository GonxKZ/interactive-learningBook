import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-fotograma-con-pasos',
  titulo: 'Dónde se estabiliza un fotograma',
  tex: 'T = \\frac{D}{1 - C / \\Delta t}',
  seLee:
    'Lo que acaba durando cada fotograma es lo que se tarda en dibujar, partido por la parte del tiempo que dejan libre los pasos.',
  simbolos: [
    {
      id: 'd',
      tex: 'D',
      nombre: 'lo que cuesta dibujar',
      seLee: 'de',
      queEs: 'Lo que se tarda en un fotograma en todo lo que no son pasos. Se paga una vez por imagen.',
      unidad: 'ms',
      minimo: 0.5,
      maximo: 30,
      paso: 0.5,
      inicial: 4,
      escala: 'lineal',
    },
    {
      id: 'c',
      tex: 'C',
      nombre: 'lo que cuesta un paso',
      seLee: 'ce',
      queEs: 'Lo que tarda este ordenador en calcular un paso del mundo.',
      unidad: 'ms',
      minimo: 0,
      maximo: 9.9,
      paso: 0.1,
      inicial: 5,
      escala: 'lineal',
    },
    {
      id: 'dt',
      tex: '\\Delta t',
      nombre: 'lo que dura un paso',
      seLee: 'delta te',
      queEs: 'Lo que avanza el mundo en cada paso. Es una constante del juego.',
      unidad: 'ms',
      minimo: 10,
      maximo: 40,
      paso: 0.5,
      inicial: 10,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'T',
    nombre: 'lo que dura un fotograma',
    seLee: 'te',
    unidad: 'ms',
    queEs:
      'La media a la que se llega después de unos cuantos fotogramas. Si dibujar no tuviera que esperar al monitor, con 16,7 ms saldrían 60 imágenes por segundo.',
  },
  calcular: ({ d = 4, c = 5, dt = 10 }) => d / (1 - c / dt),
  ejemplo: {
    valores: { d: 4, c: 5, dt: 10 },
    desarrollo: ['4 / (1 − 5 / 10)', '4 / 0,5', '8'],
  },
  limites:
    'Solo vale si un paso cuesta menos de lo que dura. Si cuesta lo mismo o más, no hay ningún valor en el que estabilizarse y los fotogramas crecen sin parar, así que los deslizadores no llegan hasta ahí. Es una media. Como los pasos son enteros, un fotograma dura un poco más y el siguiente un poco menos. Tampoco cuenta la espera al monitor. Con ella, un fotograma al que le toca un paso más que a la media puede llegar tarde, y entonces dura el doble y arrastra a los siguientes.',
  cita: { recurso: '15_gui_2004_fiedler_fix_your_timestep', lugar: '«Semi-fixed timestep»' },
};

export default ecuacion;
