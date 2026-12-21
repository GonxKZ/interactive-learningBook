import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-frecuencia-y-periodo',
  titulo: 'Cuántos ciclos caben en un segundo',
  tex: 'f = \\frac{1}{T}',
  seLee: 'La frecuencia es uno partido por el periodo.',
  simbolos: [
    {
      id: 'T',
      tex: 'T',
      nombre: 'periodo',
      seLee: 'te',
      queEs: 'Lo que dura un ciclo, de una subida del reloj a la siguiente.',
      unidad: 'ns',
      minimo: 0.2,
      maximo: 1000,
      paso: 0.05,
      inicial: 0.25,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'f',
    nombre: 'frecuencia',
    seLee: 'efe',
    unidad: 'GHz',
    queEs: 'Cuántos ciclos hay en un segundo. Un gigahercio son mil millones.',
  },
  calcular: ({ T = 1 }) => 1 / T,
  ejemplo: {
    valores: { T: 12.5 },
    desarrollo: ['1 / 12,5 ns', '0,08 ciclos por nanosegundo', '0,08 GHz, que son 80 MHz'],
  },
  limites:
    'Vale para un ritmo que no cambia. Un procesador que sube y baja de frecuencia tiene un periodo distinto en cada momento, y lo que se mide en un rato es una media.',
  cita: { recurso: 'valvano-2014-ebook-c10-fsm', lugar: '§10.1' },
};

export default ecuacion;
