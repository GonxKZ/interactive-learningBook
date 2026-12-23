import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-ahorro-de-la-conexion-persistente',
  titulo: 'Lo que se ahorra por no volver a abrir la conexión',
  tex: 'A = (N - 1) \\cdot R',
  seLee: 'El ahorro es el número de peticiones menos una, por la ida y vuelta.',
  simbolos: [
    {
      id: 'N',
      tex: 'N',
      nombre: 'peticiones',
      seLee: 'ene',
      queEs: 'Las que se hacen una detrás de otra por la misma conexión.',
      unidad: null,
      minimo: 1,
      maximo: 100,
      paso: 1,
      inicial: 15,
      escala: 'lineal',
    },
    {
      id: 'R',
      tex: 'R',
      nombre: 'ida y vuelta',
      seLee: 'erre',
      queEs: 'Lo que tarda en volver la contestación a un paquete. Entre Nueva York y Londres son 56 ms.',
      unidad: 'ms',
      minimo: 1,
      maximo: 300,
      paso: 1,
      inicial: 56,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'A',
    nombre: 'ahorro',
    seLee: 'a',
    unidad: 'ms',
    queEs: 'El tiempo que no se pasa saludando.',
  },
  calcular: ({ N = 1, R = 0 }) => (N - 1) * R,
  ejemplo: {
    valores: { N: 15, R: 56 },
    desarrollo: [
      'La primera petición abre la conexión de todas formas. Quedan 14 que no la abren.',
      '14 por 56 ms son 784 ms.',
    ],
  },
  limites:
    'Solo cuenta el saludo de TCP. Con TLS 1.3 se ahorra otra ida y vuelta por petición, y con TLS 1.2, dos. Tampoco cuenta el arranque lento. Y supone que las peticiones van de una en una, porque si van a la vez por varias conexiones los saludos se solapan.',
  cita: {
    recurso: '16_lib_2013_grigorik_hpbn_11_http1x',
    lugar: '«Benefits of Keepalive Connections»',
  },
};

export default ecuacion;
