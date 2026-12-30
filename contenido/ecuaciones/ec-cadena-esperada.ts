import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-cadena-esperada',
  titulo: 'Cuántas claves hay en la casilla de una que está dentro',
  tex: 'E = 1 + \\dfrac{n - 1}{m}',
  seLee: 'Se espera encontrar la propia clave y, de las demás, una de cada eme.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'claves',
      seLee: 'ene',
      queEs: 'Cuántas claves hay en la tabla.',
      unidad: null,
      minimo: 1,
      maximo: 5000,
      paso: 1,
      inicial: 1000,
      escala: 'lineal',
    },
    {
      id: 'm',
      tex: 'm',
      nombre: 'casillas',
      seLee: 'eme',
      queEs: 'Cuántas casillas tiene el array.',
      unidad: null,
      minimo: 1,
      maximo: 5000,
      paso: 1,
      inicial: 1000,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'E',
    nombre: 'claves en su casilla',
    seLee: 'e',
    unidad: null,
    queEs:
      'La media entre todas las funciones de la familia. Con una función concreta puede salir más o menos.',
  },
  calcular: ({ n = 1000, m = 1000 }) => 1 + (n - 1) / m,
  ejemplo: {
    valores: { n: 1501, m: 1000 },
    desarrollo: ['1 + (1501 − 1) / 1000', '1 + 1500 / 1000', '2,5'],
  },
  limites:
    'Es un tope para una función sacada al azar de una familia universal, y las claves no pueden haberse elegido conociendo la función. Con una función fija puede haber un juego de claves que caiga entero en una casilla.',
  cita: { recurso: 'mit-6006-2020-lec04', lugar: 'p. 4' },
};

export default ecuacion;
