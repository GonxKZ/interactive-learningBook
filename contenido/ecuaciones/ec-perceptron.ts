import type { Ecuacion, Simbolo } from '#dominio/explicaciones/ecuacion.ts';

const peso = (
  id: string,
  tex: string,
  nombre: string,
  seLee: string,
  queEs: string,
  inicial: number,
): Simbolo => ({
  id,
  tex,
  nombre,
  seLee,
  queEs,
  unidad: null,
  minimo: -8,
  maximo: 8,
  paso: 1,
  inicial,
  escala: 'lineal',
});

const resultado = (id: string, tex: string, nombre: string, seLee: string, inicial: number): Simbolo => ({
  id,
  tex,
  nombre,
  seLee,
  queEs: 'Vale +1 si ese salto se tomó y −1 si no.',
  unidad: null,
  minimo: -1,
  maximo: 1,
  paso: 2,
  inicial,
  escala: 'lineal',
});

const ecuacion: Ecuacion = {
  id: 'ec-perceptron',
  titulo: 'La apuesta de un perceptrón con dos resultados de historia',
  tex: 'y = w_0 + w_1 \\cdot x_1 + w_2 \\cdot x_2',
  seLee:
    'La suma es el peso suelto, más el primer peso por el último resultado, más el segundo peso por el penúltimo. Si sale positiva, se apuesta que el salto se toma.',
  simbolos: [
    peso(
      'w0',
      'w_0',
      'peso suelto',
      'uve doble cero',
      'Hacia qué lado se inclina el salto sin mirar a nadie.',
      0,
    ),
    peso(
      'w1',
      'w_1',
      'peso del último',
      'uve doble uno',
      'Cuánto cuenta el último resultado, y en qué sentido.',
      -2,
    ),
    resultado('x1', 'x_1', 'último resultado', 'equis uno', 1),
    peso('w2', 'w_2', 'peso del penúltimo', 'uve doble dos', 'Cuánto cuenta el penúltimo.', 0),
    resultado('x2', 'x_2', 'penúltimo resultado', 'equis dos', 1),
  ],
  resultado: {
    tex: 'y',
    nombre: 'suma',
    seLee: 'i griega',
    unidad: null,
    queEs:
      'Si es positiva se apuesta que se toma. Cuanto más lejos queda del cero, más segura es la apuesta.',
  },
  calcular: ({ w0 = 0, w1 = 0, x1 = 1, w2 = 0, x2 = 1 }) => w0 + w1 * x1 + w2 * x2,
  ejemplo: {
    valores: { w0: 1, w1: -2, x1: -1, w2: 3, x2: 1 },
    desarrollo: ['1 + (−2) · (−1) + 3 · 1', '1 + 2 + 3', '6'],
  },
  limites:
    'Solo puede aprender reglas en las que cada resultado empuja siempre hacia el mismo lado. Si lo que importa es que dos resultados sean distintos, no hay pesos que lo digan.',
  cita: { recurso: 'mutlu-eth-2022-lec18-branch-prediction', lugar: 'pp. 62 a 64' },
};

export default ecuacion;
