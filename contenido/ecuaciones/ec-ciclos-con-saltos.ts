import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-ciclos-con-saltos',
  titulo: 'Lo que añaden los saltos que se fallan',
  tex: '\\mathit{CPI} = 1 + f \\cdot t \\cdot c',
  seLee:
    'Los ciclos por instrucción son uno, más la parte de las instrucciones que son saltos, por la parte de esos saltos que se falla, por los ciclos que se pierden en cada fallo.',
  simbolos: [
    {
      id: 'f',
      tex: 'f',
      nombre: 'saltos entre las instrucciones',
      seLee: 'efe',
      queEs: 'Qué parte de las instrucciones ejecutadas son saltos. Con 0,2, una de cada cinco.',
      unidad: null,
      minimo: 0,
      maximo: 0.5,
      paso: 0.01,
      inicial: 0.2,
      escala: 'lineal',
    },
    {
      id: 't',
      tex: 't',
      nombre: 'saltos que se fallan',
      seLee: 'te',
      queEs: 'Qué parte de los saltos se adivina mal. Con 1 se fallan todos y con 0, ninguno.',
      unidad: null,
      minimo: 0,
      maximo: 1,
      paso: 0.01,
      inicial: 0.5,
      escala: 'lineal',
    },
    {
      id: 'c',
      tex: 'c',
      nombre: 'ciclos perdidos en cada fallo',
      seLee: 'ce',
      queEs: 'Lo que cuesta un salto fallado de más que uno acertado.',
      unidad: 'ciclos',
      minimo: 1,
      maximo: 40,
      paso: 1,
      inicial: 19,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: '\\mathit{CPI}',
    nombre: 'ciclos por instrucción',
    seLee: 'ce pe i',
    unidad: 'ciclos',
    queEs: 'Los ciclos que cuesta cada instrucción, de media.',
  },
  calcular: ({ f = 0.2, t = 0.5, c = 19 }) => 1 + f * t * c,
  ejemplo: {
    valores: { f: 0.2, t: 0.1, c: 20 },
    desarrollo: ['1 + 0,2 · 0,1 · 20', '1 + 0,4', '1,4'],
  },
  limites:
    'Supone que todo lo demás cuesta un ciclo y que cada fallo cuesta lo mismo. En un núcleo que termina varias instrucciones por ciclo, el 1 baja y los saltos pesan todavía más. Y un salto que espera un dato de la memoria pierde mucho más que los otros.',
  cita: { recurso: 'danluu-2017-branch-prediction', lugar: 'introducción' },
};

export default ecuacion;
