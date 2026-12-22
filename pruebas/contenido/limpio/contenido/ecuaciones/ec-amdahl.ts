import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

export default {
  id: 'ec-amdahl',
  titulo: 'Ley de Amdahl',
  tex: 'S = \\frac{1}{1-p}',
  seLee: 'La aceleración es uno entre la parte que no se reparte.',
  simbolos: [
    {
      id: 'p',
      tex: 'p',
      nombre: 'fracción paralela',
      seLee: 'pe',
      queEs: 'La parte del trabajo que se reparte.',
      unidad: null,
      minimo: 0,
      maximo: 0.99,
      paso: 0.01,
      inicial: 0.5,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'S',
    nombre: 'aceleración',
    seLee: 'ese',
    unidad: null,
    queEs: 'Cuántas veces más rápido.',
  },
  calcular: (valores) => 1 / (1 - (valores['p'] ?? 0)),
  ejemplo: { valores: { p: 0.5 }, desarrollo: ['1 / (1 - 0,5) = 2'] },
  limites: 'Supone que el trabajo total no cambia con los procesadores.',
  cita: { recurso: 'r-c23', lugar: 'p. 483' },
} satisfies Ecuacion;
