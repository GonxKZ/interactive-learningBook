import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-pss',
  titulo: 'La memoria proporcional de un proceso',
  tex: '\\mathrm{PSS} = P + \\dfrac{C}{n}',
  seLee:
    'La memoria proporcional es la que el proceso tiene para él solo, más su parte de la compartida, que se divide entre los que la comparten.',
  simbolos: [
    {
      id: 'P',
      tex: 'P',
      nombre: 'Memoria privada',
      seLee: 'pe',
      queEs: 'La que está en marcos que solo ve este proceso. En `smaps`, la suma de los campos `Private`.',
      unidad: 'MiB',
      minimo: 0,
      maximo: 500,
      paso: 1,
      inicial: 4,
      escala: 'lineal',
    },
    {
      id: 'C',
      tex: 'C',
      nombre: 'Memoria compartida',
      seLee: 'ce',
      queEs: 'La que está en marcos que ven también otros procesos. En `smaps`, los campos `Shared`.',
      unidad: 'MiB',
      minimo: 0,
      maximo: 500,
      paso: 1,
      inicial: 100,
      escala: 'lineal',
    },
    {
      id: 'n',
      tex: 'n',
      nombre: 'Procesos que la comparten',
      seLee: 'ene',
      queEs: 'Cuántos procesos ven esos marcos, contando a este.',
      unidad: null,
      minimo: 1,
      maximo: 100,
      paso: 1,
      inicial: 4,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: '\\mathrm{PSS}',
    nombre: 'Memoria proporcional',
    seLee: 'pe ese ese',
    unidad: 'MiB',
    queEs: 'Lo que le toca pagar a este proceso si lo compartido se reparte a partes iguales.',
  },
  calcular: ({ P = 0, C = 0, n = 1 }) => P + C / n,
  ejemplo: {
    valores: { P: 4, C: 100, n: 4 },
    desarrollo: [
      'La tabla de 100 MiB la ven 4 procesos, y a cada uno le tocan 100 / 4 = 25 MiB.',
      'Más los 4 MiB que son solo suyos, 25 + 4 = 29 MiB.',
      'Las cuatro proporcionales suman 4 · 29 = 116 MiB, que es lo que hay ocupado de verdad, 100 + 4 · 4.',
    ],
  },
  limites:
    'Vale cuando todo lo compartido lo comparten los mismos. En general cada página se divide entre los suyos, que pueden ser dos en una y trescientos en otra, y se suma página a página. Linux redondea cada región a kB hacia abajo, y con páginas enormes puede usar una media en vez de la cuenta exacta.',
  cita: { recurso: '03-especificacion-2025-linux-proc', lugar: 'apartado de smaps, «proportional set size»' },
};

export default ecuacion;
