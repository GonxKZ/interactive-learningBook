import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-suma-sin-bucle',
  titulo: 'La cuenta que hace Clang en lugar del bucle',
  tex: 's = \\frac{(n - 1)(n - 2)}{2} + (n - 1)',
  seLee: 'La suma es ene menos uno por ene menos dos partido por dos, y a eso se le suma ene menos uno.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'límite',
      seLee: 'ene',
      queEs: 'Se suman los números menores que él, desde el 0.',
      unidad: null,
      minimo: 1,
      maximo: 92682,
      paso: 1,
      inicial: 6,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 's',
    nombre: 'suma',
    seLee: 'ese',
    unidad: null,
    queEs: 'Lo mismo que da el bucle.',
  },
  calcular: ({ n = 1 }) => ((n - 1) * (n - 2)) / 2 + (n - 1),
  ejemplo: {
    valores: { n: 6 },
    desarrollo: ['5 × 4 = 20', '20 / 2 = 10', '10 + 5 = 15'],
  },
  limites:
    'Con 0 no vale, y por eso la función lo mira antes. A partir de 92\u202f683 la suma ya no cabe en 32 bits. El programa da lo que queda en los 32 de abajo, y aquí se enseña hasta donde cabe.',
  cita: {
    recurso: '06-2026-llvm-analysis-and-transform-passes',
    lugar: '«indvars: Canonicalize Induction Variables»',
  },
};

export default ecuacion;
