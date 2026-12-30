import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-pasos-de-una-cascada',
  titulo: 'Los pasos de una reducción con menos hilos que números',
  tex: 'T = 2^{\\,a - b} - 1 + b',
  seLee:
    'Los pasos son dos elevado a a menos be, menos uno, más be. Los dos primeros sumandos son lo que hace cada hilo por su cuenta, y el último, las vueltas del árbol.',
  simbolos: [
    {
      id: 'a',
      tex: 'a',
      nombre: 'los números, como potencia de dos',
      seLee: 'a',
      queEs: 'Se suman 2ᵃ números. Con 10 son 1024, y con 26, los 67 millones del capítulo.',
      unidad: null,
      minimo: 10,
      maximo: 26,
      paso: 1,
      inicial: 10,
      escala: 'lineal',
    },
    {
      id: 'b',
      tex: 'b',
      nombre: 'los hilos, como potencia de dos',
      seLee: 'be',
      queEs: 'Trabajan 2ᵇ hilos, y a cada uno le tocan 2ᵃ⁻ᵇ números. Con 7 son 128 hilos.',
      unidad: null,
      minimo: 0,
      maximo: 10,
      paso: 1,
      inicial: 10,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'T',
    nombre: 'pasos',
    seLee: 'te',
    unidad: null,
    queEs: 'Cuántas sumas seguidas hay que esperar, como poco, hasta tener el total.',
  },
  calcular: ({ a = 10, b = 10 }) => 2 ** (a - b) - 1 + b,
  ejemplo: {
    valores: { a: 10, b: 7 },
    desarrollo: [
      'Son 1024 números y 128 hilos',
      'Cada hilo suma 2³ = 8 números, y para eso le bastan 7 sumas',
      'El árbol con 128 parciales tiene 7 vueltas',
      '7 + 7 = 14 pasos',
    ],
  },
  limites:
    'Cuenta pasos y no tiempo. Da por hecho que todos los hilos avanzan a la vez y que una suma cuesta lo mismo que una vuelta del árbol, y en una GPU la vuelta cuesta más, porque lleva barrera. Tampoco cuenta lo que se tarda en leer los números.',
  cita: { recurso: '17-2007-harris-reduction-cuda', lugar: 'p. 29 y 30' },
};

export default ecuacion;
