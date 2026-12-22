import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-potencia-relativa',
  titulo: 'Cuánto cambia la potencia al mover la tensión y la frecuencia',
  tex: 'p = v^2 \\cdot f',
  seLee:
    'La potencia se multiplica por el cuadrado de lo que se haya multiplicado la tensión, y por lo que se haya multiplicado la frecuencia.',
  simbolos: [
    {
      id: 'v',
      tex: 'v',
      nombre: 'tensión',
      seLee: 'uve',
      queEs: 'Por cuánto se ha multiplicado la tensión de alimentación. Un 1 es dejarla como estaba.',
      unidad: null,
      minimo: 0.5,
      maximo: 1.5,
      paso: 0.05,
      inicial: 1.2,
      escala: 'lineal',
    },
    {
      id: 'f',
      tex: 'f',
      nombre: 'frecuencia',
      seLee: 'efe',
      queEs: 'Por cuánto se ha multiplicado la frecuencia del reloj.',
      unidad: null,
      minimo: 0.5,
      maximo: 1.5,
      paso: 0.05,
      inicial: 1.2,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'p',
    nombre: 'potencia',
    seLee: 'pe',
    unidad: null,
    queEs: 'Por cuánto se ha multiplicado la potencia que gastan los cables al cambiar de nivel.',
  },
  calcular: ({ v = 1.2, f = 1.2 }) => v * v * f,
  ejemplo: {
    valores: { v: 1.2, f: 1.2 },
    desarrollo: ['1,2 · 1,2 · 1,2', '1,44 · 1,2', '1,728'],
  },
  limites:
    'Cuenta solo lo que se gasta al conmutar, con los mismos cables cambiando igual de a menudo. Las fugas van aparte y también dependen de la tensión. Y la tensión no se puede bajar todo lo que se quiera, porque a partir de cierto punto los transistores dejan de funcionar bien.',
  cita: { recurso: 'mit-6172-2018-lec10', lugar: 'p. 5' },
};

export default ecuacion;
