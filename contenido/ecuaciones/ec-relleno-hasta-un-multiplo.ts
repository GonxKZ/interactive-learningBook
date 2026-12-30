import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-relleno-hasta-un-multiplo',
  titulo: 'Cuántos bytes de relleno faltan',
  tex: 'r = (A - d \\bmod A) \\bmod A',
  seLee:
    'El relleno es lo que le falta a de para llegar al siguiente múltiplo de a mayúscula, y cero si ya es uno.',
  simbolos: [
    {
      id: 'd',
      tex: 'd',
      nombre: 'primer byte libre',
      seLee: 'de',
      queEs:
        'Los bytes que llevas ocupados. Es también el número del primero que queda libre, porque se cuentan desde 0.',
      unidad: ['byte', 'bytes'],
      minimo: 0,
      maximo: 64,
      paso: 1,
      inicial: 1,
      escala: 'lineal',
    },
    {
      id: 'A',
      tex: 'A',
      nombre: 'alineación',
      seLee: 'a mayúscula',
      queEs:
        'La del miembro que quieres colocar o, para el hueco del final, la de la `struct` entera. Siempre es una potencia de dos.',
      unidad: ['byte', 'bytes'],
      minimo: 1,
      maximo: 64,
      paso: 1,
      inicial: 8,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'r',
    nombre: 'relleno',
    seLee: 'erre',
    unidad: ['byte', 'bytes'],
    queEs: 'Los bytes que hay que saltarse. Nunca llega a valer la alineación entera.',
  },
  calcular: ({ d = 0, A = 1 }) => (A - (d % A)) % A,
  ejemplo: {
    valores: { d: 17, A: 8 },
    desarrollo: [
      'Los tres miembros acaban en el byte 16, así que van 17 bytes ocupados.',
      '17 entre 8 da 2 y sobra 1. Ese resto es 17 mod 8.',
      'Para llegar al múltiplo siguiente faltan 8 − 1 = 7.',
      '7 mod 8 = 7 bytes de relleno, y el total sube a 24.',
    ],
  },
  limites:
    'El segundo módulo hace falta para cuando el resto es 0. Sin él saldrían 8 bytes de relleno donde no hace falta ninguno. Con campos de bits no sirve, porque ahí se cuenta en bits y varios comparten la misma palabra.',
  cita: { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.1.2, «Aggregates and Unions», p. 19' },
};

export default ecuacion;
