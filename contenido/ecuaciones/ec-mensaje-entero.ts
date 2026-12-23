import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-mensaje-entero',
  titulo: 'Qué posibilidades tiene un mensaje partido de llegar entero',
  tex: 'P = \\left(1 - p\\right)^{n}',
  seLee:
    'La probabilidad de que llegue entero es uno menos la de perder un paquete, elevado al número de paquetes.',
  simbolos: [
    {
      id: 'p',
      tex: 'p',
      nombre: 'pérdida',
      seLee: 'pe pequeña',
      queEs: 'Qué parte de los paquetes se pierde. 0,01 es uno de cada cien.',
      unidad: null,
      minimo: 0.0001,
      maximo: 0.1,
      paso: 0.0001,
      inicial: 0.01,
      escala: 'logaritmica',
    },
    {
      id: 'n',
      tex: 'n',
      nombre: 'paquetes',
      seLee: 'ene',
      queEs:
        'En cuántos paquetes va partido el mensaje. En un canal de datos caben unos 1150 bytes en cada uno.',
      unidad: null,
      minimo: 1,
      maximo: 1000,
      paso: 1,
      inicial: 107,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'P',
    nombre: 'probabilidad de que llegue entero',
    seLee: 'pe',
    unidad: null,
    queEs: 'De 0 a 1. Con 0,34 llega uno de cada tres.',
  },
  calcular: ({ p = 0, n = 1 }) => (1 - p) ** n,
  ejemplo: {
    valores: { p: 0.01, n: 107 },
    desarrollo: [
      'Un paquete llega 99 veces de cada 100.',
      'Dos seguidos, 0,99 × 0,99 = 0,98.',
      '107 seguidos, 0,99 elevado a 107, que es 0,34.',
    ],
  },
  limites:
    'Supone que nadie repite nada y que cada paquete se pierde por su cuenta. En una red de verdad las pérdidas suelen venir juntas, cuando se llena una cola, y entonces hay más mensajes intactos y otros a los que les falta mucho.',
  cita: {
    recurso: '16_lib_2013_grigorik_hpbn_18_webrtc',
    lugar: '«Partially Reliable Delivery and Message Size»',
  },
};

export default ecuacion;
