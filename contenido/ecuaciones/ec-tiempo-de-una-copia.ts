import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-tiempo-de-una-copia',
  titulo: 'Lo que tarda una copia por el bus',
  tex: 'T = t_0 + \\dfrac{1000\\,B}{C}',
  seLee: 'Una parte fija, que se paga aunque se copie un byte, y lo que tardan los datos en pasar.',
  simbolos: [
    {
      id: 't',
      tex: 't_0',
      nombre: 'Coste fijo',
      seLee: 'te sub cero',
      queEs:
        'Lo que tarda una copia de cuatro bytes. Es dar la orden, que la GPU la recoja y enterarse de que ha acabado.',
      unidad: 'µs',
      minimo: 1,
      maximo: 30,
      paso: 1,
      inicial: 10,
      escala: 'lineal',
    },
    {
      id: 'B',
      tex: 'B',
      nombre: 'Tamaño',
      seLee: 'be',
      queEs: 'Los megabytes que se copian, de un millón de bytes cada uno.',
      unidad: 'MB',
      minimo: 0.001,
      maximo: 1000,
      paso: 0.001,
      inicial: 1,
      escala: 'logaritmica',
    },
    {
      id: 'C',
      tex: 'C',
      nombre: 'Caudal del enlace',
      seLee: 'ce',
      queEs: 'Los gigabytes por segundo que pasan cuando la copia es grande.',
      unidad: 'GB/s',
      minimo: 1,
      maximo: 60,
      paso: 0.1,
      inicial: 13.4,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'T',
    nombre: 'Tiempo',
    seLee: 'te',
    unidad: 'µs',
    queEs: 'Desde que se pide la copia hasta que los datos han llegado.',
  },
  calcular: ({ t = 10, B = 1, C = 13.4 }) => t + (1000 * B) / C,
  ejemplo: {
    valores: { t: 10, B: 1, C: 13.4 },
    desarrollo: ['10 µs + 1000 / 13,4 µs', '10 µs + 74,6 µs', '84,6 µs'],
  },
  limites:
    'Es para memoria fijada. Desde memoria corriente, el caudal depende además de lo ocupada que esté la CPU. Tampoco cuenta lo que se espera si el enlace o la GPU están con otra cosa.',
  cita: { recurso: '17-2012-harris-optimize-data-transfers', lugar: '§Batching Small Transfers' },
};

export default ecuacion;
