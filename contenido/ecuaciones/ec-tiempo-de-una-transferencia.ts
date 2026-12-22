import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-tiempo-de-una-transferencia',
  titulo: 'Lo que tarda una transferencia',
  tex: 't = t_0 + \\frac{b}{B}',
  seLee: 'El tiempo es el de ponerla en marcha más los bytes divididos entre el ancho de banda.',
  simbolos: [
    {
      id: 'arranque',
      tex: 't_0',
      nombre: 'puesta en marcha',
      seLee: 'te sub cero',
      queEs:
        'Lo que se paga aunque solo se mande un byte. Preparar la ficha, avisar al dispositivo y enterarse de que ha acabado.',
      unidad: 'µs',
      minimo: 0.1,
      maximo: 100,
      paso: 0.1,
      inicial: 10,
      escala: 'logaritmica',
    },
    {
      id: 'bytes',
      tex: 'b',
      nombre: 'tamaño',
      seLee: 'be',
      queEs: 'Cuánto se manda de una vez, en kilobytes de mil bytes.',
      unidad: 'kB',
      minimo: 0.1,
      maximo: 100000,
      paso: 0.1,
      inicial: 4,
      escala: 'logaritmica',
    },
    {
      id: 'ancho',
      tex: 'B',
      nombre: 'ancho de banda',
      seLee: 'be mayúscula',
      queEs:
        'Lo que da el camino por segundo una vez que está en marcha. Un gigabyte por segundo es un kilobyte por microsegundo.',
      unidad: 'GB/s',
      minimo: 0.5,
      maximo: 64,
      paso: 0.5,
      inicial: 12,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 't',
    nombre: 'tiempo',
    seLee: 'te',
    unidad: 'µs',
    queEs: 'Desde que se pide hasta que el último byte está en su sitio.',
  },
  calcular: ({ arranque = 0, bytes = 0, ancho = 1 }) => arranque + bytes / ancho,
  ejemplo: {
    valores: { arranque: 10, bytes: 4, ancho: 10 },
    desarrollo: [
      'Mandar 4 kB a 10 GB/s son 4 / 10 = 0,4 µs.',
      'Con los 10 µs de la puesta en marcha son 10,4 µs. Casi todo se ha ido en empezar.',
      'Mil envíos así, uno detrás de otro, son 10 400 µs.',
      'Los mismos 4000 kB en un solo envío son 10 + 400 = 410 µs, unas 25 veces menos.',
    ],
  },
  limites:
    'Supone que el camino es para una sola transferencia y que el ancho de banda no depende del tamaño. La puesta en marcha del ejemplo está elegida para que la cuenta sea fácil. La de cada máquina hay que medirla.',
  cita: { recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar: '§10.1, p. 31' },
};

export default ecuacion;
