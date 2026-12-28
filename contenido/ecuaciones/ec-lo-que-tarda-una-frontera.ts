import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-lo-que-tarda-una-frontera',
  titulo: 'Lo que añade a un fotograma pasar una flecha a otra máquina',
  tex: 't = n\\,r + \\dfrac{b}{B}',
  seLee:
    'El tiempo es el número de preguntas por lo que tarda cada una en ir y volver, más los bytes partidos por lo que da la red.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'preguntas',
      seLee: 'ene',
      queEs: 'Cuántas veces se cruza la frontera y se espera la respuesta. Aquí, en un fotograma.',
      unidad: null,
      minimo: 1,
      maximo: 10_000,
      paso: 1,
      inicial: 8492,
      escala: 'logaritmica',
    },
    {
      id: 'r',
      tex: 'r',
      nombre: 'ida y vuelta',
      seLee: 'erre',
      queEs: 'Lo que tarda en llegar la respuesta más corta posible.',
      unidad: 'ms',
      minimo: 0.01,
      maximo: 100,
      paso: 0.01,
      inicial: 0.1,
      escala: 'logaritmica',
    },
    {
      id: 'b',
      tex: 'b',
      nombre: 'lo que se manda',
      seLee: 'be minúscula',
      queEs: 'Los bytes de todas las preguntas y las respuestas juntas.',
      unidad: 'KB',
      minimo: 1,
      maximo: 100_000,
      paso: 1,
      inicial: 204,
      escala: 'logaritmica',
    },
    {
      id: 'B',
      tex: 'B',
      nombre: 'ancho de banda',
      seLee: 'be mayúscula',
      queEs: 'Lo que da la red. 1000 MB por segundo es algo menos de lo que promete un cable de 10 gigabits.',
      unidad: 'MB/s',
      minimo: 1,
      maximo: 10_000,
      paso: 1,
      inicial: 1000,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 't',
    nombre: 'tiempo de más',
    seLee: 'te',
    unidad: 'ms',
    queEs: 'Lo que se espera, aunque la otra máquina calcule en un instante.',
  },
  // Un KB partido por un MB/s es un milisegundo.
  calcular: ({ n = 8492, r = 0.1, b = 204, B = 1000 }) => n * r + b / B,
  ejemplo: {
    valores: { n: 100, r: 0.2, b: 500, B: 100 },
    desarrollo: [
      'Cien preguntas de 0,2 ms son 20 ms esperando',
      '500 KB a 100 MB por segundo son 5 ms',
      'En total, 25 ms, y cuatro de cada cinco se van en las idas y vueltas',
    ],
  },
  limites:
    'Vale cuando no se manda una pregunta hasta tener la respuesta de la anterior. Si se pueden mandar todas seguidas, los viajes se solapan. No cuenta lo que tarda la otra máquina ni lo que cuesta dar formato a los datos.',
  cita: {
    recurso: '16_gui_2014_lewis_fowler_microservices',
    lugar: '«Smart endpoints and dumb pipes»',
  },
};

export default ecuacion;
