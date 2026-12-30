import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-minutos-con-copias',
  titulo: 'Los minutos al año en los que fallan todas',
  tex: 'M = 525600 \\cdot \\left(\\frac{f}{100}\\right)^{n}',
  seLee:
    'Los minutos que tiene un año, por la parte del tiempo que falla una copia, multiplicada por sí misma tantas veces como copias hay.',
  simbolos: [
    {
      id: 'falla',
      tex: 'f',
      nombre: 'lo que falla una copia',
      seLee: 'efe',
      queEs: 'De cada cien minutos, los que está caída. Al 99,9 % le falta un 0,1.',
      unidad: '%',
      minimo: 0.01,
      maximo: 10,
      paso: 0.01,
      inicial: 0.1,
      escala: 'logaritmica',
    },
    {
      id: 'copias',
      tex: 'n',
      nombre: 'las copias',
      seLee: 'ene',
      queEs: 'Las que hay, sabiendo que basta con que funcione una.',
      unidad: ['copia', 'copias'],
      minimo: 1,
      maximo: 5,
      paso: 1,
      inicial: 2,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'M',
    nombre: 'minutos sin servicio al año',
    seLee: 'eme',
    unidad: ['minuto', 'minutos'],
    queEs: 'Los que coinciden todas caídas.',
  },
  calcular: ({ falla = 0.1, copias = 1 }) => 525600 * (falla / 100) ** copias,
  ejemplo: {
    valores: { falla: 0.1, copias: 2 },
    desarrollo: ['0,1 / 100 = 0,001', '0,001 al cuadrado = 0,000001', '525 600 × 0,000001 = 0,5256 minutos'],
  },
  limites:
    'Cuenta con que cada copia se cae por su lado. Si una de cada diez veces es por algo que comparten, dos copias al 99,9 % faltan 53 minutos al año.',
  cita: {
    recurso: '16_gui_2026_donnemartin_system_design_primer',
    lugar: '«Availability in parallel vs in sequence»',
  },
};

export default ecuacion;
