import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-un-servidor-menos',
  titulo: 'Lo que le llega a la base cuando falta un servidor de la caché',
  tex: 'Q = P \\cdot \\left(\\left(1 - \\frac{h}{100}\\right) \\cdot \\left(1 - \\frac{1}{N}\\right) + \\left(1 - \\frac{g}{100}\\right) \\cdot \\frac{1}{N}\\right)',
  seLee:
    'De lo que se pide a los servidores que quedan, lo que no está. Y de lo que se le habría pedido al que falta, lo que no está en el grupo de reserva.',
  simbolos: [
    {
      id: 'piden',
      tex: 'P',
      nombre: 'las peticiones',
      seLee: 'pe',
      queEs: 'Lo que se le pide a la caché entera.',
      unidad: 'por segundo',
      minimo: 1000,
      maximo: 1000000000,
      paso: 1000,
      inicial: 1000000,
      escala: 'logaritmica',
    },
    {
      id: 'aciertan',
      tex: 'h',
      nombre: 'los aciertos',
      seLee: 'hache',
      queEs: 'De cada cien peticiones, las que la caché contesta sin ir a la base.',
      unidad: '%',
      minimo: 0,
      maximo: 100,
      paso: 0.1,
      inicial: 99,
      escala: 'lineal',
    },
    {
      id: 'servidores',
      tex: 'N',
      nombre: 'los servidores',
      seLee: 'ene',
      queEs: 'Entre cuántos se reparten las claves, contando el que se ha apagado.',
      unidad: 'servidores',
      minimo: 2,
      maximo: 1000,
      paso: 1,
      inicial: 50,
      escala: 'logaritmica',
    },
    {
      id: 'reserva',
      tex: 'g',
      nombre: 'los aciertos de la reserva',
      seLee: 'ge',
      queEs: 'De lo que se pregunta en el grupo de reserva, lo que ya está. Cero si no hay grupo.',
      unidad: '%',
      minimo: 0,
      maximo: 100,
      paso: 1,
      inicial: 0,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'Q',
    nombre: 'lo que llega a la base',
    seLee: 'cu',
    unidad: 'consultas por segundo',
    queEs: 'Las consultas que tiene que contestar la base de datos.',
  },
  calcular: ({ piden = 1000000, aciertan = 99, servidores = 50, reserva = 0 }) =>
    piden * ((1 - aciertan / 100) * (1 - 1 / servidores) + (1 - reserva / 100) / servidores),
  ejemplo: {
    valores: { piden: 1000000, aciertan: 99, servidores: 50, reserva: 0 },
    desarrollo: [
      'Con todos en pie, a la base le llega el 1 % de un millón, 10 000 por segundo.',
      'A los 49 que quedan les piden 980 000, y fallan 9800.',
      'Las 20 000 del que falta van todas a la base.',
      'En total, 29 800. Casi el triple, por una máquina de cincuenta.',
    ],
  },
  limites:
    'Da por hecho que a todos los servidores se les pide lo mismo. Si en el que falta está la clave más pedida, es peor.',
  cita: {
    recurso: '16_pap_2013_nishtala_scaling_memcache_at_facebook_nsdi',
    lugar: '§3.3, pp. 5-6',
  },
};

export default ecuacion;
